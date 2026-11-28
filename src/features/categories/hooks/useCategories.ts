import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { reportsQueryKey } from '@/features/reports/queryKeys'

import { createCategory, deleteCategory, fetchCategories, updateCategory } from '../api'
import type { CategoryRequest } from '../types'

/**
 * Chave do cache das categorias. A F3 (tarefas) usa a mesma lista para mostrar nome e cor de cada
 * tarefa, então ela fica em cache e é compartilhada entre as telas.
 */
export const categoriesQueryKey = ['categories'] as const

/** Lista de categorias (GET /categories), com cache, "carregando" e erro prontos (TanStack Query). */
export function useCategories() {
  return useQuery({ queryKey: categoriesQueryKey, queryFn: fetchCategories })
}

/**
 * As três escritas seguem o mesmo padrão: chamam a API e, dando certo, marcam a lista como
 * desatualizada (invalidateQueries), o que faz o TanStack Query buscá-la de novo. Assim a tela mostra
 * exatamente o que o servidor tem (ordem por nome, cor normalizada), sem duplicar regra no front.
 */

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: CategoryRequest) => createCategory(request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesQueryKey }),
  })
}

/**
 * Renomear ou recolorir também muda o ranking dos relatórios, que traz nome e cor prontos da API (o
 * calendário não precisa: ele cruza o categoryId com esta mesma lista).
 */
export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: CategoryRequest }) =>
      updateCategory(id, request),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: categoriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: reportsQueryKey }),
      ]),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteCategory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesQueryKey }),
  })
}
