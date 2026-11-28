import { useCallback, useEffect, useState } from 'react'

/**
 * Contagem regressiva em segundos (ex.: bloqueio do login após um 429, a partir do Retry-After).
 * Conta pelo relógio do próprio navegador a partir de quando começou, o que basta aqui: o prazo vem
 * em "segundos a esperar", não como um horário do servidor.
 */
export function useCountdown() {
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)

  const start = useCallback((seconds: number) => {
    setEndsAt(Date.now() + seconds * 1000)
    setSecondsLeft(Math.ceil(seconds))
  }, [])

  useEffect(() => {
    if (endsAt === null) return
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0) setEndsAt(null)
    }, 250)
    return () => window.clearInterval(timer)
  }, [endsAt])

  return { secondsLeft, isRunning: secondsLeft > 0, start }
}
