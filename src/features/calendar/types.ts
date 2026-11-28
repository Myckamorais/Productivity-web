import type { Task } from '@/features/tasks/types'

/** Tipos do calendário, espelhando o CalendarResponse do backend (pacote dashboard.dto). */

/** Um dia com as tarefas planejadas para ele, já da maior para a menor prioridade. */
export interface CalendarDay {
  date: string
  /** Mesmo TaskResponse da lista (com tempo investido e estado do cronômetro). */
  tasks: Task[]
}

/** GET /calendar?from=&to=: um item por dia do intervalo, inclusive os dias sem tarefas. */
export interface CalendarRange {
  from: string
  to: string
  days: CalendarDay[]
}
