import { apiClient } from '@/api/client'

import type { Report, ReportPeriod } from './types'

/** Chamadas HTTP dos relatórios. */

/**
 * GET /reports. Sem `date`, a API devolve o período ATUAL (no fuso do usuário); com `date`, o período que
 * contém essa data: é assim que a tela navega para semanas, meses e anos anteriores.
 */
export async function fetchReport(period: ReportPeriod, date?: string): Promise<Report> {
  const { data } = await apiClient.get<Report>('/reports', {
    params: date === undefined ? { period } : { period, date },
  })
  return data
}
