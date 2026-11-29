import { storage } from '@/lib/storage'

/**
 * Preferência "Mostrar frases de motivação" (ligada por padrão, guardada no navegador). A tela para
 * mudá-la fica em Configurações (F7); o módulo de motivação respeita a escolha desde a F2.
 */
export const MOTIVATION_STORAGE_KEY = 'myck-motivation'

type Listener = () => void
const listeners = new Set<Listener>()

export function isMotivationEnabled(): boolean {
  return storage.get(MOTIVATION_STORAGE_KEY) !== 'off'
}

export function setMotivationEnabled(enabled: boolean): void {
  storage.set(MOTIVATION_STORAGE_KEY, enabled ? 'on' : 'off')
  // Avisa as telas abertas (a chave de Configurações) para se redesenharem com o valor novo.
  listeners.forEach((listener) => listener())
}

/**
 * Inscrição para quem precisa REAGIR à mudança (a chave em Configurações, via useSyncExternalStore).
 * Quem só consulta na hora de mostrar uma frase usa isMotivationEnabled() e não precisa disto.
 * O evento "storage" do navegador cobre a mudança feita em OUTRA aba do mesmo site.
 */
export function subscribeMotivationEnabled(listener: Listener): () => void {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}
