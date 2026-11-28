import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'

import { CategoryFormModal } from '../components/CategoryFormModal'
import { useCategories, useDeleteCategory } from '../hooks/useCategories'
import type { Category } from '../types'

/** Estado do formulário: fechado, criando ou editando uma categoria. */
type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; category: Category }

/**
 * Tela de categorias: lista em cartões (uma coluna no celular, duas no tablet, três no computador),
 * criar, editar e excluir com confirmação.
 */
export function CategoriesPage() {
  const toast = useToast()
  const categoriesQuery = useCategories()
  const deleteMutation = useDeleteCategory()
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [toDelete, setToDelete] = useState<Category | null>(null)

  const openCreate = () => setForm({ mode: 'create' })

  const confirmDelete = () => {
    if (!toDelete) return
    deleteMutation.mutate(toDelete.id, {
      onSuccess: () => toast.success(`Categoria “${toDelete.name}” excluída.`),
      // 409 = a categoria tem tarefas. A mensagem da API já explica o que fazer
      // ("Apague ou mude a categoria das tarefas antes.").
      onError: (error) => toast.error(getErrorMessage(error)),
      onSettled: () => setToDelete(null),
    })
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Organize suas tarefas por assunto. Cada categoria tem um nome e uma cor.
        </p>
        <Button
          onClick={openCreate}
          icon={<Plus className="size-4" aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          Nova categoria
        </Button>
      </div>

      <CategoriesContent
        query={categoriesQuery}
        onCreate={openCreate}
        onEdit={(category) => setForm({ mode: 'edit', category })}
        onDelete={setToDelete}
      />

      {form.mode !== 'closed' && (
        <CategoryFormModal
          category={form.mode === 'edit' ? form.category : undefined}
          onClose={() => setForm({ mode: 'closed' })}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Excluir a categoria “${toDelete?.name ?? ''}”?`}
        description="Essa ação não pode ser desfeita. Só dá para excluir categorias sem tarefas."
        confirmLabel="Excluir"
        isConfirming={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

interface CategoriesContentProps {
  query: ReturnType<typeof useCategories>
  onCreate: () => void
  onEdit: (category: Category) => void
  onDelete: (category: Category) => void
}

/** Os quatro estados da lista: carregando, erro, vazia e com itens. */
function CategoriesContent({ query, onCreate, onEdit, onDelete }: CategoriesContentProps) {
  if (query.isPending) {
    return (
      <LoadingState label="Carregando categorias…">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <li key={item}>
              <Card className="flex items-center gap-3 sm:p-4">
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="h-4 flex-1" />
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

  if (query.data.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Tags}
          title="Nenhuma categoria ainda"
          description="Crie a primeira, como “Estudos” ou “Trabalho”. Toda tarefa pertence a uma categoria."
          action={
            <Button onClick={onCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
              Criar categoria
            </Button>
          }
        />
      </Card>
    )
  }

  return (
    <ul aria-label="Categorias" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {query.data.map((category) => (
        <li key={category.id}>
          <Card className="flex items-center gap-3 py-2 pr-2 pl-4 sm:py-2 sm:pr-2 sm:pl-4">
            <span
              aria-hidden="true"
              className="size-8 shrink-0 rounded-full border border-line"
              style={{ backgroundColor: category.color }}
            />
            <span className="min-w-0 flex-1 truncate font-semibold text-fg" title={category.name}>
              {category.name}
            </span>
            <IconButton
              label={`Editar ${category.name}`}
              icon={<Pencil className="size-4" />}
              onClick={() => onEdit(category)}
            />
            <IconButton
              label={`Excluir ${category.name}`}
              icon={<Trash2 className="size-4" />}
              onClick={() => onDelete(category)}
              className="hover:text-danger"
            />
          </Card>
        </li>
      ))}
    </ul>
  )
}
