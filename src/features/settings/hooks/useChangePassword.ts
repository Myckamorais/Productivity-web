import { useMutation } from '@tanstack/react-query'

import { sessionStore } from '@/api/session'

import { changePassword } from '../api'
import type { ChangePasswordRequest } from '../types'

/**
 * Alterar a senha estando logado (PUT /users/me/password).
 *
 * A API derruba na hora todos os tokens emitidos antes da troca e devolve um novo. Por isso o token é
 * substituído DENTRO da própria chamada (sessionStore.rotate), antes de qualquer outro código rodar:
 * se a troca ficasse para o onSuccess, alguma consulta disparada no meio do caminho (ex.: a recarga do
 * Início ou do cronômetro) sairia com o token antigo e levaria 401. E o rotate faz os 401 que chegarem
 * durante a troca esperarem por ela e repetirem com o token novo, em vez de derrubar a sessão.
 * A sessão continua: o usuário não precisa entrar de novo.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: (request: ChangePasswordRequest) =>
      sessionStore.rotate(async () => {
        const auth = await changePassword(request)
        sessionStore.start(auth.accessToken, auth.expiresInSeconds)
      }),
  })
}
