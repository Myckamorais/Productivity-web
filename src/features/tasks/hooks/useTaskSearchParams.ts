import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

import { TASK_STATUSES, type TaskFilters, type TaskStatus } from '../types'

const DATE = /^\d{4}-\d{2}-\d{2}$/

function positiveInt(value: string | null): number | undefined {
  const number = Number(value)
  return value && Number.isInteger(number) && number > 0 ? number : undefined
}

/**
 * Filtros e página da lista de tarefas guardados na URL (?status=PENDING&categoria=3&pagina=2).
 * Vantagens: o botão "voltar" do navegador desfaz um filtro, recarregar a página mantém a busca e dá
 * para salvar/compartilhar o link de uma lista filtrada. Valores inválidos na URL são ignorados.
 * Na URL a página começa em 1 (para gente); na API, em 0.
 */
export function useTaskSearchParams() {
  const [params, setParams] = useSearchParams()

  const filters = useMemo<TaskFilters>(() => {
    const status = params.get('status')
    const from = params.get('de')
    const to = params.get('ate')
    return {
      status: TASK_STATUSES.includes(status as TaskStatus) ? (status as TaskStatus) : undefined,
      categoryId: positiveInt(params.get('categoria')),
      goalId: positiveInt(params.get('meta')),
      from: from && DATE.test(from) ? from : undefined,
      to: to && DATE.test(to) ? to : undefined,
    }
  }, [params])

  const page = (positiveInt(params.get('pagina')) ?? 1) - 1

  /** Troca os filtros e volta para a 1ª página (a página antiga pode nem existir no novo filtro). */
  const setFilters = useCallback(
    (next: TaskFilters) => {
      const entries: [string, string | number | undefined][] = [
        ['status', next.status],
        ['categoria', next.categoryId],
        ['meta', next.goalId],
        ['de', next.from],
        ['ate', next.to],
      ]
      const search = new URLSearchParams()
      for (const [key, value] of entries) if (value !== undefined) search.set(key, String(value))
      setParams(search, { replace: true })
    },
    [setParams],
  )

  const setPage = useCallback(
    (nextPage: number) => {
      setParams((current) => {
        const search = new URLSearchParams(current)
        if (nextPage <= 0) search.delete('pagina')
        else search.set('pagina', String(nextPage + 1))
        return search
      })
    },
    [setParams],
  )

  return { filters, page, setFilters, setPage }
}
