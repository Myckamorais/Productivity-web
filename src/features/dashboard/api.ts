import { apiClient } from '@/api/client'
import type { Page } from '@/api/types'
import type { Task } from '@/features/tasks/types'

import type { DashboardToday } from './types'

/** Chamadas HTTP do Início. */

export async function fetchDashboardToday(): Promise<DashboardToday> {
  const { data } = await apiClient.get<DashboardToday>('/dashboard/today')
  return data
}

/**
 * Quantas tarefas de hoje buscar de uma vez (o máximo que a API aceita por página). Um dia com mais de
 * 100 tarefas planejadas é improvável; se acontecer, a tela avisa e leva para a lista completa.
 */
export const TODAY_TASKS_SIZE = 100

/**
 * Tarefas planejadas para o dia (GET /tasks com from = to = dia). O dia vem do /dashboard/today, que já
 * sabe o "hoje" no fuso do usuário: o front não calcula a data pelo relógio do navegador.
 */
export async function fetchTasksPlannedFor(date: string): Promise<Page<Task>> {
  const { data } = await apiClient.get<Page<Task>>('/tasks', {
    params: { from: date, to: date, page: 0, size: TODAY_TASKS_SIZE },
  })
  return data
}
