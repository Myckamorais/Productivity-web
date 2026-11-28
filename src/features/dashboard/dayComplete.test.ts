import { describe, expect, it } from 'vitest'

import { buildDashboardToday, TEST_TODAY } from '@/test/factories/dashboard'

import { completesPlannedDay } from './dayComplete'

describe('completesPlannedDay', () => {
  it('deve fechar o dia quando a tarefa era de hoje e todas as planejadas estão concluídas', () => {
    const today = buildDashboardToday({ plannedTasks: 3, plannedTasksCompleted: 3 })

    expect(completesPlannedDay(today, TEST_TODAY)).toBe(true)
  })

  it('não deve fechar o dia enquanto ainda há planejada pendente', () => {
    const today = buildDashboardToday({ plannedTasks: 3, plannedTasksCompleted: 2 })

    expect(completesPlannedDay(today, TEST_TODAY)).toBe(false)
  })

  it('não deve fechar o dia quando a tarefa concluída era de outro dia', () => {
    // O dia de hoje já estava completo: concluir uma tarefa de amanhã não é "a última de hoje"
    const today = buildDashboardToday({ plannedTasks: 2, plannedTasksCompleted: 2 })

    expect(completesPlannedDay(today, '2026-11-29')).toBe(false)
  })

  it('não deve fechar o dia quando nada foi planejado', () => {
    const today = buildDashboardToday({ plannedTasks: 0, plannedTasksCompleted: 0 })

    expect(completesPlannedDay(today, TEST_TODAY)).toBe(false)
  })
})
