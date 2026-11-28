import { storage } from '@/lib/storage'

/**
 * Preferência "Mostrar frases de motivação" (ligada por padrão, guardada no navegador).
 * A tela para mudar chega na F7 (Configurações); o módulo já respeita a escolha desde agora.
 */
export const MOTIVATION_STORAGE_KEY = 'myck-motivation'

export function isMotivationEnabled(): boolean {
  return storage.get(MOTIVATION_STORAGE_KEY) !== 'off'
}

export function setMotivationEnabled(enabled: boolean): void {
  storage.set(MOTIVATION_STORAGE_KEY, enabled ? 'on' : 'off')
}
