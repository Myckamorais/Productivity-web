import { CalendarCheck, CircleCheck, Gauge, Timer } from 'lucide-react'

import { KpiCard } from '@/components/ui/KpiCard'
import { formatDuration } from '@/lib/format'

import type { ReportSummary } from '../types'

/** Em indicador, "0min" lê melhor do que "0s" (mesmo padrão do Início). */
function durationValue(seconds: number): string {
  return seconds === 0 ? '0min' : formatDuration(seconds)
}

const days = (count: number) => (count === 1 ? '1 dia' : `${count} dias`)

/**
 * Resumo do período em quatro indicadores (mesmo KpiCard do Início). Todos os números vêm prontos do
 * summary da API, inclusive a média, que só considera os dias já decorridos.
 */
export function ReportSummaryCards({ summary }: { summary: ReportSummary }) {
  const notStarted = summary.elapsedDays === 0
  return (
    <section aria-label="Resumo do período">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <li>
          <KpiCard
            icon={CircleCheck}
            tone="indigo"
            label="Tarefas concluídas"
            value={String(summary.tasksCompleted)}
          />
        </li>
        <li>
          <KpiCard
            icon={Timer}
            tone="amber"
            label="Tempo de foco"
            value={durationValue(summary.focusSeconds)}
          />
        </li>
        <li>
          <KpiCard
            icon={CalendarCheck}
            tone="green"
            label="Dias ativos"
            value={String(summary.activeDays)}
          >
            <p className="tabular-nums">
              {notStarted
                ? 'O período ainda não começou.'
                : `de ${days(summary.elapsedDays)} até agora`}
            </p>
          </KpiCard>
        </li>
        <li>
          <KpiCard
            icon={Gauge}
            tone="red"
            label="Média de foco por dia"
            value={durationValue(summary.averageFocusSecondsPerDay)}
          >
            {!notStarted && (
              <p>
                Conta só os dias que já passaram, para os futuros não puxarem a média para baixo.
              </p>
            )}
          </KpiCard>
        </li>
      </ul>
    </section>
  )
}
