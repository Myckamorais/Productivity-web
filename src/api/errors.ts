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

/** Status HTTP da resposta de erro (undefined quando nem houve resposta). */
export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}

/** Espera usada no 429 quando o header Retry-After não vem (ou vem num formato inesperado). */
export const DEFAULT_RETRY_AFTER_SECONDS = 60

/**
 * Segundos a esperar depois de um 429 (tentativas demais no login/cadastro), lidos do header
 * Retry-After. A API manda em segundos e o libera no CORS (Access-Control-Expose-Headers); sem isso o
 * navegador esconderia o header do JavaScript.
 */
export function getRetryAfterSeconds(error: unknown): number {
  if (isAxiosError(error)) {
    const header: unknown = error.response?.headers['retry-after']
    const seconds = Number(header)
    if (header !== undefined && Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds)
  }
  return DEFAULT_RETRY_AFTER_SECONDS
}
