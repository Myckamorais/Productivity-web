import { http, HttpResponse } from 'msw'

import type { Page } from '@/api/types'
import type { Task, TaskRequest } from '@/features/tasks/types'

import { buildErrorResponse } from '../factories/errorResponse'
import { apiUrl, server } from './server'

interface TasksApiOptions {
  /** Chamado depois de cada PATCH /complete (ex.: para o teste mudar o progresso de uma meta). */
  onComplete?: (task: Task) => void
  /** Faz o PATCH /complete falhar com este status (para testar o "desfazer" da atualização otimista). */
  failCompleteWith?: number
}

/**
 * "API em memória" de tarefas para os testes: filtra (status, categoria, meta, datas), pagina e grava
 * de verdade num array, imitando o GET /tasks do backend (inclusive a ordem: data planejada, sem data
 * por último). Guarda as buscas e os corpos recebidos para o teste conferir o que a tela enviou.
 */
export function mockTasksApi(initial: Task[] = [], options: TasksApiOptions = {}) {
  const db = {
    tasks: [...initial],
    /** Parâmetros de cada GET /tasks, na ordem em que chegaram. */
    searches: [] as URLSearchParams[],
    requests: [] as TaskRequest[],
    completedIds: [] as number[],
  }
  let nextId = 5000

  server.use(
    http.get(apiUrl('/tasks'), ({ request }) => {
      const params = new URL(request.url).searchParams
      db.searches.push(params)
      const status = params.get('status')
      const categoryId = params.get('categoryId')
      const goalId = params.get('goalId')
      const from = params.get('from')
      const to = params.get('to')
      const page = Number(params.get('page') ?? 0)
      const size = Number(params.get('size') ?? 20)
      const filtered = db.tasks
        .filter((task) => !status || task.status === status)
        .filter((task) => !categoryId || task.categoryId === Number(categoryId))
        .filter((task) => !goalId || task.goalId === Number(goalId))
        .filter((task) => !from || (task.plannedDate !== null && task.plannedDate >= from))
        .filter((task) => !to || (task.plannedDate !== null && task.plannedDate <= to))
        .sort(
          (a, b) => (a.plannedDate ?? '9999').localeCompare(b.plannedDate ?? '9999') || a.id - b.id,
        )
      const body: Page<Task> = {
        content: filtered.slice(page * size, page * size + size),
        page,
        size,
        totalElements: filtered.length,
        totalPages: Math.ceil(filtered.length / size),
      }
      return HttpResponse.json(body)
    }),
    http.post(apiUrl('/tasks'), async ({ request }) => {
      const body = (await request.json()) as TaskRequest
      db.requests.push(body)
      const created: Task = {
        id: nextId++,
        title: body.title.trim(),
        description: body.description,
        categoryId: body.categoryId,
        goalId: body.goalId,
        priority: body.priority,
        status: body.status ?? 'PENDING',
        plannedDate: body.plannedDate,
        completedAt: null,
        createdAt: '2026-11-28T12:00:00Z',
        totalSeconds: 0,
        timerState: 'IDLE',
      }
      db.tasks.push(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.put(apiUrl('/tasks/:id'), async ({ request, params }) => {
      const id = Number(params.id)
      const body = (await request.json()) as TaskRequest
      db.requests.push(body)
      db.tasks = db.tasks.map((task) =>
        task.id === id ? { ...task, ...body, status: body.status ?? task.status } : task,
      )
      const saved = db.tasks.find((task) => task.id === id)
      if (saved?.status === 'COMPLETED') options.onComplete?.(saved)
      return HttpResponse.json(saved)
    }),
    http.patch(apiUrl('/tasks/:id/complete'), ({ params }) => {
      const id = Number(params.id)
      if (options.failCompleteWith) {
        return HttpResponse.json(
          buildErrorResponse({
            status: options.failCompleteWith,
            message: 'Tarefa não encontrada.',
          }),
          { status: options.failCompleteWith },
        )
      }
      db.completedIds.push(id)
      db.tasks = db.tasks.map((task) =>
        task.id === id
          ? {
              ...task,
              status: 'COMPLETED',
              completedAt: '2026-11-28T13:00:00Z',
              timerState: 'IDLE',
            }
          : task,
      )
      const saved = db.tasks.find((task) => task.id === id)
      if (saved) options.onComplete?.(saved)
      return HttpResponse.json(saved)
    }),
    http.delete(apiUrl('/tasks/:id'), ({ params }) => {
      db.tasks = db.tasks.filter((task) => task.id !== Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return db
}
