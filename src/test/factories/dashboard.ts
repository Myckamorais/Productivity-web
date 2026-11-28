import type { DashboardToday } from '@/features/dashboard/types'

/** "Hoje" fixo dos testes do Início (um sábado). */
export const TEST_TODAY = '2026-11-28'

/**
 * Fábrica do resumo de hoje (GET /dashboard/today): dia com 4 tarefas planejadas (3 concluídas),
 * 1h 30min de foco numa meta diária de 2h e nenhuma meta em andamento, a menos que o teste mude.
 * Para simular um campo que a API omite, passe o campo como undefined.
 */
export function buildDashboardToday(overrides: Partial<DashboardToday> = {}): DashboardToday {
  return {
    date: TEST_TODAY,
    timeZone: 'America/Sao_Paulo',
    tasksCompleted: 3,
    plannedTasks: 4,
    plannedTasksCompleted: 3,
    completionPercent: 75,
    focusSeconds: 5400,
    focusGoalMinutes: 120,
    focusPercent: 75,
    goalsInProgress: [],
    ...overrides,
  }
}
