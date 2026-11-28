import { apiClient } from '@/api/client'

import type { AuthResponse, LoginRequest, RegisterRequest, UserResponse } from './types'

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
