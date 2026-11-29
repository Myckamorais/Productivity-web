import { useSyncExternalStore } from 'react'

import {
  isMotivationEnabled,
  setMotivationEnabled,
  subscribeMotivationEnabled,
} from './preferences'

/**
 * A preferência "Mostrar frases de motivação" como estado do React: [ligada?, mudar].
 * O valor vive no localStorage (fora do React); useSyncExternalStore o "empresta" aos componentes, que
 * se redesenham quando ele muda (nesta aba ou em outra).
 */
export function useMotivationEnabled() {
  const enabled = useSyncExternalStore(subscribeMotivationEnabled, isMotivationEnabled)
  return [enabled, setMotivationEnabled] as const
}
