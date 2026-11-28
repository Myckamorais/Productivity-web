import type { Task, TaskStatus, TimerState } from '@/features/tasks/types'

/** Tipos do cronômetro, espelhando o TimerResponse do backend (pacote task.dto). */

/** Durações aceitas pela API para um timer de foco (start/resume com durationMinutes). */
export const TIMER_DURATIONS = [15, 30, 45, 60] as const
export type TimerDuration = (typeof TIMER_DURATIONS)[number]

/** A sessão rodando agora (só existe com state = RUNNING). */
export interface ActiveSession {
  id: number
  startedAt: string
  /** Duração escolhida; ausente no cronômetro livre. */
  plannedMinutes?: number
  /** Quando o tempo escolhido acaba; ausente no cronômetro livre. Só informativo: o front NÃO compara
   *  com o relógio do navegador (ver useTimerClock). */
  expiresAt?: string
  elapsedSeconds: number
  remainingSeconds?: number
}

/** Uma sessão do histórico (cada pausa fecha uma). */
export interface SessionItem {
  id: number
  startedAt: string
  /** Ausente enquanto a sessão está rodando. */
  endedAt?: string
  plannedMinutes?: number
  durationSeconds: number
}

/**
 * Resposta de GET /tasks/{id}/timer e das 4 ações (start, pause, resume, finish).
 * A API omite campos nulos (@JsonInclude NON_NULL), por isso os opcionais são "?" e não "| null".
 */
export interface TimerResponse {
  taskId: number
  taskStatus: TaskStatus
  state: TimerState
  /** Tempo investido na tarefa (soma das sessões, nunca passando do limite escolhido). */
  totalSeconds: number
  /** O que falta do bloco (rodando ou pausado); 0 = tempo esgotado; ausente no cronômetro livre, em
   *  tarefa nunca iniciada e em concluída. */
  remainingSeconds?: number
  activeSession?: ActiveSession
  sessions: SessionItem[]
}

/** Corpo opcional de start/resume. Sem corpo: cronômetro livre (start) ou "continuar o bloco" (resume). */
export interface StartTimerRequest {
  durationMinutes: TimerDuration
}

/**
 * O mínimo de uma tarefa que o cronômetro precisa: nome para mostrar, meta para a comemoração e data
 * planejada para a frase de "dia completo" (opcional: quem não souber a data só perde essa frase).
 */
export type TimerTask = Pick<Task, 'id' | 'title' | 'goalId'> & Partial<Pick<Task, 'plannedDate'>>
