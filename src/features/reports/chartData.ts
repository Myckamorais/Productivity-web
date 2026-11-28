import { addDays, parseLocalDate } from '@/lib/localDate'

import type { Report } from './types'

/**
 * Preparação dos dados do relatório para a tela: títulos, rótulos dos eixos e o agrupamento por mês no
 * ano. É só APRESENTAÇÃO: nenhum número é recalculado (somar os dias de um mês é o próprio agrupamento
 * que as orientações pedem, porque 365 barras não cabem num gráfico). Totais, média e dias ativos vêm
 * prontos do summary da API.
 */

/** Um ponto dos gráficos: um dia (semana e mês) ou um mês (ano). */
export interface ChartPoint {
  key: string
  /** Rótulo curto do eixo: "seg", "28", "jan". */
  label: string
  /** Rótulo completo, para a dica (tooltip) e a tabela: "sáb., 28 de nov.", "janeiro de 2026". */
  fullLabel: string
  tasksCompleted: number
  focusSeconds: number
  /** O gráfico de foco usa minutos (o eixo fica legível); a dica mostra o tempo formatado. */
  focusMinutes: number
}

// Todas em UTC: as datas são dias do calendário (LocalDate), o fuso do navegador não pode mudar o dia.
const weekdayShort = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
const dayFull = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
const monthYear = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const dayMonth = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})
const dayMonthYear = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "seg." → "seg", "jan." → "jan" (no eixo o ponto só ocupa espaço). */
const withoutDot = (text: string) => text.replace(/\.$/, '')

/**
 * Título do período mostrado: "23 – 29 de nov. de 2026" (semana), "novembro de 2026" (mês) ou "2026".
 * Semana que atravessa mês ou ano repete o que muda: "29 de dez. de 2025 – 4 de jan. de 2026".
 */
export function periodTitle(report: Pick<Report, 'period' | 'from' | 'to'>): string {
  const from = parseLocalDate(report.from)
  const to = parseLocalDate(report.to)
  if (report.period === 'YEAR') return String(from.getUTCFullYear())
  if (report.period === 'MONTH') return monthYear.format(from)
  if (from.getUTCFullYear() !== to.getUTCFullYear()) {
    return `${dayMonthYear.format(from)} – ${dayMonthYear.format(to)}`
  }
  if (from.getUTCMonth() !== to.getUTCMonth()) {
    return `${dayMonth.format(from)} – ${dayMonthYear.format(to)}`
  }
  return `${from.getUTCDate()} – ${dayMonthYear.format(to)}`
}

/**
 * O período ainda não terminou (é o atual) ou nem começou? A API diz isso sem a tela olhar o relógio:
 * elapsedDays conta só os dias que já começaram, então é menor que o total de dias do período.
 * Serve para desabilitar "próximo período" (não há o que ver no futuro).
 */
export function periodHasNotEnded(report: Pick<Report, 'summary' | 'daily'>): boolean {
  return report.summary.elapsedDays < report.daily.length
}

/** Uma data dentro do período anterior (o dia antes do início): é o `date` que a API espera. */
export function previousPeriodDate(report: Pick<Report, 'from'>): string {
  return addDays(report.from, -1)
}

/** Uma data dentro do próximo período (o dia depois do fim). */
export function nextPeriodDate(report: Pick<Report, 'to'>): string {
  return addDays(report.to, 1)
}

/** Nada aconteceu no período: nenhuma tarefa concluída e nenhum minuto de foco. */
export function isEmptyReport(report: Pick<Report, 'summary'>): boolean {
  return report.summary.tasksCompleted === 0 && report.summary.focusSeconds === 0
}

/**
 * Pontos dos gráficos. Semana: um por dia, com o dia da semana no eixo. Mês: um por dia, com o número do
 * dia. Ano: os 365/366 dias somados por mês (12 pontos), como pedem as orientações.
 */
export function toChartPoints(report: Pick<Report, 'period' | 'daily'>): ChartPoint[] {
  if (report.period !== 'YEAR') {
    return report.daily.map((day) => {
      const date = parseLocalDate(day.date)
      return {
        key: day.date,
        label:
          report.period === 'WEEK'
            ? withoutDot(weekdayShort.format(date))
            : String(date.getUTCDate()),
        fullLabel: dayFull.format(date),
        tasksCompleted: day.tasksCompleted,
        focusSeconds: day.focusSeconds,
        focusMinutes: day.focusSeconds / 60,
      }
    })
  }

  // Map mantém a ordem de inserção: os meses saem na ordem em que os dias vieram (jan → dez).
  const months = new Map<string, ChartPoint>()
  for (const day of report.daily) {
    const key = day.date.slice(0, 7)
    const current = months.get(key)
    if (current) {
      current.tasksCompleted += day.tasksCompleted
      current.focusSeconds += day.focusSeconds
      current.focusMinutes = current.focusSeconds / 60
      continue
    }
    const date = parseLocalDate(day.date)
    months.set(key, {
      key,
      label: withoutDot(monthShort.format(date)),
      fullLabel: monthYear.format(date),
      tasksCompleted: day.tasksCompleted,
      focusSeconds: day.focusSeconds,
      focusMinutes: day.focusSeconds / 60,
    })
  }
  return [...months.values()]
}
