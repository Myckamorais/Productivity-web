import { apiClient } from '@/api/client'

import type { CalendarRange } from './types'

/** Chamadas HTTP do calendário. */

/**
 * Limite da API por consulta (de `from` a `to`, contando os dois). Acima disso ela responde 400.
 * A grade de um mês tem no máximo 42 dias (6 semanas), bem dentro do limite.
 */
export const MAX_CALENDAR_DAYS = 92

/** GET /calendar: tarefas por data planejada entre from e to (inclusive). Tarefas sem data não vêm. */
export async function fetchCalendar(from: string, to: string): Promise<CalendarRange> {
  const { data } = await apiClient.get<CalendarRange>('/calendar', { params: { from, to } })
  return data
}
