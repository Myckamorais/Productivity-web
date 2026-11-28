import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { fetchRunningTask, fetchTimer } from '../api'
import { runningTaskQueryKey, taskTimerQueryKey } from '../queryKeys'

/** Rodando, reconsulta de tempos em tempos para acertar a contagem com o servidor (ex.: pausou em outro aparelho). */
const RUNNING_RESYNC_MS = 60_000

/**
 * Cronômetro de uma tarefa (GET /tasks/{id}/timer). Só é usado para a tarefa aberta no painel ou a que
 * está no indicador global, nunca para cada linha da lista (a lista já traz totalSeconds e timerState).
 * Sem id, não consulta nada (skipToken).
 */
export function useTaskTimer(taskId: number | undefined) {
  return useQuery({
    queryKey: taskTimerQueryKey(taskId ?? 0),
    queryFn: taskId === undefined ? skipToken : () => fetchTimer(taskId),
    // O painel mostra o estado mais recente ao abrir; a contagem local cuida do resto.
    staleTime: 0,
    refetchInterval: (query) => (query.state.data?.state === 'RUNNING' ? RUNNING_RESYNC_MS : false),
  })
}

/** Tarefa com cronômetro rodando agora (ou null), para o indicador global. */
export function useRunningTask() {
  return useQuery({ queryKey: runningTaskQueryKey, queryFn: fetchRunningTask })
}

/**
 * Consulta "quem está rodando" na hora, sem cache. Usado depois de um 409 ao iniciar/retomar: a API só
 * diz que já existe um cronômetro ativo, e a tela precisa do nome da tarefa para oferecer ir até ela.
 */
export function useFindRunningTask() {
  const queryClient = useQueryClient()
  return useCallback(
    () =>
      queryClient.fetchQuery({
        queryKey: runningTaskQueryKey,
        queryFn: fetchRunningTask,
        staleTime: 0,
      }),
    [queryClient],
  )
}
