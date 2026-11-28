import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Tags } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCategories } from '@/features/categories/hooks/useCategories'
import { useGoals } from '@/features/goals/hooks/useGoals'
import { GOAL_STATUS_LABELS } from '@/features/goals/types'
import { applyServerErrors } from '@/lib/form'

import { cachedGoalProgress, useCreateTask, useUpdateTask } from '../hooks/useTasks'
import { useTaskCompletionFeedback } from '../hooks/useTaskCompletionFeedback'
import { taskSchema, type TaskFormInput, type TaskFormValues } from '../schemas'
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
} from '../types'

interface TaskFormModalProps {
  /** Tarefa a editar; sem ela, o formulário cria uma nova. */
  task?: Task
  /** Categoria já escolhida ao criar (ex.: a do filtro atual da lista). */
  defaultCategoryId?: number
  onClose: () => void
}

/**
 * Formulário completo de tarefa (criar ou editar). Precisa das listas de categorias e metas para os
 * campos de seleção: elas vêm do mesmo cache das telas de Categorias e Metas.
 */
export function TaskFormModal({ task, defaultCategoryId, onClose }: TaskFormModalProps) {
  const categoriesQuery = useCategories()
  const goalsQuery = useGoals()
  const title = task ? 'Editar tarefa' : 'Nova tarefa'

  // Enquanto as listas carregam (ou se falharem), o modal mostra o estado em vez do formulário.
  if (categoriesQuery.isPending || goalsQuery.isPending) {
    return (
      <Modal open onClose={onClose} title={title}>
        <LoadingState label="Carregando categorias e metas…">
          <div className="flex flex-col gap-4 pb-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </LoadingState>
      </Modal>
    )
  }

  if (categoriesQuery.isError || goalsQuery.isError) {
    return (
      <Modal open onClose={onClose} title={title}>
        <ErrorState
          message={getErrorMessage(categoriesQuery.error ?? goalsQuery.error)}
          onRetry={() => {
            void categoriesQuery.refetch()
            void goalsQuery.refetch()
          }}
        />
      </Modal>
    )
  }

  // Toda tarefa precisa de uma categoria: sem nenhuma, o caminho é criar uma primeiro.
  if (categoriesQuery.data.length === 0) {
    return (
      <Modal open onClose={onClose} title={title}>
        <EmptyState
          icon={Tags}
          title="Crie uma categoria primeiro"
          description="Toda tarefa pertence a uma categoria, como “Estudos” ou “Trabalho”."
          action={
            <Link
              to="/categorias"
              onClick={onClose}
              className="inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover"
            >
              Ir para Categorias
            </Link>
          }
        />
      </Modal>
    )
  }

  return (
    <TaskForm
      task={task}
      defaultCategoryId={defaultCategoryId}
      onClose={onClose}
      title={title}
      categories={categoriesQuery.data}
      goals={goalsQuery.data}
    />
  )
}

interface TaskFormProps extends TaskFormModalProps {
  title: string
  categories: NonNullable<ReturnType<typeof useCategories>['data']>
  goals: NonNullable<ReturnType<typeof useGoals>['data']>
}

function TaskForm({ task, defaultCategoryId, onClose, title, categories, goals }: TaskFormProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const completionFeedback = useTaskCompletionFeedback()
  const formId = useId()
  const createMutation = useCreateTask()
  const updateMutation = useUpdateTask()
  const [formError, setFormError] = useState<string | null>(null)
  const isEditing = task !== undefined
  const isSaving = createMutation.isPending || updateMutation.isPending

  // Uma só categoria? Já vem escolhida. Senão, a do filtro atual (se houver) ou nenhuma.
  const initialCategory =
    task?.categoryId ??
    defaultCategoryId ??
    (categories.length === 1 ? categories[0]?.id : undefined)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      categoryId: initialCategory !== undefined ? String(initialCategory) : '',
      goalId: task?.goalId != null ? String(task.goalId) : '',
      priority: task?.priority ?? 'MEDIUM',
      status: task?.status ?? 'PENDING',
      plannedDate: task?.plannedDate ?? '',
    },
  })

  // Metas oferecidas: as em andamento, mais a meta atual da tarefa (mesmo que já concluída).
  const goalOptions = goals.filter(
    (goal) => goal.status === 'IN_PROGRESS' || goal.id === task?.goalId,
  )

  const onError = (error: unknown) => {
    setFormError(
      applyServerErrors(error, setError, [
        'title',
        'description',
        'categoryId',
        'goalId',
        'priority',
        'status',
        'plannedDate',
      ]),
    )
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    if (!isEditing) {
      // Na criação o status não aparece: toda tarefa nova começa pendente (padrão da API).
      const { status: _status, ...request } = values
      createMutation.mutate(request, {
        onSuccess: () => {
          toast.success('Tarefa criada.')
          onClose()
        },
        onError,
      })
      return
    }
    const goalProgressBefore = cachedGoalProgress(queryClient, values.goalId)
    updateMutation.mutate(
      { id: task.id, request: values },
      {
        onSuccess: (saved) => {
          onClose()
          // Concluída pelo formulário: mesma frase (e possível comemoração) da conclusão rápida.
          if (task.status !== 'COMPLETED' && saved.status === 'COMPLETED') {
            void completionFeedback(saved, goalProgressBefore)
          } else {
            toast.success('Tarefa atualizada.')
          }
        },
        onError,
      },
    )
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      dismissible={!isSaving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} isLoading={isSaving} loadingText="Salvando…">
            {isEditing ? 'Salvar' : 'Criar tarefa'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Título"
          maxLength={150}
          autoComplete="off"
          placeholder="Ex.: Estudar Spring Security"
          error={errors.title?.message}
          {...register('title')}
        />
        <TextAreaField
          label="Descrição (opcional)"
          maxLength={1000}
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Categoria"
            error={errors.categoryId?.message}
            {...register('categoryId')}
          >
            <option value="">Escolha…</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Meta (opcional)"
            error={errors.goalId?.message}
            {...register('goalId')}
          >
            <option value="">Sem meta</option>
            {goalOptions.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.status === 'IN_PROGRESS'
                  ? goal.title
                  : `${goal.title} (${GOAL_STATUS_LABELS[goal.status].toLowerCase()})`}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Prioridade"
            error={errors.priority?.message}
            {...register('priority')}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Data planejada (opcional)"
            type="date"
            error={errors.plannedDate?.message}
            {...register('plannedDate')}
          />
          {isEditing && (
            <SelectField label="Status" error={errors.status?.message} {...register('status')}>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {TASK_STATUS_LABELS[status]}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        {formError && <Alert>{formError}</Alert>}
      </form>
    </Modal>
  )
}
