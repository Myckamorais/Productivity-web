import type { CategoryStat, DailyStat, Report, ReportSummary } from '@/features/reports/types'
import { addDays } from '@/lib/localDate'

/**
 * Dias seguidos a partir de `from`, zerados, exceto os informados em `activity`
 * ({ '2026-11-24': [tarefas, segundos de foco] }). Imita o daily[] da API, que traz um item por dia.
 */
export function buildDailyStats(
  from: string,
  count: number,
  activity: Record<string, [number, number]> = {},
): DailyStat[] {
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(from, index)
    const [tasksCompleted, focusSeconds] = activity[date] ?? [0, 0]
    return { date, tasksCompleted, focusSeconds }
  })
}

/** Fábrica de categoria do ranking. */
export function buildCategoryStat(overrides: Partial<CategoryStat> = {}): CategoryStat {
  return {
    categoryId: 1,
    name: 'Estudos',
    color: '#6366F1',
    tasksCompleted: 3,
    focusSeconds: 5400,
    ...overrides,
  }
}

type ReportOverrides = Partial<Omit<Report, 'summary'>> & { summary?: Partial<ReportSummary> }

/**
 * Fábrica do relatório (GET /reports): por padrão a semana ATUAL de 23 a 29/11/2026, vista num sábado
 * (6 dos 7 dias decorridos), com 3 tarefas e 1h30 de foco em 2 dias e uma categoria. O summary aceita só
 * os campos que o teste quer mudar.
 */
export function buildReport({ summary, ...overrides }: ReportOverrides = {}): Report {
  return {
    period: 'WEEK',
    from: '2026-11-23',
    to: '2026-11-29',
    timeZone: 'America/Sao_Paulo',
    daily: buildDailyStats('2026-11-23', 7, {
      '2026-11-24': [1, 1800],
      '2026-11-26': [2, 3600],
    }),
    categories: [buildCategoryStat()],
    ...overrides,
    summary: {
      tasksCompleted: 3,
      focusSeconds: 5400,
      activeDays: 2,
      elapsedDays: 6,
      averageFocusSecondsPerDay: 900,
      ...summary,
    },
  }
}
