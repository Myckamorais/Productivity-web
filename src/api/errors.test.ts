import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { buildErrorResponse } from '@/test/factories/errorResponse'
import { apiUrl, server } from '@/test/msw/server'

import { apiClient } from './client'
import {
  GENERIC_ERROR_MESSAGE,
  getErrorMessage,
  getFieldErrors,
  NETWORK_ERROR_MESSAGE,
} from './errors'

/** Faz a chamada e devolve o erro lançado (falha o teste se a chamada der certo). */
async function captureError(path: string): Promise<unknown> {
  try {
    await apiClient.get(path)
  } catch (error) {
    return error
  }
  throw new Error('A chamada deveria ter falhado.')
}

describe('Tratamento do erro padrão da API', () => {
  it('deve usar a mensagem da API e os erros de campo num 400 de validação', async () => {
    // Given
    const body = buildErrorResponse({
      fieldErrors: [{ field: 'title', message: 'O título é obrigatório.' }],
    })
    server.use(http.get(apiUrl('/tasks'), () => HttpResponse.json(body, { status: 400 })))

    // When
    const error = await captureError('/tasks')

    // Then
    expect(getErrorMessage(error)).toBe('Dados inválidos.')
    expect(getFieldErrors(error)).toEqual([{ field: 'title', message: 'O título é obrigatório.' }])
  })

  it('deve usar a mensagem da API num 409 de conflito', async () => {
    const body = buildErrorResponse({
      status: 409,
      error: 'Conflict',
      message: 'Já existe uma categoria com esse nome.',
      path: '/categories',
    })
    server.use(http.get(apiUrl('/categories'), () => HttpResponse.json(body, { status: 409 })))

    const error = await captureError('/categories')

    expect(getErrorMessage(error)).toBe('Já existe uma categoria com esse nome.')
    expect(getFieldErrors(error)).toEqual([])
  })

  it('deve trocar a mensagem técnica de um 500 por uma mensagem genérica', async () => {
    const body = buildErrorResponse({
      status: 500,
      error: 'Internal Server Error',
      message: 'NullPointerException em TaskService',
    })
    server.use(http.get(apiUrl('/tasks'), () => HttpResponse.json(body, { status: 500 })))

    const error = await captureError('/tasks')

    expect(getErrorMessage(error)).toBe(GENERIC_ERROR_MESSAGE)
  })

  it('deve avisar sobre a conexão quando o servidor não responde', async () => {
    server.use(http.get(apiUrl('/tasks'), () => HttpResponse.error()))

    const error = await captureError('/tasks')

    expect(getErrorMessage(error)).toBe(NETWORK_ERROR_MESSAGE)
  })

  it('deve usar a mensagem genérica quando o corpo não está no formato padrão', async () => {
    server.use(
      http.get(
        apiUrl('/tasks'),
        () => new HttpResponse('<html>Bad Gateway</html>', { status: 400 }),
      ),
    )

    const error = await captureError('/tasks')

    expect(getErrorMessage(error)).toBe(GENERIC_ERROR_MESSAGE)
  })
})
