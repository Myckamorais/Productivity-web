import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchCalendar } from '../api'
import { monthGridRange } from '../monthGrid'
import { calendarQueryKey } from '../queryKeys'

/**
 * Tarefas da grade de um mês ("AAAA-MM"): UMA consulta cobre o mês e os dias vizinhos que completam as
 * semanas. keepPreviousData: ao trocar de mês, o anterior fica na tela (apagado) até o novo chegar.
 */
export function useCalendarMonth(yearMonth: string) {
  const { from, to } = monthGridRange(yearMonth)
  return useQuery({
    queryKey: [...calendarQueryKey, from, to],
    queryFn: () => fetchCalendar(from, to),
    placeholderData: keepPreviousData,
  })
}
