import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'

import { dashboardQueryKey } from '@/features/dashboard/queryKeys'

import { createGoal, deleteGoal, fetchGoals, updateGoal } from '../api'
import type { GoalRequest } from '../types'

/** Chave do cache das metas (a F3 usa a mesma lista para mostrar a meta de cada tarefa). */
export const goalsQueryKey = ['goals'] as const

/** Lista de metas (GET /goals). O progresso de cada uma vem pronto da API. */
export function useGoals() {
  return useQuery({ queryKey: goalsQueryKey, queryFn: fetchGoals })
}

/**
 * Escritas: chamam a API e, dando certo, mandam recarregar a lista (mesmo padrão das categorias) e o
 * Início, que mostra as metas em andamento.
 */
function invalidateGoals(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: goalsQueryKey }),
    queryClient.invalidateQueries({ queryKey: dashboardQueryKey }),
  ])
}

export function useCreateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: GoalRequest) => createGoal(request),
    onSuccess: () => invalidateGoals(queryClient),
  })
}

export function useUpdateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: GoalRequest }) => updateGoal(id, request),
    onSuccess: () => invalidateGoals(queryClient),
  })
}

export function useDeleteGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteGoal(id),
    onSuccess: () => invalidateGoals(queryClient),
  })
}
