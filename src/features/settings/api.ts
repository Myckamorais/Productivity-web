import { apiClient } from '@/api/client'
import type { UserResponse } from '@/features/auth/types'

import type { TelegramLinkCode, TelegramLinkStatus, UserSettingsRequest } from './types'

/**
 * Chamadas HTTP de Configurações e Telegram (o "client" da feature, como um Feign no Spring).
 * Só funções simples: cache, "carregando" e avisos ficam nos hooks e nas telas.
 */

/** PUT /users/me/settings: devolve o usuário já atualizado (fuso e meta novos). */
export async function updateSettings(request: UserSettingsRequest): Promise<UserResponse> {
  const { data } = await apiClient.put<UserResponse>('/users/me/settings', request)
  return data
}

export async function fetchTelegramLink(): Promise<TelegramLinkStatus> {
  const { data } = await apiClient.get<TelegramLinkStatus>('/telegram/link')
  return data
}

/** Gera um código novo (o anterior, se havia, deixa de valer). */
export async function createTelegramLinkCode(): Promise<TelegramLinkCode> {
  const { data } = await apiClient.post<TelegramLinkCode>('/telegram/link-code')
  return data
}

/** 204 sem corpo; a API aceita mesmo sem vínculo (a operação é idempotente). */
export async function deleteTelegramLink(): Promise<void> {
  await apiClient.delete('/telegram/link')
}
