import { skipToken, useQuery } from '@tanstack/react-query'

import { tasksQueryKey } from '@/features/tasks/hooks/useTasks'
import { useRunningTask } from '@/features/timer/hooks/useTimerQueries'

import { fetchDashboardToday, fetchTasksPlannedFor } from '../api'
import { dashboardTodayQueryKey } from '../queryKeys'

/**
 * Com um cronômetro rodando, o foco de hoje cresce a cada segundo no servidor. Em vez de somar o tempo
 * aqui (seria repetir a regra da API), o Início pede os números de novo a cada minuto.
 */
const FOCUS_REFRESH_MS = 60_000

/**
 * Resumo de hoje (GET /dashboard/today). Os números mudam com as ações das outras telas (concluir,
 * cronometrar, editar metas): essas ações invalidam a chave do Início, e o TanStack Query recarrega.
 */
export function useDashboardToday() {
  // Mesma consulta do indicador global do cronômetro (cache compartilhado: nenhuma chamada a mais).
  const { data: running } = useRunningTask()
  return useQuery({
    queryKey: dashboardTodayQueryKey,
    queryFn: fetchDashboardToday,
    refetchInterval: running ? FOCUS_REFRESH_MS : false,
  })
}

/**
 * Tarefas planejadas para o dia informado (o "hoje" que o /dashboard/today devolveu). Sem a data ainda,
 * não consulta (skipToken). A chave fica debaixo de ['tasks']: concluir, criar, editar e as ações do
 * cronômetro já invalidam essa raiz, e a atualização otimista do "concluir" também alcança esta lista.
 */
export function useTasksPlannedFor(date: string | undefined) {
  return useQuery({
    queryKey: [...tasksQueryKey, 'planned-for', date],
    queryFn: date === undefined ? skipToken : () => fetchTasksPlannedFor(date),
  })
}
