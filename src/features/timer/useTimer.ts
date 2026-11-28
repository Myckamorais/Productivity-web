import { useContext } from 'react'

import { TimerContext, type TimerApi } from './timer-context'

/** Cronômetro global (painel + indicador). Só funciona dentro do <TimerProvider>. */
export function useTimer(): TimerApi {
  const context = useContext(TimerContext)
  if (!context) throw new Error('useTimer precisa estar dentro de <TimerProvider>.')
  return context
}
