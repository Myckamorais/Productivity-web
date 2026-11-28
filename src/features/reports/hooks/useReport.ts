import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchReport } from '../api'
import { reportsQueryKey } from '../queryKeys'
import type { ReportPeriod } from '../types'

/**
 * Relatório de um período. Cada combinação (período + data) é um item do cache: voltar para a semana que
 * acabou de ver não chama a API de novo (por 30 s, o staleTime padrão).
 *
 * keepPreviousData: ao navegar para o período anterior, os gráficos atuais continuam na tela (um pouco
 * apagados) até os novos chegarem, em vez de "piscar" um esqueleto a cada clique.
 */
export function useReport(period: ReportPeriod, date: string | undefined) {
  return useQuery({
    queryKey: [...reportsQueryKey, period, date ?? 'current'],
    queryFn: () => fetchReport(period, date),
    placeholderData: keepPreviousData,
  })
}
