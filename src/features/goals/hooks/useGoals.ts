import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createGoal, deleteGoal, fetchGoals, updateGoal } from '../api'
import type { GoalRequest } from '../types'

/** Chave do cache das metas (a F3 usa a mesma lista para mostrar a meta de cada tarefa). */
export const goalsQueryKey = ['goals'] as const

/** Lista de metas (GET /goals). O progresso de cada uma vem pronto da API. */
export function useGoals() {
  return useQuery({ queryKey: goalsQueryKey, queryFn: fetchGoals })
}

/** Escritas: chamam a API e, dando certo, mandam recarregar a lista (mesmo padrão das categorias). */

export function useCreateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: GoalRequest) => createGoal(request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsQueryKey }),
  })
}

export function useUpdateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: GoalRequest }) => updateGoal(id, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsQueryKey }),
  })
}

export function useDeleteGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteGoal(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsQueryKey }),
  })
}
