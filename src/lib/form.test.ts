import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { buildErrorResponse } from '@/test/factories/errorResponse'

import { applyServerErrors } from './form'

/** Um 400 de validação como o Axios o entrega, com os erros por campo da API. */
function validationError(fieldErrors: { field: string; message: string }[]) {
  const response = {
    status: 400,
    data: buildErrorResponse({ status: 400, fieldErrors }),
    headers: {},
    statusText: 'Bad Request',
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response)
}

type Fields = 'timeZone' | 'goalHours'

describe('applyServerErrors', () => {
  it('deve levar cada erro da API ao campo de mesmo nome', () => {
    const setError = vi.fn()

    const general = applyServerErrors(
      validationError([{ field: 'timeZone', message: 'Fuso inválido.' }]),
      setError,
      ['timeZone', 'goalHours'] as Fields[],
    )

    expect(general).toBeNull()
    expect(setError).toHaveBeenCalledWith(
      'timeZone',
      { type: 'server', message: 'Fuso inválido.' },
      { shouldFocus: true },
    )
  })

  it('deve levar o erro de um campo da API ao campo da tela quando o nome é diferente (alias)', () => {
    const setError = vi.fn()

    const general = applyServerErrors(
      validationError([{ field: 'dailyFocusGoalMinutes', message: 'Meta fora do limite.' }]),
      setError,
      ['timeZone', 'goalHours'] as Fields[],
      { dailyFocusGoalMinutes: 'goalHours' },
    )

    expect(general).toBeNull()
    expect(setError).toHaveBeenCalledWith(
      'goalHours',
      { type: 'server', message: 'Meta fora do limite.' },
      { shouldFocus: true },
    )
  })

  it('deve devolver a mensagem geral quando o campo não existe na tela', () => {
    const setError = vi.fn()

    const general = applyServerErrors(
      validationError([{ field: 'outroCampo', message: 'x' }]),
      setError,
      ['timeZone'] as Fields[],
    )

    expect(general).toBe('Dados inválidos.')
    expect(setError).not.toHaveBeenCalled()
  })
})
