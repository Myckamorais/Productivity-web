/** Tipos de categorias, espelhando os DTOs do backend (pacote category). */

/** CategoryResponse. A cor vem sempre em maiúsculas (#RRGGBB): a API normaliza. */
export interface Category {
  id: number
  name: string
  color: string
  createdAt: string
}

/** Corpo do POST e do PUT de /categories. */
export interface CategoryRequest {
  name: string
  color: string
}
