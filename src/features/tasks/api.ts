import { apiClient } from '@/api/client'
import type { Page } from '@/api/types'

import { TASKS_PAGE_SIZE, type Task, type TaskFilters, type TaskRequest } from './types'

/** Chamadas HTTP de /tasks (a única lista paginada da API). */

export async function fetchTasks(filters: TaskFilters, page: number): Promise<Page<Task>> {
  const { data } = await apiClient.get<Page<Task>>('/tasks', {
    // O Axios ignora parâmetros undefined: só os filtros escolhidos vão na URL.
    params: { ...filters, page, size: TASKS_PAGE_SIZE },
  })
  return data
}

export async function createTask(request: TaskRequest): Promise<Task> {
  const { data } = await apiClient.post<Task>('/tasks', request)
  return data
}

export async function updateTask(id: number, request: TaskRequest): Promise<Task> {
  const { data } = await apiClient.put<Task>(`/tasks/${id}`, request)
  return data
}

/** Concluir sem cronometrar (se o cronômetro estiver rodando, a API fecha a sessão junto). */
export async function completeTask(id: number): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/tasks/${id}/complete`)
  return data
}

export async function deleteTask(id: number): Promise<void> {
  await apiClient.delete(`/tasks/${id}`)
}
