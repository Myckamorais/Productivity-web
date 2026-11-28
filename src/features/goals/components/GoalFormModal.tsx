import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'

import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useMotivation } from '@/features/motivation/useMotivation'
import { applyServerErrors } from '@/lib/form'

import { useCreateGoal, useUpdateGoal } from '../hooks/useGoals'
import { goalSchema, type GoalFormInput, type GoalFormValues } from '../schemas'
import { GOAL_STATUS_LABELS, GOAL_STATUSES, type Goal } from '../types'

interface GoalFormModalProps {
  /** Meta a editar; sem ela, o formulário cria uma nova (que começa "Em andamento"). */
  goal?: Goal
  onClose: () => void
}

/** Criar ou editar meta. O status só aparece na edição: toda meta nova começa em andamento. */
export function GoalFormModal({ goal, onClose }: GoalFormModalProps) {
  const toast = useToast()
  const { celebrateGoal } = useMotivation()
  const formId = useId()
  const createMutation = useCreateGoal()
  const updateMutation = useUpdateGoal()
  const [formError, setFormError] = useState<string | null>(null)
  const isEditing = goal !== undefined
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<GoalFormInput, unknown, GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: goal?.title ?? '',
      description: goal?.description ?? '',
      deadline: goal?.deadline ?? '',
      status: goal?.status ?? 'IN_PROGRESS',
    },
  })

  const onError = (error: unknown) => {
    setFormError(applyServerErrors(error, setError, ['title', 'description', 'deadline', 'status']))
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    if (!isEditing) {
      createMutation.mutate(values, {
        onSuccess: () => {
          toast.success('Meta criada.')
          onClose()
        },
        onError,
      })
      return
    }
    updateMutation.mutate(
      { id: goal.id, request: values },
      {
        onSuccess: (saved) => {
          onClose()
          // Comemoração só quando o USUÁRIO acabou de marcar como Concluída e a API confirmou.
          if (goal.status !== 'COMPLETED' && saved.status === 'COMPLETED') {
            celebrateGoal(saved.title)
          } else {
            toast.success('Meta atualizada.')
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
      title={isEditing ? 'Editar meta' : 'Nova meta'}
      description="O progresso é calculado pelas tarefas ligadas à meta."
      dismissible={!isSaving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} isLoading={isSaving} loadingText="Salvando…">
            {isEditing ? 'Salvar' : 'Criar meta'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Título"
          maxLength={150}
          autoComplete="off"
          placeholder="Ex.: Aprender Spring Boot"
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
        <TextField
          label="Prazo (opcional)"
          type="date"
          hint="Deixe em branco para uma meta sem data."
          error={errors.deadline?.message}
          {...register('deadline')}
        />
        {isEditing && (
          <SelectField label="Status" error={errors.status?.message} {...register('status')}>
            {GOAL_STATUSES.map((status) => (
              <option key={status} value={status}>
                {GOAL_STATUS_LABELS[status]}
              </option>
            ))}
          </SelectField>
        )}
        {formError && <Alert>{formError}</Alert>}
      </form>
    </Modal>
  )
}
