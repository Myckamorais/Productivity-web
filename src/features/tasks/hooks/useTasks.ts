import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'

import type { Page } from '@/api/types'
import { useToast } from '@/components/toast/useToast'
import { getErrorMessage } from '@/api/errors'
import { calendarQueryKey } from '@/features/calendar/queryKeys'
import { dashboardQueryKey } from '@/features/dashboard/queryKeys'
import { goalsQueryKey } from '@/features/goals/hooks/useGoals'
import type { Goal } from '@/features/goals/types'
import { reportsQueryKey } from '@/features/reports/queryKeys'
import { timerQueryKey } from '@/features/timer/queryKeys'

import { completeTask, createTask, deleteTask, fetchTasks, updateTask } from '../api'
import type { Task, TaskFilters, TaskRequest } from '../types'
import { useTaskCompletionFeedback } from './useTaskCompletionFeedback'

/** Raiz das chaves de cache de tarefas: invalidar esta chave recarrega todas as páginas e filtros. */
export const tasksQueryKey = ['tasks'] as const

/**
 * Página de tarefas com filtros. Cada combinação de filtros + página é um item do cache.
 * keepPreviousData: ao trocar de página, a lista anterior continua na tela até a nova chegar (sem
 * "piscar" um esqueleto a cada clique em "Próxima").
 */
export function useTasks(filters: TaskFilters, page: number, enabled = true) {
  return useQuery({
    queryKey: [...tasksQueryKey, 'list', filters, page],
    queryFn: () => fetchTasks(filters, page),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/**
 * Criar, editar, concluir e excluir mexem nas contagens das metas, nos números de hoje (Início) e podem
 * mexer no cronômetro (concluir fecha a sessão rodando; excluir apaga a tarefa do indicador), além dos
 * relatórios (tarefas concluídas, foco) e do calendário (tarefas de cada dia): tudo isso é recarregado.
 * Só as telas abertas buscam de novo na hora; as outras ficam marcadas como velhas e recarregam ao abrir.
 */
function invalidateTasksAndGoals(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: tasksQueryKey }),
    queryClient.invalidateQueries({ queryKey: goalsQueryKey }),
    queryClient.invalidateQueries({ queryKey: timerQueryKey }),
    queryClient.invalidateQueries({ queryKey: dashboardQueryKey }),
    queryClient.invalidateQueries({ queryKey: reportsQueryKey }),
    queryClient.invalidateQueries({ queryKey: calendarQueryKey }),
  ])
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: TaskRequest) => createTask(request),
    onSuccess: () => invalidateTasksAndGoals(queryClient),
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: TaskRequest }) => updateTask(id, request),
    onSuccess: () => invalidateTasksAndGoals(queryClient),
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteTask(id),
    onSuccess: () => invalidateTasksAndGoals(queryClient),
  })
}

/** Progresso atual (no cache) da meta, para saber depois se a conclusão a levou a 100%. */
export function cachedGoalProgress(
  queryClient: QueryClient,
  goalId: number | null,
): number | undefined {
  if (goalId === null) return undefined
  return queryClient.getQueryData<Goal[]>(goalsQueryKey)?.find((goal) => goal.id === goalId)
    ?.progressPercent
}

/**
 * Concluir com atualização otimista (seção 5.1): a tarefa aparece concluída na hora, antes da resposta.
 * Se a API recusar, a lista volta ao que era e aparece o erro. A frase de motivação, porém, só vem
 * DEPOIS da confirmação da API (seção 5.2).
 */
export function useCompleteTask() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const completionFeedback = useTaskCompletionFeedback()

  return useMutation({
    mutationFn: (task: Task) => completeTask(task.id),
    onMutate: async (task) => {
      // Cancela buscas em andamento para elas não sobrescreverem a mudança otimista.
      await queryClient.cancelQueries({ queryKey: tasksQueryKey })
      const previous = queryClient.getQueriesData<Page<Task>>({ queryKey: tasksQueryKey })
      queryClient.setQueriesData<Page<Task>>({ queryKey: tasksQueryKey }, (page) =>
        page
          ? {
              ...page,
              content: page.content.map((item) =>
                item.id === task.id ? { ...item, status: 'COMPLETED' } : item,
              ),
            }
          : page,
      )
      return { previous, goalProgressBefore: cachedGoalProgress(queryClient, task.goalId) }
    },
    onError: (error, _task, context) => {
      // Desfaz: devolve cada página do cache ao estado de antes do clique.
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data))
      toast.error(getErrorMessage(error))
    },
    onSuccess: (saved, _task, context) => {
      void completionFeedback(saved, context.goalProgressBefore)
    },
    onSettled: () => invalidateTasksAndGoals(queryClient),
  })
}
