import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

import { isLocalDate } from '@/lib/localDate'

import type { ReportPeriod } from '../types'

/** Período na URL, em português (é o que o usuário vê na barra de endereço). */
const PERIOD_IN_URL: Record<ReportPeriod, string> = { WEEK: 'semana', MONTH: 'mes', YEAR: 'ano' }

function periodFromUrl(value: string | null): ReportPeriod {
  const found = (Object.keys(PERIOD_IN_URL) as ReportPeriod[]).find(
    (period) => PERIOD_IN_URL[period] === value,
  )
  return found ?? 'WEEK'
}

/**
 * Período e data do relatório guardados na URL (?periodo=mes&data=2026-10-15), mesmo padrão dos filtros
 * da tela de Tarefas: "voltar" do navegador desfaz a navegação, recarregar mantém o período e dá para
 * salvar o link de um mês específico. Sem `data`, é o período atual. Valores inválidos são ignorados.
 */
export function useReportSearchParams() {
  const [params, setParams] = useSearchParams()
  const period = periodFromUrl(params.get('periodo'))
  const rawDate = params.get('data')
  const date = isLocalDate(rawDate) ? rawDate : undefined

  const update = useCallback(
    (nextPeriod: ReportPeriod, nextDate: string | undefined) => {
      const search = new URLSearchParams()
      if (nextPeriod !== 'WEEK') search.set('periodo', PERIOD_IN_URL[nextPeriod])
      if (nextDate !== undefined) search.set('data', nextDate)
      setParams(search)
    },
    [setParams],
  )

  /**
   * Trocar Semana/Mês/Ano mantém a data de referência: vendo a semana de 6 de outubro e escolhendo "Mês",
   * aparece outubro (e não o mês atual).
   */
  const setPeriod = useCallback(
    (nextPeriod: ReportPeriod) => update(nextPeriod, date),
    [update, date],
  )
  const setDate = useCallback(
    (nextDate: string | undefined) => update(period, nextDate),
    [update, period],
  )

  return { period, date, setPeriod, setDate }
}
