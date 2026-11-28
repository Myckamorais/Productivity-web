import { ChartColumn } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'

import { getErrorMessage } from '@/api/errors'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

import {
  isEmptyReport,
  nextPeriodDate,
  periodHasNotEnded,
  periodTitle,
  previousPeriodDate,
  toChartPoints,
} from '../chartData'
import { CategoryRanking } from '../components/CategoryRanking'
import { DailyChartCard } from '../components/DailyChartCard'
import { PeriodNavigator } from '../components/PeriodNavigator'
import { ReportSummaryCards } from '../components/ReportSummaryCards'
import { useReport } from '../hooks/useReport'
import { useReportSearchParams } from '../hooks/useReportSearchParams'
import type { Report } from '../types'

/**
 * Relatórios: desempenho da semana, do mês ou do ano, com navegação para períodos anteriores.
 * A tela não sabe que dia é hoje: pede o período atual sem data e, para navegar, manda à API uma data
 * dentro do período desejado (o dia antes do início = período anterior). Quem decide onde começa e termina
 * cada semana/mês, no fuso do usuário, é a API.
 */
export function ReportsPage() {
  const { period, date, setPeriod, setDate } = useReportSearchParams()
  const reportQuery = useReport(period, date)
  const report = reportQuery.data
  // Enquanto o novo período carrega, o anterior continua na tela, apagado (keepPreviousData).
  const isSwitching = reportQuery.isPlaceholderData

  // A navegação parte do período que está NA TELA: o que se vê é o que as setas movem.
  const isCurrentPeriod = report
    ? periodHasNotEnded(report) && report.summary.elapsedDays > 0
    : false
  const navigation = report
    ? {
        title: periodTitle(report),
        onPrevious: () => setDate(previousPeriodDate(report)),
        // Não há o que ver depois do período atual: "próximo" fica desabilitado.
        onNext: periodHasNotEnded(report) ? undefined : () => setDate(nextPeriodDate(report)),
        // Atalho de volta ao período atual, só quando se está fora dele.
        onCurrent: date !== undefined && !isCurrentPeriod ? () => setDate(undefined) : undefined,
      }
    : {}

  return (
    <div className="flex flex-col gap-6">
      <PeriodNavigator period={period} onPeriodChange={setPeriod} {...navigation} />
      {reportQuery.isPending ? (
        <ReportSkeleton />
      ) : reportQuery.isError ? (
        <Card>
          <ErrorState
            message={getErrorMessage(reportQuery.error)}
            onRetry={() => void reportQuery.refetch()}
            isRetrying={reportQuery.isFetching}
          />
        </Card>
      ) : (
        <div
          aria-busy={isSwitching || undefined}
          className={cn(
            'flex flex-col gap-6 transition-opacity duration-200',
            isSwitching && 'opacity-60',
          )}
        >
          <ReportContent report={reportQuery.data} />
        </div>
      )}
    </div>
  )
}

function ReportContent({ report }: { report: Report }) {
  const points = useMemo(() => toChartPoints(report), [report])
  const pointLabel = report.period === 'YEAR' ? 'Mês' : 'Dia'
  const perText = report.period === 'YEAR' ? 'por mês' : 'por dia'

  return (
    <>
      <ReportSummaryCards summary={report.summary} />
      {isEmptyReport(report) ? (
        <Card>
          <EmptyState
            icon={ChartColumn}
            title={
              report.summary.elapsedDays === 0
                ? 'Este período ainda não começou'
                : 'Nada registrado neste período'
            }
            description="Conclua tarefas e use o cronômetro: o tempo de foco e as tarefas concluídas aparecem aqui em gráficos."
            action={
              <Link
                to="/tarefas"
                className="inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover"
              >
                Ir para Tarefas
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <DailyChartCard
              kind="focus"
              title={`Tempo de foco ${perText}`}
              points={points}
              pointLabel={pointLabel}
            />
            <DailyChartCard
              kind="tasks"
              title={`Tarefas concluídas ${perText}`}
              points={points}
              pointLabel={pointLabel}
            />
          </div>
          <CategoryRanking categories={report.categories} />
        </>
      )}
    </>
  )
}

function ReportSkeleton() {
  return (
    <LoadingState label="Carregando o relatório…">
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-32 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full rounded-xl" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    </LoadingState>
  )
}
