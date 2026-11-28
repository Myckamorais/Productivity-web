import { CalendarDays, Target } from 'lucide-react'
import { Link } from 'react-router'

import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import type { Goal } from '@/features/goals/types'
import { formatLocalDate } from '@/lib/format'

const linkClass =
  'inline-flex min-h-11 items-center font-semibold text-primary-solid hover:underline'

/**
 * Metas em andamento com o progresso de cada uma (lista que já vem dentro do /dashboard/today). Versão
 * compacta do cartão da tela de Metas: só leitura, para acompanhar; editar e concluir ficam em Metas.
 */
export function GoalsInProgressCard({ goals }: { goals: Goal[] }) {
  return (
    <Card className="flex flex-col gap-4 sm:p-5">
      <h2 className="text-lg font-bold text-fg">Metas em andamento</h2>

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Nenhuma meta em andamento"
          description="Agrupe tarefas numa meta para acompanhar o progresso aqui."
          className="py-6 sm:py-8"
          action={
            <Link
              to="/metas"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover"
            >
              Criar uma meta
            </Link>
          }
        />
      ) : (
        <>
          <ul aria-label="Metas em andamento" className="flex flex-col gap-4">
            {goals.map((goal) => (
              <li key={goal.id} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="min-w-0 font-semibold break-words text-fg">{goal.title}</h3>
                  <span className="shrink-0 text-sm font-semibold text-fg tabular-nums">
                    {goal.progressPercent}%
                  </span>
                </div>
                <ProgressBar
                  value={goal.progressPercent}
                  label={`Progresso da meta ${goal.title}`}
                />
                <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted tabular-nums">
                  <span>
                    {goal.totalTasks === 0
                      ? 'Nenhuma tarefa ligada ainda'
                      : `${goal.completedTasks} de ${goal.totalTasks} ${goal.totalTasks === 1 ? 'tarefa' : 'tarefas'}`}
                  </span>
                  {goal.deadline && (
                    <span className="flex items-center gap-1">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      Prazo: {formatLocalDate(goal.deadline)}
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>
          <Link to="/metas" className={`${linkClass} self-start`}>
            Ver todas as metas
          </Link>
        </>
      )}
    </Card>
  )
}
