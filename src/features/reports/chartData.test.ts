import { describe, expect, it } from 'vitest'

import { buildDailyStats, buildReport } from '@/test/factories/reports'

import {
  isEmptyReport,
  nextPeriodDate,
  periodHasNotEnded,
  periodTitle,
  previousPeriodDate,
  toChartPoints,
} from './chartData'

describe('dados do relatório', () => {
  describe('título do período', () => {
    it('deve mostrar a semana com os dois dias e o mês uma vez só', () => {
      expect(periodTitle({ period: 'WEEK', from: '2026-11-23', to: '2026-11-29' })).toBe(
        '23 – 29 de nov. de 2026',
      )
    })

    it('deve repetir o mês quando a semana atravessa dois meses', () => {
      expect(periodTitle({ period: 'WEEK', from: '2026-11-30', to: '2026-12-06' })).toBe(
        '30 de nov. – 6 de dez. de 2026',
      )
    })

    it('deve repetir o ano quando a semana atravessa a virada do ano', () => {
      expect(periodTitle({ period: 'WEEK', from: '2025-12-29', to: '2026-01-04' })).toBe(
        '29 de dez. de 2025 – 4 de jan. de 2026',
      )
    })

    it('deve mostrar o mês por extenso e o ano só com o número', () => {
      expect(periodTitle({ period: 'MONTH', from: '2026-11-01', to: '2026-11-30' })).toBe(
        'novembro de 2026',
      )
      expect(periodTitle({ period: 'YEAR', from: '2026-01-01', to: '2026-12-31' })).toBe('2026')
    })
  })

  describe('navegação', () => {
    it('deve pedir à API o dia anterior ao início e o dia seguinte ao fim', () => {
      const report = buildReport({ from: '2026-11-01', to: '2026-11-30' })
      expect(previousPeriodDate(report)).toBe('2026-10-31')
      expect(nextPeriodDate(report)).toBe('2026-12-01')
    })

    it('deve considerar o período em andamento quando nem todos os dias já começaram', () => {
      // Given: semana atual, 6 dos 7 dias decorridos (sábado)
      const current = buildReport({ summary: { elapsedDays: 6 } })
      // Given: semana passada, todos os dias decorridos
      const past = buildReport({ summary: { elapsedDays: 7 } })

      expect(periodHasNotEnded(current)).toBe(true)
      expect(periodHasNotEnded(past)).toBe(false)
    })
  })

  describe('pontos dos gráficos', () => {
    it('deve usar um ponto por dia com o dia da semana na semana', () => {
      const report = buildReport({
        period: 'WEEK',
        daily: buildDailyStats('2026-11-23', 7, { '2026-11-24': [2, 1800] }),
      })

      const points = toChartPoints(report)

      expect(points.map((point) => point.label)).toEqual([
        'seg',
        'ter',
        'qua',
        'qui',
        'sex',
        'sáb',
        'dom',
      ])
      expect(points[1]).toMatchObject({
        fullLabel: 'ter., 24 de nov.',
        tasksCompleted: 2,
        focusSeconds: 1800,
        focusMinutes: 30,
      })
    })

    it('deve usar o número do dia no mês', () => {
      const report = buildReport({
        period: 'MONTH',
        from: '2026-11-01',
        to: '2026-11-30',
        daily: buildDailyStats('2026-11-01', 30),
      })

      const points = toChartPoints(report)

      expect(points).toHaveLength(30)
      expect(points[0]?.label).toBe('1')
      expect(points[29]?.label).toBe('30')
    })

    it('deve somar os dias por mês no ano (12 pontos em vez de 365)', () => {
      // Given: atividade em dois dias de janeiro e um de dezembro
      const report = buildReport({
        period: 'YEAR',
        from: '2026-01-01',
        to: '2026-12-31',
        daily: buildDailyStats('2026-01-01', 365, {
          '2026-01-05': [1, 600],
          '2026-01-20': [2, 1200],
          '2026-12-31': [4, 3600],
        }),
      })

      // When
      const points = toChartPoints(report)

      // Then
      expect(points).toHaveLength(12)
      expect(points[0]).toMatchObject({
        key: '2026-01',
        label: 'jan',
        fullLabel: 'janeiro de 2026',
        tasksCompleted: 3,
        focusSeconds: 1800,
        focusMinutes: 30,
      })
      expect(points[11]).toMatchObject({ label: 'dez', tasksCompleted: 4, focusSeconds: 3600 })
      expect(points[5]).toMatchObject({ label: 'jun', tasksCompleted: 0, focusSeconds: 0 })
    })
  })

  it('deve considerar vazio só o período sem tarefas e sem foco', () => {
    expect(isEmptyReport(buildReport({ summary: { tasksCompleted: 0, focusSeconds: 0 } }))).toBe(
      true,
    )
    expect(isEmptyReport(buildReport({ summary: { tasksCompleted: 0, focusSeconds: 60 } }))).toBe(
      false,
    )
  })
})
