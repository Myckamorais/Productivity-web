import { apiClient } from '@/api/client'

import type { Goal, GoalRequest } from './types'

/** Chamadas HTTP de /goals (lista simples; a API devolve as mais recentes primeiro). */

export async function fetchGoals(): Promise<Goal[]> {
  const { data } = await apiClient.get<Goal[]>('/goals')
  return data
}

export async function createGoal(request: GoalRequest): Promise<Goal> {
  const { data } = await apiClient.post<Goal>('/goals', request)
  return data
}

export async function updateGoal(id: number, request: GoalRequest): Promise<Goal> {
  const { data } = await apiClient.put<Goal>(`/goals/${id}`, request)
  return data
}

export async function deleteGoal(id: number): Promise<void> {
  await apiClient.delete(`/goals/${id}`)
}
