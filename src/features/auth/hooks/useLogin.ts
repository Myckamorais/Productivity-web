import { useMutation } from '@tanstack/react-query'

import { sessionStore } from '@/api/session'

import { login } from '../api'
import type { LoginRequest } from '../types'

/**
 * Entrar: chama POST /auth/login e, dando certo, guarda o token (a sessão começa).
 * useMutation é o "lado escrita" do TanStack Query: dá isPending (para o botão "Entrando…") e o erro,
 * sem precisarmos de vários useState na tela. Pense no hook como o service da feature.
 */
export function useLogin() {
  return useMutation({
    mutationFn: (request: LoginRequest) => login(request),
    onSuccess: ({ accessToken, expiresInSeconds }) => {
      sessionStore.start(accessToken, expiresInSeconds)
    },
  })
}
