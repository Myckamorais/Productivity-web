import { Check, History, Pause, Play } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'

import { getErrorMessage, getErrorStatus } from '@/api/errors'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { FilterChips, type FilterChipOption } from '@/components/ui/FilterChips'
import { Modal } from '@/components/ui/Modal'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { formatDateTime, formatDuration } from '@/lib/format'

import { timeUpAlert } from '../alerts'
import { useTimerClock } from '../hooks/useTimerClock'
import {
  useFinishTimer,
  usePauseTimer,
  useResumeTimer,
  useStartTimer,
} from '../hooks/useTimerMutations'
import { useFindRunningTask, useTaskTimer } from '../hooks/useTimerQueries'
import { currentBlockMinutes, formatClock, projectTimer, type TimerView } from '../projection'
import { TIMER_DURATIONS, type TimerDuration, type TimerResponse, type TimerTask } from '../types'

/**
 * Escolha de duração nos chips. "free" = cronômetro livre (iniciar); "continue" = continuar o bloco de
 * onde parou (retomar); "15".."60" = bloco novo com essa duração.
 */
type Choice = 'free' | 'continue' | `${TimerDuration}`

const DURATION_OPTIONS: FilterChipOption<Choice>[] = TIMER_DURATIONS.map((minutes) => ({
  value: `${minutes}`,
  label: `${minutes} min`,
}))

function choiceToDuration(choice: Choice): TimerDuration | undefined {
  return choice === 'free' || choice === 'continue' ? undefined : (Number(choice) as TimerDuration)
}

function isTimerDuration(value: number | undefined): value is TimerDuration {
  return TIMER_DURATIONS.some((minutes) => minutes === value)
}

/** Problema mostrado no painel: mensagem da API ou "outro cronômetro está rodando" (409). */
type Problem = { kind: 'message'; message: string } | { kind: 'otherRunning'; task: TimerTask }

interface TimerDialogProps {
  task: TimerTask
  onClose: () => void
  /** Troca o painel para outra tarefa (ex.: ir até a que está rodando, depois de um 409). */
  onSwitchTask: (task: TimerTask) => void
}

/**
 * Painel do cronômetro de uma tarefa. Mostra o relógio (contagem regressiva no timer de foco,
 * progressiva no livre) e só os botões que fazem sentido no estado atual:
 * - não iniciada: escolher Livre/15/30/45/60 e Iniciar;
 * - rodando: Pausar ou Finalizar;
 * - pausada: Retomar (continuar o bloco ou começar um novo) ou Finalizar;
 * - tempo esgotado: a API exige uma nova duração, então só oferece novo bloco ou Finalizar.
 */
export function TimerDialog({ task, onClose, onSwitchTask }: TimerDialogProps) {
  const timerQuery = useTaskTimer(task.id)
  const start = useStartTimer()
  const resume = useResumeTimer()
  const pause = usePauseTimer()
  const finish = useFinishTimer()
  const isBusy = start.isPending || resume.isPending || pause.isPending || finish.isPending

  return (
    <Modal
      open
      onClose={onClose}
      title="Cronômetro"
      description={task.title}
      // Não fecha no meio de uma ação (o resultado precisa aparecer aqui).
      dismissible={!isBusy}
    >
      {timerQuery.isPending ? (
        <LoadingState label="Carregando cronômetro…">
          <div className="flex flex-col items-center gap-3 py-6">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-14 w-48" />
            <Skeleton className="h-4 w-56" />
          </div>
        </LoadingState>
      ) : timerQuery.isError ? (
        <ErrorState
          message={getErrorMessage(timerQuery.error)}
          onRetry={() => void timerQuery.refetch()}
          isRetrying={timerQuery.isFetching}
        />
      ) : (
        <TimerDialogBody
          // Estado novo = escolhas novas (ex.: depois de pausar, a opção padrão vira "continuar").
          key={`${timerQuery.data.state}-${timerQuery.data.remainingSeconds === 0}`}
          task={task}
          timer={timerQuery.data}
          receivedAt={timerQuery.dataUpdatedAt}
          actions={{ start, resume, pause, finish }}
          isBusy={isBusy}
          onClose={onClose}
          onSwitchTask={onSwitchTask}
        />
      )}
    </Modal>
  )
}

interface TimerDialogBodyProps extends TimerDialogProps {
  timer: TimerResponse
  receivedAt: number
  actions: {
    start: ReturnType<typeof useStartTimer>
    resume: ReturnType<typeof useResumeTimer>
    pause: ReturnType<typeof usePauseTimer>
    finish: ReturnType<typeof useFinishTimer>
  }
  isBusy: boolean
}

function initialChoice(timer: TimerResponse): Choice {
  if (timer.state === 'IDLE') return 'free'
  if (timer.remainingSeconds === 0) {
    // Tempo esgotado: sugere repetir a duração do bloco que acabou.
    const last = currentBlockMinutes(timer)
    return isTimerDuration(last) ? `${last}` : '30'
  }
  return 'continue'
}

function TimerDialogBody({
  task,
  timer,
  receivedAt,
  actions,
  isBusy,
  onClose,
  onSwitchTask,
}: TimerDialogBodyProps) {
  const formId = useId()
  const view = useTimerClock(timer, receivedAt) ?? projectTimer(timer, 0)
  const [choice, setChoice] = useState<Choice>(() => initialChoice(timer))
  const [problem, setProblem] = useState<Problem | null>(null)
  const findRunningTask = useFindRunningTask()
  const { start, resume, pause, finish } = actions

  const isIdle = timer.state === 'IDLE'
  const isRunning = timer.state === 'RUNNING'
  const isPaused = timer.state === 'PAUSED'
  const canChoose = isIdle || isPaused

  /** 409 ao iniciar/retomar: se é porque outra tarefa está rodando, mostra qual e oferece ir até ela. */
  const handleRunError = async (error: unknown) => {
    if (getErrorStatus(error) === 409) {
      try {
        const other = await findRunningTask()
        if (other && other.id !== task.id) {
          setProblem({ kind: 'otherRunning', task: other })
          return
        }
      } catch {
        // Sem conseguir descobrir qual é, fica a mensagem da própria API.
      }
    }
    setProblem({ kind: 'message', message: getErrorMessage(error) })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (isBusy || !canChoose) return
    setProblem(null)
    const durationMinutes = choiceToDuration(choice)
    // Bloco com tempo: aproveita o clique para pedir a permissão de notificação e liberar o som do aviso.
    if (durationMinutes !== undefined || (choice === 'continue' && timer.remainingSeconds)) {
      timeUpAlert.prepare()
    }
    const mutation = isIdle ? start : resume
    mutation.mutate({ task, durationMinutes }, { onError: (error) => void handleRunError(error) })
  }

  const handlePause = () => {
    setProblem(null)
    pause.mutate(task, {
      onError: (error) => setProblem({ kind: 'message', message: getErrorMessage(error) }),
    })
  }

  const handleFinish = () => {
    setProblem(null)
    finish.mutate(task, {
      // A frase de motivação aparece como aviso; o painel fecha porque a tarefa acabou.
      onSuccess: onClose,
      onError: (error) => setProblem({ kind: 'message', message: getErrorMessage(error) }),
    })
  }

  const resumeOptions: FilterChipOption<Choice>[] = view.isTimeUp
    ? DURATION_OPTIONS
    : [
        {
          value: 'continue',
          label: timer.remainingSeconds === undefined ? 'Continuar livre' : 'Continuar bloco',
        },
        ...DURATION_OPTIONS,
      ]

  return (
    <div className="flex flex-col gap-4 pb-3">
      <ClockFace timer={timer} view={view} choice={choice} />

      {view.isTimeUp && (
        <Alert tone="info">
          O tempo do bloco acabou. Escolha a duração de um novo bloco ou finalize a tarefa.
        </Alert>
      )}

      {problem?.kind === 'message' && <Alert>{problem.message}</Alert>}
      {problem?.kind === 'otherRunning' && (
        <Alert>
          <p>
            O cronômetro de “{problem.task.title}” está rodando. Só um pode rodar por vez: pause-o
            antes de iniciar outro.
          </p>
          <Button variant="secondary" className="mt-2" onClick={() => onSwitchTask(problem.task)}>
            Ir para “{problem.task.title}”
          </Button>
        </Alert>
      )}

      {canChoose && (
        <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-2">
          <FilterChips
            label={isIdle ? 'Duração' : 'Como continuar'}
            options={
              isIdle ? [{ value: 'free', label: 'Livre' }, ...DURATION_OPTIONS] : resumeOptions
            }
            value={choice}
            onChange={setChoice}
          />
          <p className="text-xs text-muted">
            {choice === 'free'
              ? 'Livre: conta sem limite até você pausar.'
              : choice === 'continue'
                ? 'Continua de onde parou.'
                : 'Ao fim do tempo, o cronômetro pausa sozinho e você é avisado.'}
          </p>
        </form>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 *:w-full sm:flex-row sm:justify-end sm:*:w-auto">
        {isRunning && (
          <>
            <Button
              variant="secondary"
              onClick={handleFinish}
              isLoading={finish.isPending}
              loadingText="Finalizando…"
              disabled={isBusy}
              icon={<Check className="size-4" aria-hidden="true" />}
            >
              Finalizar
            </Button>
            <Button
              onClick={handlePause}
              isLoading={pause.isPending}
              loadingText="Pausando…"
              disabled={isBusy}
              icon={<Pause className="size-4" aria-hidden="true" />}
              autoFocus
            >
              Pausar
            </Button>
          </>
        )}
        {isPaused && (
          <Button
            variant="secondary"
            onClick={handleFinish}
            isLoading={finish.isPending}
            loadingText="Finalizando…"
            disabled={isBusy}
            icon={<Check className="size-4" aria-hidden="true" />}
          >
            Finalizar
          </Button>
        )}
        {canChoose && (
          <Button
            type="submit"
            form={formId}
            isLoading={start.isPending || resume.isPending}
            loadingText={isIdle ? 'Iniciando…' : 'Retomando…'}
            disabled={isBusy}
            icon={<Play className="size-4" aria-hidden="true" />}
            autoFocus
          >
            {isIdle ? 'Iniciar' : view.isTimeUp ? 'Começar novo bloco' : 'Retomar'}
          </Button>
        )}
        {timer.state === 'COMPLETED' && (
          <Button variant="secondary" onClick={onClose} autoFocus>
            Fechar
          </Button>
        )}
      </div>

      <SessionHistory timer={timer} />
    </div>
  )
}

/** Legenda + relógio grande + tempo investido. */
function ClockFace({
  timer,
  view,
  choice,
}: {
  timer: TimerResponse
  view: TimerView
  choice: Choice
}) {
  const block = currentBlockMinutes(timer)
  let caption: string
  let seconds: number
  switch (timer.state) {
    case 'IDLE': {
      const duration = choiceToDuration(choice)
      caption = duration ? `Bloco de foco de ${duration} min` : 'Cronômetro livre'
      seconds = duration ? duration * 60 : 0
      break
    }
    case 'RUNNING':
      if (view.remainingSeconds === null) {
        caption = 'Rodando · cronômetro livre'
        seconds = view.sessionSeconds
      } else {
        caption = block ? `Rodando · restam do bloco de ${block} min` : 'Rodando · tempo restante'
        seconds = view.remainingSeconds
      }
      break
    case 'PAUSED':
      if (view.isTimeUp) {
        caption = 'Tempo esgotado'
        seconds = 0
      } else if (view.remainingSeconds === null) {
        caption = 'Pausada · tempo investido'
        seconds = view.totalSeconds
      } else {
        caption = block ? `Pausada · restam do bloco de ${block} min` : 'Pausada · tempo restante'
        seconds = view.remainingSeconds
      }
      break
    case 'COMPLETED':
      caption = 'Tarefa concluída · tempo investido'
      seconds = view.totalSeconds
      break
  }

  return (
    <div className="flex flex-col items-center gap-1 py-2 text-center">
      <p className="text-sm text-muted">{caption}</p>
      {/* role="timer": leitores de tela sabem que o valor muda sozinho e não o anunciam a cada segundo. */}
      <p
        role="timer"
        aria-label={`${caption}: ${formatClock(seconds)}`}
        // Sem cor de alerta no número: o âmbar não passa no contraste de texto (o aviso vem no Alert).
        className="text-5xl font-light text-fg tabular-nums sm:text-6xl"
      >
        {formatClock(seconds)}
      </p>
      <p className="text-sm text-muted">
        Tempo investido na tarefa:{' '}
        <strong className="font-semibold text-fg tabular-nums">
          {formatDuration(view.totalSeconds)}
        </strong>
      </p>
    </div>
  )
}

/** Histórico das sessões (cada pausa fecha uma), recolhido por padrão para não poluir o painel. */
function SessionHistory({ timer }: { timer: TimerResponse }) {
  const { data: user } = useCurrentUser()
  if (timer.sessions.length === 0) return null
  return (
    <details className="rounded-lg border border-line text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 font-semibold text-fg">
        <History className="size-4 text-primary" aria-hidden="true" />
        Sessões ({timer.sessions.length})
      </summary>
      <ul className="flex flex-col divide-y divide-line border-t border-line">
        {[...timer.sessions].reverse().map((session) => (
          <li key={session.id} className="flex flex-wrap justify-between gap-x-4 px-3 py-2">
            <span className="text-muted">{formatDateTime(session.startedAt, user?.timeZone)}</span>
            <span className="text-fg tabular-nums">
              {session.endedAt ? formatDuration(session.durationSeconds) : 'rodando'}
              {session.plannedMinutes ? ` · bloco de ${session.plannedMinutes} min` : ' · livre'}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}
