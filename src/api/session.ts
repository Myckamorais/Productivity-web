import { storage } from '@/lib/storage'

/**
 * Sessão do usuário: o token JWT e quando ele expira (D2: guardado no localStorage, para continuar
 * logado ao recarregar a página).
 *
 * É um "store" simples, fora do React, porque é usado em dois mundos:
 * - pelo interceptor do Axios (que não é componente) para pôr o "Authorization: Bearer";
 * - pelas telas, via useSession() (useSyncExternalStore), para saber se há alguém logado.
 * Pense num bean singleton com listeners: quem se inscreve é avisado a cada mudança.
 */

export const SESSION_STORAGE_KEY = 'myck-session'

export interface Session {
  accessToken: string
  /** Instante (ms desde 1970) em que o token deixa de valer: agora + expiresInSeconds. */
  expiresAt: number
}

/** Por que a sessão acabou: "expired" mostra o aviso de sessão expirada na tela de login. */
export type SessionEndReason = 'expired' | 'logout'

export interface SessionSnapshot {
  session: Session | null
  endReason: SessionEndReason | null
}

type Listener = () => void

// setTimeout aceita no máximo ~24,8 dias; um token de 60 min fica muito abaixo disso.
const MAX_TIMEOUT_MS = 2_147_483_647

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.accessToken === 'string' && typeof candidate.expiresAt === 'number'
}

function readStoredSession(): Session | null {
  const raw = storage.get(SESSION_STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isSession(parsed) ? parsed : null
  } catch {
    return null
  }
}

function createSessionStore() {
  let snapshot: SessionSnapshot = { session: null, endReason: null }
  let expiryTimer: number | undefined
  const listeners = new Set<Listener>()

  const emit = (next: SessionSnapshot) => {
    // Objeto novo a cada mudança: o React compara por referência para saber se deve redesenhar.
    snapshot = next
    listeners.forEach((listener) => listener())
  }

  const scheduleExpiry = (session: Session) => {
    window.clearTimeout(expiryTimer)
    const delay = Math.min(session.expiresAt - Date.now(), MAX_TIMEOUT_MS)
    // Ao vencer o prazo, a sessão acaba sozinha: não há refresh token, então é preciso entrar de novo.
    expiryTimer = window.setTimeout(() => store.end('expired'), Math.max(delay, 0))
  }

  const store = {
    getSnapshot: (): SessionSnapshot => snapshot,

    getAccessToken: (): string | null => snapshot.session?.accessToken ?? null,

    subscribe(listener: Listener): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /** Inicia a sessão com a resposta do POST /auth/login. */
    start(accessToken: string, expiresInSeconds: number): void {
      const session = { accessToken, expiresAt: Date.now() + expiresInSeconds * 1000 }
      storage.set(SESSION_STORAGE_KEY, JSON.stringify(session))
      scheduleExpiry(session)
      emit({ session, endReason: null })
    },

    /** Encerra a sessão (sair, token vencido ou 401 da API). */
    end(reason: SessionEndReason): void {
      window.clearTimeout(expiryTimer)
      storage.remove(SESSION_STORAGE_KEY)
      // Sem sessão ativa não há o que "expirar" de novo (ex.: vários 401 seguidos).
      if (!snapshot.session && snapshot.endReason) return
      emit({ session: null, endReason: reason })
    },

    /** Esquece o motivo do fim (o aviso de "sessão expirada" já foi mostrado). */
    clearEndReason(): void {
      if (snapshot.endReason) emit({ ...snapshot, endReason: null })
    },

    /** Lê a sessão guardada no navegador (ao abrir o app). Token já vencido conta como expirado. */
    load(): void {
      window.clearTimeout(expiryTimer)
      const stored = readStoredSession()
      if (!stored) {
        snapshot = { session: null, endReason: null }
        return
      }
      if (stored.expiresAt <= Date.now()) {
        storage.remove(SESSION_STORAGE_KEY)
        snapshot = { session: null, endReason: 'expired' }
        return
      }
      scheduleExpiry(stored)
      snapshot = { session: stored, endReason: null }
    },
  }

  return store
}

export const sessionStore = createSessionStore()
sessionStore.load()
