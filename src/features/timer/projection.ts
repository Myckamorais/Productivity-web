import type { TimerResponse } from './types'

/**
 * O que a tela mostra num instante: os números do servidor "andados" pelo tempo que passou desde que a
 * resposta chegou. É função pura (sem relógio dentro) para ser testada com qualquer valor, como um
 * método de service que recebe o Clock injetado.
 */
export interface TimerView {
  /** Falta do bloco, em segundos; null no cronômetro livre (ou sem bloco: nunca iniciada/concluída). */
  remainingSeconds: number | null
  /** Tempo investido na tarefa (todas as sessões). */
  totalSeconds: number
  /** Tempo da sessão atual (0 se não está rodando). */
  sessionSeconds: number
  /** Tempo do bloco acabou (pausado com 0 restante): a API exige uma nova duração para retomar. */
  isTimeUp: boolean
}

/**
 * Projeta o cronômetro `elapsedSeconds` depois da resposta do servidor.
 *
 * A contagem parte do `remainingSeconds` que a API calculou (com o relógio DELA) e só desconta o tempo
 * que passou aqui. Nunca usa `expiresAt` contra o relógio do navegador: se o relógio do computador
 * estiver 2 min adiantado, a diferença entre duas leituras dele continua certa, mas comparar com um
 * horário do servidor erraria por 2 min.
 *
 * Rodando com timer, o que se soma ao total para no limite do bloco (a API faz o mesmo: o tempo
 * registrado nunca passa do escolhido).
 */
export function projectTimer(timer: TimerResponse, elapsedSeconds: number): TimerView {
  if (timer.state !== 'RUNNING') {
    return {
      remainingSeconds: timer.remainingSeconds ?? null,
      totalSeconds: timer.totalSeconds,
      sessionSeconds: 0,
      isTimeUp: timer.state === 'PAUSED' && timer.remainingSeconds === 0,
    }
  }
  const elapsed = Math.max(0, elapsedSeconds)
  const remaining = timer.remainingSeconds
  const counted = remaining === undefined ? elapsed : Math.min(elapsed, remaining)
  return {
    // ceil: mostra "00:01" até o último instante e só chega a 0 quando o tempo acabou de fato.
    remainingSeconds: remaining === undefined ? null : Math.max(0, Math.ceil(remaining - elapsed)),
    totalSeconds: Math.floor(timer.totalSeconds + counted),
    sessionSeconds: Math.floor((timer.activeSession?.elapsedSeconds ?? 0) + counted),
    isTimeUp: false,
  }
}

/**
 * Relógio do cronômetro: "24:05" ou, a partir de 1 hora, "1:02:09". Sempre com dois dígitos nos minutos
 * e segundos, para os números não "pularem" de largura (junto com tabular-nums no CSS).
 */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  const mmss = `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  return hours > 0 ? `${hours}:${mmss}` : mmss
}

/** Duração do bloco em curso (última sessão com tempo escolhido), para legendas como "bloco de 30 min". */
export function currentBlockMinutes(timer: TimerResponse): number | undefined {
  return timer.activeSession?.plannedMinutes ?? timer.sessions.at(-1)?.plannedMinutes
}
