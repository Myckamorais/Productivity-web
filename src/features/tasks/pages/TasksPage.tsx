import { ListTodo, Plus, SearchX, Tags } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Pagination } from '@/components/ui/Pagination'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCategories } from '@/features/categories/hooks/useCategories'
import { useGoals } from '@/features/goals/hooks/useGoals'
import { useTimer } from '@/features/timer/useTimer'
import { cn } from '@/lib/cn'
import { formatDuration } from '@/lib/format'

import { QuickAddTask } from '../components/QuickAddTask'
import { TaskFiltersBar } from '../components/TaskFiltersBar'
import { TaskFormModal } from '../components/TaskFormModal'
import { TaskItem } from '../components/TaskItem'
import { useTaskSearchParams } from '../hooks/useTaskSearchParams'
import { useCompleteTask, useDeleteTask, useTasks } from '../hooks/useTasks'
import type { Task } from '../types'

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; task: Task }

/**
 * Tela de tarefas: criação rápida, filtros (guardados na URL), lista paginada em cartões com concluir,
 * editar e excluir. Nome/cor da categoria e nome da meta vêm das listas em cache (mesmas chaves das
 * telas de Categorias e Metas), cruzadas pelo id que cada tarefa traz.
 */
export function TasksPage() {
  const toast = useToast()
  const { openTimer } = useTimer()
  const categoriesQuery = useCategories()
  const goalsQuery = useGoals()
  const { filters, page, setFilters, setPage } = useTaskSearchParams()
  const completeMutation = useCompleteTask()
  const deleteMutation = useDeleteTask()
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [toDelete, setToDelete] = useState<Task | null>(null)

  // Datas em "AAAA-MM-DD" comparam certo como texto. Intervalo invertido nem vai para a API.
  const dateRangeError =
    filters.from && filters.to && filters.from > filters.to
      ? 'A data final precisa ser igual ou depois da inicial.'
      : undefined
  const tasksQuery = useTasks(filters, page, dateRangeError === undefined)

  // Se a página pedida não existe mais (ex.: excluiu o último item da última página), volta uma.
  const totalPages = tasksQuery.data?.totalPages
  useEffect(() => {
    if (totalPages !== undefined && page > 0 && page >= totalPages) {
      setPage(Math.max(totalPages - 1, 0))
    }
  }, [totalPages, page, setPage])

  const categoriesById = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((category) => [category.id, category])),
    [categoriesQuery.data],
  )
  const goalsById = useMemo(
    () => new Map((goalsQuery.data ?? []).map((goal) => [goal.id, goal])),
    [goalsQuery.data],
  )

  const confirmDelete = () => {
    if (!toDelete) return
    deleteMutation.mutate(toDelete.id, {
      onSuccess: () => toast.success(`Tarefa “${toDelete.title}” excluída.`),
      onError: (error) => toast.error(getErrorMessage(error)),
      onSettled: () => setToDelete(null),
    })
  }

  if (categoriesQuery.isPending || goalsQuery.isPending) return <TasksSkeleton />

  if (categoriesQuery.isError || goalsQuery.isError) {
    return (
      <Card>
        <ErrorState
          message={getErrorMessage(categoriesQuery.error ?? goalsQuery.error)}
          onRetry={() => {
            void categoriesQuery.refetch()
            void goalsQuery.refetch()
          }}
        />
      </Card>
    )
  }

  // Sem categoria não há como criar tarefa (é obrigatória): o estado vazio ensina o primeiro passo.
  if (categoriesQuery.data.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Tags}
          title="Crie uma categoria para começar"
          description="Toda tarefa pertence a uma categoria, como “Estudos” ou “Trabalho”. Depois é só anotar as tarefas aqui."
          action={
            <Link
              to="/categorias"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover"
            >
              Ir para Categorias
            </Link>
          }
        />
      </Card>
    )
  }

  const hasFilters = Object.values(filters).some((value) => value !== undefined)
  const completingId = completeMutation.isPending ? completeMutation.variables.id : undefined

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <QuickAddTask categories={categoriesQuery.data} />

      <TaskFiltersBar
        filters={filters}
        onChange={setFilters}
        categories={categoriesQuery.data}
        goals={goalsQuery.data}
        dateRangeError={dateRangeError}
      />

      {dateRangeError ? null : tasksQuery.isPending ? (
        <TaskListSkeleton />
      ) : tasksQuery.isError ? (
        <Card>
          <ErrorState
            message={getErrorMessage(tasksQuery.error)}
            onRetry={() => void tasksQuery.refetch()}
            isRetrying={tasksQuery.isFetching}
          />
        </Card>
      ) : tasksQuery.data.content.length === 0 ? (
        hasFilters ? (
          <Card>
            <EmptyState
              icon={SearchX}
              title="Nenhuma tarefa com esses filtros"
              description="Tente outra combinação ou limpe os filtros para ver todas."
              action={
                <Button variant="secondary" onClick={() => setFilters({})}>
                  Ver todas as tarefas
                </Button>
              }
            />
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon={ListTodo}
              title="Nenhuma tarefa ainda"
              description="Anote a primeira no campo acima (título + Enter) ou use o formulário completo."
              action={
                <Button
                  onClick={() => setForm({ mode: 'create' })}
                  icon={<Plus className="size-4" aria-hidden="true" />}
                >
                  Criar tarefa
                </Button>
              }
            />
          </Card>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <ul
            aria-label="Tarefas"
            // Enquanto a próxima página carrega, a atual fica levemente apagada (sem esqueleto piscando).
            aria-busy={tasksQuery.isPlaceholderData || undefined}
            className={cn(
              'flex flex-col gap-2 transition-opacity duration-150',
              tasksQuery.isPlaceholderData && 'opacity-60',
            )}
          >
            {tasksQuery.data.content.map((task) => (
              <li key={task.id}>
                <TaskItem
                  task={task}
                  category={categoriesById.get(task.categoryId)}
                  goal={task.goalId !== null ? goalsById.get(task.goalId) : undefined}
                  isCompleting={completingId === task.id}
                  onComplete={(item) => completeMutation.mutate(item)}
                  onEdit={(item) => setForm({ mode: 'edit', task: item })}
                  onDelete={setToDelete}
                  onOpenTimer={openTimer}
                />
              </li>
            ))}
          </ul>
          <Pagination
            page={tasksQuery.data.page}
            totalPages={tasksQuery.data.totalPages}
            totalElements={tasksQuery.data.totalElements}
            itemLabel={{ singular: 'tarefa', plural: 'tarefas' }}
            onChange={setPage}
            disabled={tasksQuery.isPlaceholderData}
          />
        </div>
      )}

      {form.mode !== 'closed' && (
        <TaskFormModal
          task={form.mode === 'edit' ? form.task : undefined}
          defaultCategoryId={filters.categoryId}
          onClose={() => setForm({ mode: 'closed' })}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Excluir a tarefa “${toDelete?.title ?? ''}”?`}
        description={
          toDelete && toDelete.totalSeconds > 0
            ? `Essa ação não pode ser desfeita. O tempo registrado nela (${formatDuration(toDelete.totalSeconds)}) também será apagado.`
            : 'Essa ação não pode ser desfeita.'
        }
        confirmLabel="Excluir"
        isConfirming={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

function TaskListSkeleton() {
  return (
    <LoadingState label="Carregando tarefas…">
      <ul className="flex flex-col gap-2">
        {[1, 2, 3, 4].map((item) => (
          <li key={item}>
            <Card className="flex items-center gap-3 p-3 sm:p-3">
              <Skeleton className="size-7 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </LoadingState>
  )
}

function TasksSkeleton() {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-11 w-full max-w-md rounded-full" />
      <TaskListSkeleton />
    </div>
  )
}
