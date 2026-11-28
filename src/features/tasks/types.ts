/** Tipos de tarefas, espelhando os DTOs do backend (pacote task). */

export const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export type TimerState = 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED'

/** Rótulos em português (seção 6 das orientações). */
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: 'Pendente',
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
}

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  HIGH: 'Alta',
  MEDIUM: 'Média',
  LOW: 'Baixa',
}

export const TIMER_STATE_LABELS: Record<TimerState, string> = {
  IDLE: 'Não iniciada',
  RUNNING: 'Rodando',
  PAUSED: 'Pausada',
  COMPLETED: 'Concluída',
}

/**
 * TaskResponse. A lista já traz o tempo investido (totalSeconds) e o estado do cronômetro (timerState):
 * nada de chamar /tasks/{id}/timer por linha. categoryId/goalId são ids, cruzados com as listas de
 * categorias e metas que já estão em cache para mostrar nome e cor.
 */
export interface Task {
  id: number
  title: string
  description: string | null
  categoryId: number
  goalId: number | null
  priority: TaskPriority
  status: TaskStatus
  /** Data planejada, "AAAA-MM-DD" (sem hora). */
  plannedDate: string | null
  completedAt: string | null
  createdAt: string
  totalSeconds: number
  timerState: TimerState
}

/**
 * Corpo do POST e do PUT de /tasks. No PUT, goalId e plannedDate nulos LIMPAM o valor (a API substitui
 * esses campos), por isso o formulário sempre manda a tarefa inteira.
 */
export interface TaskRequest {
  title: string
  description: string | null
  categoryId: number
  goalId: number | null
  priority: TaskPriority
  status?: TaskStatus
  plannedDate: string | null
}

/** Filtros do GET /tasks (todos opcionais). from/to filtram a data planejada. */
export interface TaskFilters {
  status?: TaskStatus
  categoryId?: number
  goalId?: number
  from?: string
  to?: string
}

/** Tamanho de página da lista (a API aceita de 1 a 100; 20 é o padrão dela). */
export const TASKS_PAGE_SIZE = 20
