import { CircleCheck, ListChecks, Target, Timer, Trophy } from 'lucide-react'
import { Link } from 'react-router'

import { KpiCard } from '@/components/ui/KpiCard'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatDuration } from '@/lib/format'

import type { DashboardToday } from '../types'

/**
 * Os quatro indicadores de hoje (estilo do dashboard.png). Todos os números e percentuais vêm prontos
 * do /dashboard/today: aqui só se escolhe como mostrar cada um, inclusive quando a API OMITE o campo
 * (nada planejado → "—"; sem meta diária → convite para definir).
 */
export function TodayIndicators({ today }: { today: DashboardToday }) {
  return (
    <section aria-label="Indicadores de hoje">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <li>
          <KpiCard
            icon={CircleCheck}
            tone="indigo"
            label="Concluídas hoje"
            value={String(today.tasksCompleted)}
          >
            <p>{completedDetail(today.tasksCompleted)}</p>
          </KpiCard>
        </li>
        <li>
          <PlannedIndicator today={today} />
        </li>
        <li>
          <FocusIndicator today={today} />
        </li>
        <li>
          <KpiCard
            icon={Target}
            tone="red"
            label="Metas em andamento"
            value={String(today.goalsInProgress.length)}
          >
            <Link
              to="/metas"
              className="-my-2 inline-flex min-h-11 w-fit items-center font-semibold text-primary-solid hover:underline"
            >
              Ver metas
            </Link>
          </KpiCard>
        </li>
      </ul>
    </section>
  )
}

function completedDetail(count: number): string {
  if (count === 0) return 'Nenhuma ainda. Que tal a primeira?'
  return count === 1 ? '1 tarefa riscada da lista' : `${count} tarefas riscadas da lista`
}

/** Rendimento do planejado: planejadas para hoje concluídas ÷ planejadas para hoje. */
function PlannedIndicator({ today }: { today: DashboardToday }) {
  const percent = today.completionPercent
  // Ausente = nada planejado para hoje. "—" e não "0%": 0% daria a ideia errada de dia ruim.
  if (percent === undefined) {
    return (
      <KpiCard
        icon={ListChecks}
        tone="green"
        label="Rendimento do planejado"
        value="—"
        valueLabel="sem tarefas planejadas"
      >
        <p>Nada planejado para hoje.</p>
      </KpiCard>
    )
  }
  return (
    <KpiCard icon={ListChecks} tone="green" label="Rendimento do planejado" value={`${percent}%`}>
      <ProgressBar
        value={percent}
        label="Rendimento do planejado"
        barClassName="bg-kpi-green"
        className="mt-1"
      />
      <p className="tabular-nums">
        {today.plannedTasksCompleted} de {today.plannedTasks}{' '}
        {today.plannedTasks === 1 ? 'planejada concluída' : 'planejadas concluídas'}
      </p>
    </KpiCard>
  )
}

/** Foco de hoje × meta diária (a meta é opcional; o percentual pode passar de 100). */
function FocusIndicator({ today }: { today: DashboardToday }) {
  // Com 0 s, "0min" lê melhor do que "0s" num indicador do dia.
  const value = today.focusSeconds === 0 ? '0min' : formatDuration(today.focusSeconds)
  const goalMinutes = today.focusGoalMinutes
  const percent = today.focusPercent

  if (goalMinutes === undefined || percent === undefined) {
    return (
      <KpiCard icon={Timer} tone="amber" label="Foco de hoje" value={value}>
        <p>Sem meta diária de foco.</p>
        <Link
          to="/configuracoes"
          className="-my-2 inline-flex min-h-11 w-fit items-center font-semibold text-primary-solid hover:underline"
        >
          Definir meta diária
        </Link>
      </KpiCard>
    )
  }

  const goalText = formatDuration(goalMinutes * 60)
  return (
    <KpiCard icon={Timer} tone="amber" label="Foco de hoje" value={value}>
      <ProgressBar
        value={percent}
        label="Foco de hoje em relação à meta diária"
        barClassName="bg-kpi-amber"
        className="mt-1"
      />
      {percent >= 100 ? (
        <p className="flex items-center gap-1.5 font-semibold text-fg tabular-nums">
          <Trophy className="size-4 shrink-0 text-kpi-amber" aria-hidden="true" />
          Meta diária batida! {percent}% de {goalText}
        </p>
      ) : (
        <p className="tabular-nums">
          {percent}% da meta de {goalText}
        </p>
      )}
    </KpiCard>
  )
}
