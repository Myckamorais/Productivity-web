import type { Goal } from '@/features/goals/types'

/** Tipos do Início, espelhando o DashboardTodayResponse do backend (pacote dashboard.dto). */

/**
 * Resumo de hoje (GET /dashboard/today), calculado pela API no fuso do usuário.
 * A API omite campos nulos (@JsonInclude NON_NULL), por isso os opcionais são "?" e não "| null".
 */
export interface DashboardToday {
  /** "Hoje" no fuso do usuário, "AAAA-MM-DD". É a referência de data do Início (nunca o relógio do navegador). */
  date: string
  timeZone: string
  /** Concluídas hoje: qualquer tarefa, planejada para hoje ou não. */
  tasksCompleted: number
  /** Tarefas com data planejada para hoje. */
  plannedTasks: number
  /** Quantas das planejadas para hoje estão concluídas (não importa quando). */
  plannedTasksCompleted: number
  /** Planejadas concluídas ÷ planejadas (0–100). Ausente = nada planejado para hoje → mostrar "—". */
  completionPercent?: number
  /** Tempo de foco de hoje, em segundos (só a parte das sessões que cai dentro de hoje). */
  focusSeconds: number
  /** Meta diária de foco, em minutos. Ausente = o usuário não definiu. */
  focusGoalMinutes?: number
  /** Foco de hoje ÷ meta diária. Pode passar de 100. Ausente sem meta definida. */
  focusPercent?: number
  /** Metas em andamento, com o progresso que a API calculou. */
  goalsInProgress: Goal[]
}
