import type { ErrorResponse } from '@/api/types'

/**
 * Fábrica de ErrorResponse (formato padrão de erro da API). Cada teste muda só o que importa para
 * ele: buildErrorResponse({ status: 409, message: '...' }).
 */
export function buildErrorResponse(overrides: Partial<ErrorResponse> = {}): ErrorResponse {
  return {
    timestamp: '2026-11-27T12:00:00Z',
    status: 400,
    error: 'Bad Request',
    message: 'Dados inválidos.',
    path: '/tasks',
    ...overrides,
  }
}
