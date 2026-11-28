import {
  CalendarDays,
  CircleCheck,
  CircleDot,
  CircleSlash,
  Pencil,
  Trash2,
  type LucideIcon,
} from 'lucide-react'

import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { formatLocalDate } from '@/lib/format'

import { GOAL_STATUS_LABELS, type Goal, type GoalStatus } from '../types'

/** Visual de cada status: ícone + texto (a cor nunca é a única pista) e a cor da barra. */
const STATUS_STYLE: Record<GoalStatus, { icon: LucideIcon; badge: string; bar: string }> = {
  IN_PROGRESS: { icon: CircleDot, badge: 'bg-primary-soft text-primary', bar: 'bg-primary' },
  COMPLETED: { icon: CircleCheck, badge: 'bg-kpi-green/15 text-kpi-green', bar: 'bg-kpi-green' },
  CANCELLED: { icon: CircleSlash, badge: 'bg-surface-muted text-muted', bar: 'bg-muted' },
}

interface GoalCardProps {
  goal: Goal
  onEdit: (goal: Goal) => void
  onDelete: (goal: Goal) => void
  onComplete: (goal: Goal) => void
  /** true enquanto ESTA meta está sendo concluída (mostra "Concluindo…" no botão dela). */
  isCompleting?: boolean
}

/**
 * Cartão de uma meta: título, status, prazo, descrição e a barra de progresso. Os números
 * ("2 de 5 tarefas · 40%") vêm prontos da API; o front só desenha.
 */
export function GoalCard({
  goal,
  onEdit,
  onDelete,
  onComplete,
  isCompleting = false,
}: GoalCardProps) {
  const style = STATUS_STYLE[goal.status]
  const StatusIcon = style.icon

  return (
    <Card className="flex h-full flex-col gap-3 sm:p-5">
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-1">
          <h2 className="text-base font-bold break-words text-fg">{goal.title}</h2>
          <span
            className={cn(
              'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
              style.badge,
            )}
          >
            <StatusIcon className="size-3.5" aria-hidden="true" />
            {/* Texto do selo em fg para garantir contraste; o ícone leva a cor do status. */}
            <span className="text-fg">{GOAL_STATUS_LABELS[goal.status]}</span>
          </span>
        </div>
        <div className="flex shrink-0">
          <IconButton
            label={`Editar ${goal.title}`}
            icon={<Pencil className="size-4" />}
            onClick={() => onEdit(goal)}
          />
          <IconButton
            label={`Excluir ${goal.title}`}
            icon={<Trash2 className="size-4" />}
            onClick={() => onDelete(goal)}
            className="hover:text-danger"
          />
        </div>
      </div>

      {goal.description && (
        <p className="line-clamp-2 text-sm text-muted" title={goal.description}>
          {goal.description}
        </p>
      )}

      {goal.deadline && (
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <CalendarDays className="size-4" aria-hidden="true" />
          Prazo: {formatLocalDate(goal.deadline)}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-1.5 pt-1">
        <div
          role="progressbar"
          aria-label={`Progresso da meta ${goal.title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={goal.progressPercent}
          className="h-2 overflow-hidden rounded-full bg-surface-muted"
        >
          <div
            className={cn('h-full rounded-full transition-[width] duration-300', style.bar)}
            style={{ width: `${goal.progressPercent}%` }}
          />
        </div>
        <p className="flex justify-between text-xs text-muted tabular-nums">
          <span>
            {goal.totalTasks === 0
              ? 'Nenhuma tarefa ligada ainda'
              : `${goal.completedTasks} de ${goal.totalTasks} ${goal.totalTasks === 1 ? 'tarefa' : 'tarefas'}`}
          </span>
          <span className="font-semibold text-fg">{goal.progressPercent}%</span>
        </p>
      </div>

      {/* Atalho para a ação mais comum: concluir sem abrir o formulário (menos cliques, seção 5.1). */}
      {goal.status === 'IN_PROGRESS' && (
        <Button
          variant="secondary"
          onClick={() => onComplete(goal)}
          isLoading={isCompleting}
          loadingText="Concluindo…"
          icon={<CircleCheck className="size-4 text-kpi-green" aria-hidden="true" />}
          // O nome acessível começa pelo texto visível (WCAG "label in name") e diz qual meta é.
          aria-label={`Concluir meta ${goal.title}`}
          className="w-full"
        >
          Concluir meta
        </Button>
      )}
    </Card>
  )
}
