import { AlarmClock, Pause, Play, Timer, X } from 'lucide-react'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { IconButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

import { timeUpAlert } from '../alerts'
import { useTimerClock } from '../hooks/useTimerClock'
import { usePauseTimer, useResumeTimer } from '../hooks/useTimerMutations'
import { useTaskTimer } from '../hooks/useTimerQueries'
import { formatClock } from '../projection'
import type { TimerTask } from '../types'
import { useTimer } from '../useTimer'

/**
 * Indicador global da tarefa com cronômetro (seção 5.1, "cronômetro sempre visível"): mostra o tempo e
 * permite pausar de qualquer tela. É UM elemento só, posicionado por CSS: no celular, barra fixa no
 * rodapé (perto do polegar, deixando espaço para o botão flutuante); a partir do tablet, dentro do
 * cabeçalho. Um elemento só evita repetir o mesmo conteúdo para o leitor de tela.
 */
export function ActiveTimerIndicator() {
  const { tracked } = useTimer()
  if (!tracked) return null
  // key: ao trocar de tarefa, o relógio recomeça do zero com os dados da nova.
  return <IndicatorContent key={tracked.id} task={tracked} />
}

function IndicatorContent({ task }: { task: TimerTask }) {
  const { openTimer, dismissTracked } = useTimer()
  const toast = useToast()
  const { data: timer, dataUpdatedAt } = useTaskTimer(task.id)
  const view = useTimerClock(timer, dataUpdatedAt)
  const pause = usePauseTimer()
  const resume = useResumeTimer()

  // Só aparece com o cronômetro em uso; concluída ou nunca iniciada não tem o que mostrar.
  if (!timer || !view || (timer.state !== 'RUNNING' && timer.state !== 'PAUSED')) return null

  const isRunning = timer.state === 'RUNNING'
  const isBusy = pause.isPending || resume.isPending
  const clock = isRunning
    ? (view.remainingSeconds ?? view.sessionSeconds)
    : (view.remainingSeconds ?? view.totalSeconds)
  const status = view.isTimeUp
    ? 'Tempo esgotado'
    : isRunning
      ? view.remainingSeconds === null
        ? 'Rodando'
        : 'Restam'
      : 'Pausada'
  const StatusIcon = view.isTimeUp ? AlarmClock : Timer

  const onError = (error: unknown) => toast.error(getErrorMessage(error))

  return (
    <section
      aria-label="Cronômetro ativo"
      className={cn(
        // Celular: barra no rodapé. pr-20 deixa livre o canto do botão flutuante "Nova tarefa".
        'fixed inset-x-0 bottom-0 z-30 flex items-center gap-1 border-t border-line bg-surface pt-2 pr-20 pl-2 shadow-lg',
        'pb-[max(0.5rem,env(safe-area-inset-bottom))]',
        // Tablet/computador: pílula no cabeçalho.
        'md:static md:z-auto md:ml-auto md:max-w-sm md:min-w-0 md:rounded-full md:border md:p-0.5 md:pl-1 md:shadow-none',
        // Tempo esgotado: destaque (fundo e borda âmbar + ícone de alarme + texto; a cor não é a única pista).
        view.isTimeUp && 'border-kpi-amber bg-kpi-amber/15 md:border-2',
      )}
    >
      <button
        type="button"
        onClick={() => openTimer(task)}
        aria-label={`Abrir cronômetro de ${task.title}: ${status} ${formatClock(clock)}`}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-2 text-left hover:bg-surface-muted"
      >
        <StatusIcon
          className={cn(
            'size-5 shrink-0 text-primary',
            (isRunning || view.isTimeUp) && 'animate-pulse motion-reduce:animate-none',
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{task.title}</span>
        <span className="flex shrink-0 flex-col items-end leading-tight">
          <span className="text-xs text-muted">{status}</span>
          <span className="font-semibold text-fg tabular-nums">{formatClock(clock)}</span>
        </span>
      </button>

      {isRunning ? (
        <IconButton
          label={`Pausar ${task.title}`}
          icon={<Pause className="size-5" />}
          onClick={() => pause.mutate(task, { onError })}
          disabled={isBusy}
        />
      ) : view.isTimeUp ? (
        // Esgotado: a API exige escolher a duração do novo bloco, então abre o painel.
        <IconButton
          label={`Começar novo bloco em ${task.title}`}
          icon={<Play className="size-5" />}
          onClick={() => openTimer(task)}
        />
      ) : (
        // Pausada com tempo sobrando (ou livre): retoma de onde parou, sem abrir nada.
        <IconButton
          label={`Retomar ${task.title}`}
          icon={<Play className="size-5" />}
          onClick={() => {
            if (timer.remainingSeconds !== undefined) timeUpAlert.prepare()
            resume.mutate({ task }, { onError })
          }}
          disabled={isBusy}
        />
      )}
      {!isRunning && (
        <IconButton
          label="Dispensar cronômetro"
          icon={<X className="size-5" />}
          onClick={dismissTracked}
        />
      )}
    </section>
  )
}
