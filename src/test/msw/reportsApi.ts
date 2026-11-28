import { http, HttpResponse } from 'msw'

import type { Report, ReportPeriod } from '@/features/reports/types'

import { buildErrorResponse } from '../factories/errorResponse'
import { apiUrl, server } from './server'

/** Parâmetros de um GET /reports recebido (date ausente = período atual). */
export interface ReportRequest {
  period: ReportPeriod
  date: string | null
}

interface ReportsApiOptions {
  /** Faz a 1ª chamada falhar com esta mensagem (400, sem as novas tentativas automáticas de um 5xx). */
  failFirstWith?: string
}

/**
 * GET /reports simulado. `respond` recebe o período e a data pedidos e devolve o relatório, como o
 * backend faria (o teste decide os números). Guarda os pedidos para conferir a navegação da tela.
 */
export function mockReportsApi(
  respond: (request: ReportRequest) => Report,
  { failFirstWith }: ReportsApiOptions = {},
) {
  const db = { requests: [] as ReportRequest[] }
  server.use(
    http.get(apiUrl('/reports'), ({ request }) => {
      const params = new URL(request.url).searchParams
      const received: ReportRequest = {
        period: params.get('period') as ReportPeriod,
        date: params.get('date'),
      }
      db.requests.push(received)
      if (failFirstWith && db.requests.length === 1) {
        return HttpResponse.json(
          buildErrorResponse({ status: 400, path: '/reports', message: failFirstWith }),
          { status: 400 },
        )
      }
      return HttpResponse.json(respond(received))
    }),
  )
  return db
}
