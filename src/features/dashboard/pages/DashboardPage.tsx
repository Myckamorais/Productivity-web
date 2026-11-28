import { getErrorMessage } from '@/api/errors'
import { Card } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { formatLongLocalDate } from '@/lib/format'

import { GoalsInProgressCard } from '../components/GoalsInProgressCard'
import { TodayIndicators } from '../components/TodayIndicators'
import { TodayTasksCard } from '../components/TodayTasksCard'
import { useDashboardToday } from '../hooks/useDashboardToday'

/**
 * Início (dashboard do dia): indicadores de hoje, tarefas de hoje com ações rápidas e metas em
 * andamento. Tudo parte do GET /dashboard/today: os números, as metas e a própria data de "hoje"
 * (no fuso do usuário), que é usada para buscar as tarefas do dia. Assim o Início nunca discorda da
 * API sobre que dia é, mesmo com o relógio ou o fuso do navegador diferentes.
 */
export function DashboardPage() {
  const todayQuery = useDashboardToday()
  const { data: user } = useCurrentUser()

  if (todayQuery.isPending) return <DashboardSkeleton />

  if (todayQuery.isError) {
    return (
      <Card>
        <ErrorState
          message={getErrorMessage(todayQuery.error)}
          onRetry={() => void todayQuery.refetch()}
          isRetrying={todayQuery.isFetching}
        />
      </Card>
    )
  }

  const today = todayQuery.data
  const firstName = user?.name.trim().split(/\s+/)[0]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-2xl font-light text-fg sm:text-3xl">
          {firstName ? `Olá, ${firstName}!` : 'Olá!'}
        </h2>
        <p className="text-muted first-letter:uppercase">{formatLongLocalDate(today.date)}</p>
      </header>

      <TodayIndicators today={today} />

      {/* No computador: tarefas ocupam 2/3 e metas 1/3; no celular e tablet, uma embaixo da outra. */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <TodayTasksCard date={today.date} className="lg:col-span-2" />
        <GoalsInProgressCard goals={today.goalsInProgress} />
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <LoadingState label="Carregando o resumo de hoje…">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-36 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 w-full rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    </LoadingState>
  )
}
