import { http, HttpResponse } from 'msw'

import type { Page } from '@/api/types'
import type { Task, TaskRequest } from '@/features/tasks/types'
import { RUNNING_LOOKUP_SIZE } from '@/features/timer/api'
import type { TimerResponse } from '@/features/timer/types'

import { buildErrorResponse } from '../factories/errorResponse'
import { apiUrl, server } from './server'

interface TasksApiOptions {
  /** Chamado depois de cada PATCH /complete ou /finish (ex.: para o teste mudar o progresso de uma meta). */
  onComplete?: (task: Task) => void
  /** Faz o PATCH /complete falhar com este status (para testar o "desfazer" da atualização otimista). */
  failCompleteWith?: number
  /** Cronômetro inicial de algumas tarefas (por id). As demais começam conforme o status da tarefa. */
  timers?: Record<number, TimerResponse>
}

/** Uma ação recebida em /tasks/{id}/start|pause|resume|finish, com o corpo (se veio). */
export interface TimerCall {
  action: 'start' | 'pause' | 'resume' | 'finish'
  taskId: number
  body: unknown
}

const SESSION_START = '2026-11-28T17:00:00Z'

/**
 * "API em memória" de tarefas para os testes: filtra (status, categoria, meta, datas), pagina e grava
 * de verdade num array, imitando o GET /tasks do backend (inclusive a ordem: data planejada, sem data
 * por último). Guarda as buscas e os corpos recebidos para o teste conferir o que a tela enviou.
 *
 * Também simula o cronômetro (start, pause, resume, finish e GET /timer) com as regras do backend que a
 * tela precisa enxergar: um só rodando por usuário (409), retomar com o tempo esgotado exige duração
 * (409) etc. O tempo NÃO anda sozinho aqui: o teste muda o cronômetro com db.setTimer(...) para simular,
 * por exemplo, o servidor dizendo que o bloco acabou.
 */
export function mockTasksApi(initial: Task[] = [], options: TasksApiOptions = {}) {
  const db = {
    tasks: [...initial],
    /** Parâmetros de cada GET /tasks da tela, na ordem em que chegaram. */
    searches: [] as URLSearchParams[],
    /** Quantas vezes o indicador global procurou a tarefa rodando (GET /tasks?status=IN_PROGRESS&size=100). */
    runningLookups: 0,
    requests: [] as TaskRequest[],
    completedIds: [] as number[],
    timers: new Map<number, TimerResponse>(
      Object.entries(options.timers ?? {}).map(([id, timer]) => [Number(id), timer]),
    ),
    timerCalls: [] as TimerCall[],
    /** Consultas a GET /tasks/{id}/timer, pelo id da tarefa. */
    timerReads: [] as number[],
    /** Troca o cronômetro de uma tarefa (e o status/tempo dela na lista, como o backend faria). */
    setTimer(taskId: number, timer: TimerResponse) {
      db.timers.set(taskId, timer)
      db.tasks = db.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: timer.taskStatus,
              timerState: timer.state,
              totalSeconds: timer.totalSeconds,
            }
          : task,
      )
    },
  }
  let nextId = 5000
  let nextSessionId = 9000

  const conflict = (message: string) =>
    HttpResponse.json(buildErrorResponse({ status: 409, error: 'Conflict', message }), {
      status: 409,
    })
  const notFound = () =>
    HttpResponse.json(buildErrorResponse({ status: 404, message: 'Tarefa não encontrada.' }), {
      status: 404,
    })
  const findTask = (id: unknown) => db.tasks.find((task) => task.id === Number(id))

  /** Cronômetro atual: o gravado ou um coerente com o status da tarefa (sem sessões). */
  const timerOf = (task: Task): TimerResponse =>
    db.timers.get(task.id) ?? {
      taskId: task.id,
      taskStatus: task.status,
      state:
        task.status === 'COMPLETED'
          ? 'COMPLETED'
          : task.status === 'IN_PROGRESS'
            ? 'PAUSED'
            : 'IDLE',
      totalSeconds: task.totalSeconds,
      sessions: [],
    }

  const otherRunning = (taskId: number) =>
    db.tasks.find((task) => task.id !== taskId && timerOf(task).state === 'RUNNING')
  const activeTimerConflict = (other: Task) =>
    conflict(`Já existe um cronômetro ativo na tarefa ${other.id}. Pause-o antes de iniciar outro.`)

  /** Abre uma sessão: com duração, bloco novo; sem duração, o restante informado (ou livre). */
  const run = (task: Task, durationMinutes: number | undefined, remaining: number | undefined) => {
    const current = timerOf(task)
    const id = nextSessionId++
    const plannedMinutes =
      durationMinutes ??
      (remaining === undefined ? undefined : current.sessions.at(-1)?.plannedMinutes)
    const timer: TimerResponse = {
      ...current,
      taskStatus: 'IN_PROGRESS',
      state: 'RUNNING',
      remainingSeconds: remaining,
      activeSession: {
        id,
        startedAt: SESSION_START,
        plannedMinutes,
        elapsedSeconds: 0,
        remainingSeconds: remaining,
      },
      sessions: [
        ...current.sessions,
        { id, startedAt: SESSION_START, plannedMinutes, durationSeconds: 0 },
      ],
    }
    db.setTimer(task.id, timer)
    return HttpResponse.json(timer)
  }

  /** Corpo opcional de start/resume: sem corpo = undefined. */
  const readDuration = async (request: Request): Promise<number | undefined> => {
    const text = await request.text()
    if (!text) return undefined
    return (JSON.parse(text) as { durationMinutes?: number }).durationMinutes
  }

  const recordCall = (action: TimerCall['action'], taskId: number, duration?: number) =>
    db.timerCalls.push({
      action,
      taskId,
      body: duration === undefined ? undefined : { durationMinutes: duration },
    })

  server.use(
    http.get(apiUrl('/tasks'), ({ request }) => {
      const params = new URL(request.url).searchParams
      // A busca do indicador global fica separada das buscas da tela (os testes da lista conferem estas).
      const isRunningLookup =
        params.get('status') === 'IN_PROGRESS' && params.get('size') === String(RUNNING_LOOKUP_SIZE)
      if (isRunningLookup) db.runningLookups++
      else db.searches.push(params)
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
      db.timers.delete(id)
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

    // ---- Cronômetro ----
    http.get(apiUrl('/tasks/:id/timer'), ({ params }) => {
      const task = findTask(params.id)
      if (!task) return notFound()
      db.timerReads.push(task.id)
      return HttpResponse.json(timerOf(task))
    }),
    http.post(apiUrl('/tasks/:id/start'), async ({ request, params }) => {
      const task = findTask(params.id)
      if (!task) return notFound()
      const duration = await readDuration(request)
      recordCall('start', task.id, duration)
      if (task.status === 'COMPLETED') return conflict('A tarefa já está concluída.')
      if (task.status === 'IN_PROGRESS') {
        return conflict('A tarefa já foi iniciada. Use resume para retomar o cronômetro.')
      }
      const other = otherRunning(task.id)
      if (other) return activeTimerConflict(other)
      return run(task, duration, duration === undefined ? undefined : duration * 60)
    }),
    http.post(apiUrl('/tasks/:id/resume'), async ({ request, params }) => {
      const task = findTask(params.id)
      if (!task) return notFound()
      const duration = await readDuration(request)
      recordCall('resume', task.id, duration)
      const current = timerOf(task)
      if (current.state !== 'PAUSED') return conflict('O cronômetro desta tarefa não está pausado.')
      const other = otherRunning(task.id)
      if (other) return activeTimerConflict(other)
      if (duration === undefined && current.remainingSeconds === 0) {
        return conflict(
          'O tempo escolhido acabou. Informe uma nova duração (durationMinutes) para retomar.',
        )
      }
      return run(task, duration, duration === undefined ? current.remainingSeconds : duration * 60)
    }),
    http.post(apiUrl('/tasks/:id/pause'), ({ params }) => {
      const task = findTask(params.id)
      if (!task) return notFound()
      recordCall('pause', task.id)
      const current = timerOf(task)
      if (current.state === 'IDLE') return conflict('A tarefa ainda não foi iniciada.')
      if (current.state === 'COMPLETED') return conflict('A tarefa já está concluída.')
      const paused: TimerResponse = { ...current, state: 'PAUSED', activeSession: undefined }
      db.setTimer(task.id, paused)
      return HttpResponse.json(paused)
    }),
    http.post(apiUrl('/tasks/:id/finish'), ({ params }) => {
      const task = findTask(params.id)
      if (!task) return notFound()
      recordCall('finish', task.id)
      const current = timerOf(task)
      if (current.state === 'IDLE') return conflict('A tarefa ainda não foi iniciada.')
      if (current.state === 'COMPLETED') return conflict('A tarefa já está concluída.')
      const finished: TimerResponse = {
        ...current,
        taskStatus: 'COMPLETED',
        state: 'COMPLETED',
        remainingSeconds: undefined,
        activeSession: undefined,
      }
      db.setTimer(task.id, finished)
      const saved = findTask(task.id)
      if (saved) options.onComplete?.(saved)
      return HttpResponse.json(finished)
    }),
  )
  return db
}
