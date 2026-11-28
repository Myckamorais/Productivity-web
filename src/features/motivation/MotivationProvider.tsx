import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { useToast } from '@/components/toast/useToast'
import { formatDuration } from '@/lib/format'

import { GoalCelebration } from './components/GoalCelebration'
import { MotivationContext, type MotivationApi } from './motivation-context'
import { pickPhrase } from './pickPhrase'
import { isMotivationEnabled } from './preferences'

interface Celebration {
  /** Muda a cada comemoração, para a animação recomeçar mesmo se o nome da meta se repetir. */
  id: number
  goalTitle: string
  phrase: string
}

/**
 * Serviço global de motivação (como um bean disponível para todas as telas): qualquer feature chama
 * celebrateGoal() e a comemoração aparece por cima da tela atual, sem bloquear o resto.
 */
export function MotivationProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [celebration, setCelebration] = useState<Celebration | null>(null)

  const celebrateGoal = useCallback(
    (goalTitle: string) => {
      if (!isMotivationEnabled()) {
        toast.success(`Meta “${goalTitle}” concluída.`)
        return
      }
      setCelebration({ id: Date.now(), goalTitle, phrase: pickPhrase('goal') })
    },
    [toast],
  )

  // Tarefa concluída: o próprio toast de sucesso leva a frase (e é anunciado pelo leitor de tela).
  const announceTaskCompleted = useCallback(
    (taskTitle: string) => {
      if (!isMotivationEnabled()) {
        toast.success(`Tarefa “${taskTitle}” concluída.`)
        return
      }
      toast.success(`✅ ${taskTitle} concluída. ${pickPhrase('task')}`)
    },
    [toast],
  )

  // Finalizar pelo cronômetro: frase de "tempo de foco" com o tempo investido que a API devolveu.
  const announceFocusFinished = useCallback(
    (taskTitle: string, focusSeconds: number) => {
      const time = formatDuration(focusSeconds)
      if (!isMotivationEnabled()) {
        toast.success(`Tarefa “${taskTitle}” concluída. Tempo investido: ${time}.`)
        return
      }
      toast.success(`✅ ${taskTitle} concluída. Foram ${time} de foco. ${pickPhrase('focus')}`)
    },
    [toast],
  )

  // Dia completo: um segundo aviso, depois do da tarefa. Desligadas as frases, fica só o aviso simples
  // da tarefa (regra da seção 5.2).
  const announceDayComplete = useCallback(() => {
    if (!isMotivationEnabled()) return
    toast.success(`🎉 Dia completo! ${pickPhrase('dayComplete')}`)
  }, [toast])

  const close = useCallback(() => setCelebration(null), [])
  const api = useMemo<MotivationApi>(
    () => ({ celebrateGoal, announceTaskCompleted, announceFocusFinished, announceDayComplete }),
    [celebrateGoal, announceTaskCompleted, announceFocusFinished, announceDayComplete],
  )

  return (
    <MotivationContext value={api}>
      {children}
      {/* Região sempre presente: o leitor de tela anuncia a comemoração quando ela aparece. */}
      <div aria-live="polite">
        {celebration && (
          <GoalCelebration
            key={celebration.id}
            goalTitle={celebration.goalTitle}
            phrase={celebration.phrase}
            onClose={close}
          />
        )}
      </div>
    </MotivationContext>
  )
}
