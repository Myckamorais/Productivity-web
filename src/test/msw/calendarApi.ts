import { http, HttpResponse } from 'msw'

import { MAX_CALENDAR_DAYS } from '@/features/calendar/api'
import type { CalendarRange } from '@/features/calendar/types'
import type { Task, TaskPriority } from '@/features/tasks/types'
import { addDays, daysInclusive } from '@/lib/localDate'

import { buildErrorResponse } from '../factories/errorResponse'
import { apiUrl, server } from './server'

const PRIORITY_ORDER: Record<TaskPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }

/** Um GET /calendar recebido. */
export interface CalendarRequest {
  from: string
  to: string
}

/**
 * GET /calendar simulado a partir do "banco" de tarefas do mockTasksApi, com as regras do backend: um
 * item por dia do intervalo (inclusive sem tarefas), tarefas pela data planejada, da maior para a menor
 * prioridade, sem as tarefas sem data; 400 com intervalo invertido ou acima de 92 dias. Como lê o mesmo
 * array, criar ou concluir uma tarefa pela tela já aparece no calendário na consulta seguinte.
 */
export function mockCalendarApi(
  tasksDb: { tasks: Task[] },
  { failFirstWith }: { failFirstWith?: string } = {},
) {
  const db = { requests: [] as CalendarRequest[] }
  server.use(
    http.get(apiUrl('/calendar'), ({ request }) => {
      const params = new URL(request.url).searchParams
      const from = params.get('from') ?? ''
      const to = params.get('to') ?? ''
      db.requests.push({ from, to })
      const length = daysInclusive(from, to)
      const badRequest = (message: string) =>
        HttpResponse.json(buildErrorResponse({ status: 400, path: '/calendar', message }), {
          status: 400,
        })
      // failFirstWith: a 1ª chamada falha (400, sem novas tentativas automáticas), para testar o erro.
      if (failFirstWith && db.requests.length === 1) return badRequest(failFirstWith)
      if (length < 1 || length > MAX_CALENDAR_DAYS) {
        return badRequest('O intervalo do calendário pode ter no máximo 92 dias.')
      }
      const body: CalendarRange = {
        from,
        to,
        days: Array.from({ length }, (_, index) => {
          const date = addDays(from, index)
          return {
            date,
            tasks: tasksDb.tasks
              .filter((task) => task.plannedDate === date)
              .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]),
          }
        }),
      }
      return HttpResponse.json(body)
    }),
  )
  return db
}
