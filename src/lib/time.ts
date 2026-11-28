/**
 * Contagem regressiva curta, para avisos como "Tente de novo em 14:59".
 * Até 1 min mostra só os segundos ("45 s"); acima disso, minutos:segundos com zero à esquerda.
 */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds))
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  return `${minutes}:${rest}`
}
