import { useQuery } from '@tanstack/react-query'

import { fetchCurrentUser } from '../api'
import { useSession } from './useSession'

/** Chave do cache do usuário logado (outras features podem invalidá-la, ex.: Configurações na F7). */
export const currentUserQueryKey = ['users', 'me'] as const

/**
 * Usuário logado (GET /users/me), com cache do TanStack Query: várias telas podem usar este hook e a
 * API é chamada uma vez só. Sem sessão, nem tenta chamar (enabled: false).
 */
export function useCurrentUser() {
  const { session } = useSession()
  return useQuery({
    queryKey: currentUserQueryKey,
    queryFn: fetchCurrentUser,
    enabled: session !== null,
    // O nome/fuso quase nunca mudam durante o uso; 5 min evita chamadas repetidas ao trocar de tela.
    staleTime: 5 * 60_000,
  })
}
