import { useEffect, useState } from 'react'

import { projectTimer, type TimerView } from '../projection'
import type { TimerResponse } from '../types'

/** De quanto em quanto tempo a tela se atualiza. Abaixo de 1 s para o segundo virar sem atraso visível. */
const TICK_MS = 250

/**
 * Contagem regressiva (ou progressiva, no cronômetro livre) LOCAL, a partir da última resposta do
 * servidor. `receivedAt` é o instante em que essa resposta chegou (o `dataUpdatedAt` do TanStack Query).
 *
 * O tempo passado é medido como "agora − receivedAt", e não somando 1 a cada tique: com a aba em segundo
 * plano o navegador atrasa (ou congela) os setInterval, e a soma ficaria para trás. A diferença entre
 * duas leituras do relógio local continua certa mesmo que ele esteja adiantado ou atrasado.
 */
export function useTimerClock(
  timer: TimerResponse | undefined,
  receivedAt: number,
): TimerView | undefined {
  const isRunning = timer?.state === 'RUNNING'
  // Começa em 0 (= "nada passou ainda"): ler o relógio durante a renderização a deixaria impura.
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (!isRunning) return
    const interval = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(interval)
  }, [isRunning, receivedAt])

  if (!timer) return undefined
  const elapsed = isRunning && now > receivedAt ? (now - receivedAt) / 1000 : 0
  return projectTimer(timer, elapsed)
}
