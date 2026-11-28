import { isAxiosError } from 'axios'

import type { ErrorResponse, FieldError } from './types'

/** Mensagens usadas quando a API não manda uma mensagem própria utilizável. */
export const GENERIC_ERROR_MESSAGE = 'Algo deu errado do nosso lado. Tente de novo em instantes.'
export const NETWORK_ERROR_MESSAGE =
  'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.'
export const TIMEOUT_ERROR_MESSAGE =
  'O servidor demorou demais para responder. Tente de novo em instantes.'

/**
 * Confere em tempo de execução se um objeto tem o formato do ErrorResponse. O TypeScript só existe na
 * compilação: o que chega pela rede pode ser qualquer coisa (ex.: página HTML de um proxy).
 */
export function isErrorResponse(value: unknown): value is ErrorResponse {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.status === 'number' && typeof candidate.message === 'string'
}

/** Extrai o ErrorResponse de um erro do Axios, se a API respondeu no formato padrão. */
export function getErrorResponse(error: unknown): ErrorResponse | undefined {
  if (isAxiosError(error) && isErrorResponse(error.response?.data)) {
    return error.response.data
  }
  return undefined
}

/**
 * Mensagem amigável para mostrar ao usuário (toast ou aviso), para qualquer erro.
 * - 4xx com corpo padrão → a `message` da API (já vem em português e pronta)
 * - 5xx → mensagem genérica (o texto técnico do servidor não serve para o usuário)
 * - sem resposta → problema de rede ou tempo esgotado
 */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return TIMEOUT_ERROR_MESSAGE
    if (!error.response) return NETWORK_ERROR_MESSAGE
    const body = getErrorResponse(error)
    if (error.response.status < 500 && body) return body.message
  }
  return GENERIC_ERROR_MESSAGE
}

/** Erros por campo (só em 400 de validação), para distribuir pelos campos do formulário. */
export function getFieldErrors(error: unknown): FieldError[] {
  return getErrorResponse(error)?.fieldErrors ?? []
}
