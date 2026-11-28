import { apiClient } from '@/api/client'

import type { Category, CategoryRequest } from './types'

/** Chamadas HTTP de /categories (lista simples, sem paginação; a API devolve em ordem de nome). */

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<Category[]>('/categories')
  return data
}

export async function createCategory(request: CategoryRequest): Promise<Category> {
  const { data } = await apiClient.post<Category>('/categories', request)
  return data
}

export async function updateCategory(id: number, request: CategoryRequest): Promise<Category> {
  const { data } = await apiClient.put<Category>(`/categories/${id}`, request)
  return data
}

export async function deleteCategory(id: number): Promise<void> {
  await apiClient.delete(`/categories/${id}`)
}
