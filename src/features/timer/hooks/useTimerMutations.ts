import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'

import { calendarQueryKey } from '@/features/calendar/queryKeys'
import { dashboardQueryKey } from '@/features/dashboard/queryKeys'
import { goalsQueryKey } from '@/features/goals/hooks/useGoals'
import { reportsQueryKey } from '@/features/reports/queryKeys'
import { useTaskCompletionFeedback } from '@/features/tasks/hooks/useTaskCompletionFeedback'
import { cachedGoalProgress, tasksQueryKey } from '@/features/tasks/hooks/useTasks'

import { finishTimer, pauseTimer, resumeTimer, startTimer } from '../api'
import { currentBlockMinutes, projectTimer } from '../projection'
import { runningTaskQueryKey, taskTimerQueryKey, timerQueryKey } from '../queryKeys'
import type { TimerDuration, TimerResponse, TimerTask } from '../types'

/**
 * Ações do cronômetro (o "service" da feature, no papel que um @Service teria no Spring): cada hook
 * chama a API, atualiza o cache e avisa quem precisa recarregar.
 *
 * Iniciar, retomar e pausar usam atualização OTIMISTA (seção 5.1): a tela muda no clique e, se a API
 * recusar (ex.: 409 de outro cronômetro ativo), o cache volta ao que era. Finalizar espera a resposta,
 * porque a frase de motivação só pode aparecer depois que a API confirmou a conclusão (seção 5.2).
 */

/** Id provisório da sessão otimista, trocado pelo real quando a resposta chega. */
const OPTIMISTIC_SESSION_ID = -1

interface Snapshot {
  timer: TimerResponse | undefined
  running: TimerTask | null | undefined
}

function takeSnapshot(queryClient: QueryClient, taskId: number): Snapshot {
  return {
    timer: queryClient.getQueryData<TimerResponse>(taskTimerQueryKey(taskId)),
    running: queryClient.getQueryData<TimerTask | null>(runningTaskQueryKey),
  }
}

function restoreSnapshot(queryClient: QueryClient, taskId: number, snapshot: Snapshot) {
  if (snapshot.timer) queryClient.setQueryData(taskTimerQueryKey(taskId), snapshot.timer)
  if (snapshot.running !== undefined) {
    queryClient.setQueryData(runningTaskQueryKey, snapshot.running)
  }
}

/**
 * Depois de qualquer ação: a lista de tarefas (status, tempo), "quem está rodando", o foco de hoje
 * (Início), os relatórios (foco do período) e o calendário (estado de cada tarefa) mudaram.
 */
function refreshAfterAction(queryClient: QueryClient, { withGoals = false } = {}) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: tasksQueryKey }),
    queryClient.invalidateQueries({ queryKey: runningTaskQueryKey }),
    queryClient.invalidateQueries({ queryKey: dashboardQueryKey }),
    queryClient.invalidateQueries({ queryKey: reportsQueryKey }),
    queryClient.invalidateQueries({ queryKey: calendarQueryKey }),
    withGoals && queryClient.invalidateQueries({ queryKey: goalsQueryKey }),
  ])
}

/** Como o cronômetro deve ficar logo após Iniciar/Retomar, antes de a API responder. */
function optimisticRunning(
  previous: TimerResponse,
  durationMinutes: TimerDuration | undefined,
): TimerResponse {
  // Com duração: bloco novo inteiro. Sem duração: o que sobrou do bloco (ou livre, se não havia bloco).
  const remaining = durationMinutes !== undefined ? durationMinutes * 60 : previous.remainingSeconds
  return {
    ...previous,
    state: 'RUNNING',
    taskStatus: 'IN_PROGRESS',
    remainingSeconds: remaining,
    activeSession: {
      id: OPTIMISTIC_SESSION_ID,
      startedAt: new Date().toISOString(),
      plannedMinutes:
        durationMinutes ?? (remaining === undefined ? undefined : currentBlockMinutes(previous)),
      elapsedSeconds: 0,
      remainingSeconds: remaining,
    },
  }
}

export interface RunTimerVariables {
  task: TimerTask
  /** Sem duração: start = livre; resume = continua o bloco. */
  durationMinutes?: TimerDuration
}

function useRunTimer(action: 'start' | 'resume') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ task, durationMinutes }: RunTimerVariables) =>
      action === 'start'
        ? startTimer(task.id, durationMinutes)
        : resumeTimer(task.id, durationMinutes),
    onMutate: async ({ task, durationMinutes }) => {
      // Cancela consultas em andamento para elas não sobrescreverem a mudança otimista.
      await queryClient.cancelQueries({ queryKey: timerQueryKey })
      const snapshot = takeSnapshot(queryClient, task.id)
      if (snapshot.timer) {
        queryClient.setQueryData(
          taskTimerQueryKey(task.id),
          optimisticRunning(snapshot.timer, durationMinutes),
        )
      }
      queryClient.setQueryData<TimerTask | null>(runningTaskQueryKey, task)
      return snapshot
    },
    onError: (_error, { task }, snapshot) => {
      if (snapshot) restoreSnapshot(queryClient, task.id, snapshot)
    },
    onSuccess: (timer, { task }) => queryClient.setQueryData(taskTimerQueryKey(task.id), timer),
    onSettled: () => refreshAfterAction(queryClient),
  })
}

/** POST /tasks/{id}/start: livre ou com 15/30/45/60 min. */
export function useStartTimer() {
  return useRunTimer('start')
}

/** POST /tasks/{id}/resume: continua o bloco (sem duração) ou começa um bloco novo (com duração). */
export function useResumeTimer() {
  return useRunTimer('resume')
}

/** POST /tasks/{id}/pause. A contagem congela na hora, no valor que estava na tela. */
export function usePauseTimer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (task: TimerTask) => pauseTimer(task.id),
    onMutate: async (task) => {
      await queryClient.cancelQueries({ queryKey: timerQueryKey })
      const snapshot = takeSnapshot(queryClient, task.id)
      const current = queryClient.getQueryState<TimerResponse>(taskTimerQueryKey(task.id))
      if (current?.data?.state === 'RUNNING') {
        const view = projectTimer(current.data, (Date.now() - current.dataUpdatedAt) / 1000)
        queryClient.setQueryData<TimerResponse>(taskTimerQueryKey(task.id), {
          ...current.data,
          state: 'PAUSED',
          totalSeconds: view.totalSeconds,
          remainingSeconds: view.remainingSeconds ?? undefined,
          activeSession: undefined,
        })
      }
      if (snapshot.running?.id === task.id) {
        queryClient.setQueryData<TimerTask | null>(runningTaskQueryKey, null)
      }
      return snapshot
    },
    onError: (_error, task, snapshot) => {
      if (snapshot) restoreSnapshot(queryClient, task.id, snapshot)
    },
    onSuccess: (timer, task) => queryClient.setQueryData(taskTimerQueryKey(task.id), timer),
    onSettled: () => refreshAfterAction(queryClient),
  })
}

/**
 * POST /tasks/{id}/finish: fecha a sessão e CONCLUI a tarefa. Confirmado pela API, mostra a frase de
 * motivação com o tempo investido e, se a meta chegou a 100%, a comemoração (mesmo módulo da F3).
 */
export function useFinishTimer() {
  const queryClient = useQueryClient()
  const completionFeedback = useTaskCompletionFeedback()
  return useMutation({
    mutationFn: (task: TimerTask) => finishTimer(task.id),
    onMutate: (task) => ({ goalProgressBefore: cachedGoalProgress(queryClient, task.goalId) }),
    onSuccess: (timer, task, context) => {
      queryClient.setQueryData(taskTimerQueryKey(task.id), timer)
      void completionFeedback(task, context.goalProgressBefore, timer.totalSeconds)
    },
    onSettled: () => refreshAfterAction(queryClient, { withGoals: true }),
  })
}
