import { useSyncExternalStore } from 'react'

import { sessionStore, type SessionSnapshot } from '@/api/session'

/**
 * Sessão atual, sempre atualizada: quando o login acontece, o token vence ou um 401 encerra a sessão,
 * todo componente que usa este hook é redesenhado. useSyncExternalStore é o jeito oficial do React de
 * "assinar" um store que vive fora dele (aqui, o sessionStore usado também pelo Axios).
 */
export function useSession(): SessionSnapshot {
  return useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot)
}
