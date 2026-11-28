import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { TimeUpWatcher } from './components/TimeUpWatcher'
import { TimerDialog } from './components/TimerDialog'
import { useRunningTask } from './hooks/useTimerQueries'
import { timerQueryKey } from './queryKeys'
import { TimerContext, type TimerApi } from './timer-context'
import type { TimerTask } from './types'

/**
 * Estado global do cronômetro (como um bean de escopo de sessão no Spring): qual tarefa o indicador
 * acompanha, o painel aberto e o vigia do fim do tempo. Fica no layout das telas internas, então só
 * existe com alguém logado.
 */
export function TimerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const runningQuery = useRunningTask()
  const running = runningQuery.data ?? null
  const [tracked, setTracked] = useState<TimerTask | null>(null)
  const [dialogTask, setDialogTask] = useState<TimerTask | null>(null)

  // A tarefa rodando no servidor sempre vira a acompanhada (inclusive ao abrir o app com uma já
  // rodando). É "estado ajustado durante a renderização", o padrão que o React recomenda no lugar de
  // um useEffect que copia dados: não há uma renderização intermediária com o valor antigo.
  // Quando ela para de rodar, continua acompanhada (pausada/esgotada) até o usuário dispensar.
  if (running && (running.id !== tracked?.id || running.title !== tracked.title)) {
    setTracked(running)
  }

  // Com a aba em segundo plano o navegador atrasa os timers e o cronômetro pode ter mudado (tempo
  // esgotado, pausa em outro aparelho). Ao voltar, reconsulta tudo do cronômetro.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void queryClient.invalidateQueries({ queryKey: timerQueryKey })
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [queryClient])

  const dismissTracked = useCallback(() => setTracked(null), [])
  const closeDialog = useCallback(() => setDialogTask(null), [])

  const api = useMemo<TimerApi>(
    () => ({ tracked, openTimer: setDialogTask, dismissTracked }),
    [tracked, dismissTracked],
  )

  return (
    <TimerContext value={api}>
      {children}
      {/* key: trocar de tarefa recria o vigia do zero (sem herdar o "vi rodando" da anterior). */}
      {tracked && <TimeUpWatcher key={tracked.id} task={tracked} />}
      {dialogTask && (
        <TimerDialog
          key={dialogTask.id}
          task={dialogTask}
          onClose={closeDialog}
          onSwitchTask={setDialogTask}
        />
      )}
    </TimerContext>
  )
}
