import { CalendarCheck, Tags } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { getErrorMessage } from '@/api/errors'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCategories } from '@/features/categories/hooks/useCategories'
import { useGoals } from '@/features/goals/hooks/useGoals'
import { QuickAddTask } from '@/features/tasks/components/QuickAddTask'
import { TaskFormModal } from '@/features/tasks/components/TaskFormModal'
import { TaskItem } from '@/features/tasks/components/TaskItem'
import { useCompleteTask } from '@/features/tasks/hooks/useTasks'
import type { Task } from '@/features/tasks/types'
import { useTimer } from '@/features/timer/useTimer'
import { cn } from '@/lib/cn'

import { useTasksPlannedFor } from '../hooks/useDashboardToday'

const primaryLinkClass =
  'inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover'

/**
 * Pendentes primeiro, concluídas no fim (mantendo a ordem da API dentro de cada grupo). É só
 * apresentação: no Início o que importa é o que falta fazer; o que já foi feito desce para o fim.
 */
function pendingFirst(tasks: Task[]): Task[] {
  return [
    ...tasks.filter((task) => task.status !== 'COMPLETED'),
    ...tasks.filter((task) => task.status === 'COMPLETED'),
  ]
}

/**
 * Tarefas planejadas para hoje, com as ações rápidas do dia a dia (seção 5.1, "menos cliques"):
 * anotar uma tarefa já para hoje (título + Enter), concluir e cronometrar direto da lista, e editar.
 * Concluir usa o mesmo hook da tela de Tarefas: atualização otimista, frase de motivação e, se for a
 * última planejada do dia, o aviso de "dia completo".
 */
export function TodayTasksCard({ date, className }: { date: string; className?: string }) {
  const { openTimer } = useTimer()
  const categoriesQuery = useCategories()
  const goalsQuery = useGoals()
  const tasksQuery = useTasksPlannedFor(date)
  const completeMutation = useCompleteTask()
  const [editing, setEditing] = useState<Task | null>(null)

  const categoriesById = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((category) => [category.id, category])),
    [categoriesQuery.data],
  )
  const goalsById = useMemo(
    () => new Map((goalsQuery.data ?? []).map((goal) => [goal.id, goal])),
    [goalsQuery.data],
  )
  const tasks = useMemo(
    () => (tasksQuery.data ? pendingFirst(tasksQuery.data.content) : []),
    [tasksQuery.data],
  )

  const content = () => {
    if (categoriesQuery.isPending || goalsQuery.isPending || tasksQuery.isPending) {
      return <TodayTasksSkeleton />
    }
    if (categoriesQuery.isError || goalsQuery.isError || tasksQuery.isError) {
      return (
        <ErrorState
          message={getErrorMessage(categoriesQuery.error ?? goalsQuery.error ?? tasksQuery.error)}
          isRetrying={tasksQuery.isFetching || categoriesQuery.isFetching}
          onRetry={() => {
            if (categoriesQuery.isError) void categoriesQuery.refetch()
            if (goalsQuery.isError) void goalsQuery.refetch()
            if (tasksQuery.isError) void tasksQuery.refetch()
          }}
        />
      )
    }
    // Toda tarefa precisa de categoria: sem nenhuma, o primeiro passo é criar uma.
    if (categoriesQuery.data.length === 0) {
      return (
        <EmptyState
          icon={Tags}
          title="Crie uma categoria para começar"
          description="Toda tarefa pertence a uma categoria, como “Estudos” ou “Trabalho”. Depois é só planejar o dia aqui."
          className="py-6 sm:py-8"
          action={
            <Link to="/categorias" className={primaryLinkClass}>
              Ir para Categorias
            </Link>
          }
        />
      )
    }

    const completingId = completeMutation.isPending ? completeMutation.variables.id : undefined
    const hiddenCount = tasksQuery.data.totalElements - tasks.length

    return (
      <div className="flex flex-col gap-4">
        <QuickAddTask
          categories={categoriesQuery.data}
          plannedDate={date}
          label="Nova tarefa para hoje"
          bare
        />
        {tasks.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="Nenhuma tarefa planejada para hoje"
            description="Anote a primeira no campo acima (título + Enter). Ela já entra no dia de hoje."
            className="py-6 sm:py-8"
          />
        ) : (
          <ul aria-label="Tarefas de hoje" className="flex flex-col gap-2">
            {tasks.map((task) => (
              <li key={task.id}>
                <TaskItem
                  task={task}
                  category={categoriesById.get(task.categoryId)}
                  goal={task.goalId !== null ? goalsById.get(task.goalId) : undefined}
                  isCompleting={completingId === task.id}
                  onComplete={(item) => completeMutation.mutate(item)}
                  onEdit={setEditing}
                  onOpenTimer={openTimer}
                  headingLevel="h3"
                  showPlannedDate={false}
                />
              </li>
            ))}
          </ul>
        )}
        {hiddenCount > 0 && (
          <p className="text-sm text-muted">
            Mostrando {tasks.length} de {tasksQuery.data.totalElements} tarefas de hoje. A lista
            completa está em “Abrir em Tarefas”.
          </p>
        )}
      </div>
    )
  }

  return (
    <Card className={cn('flex flex-col gap-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-bold text-fg">Tarefas de hoje</h2>
        <Link
          to={`/tarefas?de=${date}&ate=${date}`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-solid hover:underline"
        >
          Abrir em Tarefas
        </Link>
      </div>
      {content()}
      {editing && <TaskFormModal task={editing} onClose={() => setEditing(null)} />}
    </Card>
  )
}

function TodayTasksSkeleton() {
  return (
    <LoadingState label="Carregando as tarefas de hoje…">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-11 w-full" />
        <ul className="flex flex-col gap-2">
          {[1, 2, 3].map((item) => (
            <li key={item} className="flex items-center gap-3 rounded-xl border border-line p-3">
              <Skeleton className="size-7 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </LoadingState>
  )
}
