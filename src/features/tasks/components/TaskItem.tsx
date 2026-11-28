import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Circle,
  CircleCheck,
  Clock,
  Minus,
  Pencil,
  Play,
  Target,
  Timer,
  Trash2,
  type LucideIcon,
} from 'lucide-react'

import { IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { Category } from '@/features/categories/types'
import type { Goal } from '@/features/goals/types'
import { cn } from '@/lib/cn'
import { formatDuration, formatLocalDate } from '@/lib/format'

import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TIMER_STATE_LABELS,
  type Task,
  type TaskPriority,
} from '../types'

/** Prioridade com ícone + texto (a cor nunca é a única pista). */
const PRIORITY_STYLE: Record<TaskPriority, { icon: LucideIcon; className: string }> = {
  HIGH: { icon: ArrowUp, className: 'text-danger' },
  MEDIUM: { icon: Minus, className: 'text-kpi-amber' },
  LOW: { icon: ArrowDown, className: 'text-muted' },
}

interface TaskItemProps {
  task: Task
  category: Category | undefined
  goal: Goal | undefined
  isCompleting: boolean
  onComplete: (task: Task) => void
  onEdit: (task: Task) => void
  /** Sem ele, o botão de excluir não aparece (no Início a exclusão fica para a tela de Tarefas). */
  onDelete?: (task: Task) => void
  /** Abre o painel do cronômetro (iniciar, pausar, retomar, finalizar). */
  onOpenTimer: (task: Task) => void
  /** Nível do título: h2 na tela de Tarefas; h3 dentro de um cartão que já tem o próprio h2 (Início). */
  headingLevel?: 'h2' | 'h3'
  /** false esconde a data planejada (no Início todas são de hoje: repetir a data só polui). */
  showPlannedDate?: boolean
}

/**
 * Uma tarefa da lista, em formato de cartão (no celular a "tabela" vira lista de cartões, seção 5.1).
 * À esquerda, o círculo para concluir direto da lista (sem abrir a tarefa). Tempo investido e estado
 * do cronômetro vêm prontos na própria lista (totalSeconds, timerState): nada de chamar /timer.
 */
export function TaskItem({
  task,
  category,
  goal,
  isCompleting,
  onComplete,
  onEdit,
  onDelete,
  onOpenTimer,
  headingLevel: Heading = 'h2',
  showPlannedDate = true,
}: TaskItemProps) {
  const isCompleted = task.status === 'COMPLETED'
  const priority = PRIORITY_STYLE[task.priority]
  const PriorityIcon = priority.icon
  const timerActive = task.timerState === 'RUNNING' || task.timerState === 'PAUSED'

  return (
    <Card className="flex items-start gap-2 p-2 sm:gap-3 sm:p-3">
      {isCompleted ? (
        <span className="flex size-11 shrink-0 items-center justify-center text-kpi-green">
          <CircleCheck className="size-6" aria-hidden="true" />
        </span>
      ) : (
        <button
          type="button"
          onClick={() => onComplete(task)}
          disabled={isCompleting}
          aria-label={`Concluir ${task.title}`}
          title="Concluir"
          className="group flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-kpi-green disabled:opacity-60"
        >
          <Circle className="size-6 group-hover:hidden" aria-hidden="true" />
          <CircleCheck className="hidden size-6 group-hover:block" aria-hidden="true" />
        </button>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-2">
        <Heading
          className={cn(
            'font-semibold break-words',
            isCompleted ? 'text-muted line-through' : 'text-fg',
          )}
        >
          {task.title}
        </Heading>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
          {category && (
            <li className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              <span className="sr-only">Categoria: </span>
              {category.name}
            </li>
          )}
          <li className="flex items-center gap-1">
            <PriorityIcon className={cn('size-3.5', priority.className)} aria-hidden="true" />
            <span className="sr-only">Prioridade: </span>
            {TASK_PRIORITY_LABELS[task.priority]}
          </li>
          {task.status !== 'PENDING' && (
            <li className="font-semibold text-fg">{TASK_STATUS_LABELS[task.status]}</li>
          )}
          {showPlannedDate && task.plannedDate && (
            <li className="flex items-center gap-1">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Data planejada: </span>
              {formatLocalDate(task.plannedDate)}
            </li>
          )}
          {goal && (
            <li className="flex min-w-0 items-center gap-1">
              <Target className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">Meta: </span>
              <span className="truncate">{goal.title}</span>
            </li>
          )}
          {task.totalSeconds > 0 && (
            <li className="flex items-center gap-1 tabular-nums">
              <Clock className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Tempo investido: </span>
              {formatDuration(task.totalSeconds)}
            </li>
          )}
          {timerActive && (
            <li className="flex items-center gap-1 font-semibold text-fg">
              <Timer
                className={cn(
                  'size-3.5 text-primary',
                  task.timerState === 'RUNNING' && 'animate-pulse motion-reduce:animate-none',
                )}
                aria-hidden="true"
              />
              <span className="sr-only">Cronômetro: </span>
              {TIMER_STATE_LABELS[task.timerState]}
            </li>
          )}
        </ul>
        {/* Cronometrar direto da lista (seção 5.1): o painel abre já com "Iniciar" em foco. */}
        {!isCompleted && (
          <button
            type="button"
            onClick={() => onOpenTimer(task)}
            // O nome acessível começa pelo texto visível (WCAG 2.5.3) e diz de qual tarefa é.
            aria-label={`${timerActive ? 'Cronômetro' : 'Iniciar cronômetro'} de ${task.title}`}
            className="-ml-1 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-3 text-sm font-semibold text-primary-solid hover:bg-primary-soft"
          >
            {timerActive ? (
              <Timer className="size-4" aria-hidden="true" />
            ) : (
              <Play className="size-4" aria-hidden="true" />
            )}
            {timerActive ? 'Cronômetro' : 'Iniciar cronômetro'}
          </button>
        )}
      </div>

      <div className="flex shrink-0">
        <IconButton
          label={`Editar ${task.title}`}
          icon={<Pencil className="size-4" />}
          onClick={() => onEdit(task)}
        />
        {onDelete && (
          <IconButton
            label={`Excluir ${task.title}`}
            icon={<Trash2 className="size-4" />}
            onClick={() => onDelete(task)}
            className="hover:text-danger"
          />
        )}
      </div>
    </Card>
  )
}
