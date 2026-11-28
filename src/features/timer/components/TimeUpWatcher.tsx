import { useEffect, useRef } from 'react'

import { useToast } from '@/components/toast/useToast'

import { timeUpAlert } from '../alerts'
import { useTimerClock } from '../hooks/useTimerClock'
import { useTaskTimer } from '../hooks/useTimerQueries'
import type { TimerTask } from '../types'

/**
 * Espera depois de a contagem local chegar a 0 antes de perguntar ao servidor. A API arredonda o
 * restante para baixo (segundos inteiros): sem essa folga, a consulta poderia chegar uma fração de
 * segundo antes do fim de verdade e voltar "ainda rodando".
 */
const TIME_UP_CONFIRM_DELAY_MS = 1000

/**
 * Vigia invisível do fim do tempo da tarefa acompanhada (fica fora das telas, então funciona em
 * qualquer página). A API não avisa nada sozinha; o fluxo é:
 * 1. a contagem LOCAL chega a 0 → consulta GET /tasks/{id}/timer para confirmar;
 * 2. o servidor responde "pausada com 0 restante" → avisa (notificação, som e toast; o destaque fica
 *    no indicador). Só avisa se viu o bloco rodando antes: abrir o app com um bloco esgotado há horas
 *    não dispara alarme.
 * O mesmo passo 2 vale quando a aba volta do segundo plano e a reconsulta já encontra o tempo esgotado.
 */
export function TimeUpWatcher({ task }: { task: TimerTask }) {
  const toast = useToast()
  const { data, dataUpdatedAt, refetch } = useTaskTimer(task.id)
  const view = useTimerClock(data, dataUpdatedAt)
  const sawTimedBlockRunning = useRef(false)

  const reachedZero = data?.state === 'RUNNING' && view?.remainingSeconds === 0

  // 1. Chegou a 0 aqui: confirma no servidor (de novo a cada resposta, enquanto ele disser "rodando").
  useEffect(() => {
    if (!reachedZero) return
    const timeout = window.setTimeout(() => void refetch(), TIME_UP_CONFIRM_DELAY_MS)
    return () => window.clearTimeout(timeout)
  }, [reachedZero, dataUpdatedAt, refetch])

  // 2. O servidor confirmou o fim do bloco: avisa uma única vez.
  useEffect(() => {
    if (!data) return
    if (data.state === 'RUNNING') {
      sawTimedBlockRunning.current = data.remainingSeconds !== undefined
      return
    }
    const timeUp = data.state === 'PAUSED' && data.remainingSeconds === 0
    if (timeUp && sawTimedBlockRunning.current) {
      timeUpAlert.notify(task.title)
      toast.info(`⏰ Tempo esgotado em “${task.title}”. Comece um novo bloco ou finalize a tarefa.`)
    }
    sawTimedBlockRunning.current = false
  }, [data, task.title, toast])

  return null
}
