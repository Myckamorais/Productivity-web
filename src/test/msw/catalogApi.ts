import { http, HttpResponse } from 'msw'

import type { Category, CategoryRequest } from '@/features/categories/types'
import type { Goal, GoalRequest } from '@/features/goals/types'

import { buildErrorResponse } from '../factories/errorResponse'
import { apiUrl, server } from './server'

/**
 * "API em memória" de categorias e metas para os testes: cria, lista, edita e exclui de verdade
 * (num array), imitando as regras do backend que a tela precisa enxergar (ordem, 409, cor em
 * maiúsculas). Assim um teste vê a lista atualizar depois de salvar, como no app de verdade.
 * Devolve o "banco" e as requisições recebidas, para o teste conferir o que foi enviado.
 */

export function mockCategoriesApi(initial: Category[] = [], { withTasks = [] as number[] } = {}) {
  const db = { categories: [...initial], requests: [] as CategoryRequest[] }
  let nextId = 1000
  const conflict = (message: string) =>
    HttpResponse.json(buildErrorResponse({ status: 409, error: 'Conflict', message }), {
      status: 409,
    })
  const nameTaken = (name: string, ignoreId?: number) =>
    db.categories.some(
      (category) =>
        category.id !== ignoreId && category.name.toLowerCase() === name.trim().toLowerCase(),
    )

  server.use(
    http.get(apiUrl('/categories'), () =>
      HttpResponse.json([...db.categories].sort((a, b) => a.name.localeCompare(b.name))),
    ),
    http.post(apiUrl('/categories'), async ({ request }) => {
      const body = (await request.json()) as CategoryRequest
      db.requests.push(body)
      if (nameTaken(body.name)) return conflict('Já existe uma categoria com esse nome.')
      const created: Category = {
        id: nextId++,
        name: body.name.trim(),
        color: body.color.toUpperCase(),
        createdAt: '2026-11-27T12:00:00Z',
      }
      db.categories.push(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.put(apiUrl('/categories/:id'), async ({ request, params }) => {
      const id = Number(params.id)
      const body = (await request.json()) as CategoryRequest
      db.requests.push(body)
      if (nameTaken(body.name, id)) return conflict('Já existe uma categoria com esse nome.')
      db.categories = db.categories.map((category) =>
        category.id === id
          ? { ...category, name: body.name.trim(), color: body.color.toUpperCase() }
          : category,
      )
      return HttpResponse.json(db.categories.find((category) => category.id === id))
    }),
    http.delete(apiUrl('/categories/:id'), ({ params }) => {
      const id = Number(params.id)
      if (withTasks.includes(id)) {
        return conflict(
          'Não é possível excluir a categoria: ela possui tarefas. Apague ou mude a categoria das tarefas antes.',
        )
      }
      db.categories = db.categories.filter((category) => category.id !== id)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return db
}

export function mockGoalsApi(initial: Goal[] = []) {
  const db = { goals: [...initial], requests: [] as GoalRequest[] }
  let nextId = 2000

  server.use(
    http.get(apiUrl('/goals'), () => HttpResponse.json(db.goals)),
    http.post(apiUrl('/goals'), async ({ request }) => {
      const body = (await request.json()) as GoalRequest
      db.requests.push(body)
      const created: Goal = {
        id: nextId++,
        title: body.title.trim(),
        description: body.description,
        deadline: body.deadline,
        status: body.status,
        totalTasks: 0,
        completedTasks: 0,
        progressPercent: 0,
        createdAt: '2026-11-27T12:00:00Z',
      }
      // A API lista as mais recentes primeiro.
      db.goals.unshift(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.put(apiUrl('/goals/:id'), async ({ request, params }) => {
      const id = Number(params.id)
      const body = (await request.json()) as GoalRequest
      db.requests.push(body)
      db.goals = db.goals.map((goal) => (goal.id === id ? { ...goal, ...body } : goal))
      return HttpResponse.json(db.goals.find((goal) => goal.id === id))
    }),
    http.delete(apiUrl('/goals/:id'), ({ params }) => {
      db.goals = db.goals.filter((goal) => goal.id !== Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return db
}
