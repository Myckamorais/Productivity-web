import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { fetchDashboardToday } from '@/features/dashboard/api'
import { completesPlannedDay } from '@/features/dashboard/dayComplete'
import { dashboardTodayQueryKey } from '@/features/dashboard/queryKeys'
import { fetchGoals } from '@/features/goals/api'
import { goalsQueryKey } from '@/features/goals/hooks/useGoals'
import { useMotivation } from '@/features/motivation/useMotivation'

import type { Task } from '../types'

/** O que o feedback precisa da tarefa concluída. A data planejada é opcional (o cronômetro pode não ter). */
type CompletedTask = Pick<Task, 'title' | 'goalId'> & Partial<Pick<Task, 'plannedDate'>>

/**
 * O que acontece depois que a API confirma uma tarefa concluída (seção 5.2):
 * 1. aviso de sucesso com uma frase de motivação (concluída pelo cronômetro, a frase traz o tempo
 *    investido: "Foram 45min de foco");
 * 2. se a tarefa tinha data planejada, busca o resumo de hoje e, se ela era a ÚLTIMA pendente do dia,
 *    mostra o aviso especial de "dia completo";
 * 3. se a tarefa é de uma meta, busca as metas de novo e, se o progresso calculado PELA API passou a
 *    100% (antes era menos), mostra a comemoração de meta batida.
 * O front não calcula progresso nenhum: só lê os números que a API devolveu.
 * Fica num hook só porque toda conclusão passa por aqui (lista, Início, formulário e cronômetro).
 */
export function useTaskCompletionFeedback() {
  const queryClient = useQueryClient()
  const { announceTaskCompleted, announceFocusFinished, announceDayComplete, celebrateGoal } =
    useMotivation()

  const checkDayComplete = useCallback(
    async (plannedDate: string) => {
      try {
        const today = await queryClient.fetchQuery({
          queryKey: dashboardTodayQueryKey,
          queryFn: fetchDashboardToday,
          staleTime: 0,
        })
        if (completesPlannedDay(today, plannedDate)) announceDayComplete()
      } catch {
        // Sem o resumo de hoje não dá para saber se o dia fechou; a tarefa já foi concluída e avisada.
      }
    },
    [queryClient, announceDayComplete],
  )

  const checkGoalReached = useCallback(
    async (goalId: number) => {
      try {
        const goals = await queryClient.fetchQuery({
          queryKey: goalsQueryKey,
          queryFn: fetchGoals,
          staleTime: 0,
        })
        const goal = goals.find((item) => item.id === goalId)
        if (goal && goal.progressPercent === 100) celebrateGoal(goal.title)
      } catch {
        // Sem a lista de metas não dá para saber se chegou a 100%; a tarefa já foi concluída e avisada.
      }
    },
    [queryClient, celebrateGoal],
  )

  return useCallback(
    async (
      task: CompletedTask,
      goalProgressBefore: number | undefined,
      /** Tempo investido, quando a conclusão veio do "Finalizar" do cronômetro. */
      focusSeconds?: number,
    ) => {
      if (focusSeconds === undefined) announceTaskCompleted(task.title)
      else announceFocusFinished(task.title, focusSeconds)

      // As duas consultas são independentes: correm ao mesmo tempo (Promise.all), sem uma esperar a outra.
      const checks: Promise<void>[] = []
      if (task.plannedDate) checks.push(checkDayComplete(task.plannedDate))
      // Só vale olhar a meta se ela existia no cache com menos de 100% (senão não há "chegou a 100%").
      if (task.goalId !== null && goalProgressBefore !== undefined && goalProgressBefore < 100) {
        checks.push(checkGoalReached(task.goalId))
      }
      await Promise.all(checks)
    },
    [announceTaskCompleted, announceFocusFinished, checkDayComplete, checkGoalReached],
  )
}
