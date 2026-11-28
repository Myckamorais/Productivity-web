import { useContext } from 'react'

import { MotivationContext, type MotivationApi } from './motivation-context'

/** Frases de motivação e comemorações. Só funciona dentro do <MotivationProvider>. */
export function useMotivation(): MotivationApi {
  const context = useContext(MotivationContext)
  if (!context) throw new Error('useMotivation precisa estar dentro de <MotivationProvider>.')
  return context
}
