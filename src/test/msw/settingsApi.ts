import { http, HttpResponse } from 'msw'

import type { UserResponse } from '@/features/auth/types'
import type {
  TelegramLinkCode,
  TelegramLinkStatus,
  UserSettingsRequest,
} from '@/features/settings/types'

import { buildUser } from '../factories/auth'
import { buildErrorResponse } from '../factories/errorResponse'
import { buildLinkCode, buildLinkStatus, TEST_LINKED_AT } from '../factories/settings'
import { apiUrl, server } from './server'

interface SettingsApiOptions {
  /** Faz o PUT /users/me/settings recusar com 400 e estes erros por campo (nome do campo na API). */
  rejectWith?: { field: string; message: string }[]
}

/**
 * GET /users/me e PUT /users/me/settings em memória: salvar muda o usuário de verdade, como no
 * backend (meta omitida = meta removida). Guarda os corpos recebidos para o teste conferir o que a tela
 * enviou.
 */
export function mockSettingsApi(
  initial: Partial<UserResponse> = {},
  { rejectWith }: SettingsApiOptions = {},
) {
  const db = { user: buildUser(initial), requests: [] as UserSettingsRequest[] }

  server.use(
    http.get(apiUrl('/users/me'), () => HttpResponse.json(db.user)),
    http.put(apiUrl('/users/me/settings'), async ({ request }) => {
      const body = (await request.json()) as UserSettingsRequest
      db.requests.push(body)
      if (rejectWith) {
        return HttpResponse.json(
          buildErrorResponse({
            status: 400,
            path: '/users/me/settings',
            message: 'Dados inválidos.',
            fieldErrors: rejectWith,
          }),
          { status: 400 },
        )
      }
      db.user = {
        ...db.user,
        timeZone: body.timeZone,
        dailyFocusGoalMinutes: body.dailyFocusGoalMinutes,
      }
      return HttpResponse.json(db.user)
    }),
  )
  return db
}

interface TelegramApiOptions {
  /** Faz o POST /telegram/link-code falhar com 500. */
  failCodeRequest?: boolean
}

/**
 * Telegram em memória: vínculo, geração de código (um novo invalida o anterior) e desvínculo. O
 * vínculo de verdade acontece no Telegram, fora do front, então o teste o simula com
 * db.linkFromBot(), como se o usuário tivesse tocado em "Iniciar" no bot.
 */
export function mockTelegramApi(
  initial: Partial<TelegramLinkStatus> = {},
  { failCodeRequest = false }: TelegramApiOptions = {},
) {
  const db = {
    status: buildLinkStatus(initial),
    codes: [] as TelegramLinkCode[],
    /** Quantas vezes o GET /telegram/link foi chamado (para conferir o polling). */
    statusReads: 0,
    unlinkCalls: 0,
    linkFromBot() {
      db.status = { linked: true, linkedAt: TEST_LINKED_AT }
    },
  }

  server.use(
    http.get(apiUrl('/telegram/link'), () => {
      db.statusReads++
      return HttpResponse.json(db.status)
    }),
    http.post(apiUrl('/telegram/link-code'), () => {
      if (failCodeRequest) {
        return HttpResponse.json(buildErrorResponse({ status: 500, path: '/telegram/link-code' }), {
          status: 500,
        })
      }
      // Códigos distintos a cada pedido: K7M2QX91, K7M2QX92...
      const code = buildLinkCode({ code: `K7M2QX9${db.codes.length + 1}` })
      db.codes.push(code)
      return HttpResponse.json(code, { status: 201 })
    }),
    http.delete(apiUrl('/telegram/link'), () => {
      db.unlinkCalls++
      db.status = { linked: false }
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return db
}
