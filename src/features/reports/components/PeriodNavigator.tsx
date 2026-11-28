import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button, IconButton } from '@/components/ui/Button'
import { FilterChips } from '@/components/ui/FilterChips'

import { REPORT_PERIOD_LABELS, REPORT_PERIODS, type ReportPeriod } from '../types'

/** Textos de cada período, no gênero certo ("Semana anterior", mas "Mês anterior" e "Próximo mês"). */
const NAV_TEXT: Record<ReportPeriod, { previous: string; next: string; current: string }> = {
  WEEK: { previous: 'Semana anterior', next: 'Próxima semana', current: 'Esta semana' },
  MONTH: { previous: 'Mês anterior', next: 'Próximo mês', current: 'Este mês' },
  YEAR: { previous: 'Ano anterior', next: 'Próximo ano', current: 'Este ano' },
}

const PERIOD_OPTIONS = REPORT_PERIODS.map((period) => ({
  value: period,
  label: REPORT_PERIOD_LABELS[period],
}))

interface PeriodNavigatorProps {
  period: ReportPeriod
  /** "23 – 29 de nov. de 2026"; ausente enquanto o 1º relatório carrega. */
  title?: string
  onPeriodChange: (period: ReportPeriod) => void
  onPrevious?: () => void
  /** Ausente = não há próximo período para ver (o atual ainda não terminou). */
  onNext?: () => void
  /** Ausente = já está no período atual. */
  onCurrent?: () => void
}

/**
 * Seletor Semana · Mês · Ano em chips (como no template) e a navegação entre períodos: anterior,
 * próximo e o atalho de volta ao período atual. O título é uma região "aria-live": quem usa leitor de
 * tela ouve o novo período a cada clique, sem precisar procurar onde a tela mudou.
 */
export function PeriodNavigator({
  period,
  title,
  onPeriodChange,
  onPrevious,
  onNext,
  onCurrent,
}: PeriodNavigatorProps) {
  const text = NAV_TEXT[period]
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <FilterChips
        label="Período do relatório"
        options={PERIOD_OPTIONS}
        value={period}
        onChange={onPeriodChange}
      />
      <div className="flex items-center gap-1">
        <IconButton
          label={text.previous}
          icon={<ChevronLeft className="size-5" />}
          onClick={onPrevious}
          disabled={!onPrevious}
        />
        <h2
          aria-live="polite"
          className="min-w-0 flex-1 text-center text-lg font-semibold text-fg tabular-nums md:min-w-56"
        >
          {title ?? '…'}
        </h2>
        <IconButton
          label={text.next}
          icon={<ChevronRight className="size-5" />}
          onClick={onNext}
          disabled={!onNext}
          className="disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        />
        {onCurrent && (
          <Button variant="secondary" onClick={onCurrent} className="ml-1 shrink-0">
            {text.current}
          </Button>
        )}
      </div>
    </div>
  )
}
