import { CalendarPlus, Tags } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'

import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import type { Category } from '@/features/categories/types'
import type { Goal } from '@/features/goals/types'
import { QuickAddTask } from '@/features/tasks/components/QuickAddTask'
import { TaskItem } from '@/features/tasks/components/TaskItem'
import { useCompleteTask } from '@/features/tasks/hooks/useTasks'
import type { Task } from '@/features/tasks/types'
import { useTimer } from '@/features/timer/useTimer'
import { cn } from '@/lib/cn'
import { formatLongLocalDate } from '@/lib/format'

interface DayPanelProps {
  day: string
  /** Ano do dia, quando ele não é do ano de hoje (ex.: "sexta, 1 de janeiro de 2027"). */
  showYear: boolean
  tasks: Task[]
  categories: Category[]
  categoriesById: Map<number, Category>
  goalsById: Map<number, Goal>
  onOpenTask: (task: Task) => void
  className?: string
}

/**
 * Tarefas do dia selecionado no calendário, com as mesmas ações rápidas do Início (concluir, cronometrar
 * e abrir para editar) e a criação rápida já com a data do dia. É também o caminho pelo teclado e pelo
 * celular para abrir cada tarefa (no celular as células só mostram bolinhas).
 */
export function DayPanel({
  day,
  showYear,
  tasks,
  categories,
  categoriesById,
  goalsById,
  onOpenTask,
  className,
}: DayPanelProps) {
  const titleId = useId()
  const { openTimer } = useTimer()
  const completeMutation = useCompleteTask()
  const completingId = completeMutation.isPending ? completeMutation.variables.id : undefined
  const title = formatLongLocalDate(day) + (showYear ? ` de ${day.slice(0, 4)}` : '')

  return (
    <Card
      role="region"
      aria-labelledby={titleId}
      className={cn('flex flex-col gap-4 sm:p-5', className)}
    >
      <h2
        id={titleId}
        aria-live="polite"
        className="text-lg font-bold text-fg first-letter:uppercase"
      >
        {title}
      </h2>

      {categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="Crie uma categoria para começar"
          description="Toda tarefa pertence a uma categoria. Depois é só planejar os dias aqui."
          className="py-6"
          action={
            <Link
              to="/categorias"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover"
            >
              Ir para Categorias
            </Link>
          }
        />
      ) : (
        <>
          <QuickAddTask
            categories={categories}
            plannedDate={day}
            label="Nova tarefa para este dia"
            bare
          />
          {tasks.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              title="Nenhuma tarefa planejada para este dia"
              description="Anote no campo acima (título + Enter): a tarefa já entra neste dia."
              className="py-6"
            />
          ) : (
            <ul aria-label="Tarefas do dia" className="flex flex-col gap-2">
              {tasks.map((task) => (
                <li key={task.id}>
                  <TaskItem
                    task={task}
                    category={categoriesById.get(task.categoryId)}
                    goal={task.goalId !== null ? goalsById.get(task.goalId) : undefined}
                    isCompleting={completingId === task.id}
                    onComplete={(item) => completeMutation.mutate(item)}
                    onEdit={onOpenTask}
                    onOpenTimer={openTimer}
                    headingLevel="h3"
                    showPlannedDate={false}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  )
}
