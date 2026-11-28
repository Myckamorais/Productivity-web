import type { DashboardToday } from './types'

/**
 * A tarefa recém-concluída fechou o dia? Sim quando ela estava planejada para HOJE e, segundo os números
 * que a API devolveu DEPOIS da conclusão, todas as planejadas de hoje estão concluídas.
 *
 * Não é preciso saber como estava antes: a tarefa acabou de passar de "não concluída" para "concluída",
 * então antes dela o dia ainda tinha pendência. O front só lê as contagens da API (não conta nada).
 */
export function completesPlannedDay(today: DashboardToday, plannedDate: string): boolean {
  return (
    today.date === plannedDate &&
    today.plannedTasks > 0 &&
    today.plannedTasksCompleted === today.plannedTasks
  )
}
