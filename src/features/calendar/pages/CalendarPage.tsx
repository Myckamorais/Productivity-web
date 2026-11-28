import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { getErrorMessage } from '@/api/errors'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCategories } from '@/features/categories/hooks/useCategories'
import { useDashboardToday } from '@/features/dashboard/hooks/useDashboardToday'
import { useGoals } from '@/features/goals/hooks/useGoals'
import { TaskFormModal } from '@/features/tasks/components/TaskFormModal'
import type { Task } from '@/features/tasks/types'
import { cn } from '@/lib/cn'
import { addMonths, firstDayOfMonth, isYearMonth, monthOf, parseLocalDate } from '@/lib/localDate'

import { DayPanel } from '../components/DayPanel'
import { MonthGrid } from '../components/MonthGrid'
import { useCalendarMonth } from '../hooks/useCalendarMonth'
import { gridDays } from '../monthGrid'

const monthTitle = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * Calendário: visão mensal com as tarefas planejadas para cada dia (GET /calendar).
 *
 * O mês fica na URL (?mes=2026-12): "voltar" do navegador volta ao mês anterior e o link pode ser salvo.
 * Sem ?mes, abre no mês de HOJE, e "hoje" vem do /dashboard/today (o mesmo cache do Início), calculado
 * pela API no fuso do usuário: o calendário nunca discorda do Início sobre que dia é.
 */
export function CalendarPage() {
  const [params, setParams] = useSearchParams()
  const rawMonth = params.get('mes')
  const urlMonth = isYearMonth(rawMonth) ? rawMonth : undefined
  const todayQuery = useDashboardToday()
  const today = todayQuery.data?.date
  const month = urlMonth ?? (today ? monthOf(today) : undefined)

  if (month === undefined) {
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
    return <CalendarSkeleton />
  }

  return (
    <CalendarView
      month={month}
      today={today}
      onMonthChange={(next) => setParams({ mes: next })}
      onToday={() => setParams({})}
    />
  )
}

interface CalendarViewProps {
  month: string
  today?: string
  onMonthChange: (month: string) => void
  onToday: () => void
}

function CalendarView({ month, today, onMonthChange, onToday }: CalendarViewProps) {
  const titleId = useId()
  const calendarQuery = useCalendarMonth(month)
  const categoriesQuery = useCategories()
  const goalsQuery = useGoals()
  const [editing, setEditing] = useState<Task | null>(null)

  /*
   * Dia selecionado. Guardado junto com o mês em que foi escolhido: ao trocar de mês, a seleção antiga
   * deixa de valer e vale o padrão (hoje, se for o mês de hoje; senão, o dia 1). É estado "derivado"
   * sem useEffect para sincronizar, o jeito recomendado pelo React.
   */
  const [selection, setSelection] = useState<{ month: string; day: string } | null>(null)
  const defaultDay = today && monthOf(today) === month ? today : firstDayOfMonth(month)
  const selectedDay = selection?.month === month ? selection.day : defaultDay
  const selectDay = (day: string) => setSelection({ month, day })

  const days = useMemo(() => gridDays(month), [month])
  const tasksByDay = useMemo(
    () => new Map((calendarQuery.data?.days ?? []).map((day) => [day.date, day.tasks])),
    [calendarQuery.data],
  )
  const categoriesById = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((category) => [category.id, category])),
    [categoriesQuery.data],
  )
  const goalsById = useMemo(
    () => new Map((goalsQuery.data ?? []).map((goal) => [goal.id, goal])),
    [goalsQuery.data],
  )

  const isCurrentView = today !== undefined && selectedDay === today
  const isSwitching = calendarQuery.isPlaceholderData

  const content = () => {
    if (calendarQuery.isPending || categoriesQuery.isPending || goalsQuery.isPending) {
      return <CalendarBodySkeleton />
    }
    if (calendarQuery.isError || categoriesQuery.isError || goalsQuery.isError) {
      return (
        <Card>
          <ErrorState
            message={getErrorMessage(
              calendarQuery.error ?? categoriesQuery.error ?? goalsQuery.error,
            )}
            isRetrying={calendarQuery.isFetching || categoriesQuery.isFetching}
            onRetry={() => {
              if (calendarQuery.isError) void calendarQuery.refetch()
              if (categoriesQuery.isError) void categoriesQuery.refetch()
              if (goalsQuery.isError) void goalsQuery.refetch()
            }}
          />
        </Card>
      )
    }
    return (
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card
          aria-busy={isSwitching || undefined}
          className={cn(
            'overflow-hidden p-0 transition-opacity duration-200 sm:p-0 lg:col-span-2',
            isSwitching && 'opacity-60',
          )}
        >
          <MonthGrid
            month={month}
            days={days}
            tasksByDay={tasksByDay}
            categoriesById={categoriesById}
            selectedDay={selectedDay}
            today={today}
            onSelectDay={selectDay}
            onOpenTask={setEditing}
            labelledBy={titleId}
          />
        </Card>
        <DayPanel
          day={selectedDay}
          showYear={today !== undefined && today.slice(0, 4) !== selectedDay.slice(0, 4)}
          tasks={tasksByDay.get(selectedDay) ?? []}
          categories={categoriesQuery.data}
          categoriesById={categoriesById}
          goalsById={goalsById}
          onOpenTask={setEditing}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1">
        <IconButton
          label="Mês anterior"
          icon={<ChevronLeft className="size-5" />}
          onClick={() => onMonthChange(addMonths(month, -1))}
        />
        <h2
          id={titleId}
          aria-live="polite"
          className="min-w-0 flex-1 text-center text-lg font-semibold text-fg first-letter:uppercase sm:min-w-52 sm:flex-none"
        >
          {monthTitle.format(parseLocalDate(firstDayOfMonth(month)))}
        </h2>
        <IconButton
          label="Próximo mês"
          icon={<ChevronRight className="size-5" />}
          onClick={() => onMonthChange(addMonths(month, 1))}
        />
        {today !== undefined && !isCurrentView && (
          <Button
            variant="secondary"
            className="ml-1 shrink-0"
            onClick={() => {
              setSelection({ month: monthOf(today), day: today })
              onToday()
            }}
          >
            Hoje
          </Button>
        )}
      </div>
      {content()}
      {editing && <TaskFormModal task={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function CalendarBodySkeleton() {
  return (
    <LoadingState label="Carregando o calendário…">
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-96 w-full rounded-xl lg:col-span-2" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </LoadingState>
  )
}

function CalendarSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="mx-auto h-11 w-64" />
      <CalendarBodySkeleton />
    </div>
  )
}
