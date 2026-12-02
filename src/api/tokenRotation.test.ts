import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { buildErrorResponse } from '@/test/factories/errorResponse'
import { apiUrl, server } from '@/test/msw/server'

import { apiClient } from './client'
import { SESSION_STORAGE_KEY, sessionStore } from './session'

const OLD_TOKEN = 'token-antigo'
const NEW_TOKEN = 'token-novo'

/** /categories que só aceita o token novo (o antigo foi derrubado pela troca de senha). */
function categoriesAcceptingOnly(token: string, seen: (string | null)[] = []) {
  server.use(
    http.get(apiUrl('/categories'), ({ request }) => {
      const authorization = request.headers.get('Authorization')
      seen.push(authorization)
      if (authorization === `Bearer ${token}`) return HttpResponse.json([])
      return HttpResponse.json(buildErrorResponse({ status: 401, error: 'Unauthorized' }), {
        status: 401,
      })
    }),
  )
  return seen
}

/** Guarda no navegador uma sessão como se OUTRA aba tivesse gravado. */
function storeFromAnotherTab(token: string) {
  window.localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({ accessToken: token, expiresAt: Date.now() + 3_600_000 }),
  )
}

describe('Troca de token (alterar senha) e 401', () => {
  it('deve repetir com o token novo uma chamada que levou 401 durante a troca, sem encerrar a sessão', async () => {
    // Given: logado com o token antigo; a troca de senha só termina quando o teste mandar
    sessionStore.start(OLD_TOKEN, 3600)
    const seen = categoriesAcceptingOnly(NEW_TOKEN)
    let finishChange: () => void = () => undefined
    const changeDone = new Promise<void>((resolve) => {
      finishChange = resolve
    })
    const rotation = sessionStore.rotate(async () => {
      await changeDone
      sessionStore.start(NEW_TOKEN, 3600)
    })

    // When: outra chamada sai com o token antigo no meio da troca e leva 401
    const pending = apiClient.get('/categories')
    await new Promise((resolve) => setTimeout(resolve, 50))
    finishChange()
    await rotation

    // Then: foi repetida com o token novo e deu certo; a sessão continua
    await expect(pending).resolves.toMatchObject({ status: 200 })
    expect(seen).toEqual([`Bearer ${OLD_TOKEN}`, `Bearer ${NEW_TOKEN}`])
    expect(sessionStore.getAccessToken()).toBe(NEW_TOKEN)
    expect(sessionStore.getSnapshot().endReason).toBeNull()
  })

  it('deve adotar o token novo guardado por outra aba que trocou a senha', async () => {
    // Given: esta aba ainda usa o token antigo; a outra aba trocou a senha e guardou o novo
    sessionStore.start(OLD_TOKEN, 3600)
    storeFromAnotherTab(NEW_TOKEN)
    const seen = categoriesAcceptingOnly(NEW_TOKEN)

    // When
    const response = await apiClient.get('/categories')

    // Then
    expect(response.status).toBe(200)
    expect(seen).toEqual([`Bearer ${OLD_TOKEN}`, `Bearer ${NEW_TOKEN}`])
    expect(sessionStore.getAccessToken()).toBe(NEW_TOKEN)
  })

  it('deve encerrar a sessão como expirada quando não há token mais novo (senha trocada em outro aparelho)', async () => {
    sessionStore.start(OLD_TOKEN, 3600)
    const seen = categoriesAcceptingOnly(NEW_TOKEN)

    await expect(apiClient.get('/categories')).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(seen).toHaveLength(1)
    expect(sessionStore.getSnapshot()).toEqual({ session: null, endReason: 'expired' })
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('deve repetir só uma vez: se o token novo também levar 401, a sessão acaba', async () => {
    sessionStore.start(OLD_TOKEN, 3600)
    storeFromAnotherTab(NEW_TOKEN)
    const seen = categoriesAcceptingOnly('nenhum-token-vale')

    await expect(apiClient.get('/categories')).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(seen).toHaveLength(2)
    expect(sessionStore.getAccessToken()).toBeNull()
  })

  it('não deve apagar o token guardado por outra aba quando esta sessão expira', () => {
    // Given: esta aba tem um token; outra aba guardou um diferente depois
    sessionStore.start(OLD_TOKEN, 3600)
    storeFromAnotherTab(NEW_TOKEN)

    // When
    sessionStore.end('expired')

    // Then: o token da outra aba continua guardado
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toContain(NEW_TOKEN)
  })

  it('deve apagar o token guardado ao sair, mesmo que outra aba tenha guardado outro', () => {
    sessionStore.start(OLD_TOKEN, 3600)
    storeFromAnotherTab(NEW_TOKEN)

    sessionStore.end('logout')

    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })
})
