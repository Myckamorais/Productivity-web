import { apiClient } from '@/api/client'
import type { Page } from '@/api/types'
import type { Task } from '@/features/tasks/types'

import type { StartTimerRequest, TimerDuration, TimerResponse, TimerTask } from './types'

/** Chamadas HTTP do cronômetro (/tasks/{id}/start, pause, resume, finish e timer). */

/** Corpo de start/resume: com duração vira timer de foco; sem duração, a API decide (livre/continuar). */
function durationBody(durationMinutes?: TimerDuration): StartTimerRequest | undefined {
  return durationMinutes === undefined ? undefined : { durationMinutes }
}

export async function fetchTimer(taskId: number): Promise<TimerResponse> {
  const { data } = await apiClient.get<TimerResponse>(`/tasks/${taskId}/timer`)
  return data
}

export async function startTimer(
  taskId: number,
  durationMinutes?: TimerDuration,
): Promise<TimerResponse> {
  const { data } = await apiClient.post<TimerResponse>(
    `/tasks/${taskId}/start`,
    durationBody(durationMinutes),
  )
  return data
}

/** Sem duração continua o bloco de onde parou; com duração começa um bloco novo. */
export async function resumeTimer(
  taskId: number,
  durationMinutes?: TimerDuration,
): Promise<TimerResponse> {
  const { data } = await apiClient.post<TimerResponse>(
    `/tasks/${taskId}/resume`,
    durationBody(durationMinutes),
  )
  return data
}

export async function pauseTimer(taskId: number): Promise<TimerResponse> {
  const { data } = await apiClient.post<TimerResponse>(`/tasks/${taskId}/pause`)
  return data
}

/** Fecha a sessão (se houver) e CONCLUI a tarefa. */
export async function finishTimer(taskId: number): Promise<TimerResponse> {
  const { data } = await apiClient.post<TimerResponse>(`/tasks/${taskId}/finish`)
  return data
}

/**
 * Quantas tarefas "em andamento" olhar para achar a que está rodando (o máximo que a API aceita por
 * página). Só uma pode rodar por vez; as outras em andamento estão pausadas.
 */
export const RUNNING_LOOKUP_SIZE = 100

/**
 * A API não tem "qual tarefa está rodando agora": a orientação é achar pela lista. Toda tarefa com
 * cronômetro rodando está IN_PROGRESS, então basta uma página filtrada por esse status e procurar
 * timerState = RUNNING (que a lista já traz, sem chamar /timer por tarefa).
 */
export async function fetchRunningTask(): Promise<TimerTask | null> {
  const { data } = await apiClient.get<Page<Task>>('/tasks', {
    params: { status: 'IN_PROGRESS', page: 0, size: RUNNING_LOOKUP_SIZE },
  })
  const running = data.content.find((task) => task.timerState === 'RUNNING')
  return running
    ? {
        id: running.id,
        title: running.title,
        goalId: running.goalId,
        plannedDate: running.plannedDate,
      }
    : null
}
