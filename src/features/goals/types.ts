/** Tipos de metas, espelhando os DTOs do backend (pacote goal). */

/** Os status possíveis (enum GoalStatus do backend). O tipo é derivado da lista: fonte única. */
export const GOAL_STATUSES = ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const
export type GoalStatus = (typeof GOAL_STATUSES)[number]

/** Rótulos em português (seção 6 das orientações). */
export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
}

/** GoalResponse. totalTasks, completedTasks e progressPercent vêm CALCULADOS pela API. */
export interface Goal {
  id: number
  title: string
  description: string | null
  /** Prazo opcional, "AAAA-MM-DD". */
  deadline: string | null
  status: GoalStatus
  totalTasks: number
  completedTasks: number
  /** 0 a 100 (0 quando a meta ainda não tem tarefas). */
  progressPercent: number
  createdAt: string
}

/** Corpo do POST e do PUT de /goals. No PUT, prazo e descrição nulos são removidos da meta. */
export interface GoalRequest {
  title: string
  description: string | null
  deadline: string | null
  status: GoalStatus
}
