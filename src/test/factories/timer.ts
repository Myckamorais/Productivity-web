import type { SessionItem, TimerResponse } from '@/features/timer/types'

let nextSessionId = 700

/** Fábrica de sessão do histórico (encerrada, 25 min de um bloco de 30, a menos que o teste mude). */
export function buildSession(overrides: Partial<SessionItem> = {}): SessionItem {
  return {
    id: nextSessionId++,
    startedAt: '2026-11-28T17:00:00Z',
    endedAt: '2026-11-28T17:25:00Z',
    plannedMinutes: 30,
    durationSeconds: 25 * 60,
    ...overrides,
  }
}

/** Fábrica do TimerResponse: tarefa nunca iniciada, a menos que o teste diga outra coisa. */
export function buildTimer(taskId: number, overrides: Partial<TimerResponse> = {}): TimerResponse {
  return {
    taskId,
    taskStatus: 'PENDING',
    state: 'IDLE',
    totalSeconds: 0,
    sessions: [],
    ...overrides,
  }
}

/**
 * Cronômetro RODANDO num bloco de `blockMinutes` com `remainingSeconds` faltando (ou livre, se
 * remainingSeconds for undefined). É o que a API devolveria no meio de uma sessão.
 */
export function buildRunningTimer(
  taskId: number,
  {
    remainingSeconds,
    blockMinutes = 30,
    totalSeconds = 600,
  }: { remainingSeconds?: number; blockMinutes?: number; totalSeconds?: number } = {},
): TimerResponse {
  const plannedMinutes = remainingSeconds === undefined ? undefined : blockMinutes
  const session = buildSession({
    endedAt: undefined,
    plannedMinutes,
    durationSeconds: 600,
  })
  return buildTimer(taskId, {
    taskStatus: 'IN_PROGRESS',
    state: 'RUNNING',
    totalSeconds,
    remainingSeconds,
    activeSession: {
      id: session.id,
      startedAt: session.startedAt,
      plannedMinutes,
      elapsedSeconds: 600,
      remainingSeconds,
    },
    sessions: [session],
  })
}

/** Cronômetro PAUSADO (remainingSeconds = 0 é o "tempo esgotado"). */
export function buildPausedTimer(
  taskId: number,
  {
    remainingSeconds,
    blockMinutes = 30,
    totalSeconds = 600,
  }: { remainingSeconds?: number; blockMinutes?: number; totalSeconds?: number } = {},
): TimerResponse {
  return buildTimer(taskId, {
    taskStatus: 'IN_PROGRESS',
    state: 'PAUSED',
    totalSeconds,
    remainingSeconds,
    sessions: [
      buildSession({
        plannedMinutes: remainingSeconds === undefined ? undefined : blockMinutes,
        durationSeconds: totalSeconds,
      }),
    ],
  })
}
