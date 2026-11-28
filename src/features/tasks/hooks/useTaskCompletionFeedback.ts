import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { fetchGoals } from '@/features/goals/api'
import { goalsQueryKey } from '@/features/goals/hooks/useGoals'
import { useMotivation } from '@/features/motivation/useMotivation'

import type { Task } from '../types'

/**
 * O que acontece depois que a API confirma uma tarefa concluída (seção 5.2):
 * 1. aviso de sucesso com uma frase de motivação (concluída pelo cronômetro, a frase traz o tempo
 *    investido: "Foram 45min de foco");
 * 2. se a tarefa é de uma meta, busca as metas de novo e, se o progresso calculado PELA API passou a
 *    100% (antes era menos), mostra a comemoração de meta batida.
 * O front não calcula progresso nenhum: só compara o número que a API devolveu antes e depois.
 */
export function useTaskCompletionFeedback() {
  const queryClient = useQueryClient()
  const { announceTaskCompleted, announceFocusFinished, celebrateGoal } = useMotivation()

  return useCallback(
    async (
      task: Pick<Task, 'title' | 'goalId'>,
      goalProgressBefore: number | undefined,
      /** Tempo investido, quando a conclusão veio do "Finalizar" do cronômetro. */
      focusSeconds?: number,
    ) => {
      if (focusSeconds === undefined) announceTaskCompleted(task.title)
      else announceFocusFinished(task.title, focusSeconds)
      if (task.goalId === null || goalProgressBefore === undefined || goalProgressBefore >= 100) {
        return
      }
      try {
        const goals = await queryClient.fetchQuery({
          queryKey: goalsQueryKey,
          queryFn: fetchGoals,
          staleTime: 0,
        })
        const goal = goals.find((item) => item.id === task.goalId)
        if (goal && goal.progressPercent === 100) celebrateGoal(goal.title)
      } catch {
        // Sem a lista de metas não dá para saber se chegou a 100%; a tarefa já foi concluída e avisada.
      }
    },
    [queryClient, announceTaskCompleted, announceFocusFinished, celebrateGoal],
  )
}
