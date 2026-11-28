import type { Category } from '@/features/categories/types'
import type { Goal } from '@/features/goals/types'

let nextId = 100

/** Fábrica de categoria. Cada chamada gera um id novo, para listas sem ids repetidos. */
export function buildCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: nextId++,
    name: 'Estudos',
    color: '#6366F1',
    createdAt: '2026-11-27T12:00:00Z',
    ...overrides,
  }
}

/** Fábrica de meta: em andamento, sem prazo e sem tarefas, a menos que o teste diga outra coisa. */
export function buildGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: nextId++,
    title: 'Aprender Spring',
    description: null,
    deadline: null,
    status: 'IN_PROGRESS',
    totalTasks: 0,
    completedTasks: 0,
    progressPercent: 0,
    createdAt: '2026-11-27T12:00:00Z',
    ...overrides,
  }
}
