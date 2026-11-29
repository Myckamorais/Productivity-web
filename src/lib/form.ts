import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

import { getErrorMessage, getFieldErrors } from '@/api/errors'

/**
 * Distribui o erro da API pelo formulário (React Hook Form):
 * - cada item de `fieldErrors` (400 de validação) vai para o campo de mesmo nome, com a mensagem da API;
 * - o que não for de um campo conhecido vira a mensagem geral do formulário (o retorno).
 *
 * `fields` lista os campos que o formulário tem, para não marcar erro num campo que não existe na tela
 * (a API valida o DTO inteiro; a tela pode não ter todos os campos).
 *
 * `aliases` cobre o caso em que o campo da tela tem outro nome que o do DTO (ex.: a meta diária é
 * digitada em "horas" e "minutos", mas a API reclama de `dailyFocusGoalMinutes`): `{ nomeNaApi: campoDaTela }`.
 *
 * @returns a mensagem geral a mostrar acima do botão, ou null se tudo foi parar nos campos.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  aliases: Readonly<Record<string, Path<T>>> = {},
): string | null {
  const fieldErrors = getFieldErrors(error)
  let firstField = true
  let unmatched = false

  for (const { field, message } of fieldErrors) {
    const target = aliases[field] ?? field
    const known = fields.find((name) => name === target)
    if (known) {
      // Foco no 1º campo com erro, para o usuário (e o leitor de tela) ir direto ao problema.
      setError(known, { type: 'server', message }, { shouldFocus: firstField })
      firstField = false
    } else {
      unmatched = true
    }
  }

  if (fieldErrors.length > 0 && !unmatched) return null
  return getErrorMessage(error)
}
