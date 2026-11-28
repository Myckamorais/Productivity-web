/**
 * Tipos compartilhados por todas as features (espelham o backend).
 * Os tipos específicos de cada recurso ficam no types.ts da própria feature.
 */

/** Um erro de validação de campo (vem em fieldErrors quando a API responde 400). */
export interface FieldError {
  field: string
  message: string
}

/**
 * Formato padrão de erro da API (toda resposta 4xx/5xx), equivalente ao ErrorResponse do backend.
 * `message` já vem em português, pronta para o usuário (exceto em 500).
 */
export interface ErrorResponse {
  timestamp: string
  status: number
  error: string
  message: string
  path: string
  fieldErrors?: FieldError[]
}

/** Página de resultados (só GET /tasks é paginado). `page` começa em 0. */
export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}
