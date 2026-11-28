import { createContext } from 'react'

import type { TimerTask } from './types'

/** Serviço global do cronômetro, disponível em todas as telas internas. */
export interface TimerApi {
  /**
   * Tarefa acompanhada pelo indicador global: a que está rodando (achada no servidor ou iniciada aqui)
   * ou a última que rodou, enquanto o usuário não a dispensar (pausada ou com o tempo esgotado).
   */
  tracked: TimerTask | null
  /** Abre o painel do cronômetro de uma tarefa (iniciar, pausar, retomar, finalizar). */
  openTimer: (task: TimerTask) => void
  /** Tira do indicador uma tarefa que não está mais rodando. */
  dismissTracked: () => void
}

export const TimerContext = createContext<TimerApi | null>(null)
