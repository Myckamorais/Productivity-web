/** Tipos dos relatórios, espelhando o ReportResponse do backend (pacote dashboard.dto). */

export const REPORT_PERIODS = ['WEEK', 'MONTH', 'YEAR'] as const
export type ReportPeriod = (typeof REPORT_PERIODS)[number]

export const REPORT_PERIOD_LABELS: Record<ReportPeriod, string> = {
  WEEK: 'Semana',
  MONTH: 'Mês',
  YEAR: 'Ano',
}

/** Totais do período. */
export interface ReportSummary {
  tasksCompleted: number
  focusSeconds: number
  /** Dias com alguma tarefa concluída ou algum tempo de foco. */
  activeDays: number
  /** Dias do período que já começaram (até hoje). Num período passado, todos; num futuro, 0. */
  elapsedDays: number
  /** Foco total ÷ dias já decorridos (dias futuros não puxam a média para baixo). */
  averageFocusSecondsPerDay: number
}

/** Um dia do período (vem um item por dia, inclusive os futuros, zerados). */
export interface DailyStat {
  date: string
  tasksCompleted: number
  focusSeconds: number
}

/** Uma categoria com atividade no período. A lista já vem ordenada pela API (mais tarefas primeiro). */
export interface CategoryStat {
  categoryId: number
  name: string
  /** "#RRGGBB" escolhida pelo usuário. */
  color: string
  tasksCompleted: number
  focusSeconds: number
}

/** GET /reports?period=&date=. from/to = primeiro e último dia do período, no fuso do usuário. */
export interface Report {
  period: ReportPeriod
  from: string
  to: string
  timeZone: string
  summary: ReportSummary
  daily: DailyStat[]
  categories: CategoryStat[]
}
