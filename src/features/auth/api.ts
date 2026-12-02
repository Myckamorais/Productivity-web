import { apiClient } from '@/api/client'

import type {
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UserResponse,
} from './types'

/**
 * Chamadas HTTP da autenticação (o "client" da feature, parecido com um repository/Feign no Spring).
 * Só funções simples: quem guarda o token, mostra "carregando" e trata erro são os hooks e as telas.
 */

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', request)
  return data
}

export async function register(request: RegisterRequest): Promise<UserResponse> {
  const { data } = await apiClient.post<UserResponse>('/auth/register', request)
  return data
}

export async function fetchCurrentUser(): Promise<UserResponse> {
  const { data } = await apiClient.get<UserResponse>('/users/me')
  return data
}

/**
 * Pede o link de redefinição. A API responde 202 SEM corpo exista o e-mail ou não (não revela quem
 * tem conta), então não há nada a devolver: dar certo significa só "pedido aceito".
 */
export async function forgotPassword(request: ForgotPasswordRequest): Promise<void> {
  await apiClient.post('/auth/forgot-password', request)
}

/** Troca a senha com o código do link (204 sem corpo). Não devolve token: depois, é entrar de novo. */
export async function resetPassword(request: ResetPasswordRequest): Promise<void> {
  await apiClient.post('/auth/reset-password', request)
}
