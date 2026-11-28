import { Plus, Target } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { FilterChips, type FilterChipOption } from '@/components/ui/FilterChips'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useMotivation } from '@/features/motivation/useMotivation'

import { GoalCard } from '../components/GoalCard'
import { GoalFormModal } from '../components/GoalFormModal'
import { useDeleteGoal, useGoals, useUpdateGoal } from '../hooks/useGoals'
import { GOAL_STATUS_LABELS, GOAL_STATUSES, type Goal, type GoalStatus } from '../types'

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; goal: Goal }
type StatusFilter = 'ALL' | GoalStatus

/** Rótulos dos chips no plural ("Concluídas"), já que filtram uma lista. */
const FILTER_LABELS: Record<StatusFilter, string> = {
  ALL: 'Todas',
  IN_PROGRESS: GOAL_STATUS_LABELS.IN_PROGRESS,
  COMPLETED: 'Concluídas',
  CANCELLED: 'Canceladas',
}

/**
 * Tela de metas: cartões com progresso, filtro por status, criar, editar (prazo, status), concluir
 * direto do cartão e excluir com confirmação.
 */
export function GoalsPage() {
  const toast = useToast()
  const { celebrateGoal } = useMotivation()
  const goalsQuery = useGoals()
  const deleteMutation = useDeleteGoal()
  const completeMutation = useUpdateGoal()
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [toDelete, setToDelete] = useState<Goal | null>(null)
  const [filter, setFilter] = useState<StatusFilter>('ALL')

  const openCreate = () => setForm({ mode: 'create' })

  const confirmDelete = () => {
    if (!toDelete) return
    deleteMutation.mutate(toDelete.id, {
      onSuccess: () => toast.success(`Meta “${toDelete.title}” excluída.`),
      onError: (error) => toast.error(getErrorMessage(error)),
      onSettled: () => setToDelete(null),
    })
  }

  // "Concluir meta" no cartão: o PUT exige a meta inteira, então reenvia os dados atuais com o novo
  // status. A comemoração só aparece depois de a API confirmar (regra da seção 5.2).
  const completeGoal = (goal: Goal) => {
    completeMutation.mutate(
      {
        id: goal.id,
        request: {
          title: goal.title,
          description: goal.description,
          deadline: goal.deadline,
          status: 'COMPLETED',
        },
      },
      {
        onSuccess: (saved) => celebrateGoal(saved.title),
        onError: (error) => toast.error(getErrorMessage(error)),
      },
    )
  }
  const completingId = completeMutation.isPending ? completeMutation.variables.id : undefined

  // Ao excluir, as tarefas continuam existindo: a confirmação diz isso com o número delas.
  const tasksNote = !toDelete
    ? ''
    : toDelete.totalTasks === 0
      ? 'Nenhuma tarefa será apagada.'
      : toDelete.totalTasks === 1
        ? 'A tarefa ligada a ela continua existindo, só fica sem meta.'
        : `As ${toDelete.totalTasks} tarefas ligadas a ela continuam existindo, só ficam sem meta.`

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Agrupe tarefas em metas e acompanhe o progresso de cada uma.
        </p>
        <Button
          onClick={openCreate}
          icon={<Plus className="size-4" aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          Nova meta
        </Button>
      </div>

      <GoalsContent
        query={goalsQuery}
        filter={filter}
        onFilterChange={setFilter}
        onCreate={openCreate}
        onEdit={(goal) => setForm({ mode: 'edit', goal })}
        onDelete={setToDelete}
        onComplete={completeGoal}
        completingId={completingId}
      />

      {form.mode !== 'closed' && (
        <GoalFormModal
          goal={form.mode === 'edit' ? form.goal : undefined}
          onClose={() => setForm({ mode: 'closed' })}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Excluir a meta “${toDelete?.title ?? ''}”?`}
        description={`Essa ação não pode ser desfeita. ${tasksNote}`}
        confirmLabel="Excluir"
        isConfirming={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

interface GoalsContentProps {
  query: ReturnType<typeof useGoals>
  filter: StatusFilter
  onFilterChange: (filter: StatusFilter) => void
  onCreate: () => void
  onEdit: (goal: Goal) => void
  onDelete: (goal: Goal) => void
  onComplete: (goal: Goal) => void
  completingId: number | undefined
}

function GoalsContent({
  query,
  filter,
  onFilterChange,
  onCreate,
  onEdit,
  onDelete,
  onComplete,
  completingId,
}: GoalsContentProps) {
  if (query.isPending) {
    return (
      <LoadingState label="Carregando metas…">
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <li key={item}>
              <Card className="flex flex-col gap-3 sm:p-5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-24 rounded-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="mt-2 h-2 w-full rounded-full" />
              </Card>
            </li>
          ))}
        </ul>
      </LoadingState>
    )
  }

  if (query.isError) {
    return (
      <Card>
        <ErrorState
          message={getErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      </Card>
    )
  }

  const goals = query.data
  if (goals.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Target}
          title="Nenhuma meta ainda"
          description="Crie uma meta, como “Aprender Spring Boot”, e ligue tarefas a ela para ver o progresso."
          action={
            <Button onClick={onCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
              Criar meta
            </Button>
          }
        />
      </Card>
    )
  }

  // O filtro só esconde itens da lista que a API já mandou: nenhuma regra de negócio no front.
  const filterOptions: FilterChipOption<StatusFilter>[] = (['ALL', ...GOAL_STATUSES] as const).map(
    (value) => ({
      value,
      label: FILTER_LABELS[value],
      count: value === 'ALL' ? goals.length : goals.filter((goal) => goal.status === value).length,
    }),
  )
  const visible = filter === 'ALL' ? goals : goals.filter((goal) => goal.status === filter)

  return (
    <div className="flex flex-col gap-4">
      <FilterChips
        label="Filtrar metas por status"
        options={filterOptions}
        value={filter}
        onChange={onFilterChange}
      />
      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title={`Nenhuma meta em “${FILTER_LABELS[filter]}”`}
            description="Escolha outro filtro para ver as demais metas."
            action={
              <Button variant="secondary" onClick={() => onFilterChange('ALL')}>
                Ver todas
              </Button>
            }
          />
        </Card>
      ) : (
        <ul aria-label="Metas" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((goal) => (
            <li key={goal.id}>
              <GoalCard
                goal={goal}
                onEdit={onEdit}
                onDelete={onDelete}
                onComplete={onComplete}
                isCompleting={completingId === goal.id}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
