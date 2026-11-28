import { http, HttpResponse } from 'msw'

import type { DashboardToday } from '@/features/dashboard/types'
import type { Task } from '@/features/tasks/types'

import { buildDashboardToday } from '../factories/dashboard'
import { buildErrorResponse } from '../factories/errorResponse'
import { apiUrl, server } from './server'

interface DashboardApiOptions {
  /**
   * "Banco" de tarefas do mockTasksApi. Com ele, as contagens de planejadas são recalculadas a cada
   * chamada a partir das tarefas (como o backend faz), e concluir uma tarefa muda o resumo de hoje.
   * Sem ele, o resumo é sempre o informado.
   */
  tasksDb?: { tasks: Task[] }
  /**
   * Faz a 1ª chamada falhar com esta mensagem (status 400, sem as novas tentativas automáticas que um
   * 5xx teria), para testar o estado de erro e o "Tentar de novo".
   */
  failFirstWith?: string
}

/**
 * GET /dashboard/today simulado. Guarda quantas vezes foi chamado, para o teste conferir que o Início
 * recarregou os números depois de uma ação.
 */
export function mockDashboardApi(
  overrides: Partial<DashboardToday> = {},
  { tasksDb, failFirstWith }: DashboardApiOptions = {},
) {
  const db = { today: buildDashboardToday(overrides), reads: 0 }

  server.use(
    http.get(apiUrl('/dashboard/today'), () => {
      db.reads++
      if (failFirstWith && db.reads === 1) {
        return HttpResponse.json(
          buildErrorResponse({ status: 400, path: '/dashboard/today', message: failFirstWith }),
          { status: 400 },
        )
      }
      if (!tasksDb) return HttpResponse.json(db.today)
      // Mesmas regras do backend: planejadas = data planejada hoje; concluídas entre elas.
      const planned = tasksDb.tasks.filter((task) => task.plannedDate === db.today.date)
      const done = planned.filter((task) => task.status === 'COMPLETED').length
      const body: DashboardToday = {
        ...db.today,
        plannedTasks: planned.length,
        plannedTasksCompleted: done,
        completionPercent:
          planned.length === 0 ? undefined : Math.round((done * 100) / planned.length),
      }
      return HttpResponse.json(body)
    }),
  )
  return db
}
