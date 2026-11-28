import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { getErrorMessage, getErrorStatus } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { applyServerErrors } from '@/lib/form'

import { useCreateCategory, useUpdateCategory } from '../hooks/useCategories'
import { categorySchema, type CategoryFormInput, type CategoryFormValues } from '../schemas'
import type { Category } from '../types'
import { PRESET_COLORS } from '../colors'
import { ColorPicker } from './ColorPicker'

interface CategoryFormModalProps {
  /** Categoria a editar; sem ela, o formulário cria uma nova. */
  category?: Category
  onClose: () => void
}

/**
 * Criar ou editar categoria (nome + cor). Montado só enquanto está aberto, então cada abertura começa
 * com o formulário limpo (ou com os dados da categoria a editar).
 */
export function CategoryFormModal({ category, onClose }: CategoryFormModalProps) {
  const toast = useToast()
  const formId = useId()
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()
  const [formError, setFormError] = useState<string | null>(null)
  const isEditing = category !== undefined
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CategoryFormInput, unknown, CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      color: category?.color ?? PRESET_COLORS[0].value,
    },
  })

  const onError = (error: unknown) => {
    // 409 = já existe uma categoria com esse nome (sem diferenciar maiúsculas): o problema é do campo.
    if (getErrorStatus(error) === 409) {
      setError('name', { type: 'server', message: getErrorMessage(error) }, { shouldFocus: true })
      return
    }
    setFormError(applyServerErrors(error, setError, ['name', 'color']))
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    const done = (message: string) => () => {
      toast.success(message)
      onClose()
    }
    if (isEditing) {
      updateMutation.mutate(
        { id: category.id, request: values },
        { onSuccess: done('Categoria atualizada.'), onError },
      )
    } else {
      createMutation.mutate(values, { onSuccess: done('Categoria criada.'), onError })
    }
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={isEditing ? 'Editar categoria' : 'Nova categoria'}
      description="Use cores diferentes para reconhecer as tarefas de relance."
      dismissible={!isSaving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          {/* form={formId}: o botão fica no rodapé do modal, fora do <form>, mas envia o formulário. */}
          <Button type="submit" form={formId} isLoading={isSaving} loadingText="Salvando…">
            {isEditing ? 'Salvar' : 'Criar categoria'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label="Nome"
          maxLength={60}
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        {/* Controller: liga ao formulário um componente que não é um <input> simples. */}
        <Controller
          control={control}
          name="color"
          render={({ field, fieldState }) => (
            <ColorPicker
              label="Cor"
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        {formError && <Alert>{formError}</Alert>}
      </form>
    </Modal>
  )
}
