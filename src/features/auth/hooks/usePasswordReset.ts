import { useMutation } from '@tanstack/react-query'

import { forgotPassword, resetPassword } from '../api'
import type { ForgotPasswordRequest, ResetPasswordRequest } from '../types'

/**
 * Pedir o link de redefinição (POST /auth/forgot-password). O sucesso é sempre "pedido aceito" (202):
 * a tela mostra uma mensagem neutra, sem dizer se o e-mail tem conta.
 */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (request: ForgotPasswordRequest) => forgotPassword(request),
  })
}

/**
 * Trocar a senha com o código do link (POST /auth/reset-password). Não inicia sessão: a API não
 * devolve token aqui, então a tela leva ao login.
 */
export function useResetPassword() {
  return useMutation({
    mutationFn: (request: ResetPasswordRequest) => resetPassword(request),
  })
}
