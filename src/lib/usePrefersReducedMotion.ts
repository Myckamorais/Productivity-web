import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const getSnapshot = () => window.matchMedia(QUERY).matches

/**
 * true quando o sistema pede menos movimento (seção 5.1). As classes motion-reduce: do Tailwind resolvem
 * isso no CSS; este hook é para o que é animado por JavaScript, como o crescimento das barras do Recharts.
 * useSyncExternalStore: "assina" a preferência do sistema e redesenha se ela mudar com a tela aberta.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot)
}
