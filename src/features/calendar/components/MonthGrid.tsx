import { useRef, type KeyboardEvent } from 'react'

import type { Category } from '@/features/categories/types'
import type { Task } from '@/features/tasks/types'
import { cn } from '@/lib/cn'
import { formatLongLocalDate } from '@/lib/format'
import { addDays, monthOf, parseLocalDate, weekdayIndex } from '@/lib/localDate'

import { toWeeks } from '../monthGrid'

/** Cabeçalho das colunas: abreviado no computador, só a inicial no celular (7 colunas em 375 px). */
const WEEKDAYS = [
  { short: 'seg', letter: 'S', full: 'segunda-feira' },
  { short: 'ter', letter: 'T', full: 'terça-feira' },
  { short: 'qua', letter: 'Q', full: 'quarta-feira' },
  { short: 'qui', letter: 'Q', full: 'quinta-feira' },
  { short: 'sex', letter: 'S', full: 'sexta-feira' },
  { short: 'sáb', letter: 'S', full: 'sábado' },
  { short: 'dom', letter: 'D', full: 'domingo' },
]

/** Quantas tarefas cabem escritas numa célula (computador); o resto vira "+N". */
const VISIBLE_TASKS = 3

const tasksCount = (count: number) =>
  count === 0 ? 'sem tarefas' : count === 1 ? '1 tarefa' : `${count} tarefas`

interface MonthGridProps {
  /** Mês mostrado, "AAAA-MM" (os dias de fora dele aparecem apagados). */
  month: string
  /** Dias da grade (semanas inteiras de segunda a domingo). */
  days: string[]
  tasksByDay: Map<string, Task[]>
  categoriesById: Map<number, Category>
  selectedDay: string
  /** "Hoje" no fuso do usuário (vindo da API); ausente enquanto não se sabe. */
  today?: string
  onSelectDay: (day: string) => void
  onOpenTask: (task: Task) => void
  labelledBy: string
}

/**
 * Grade mensal. Cada dia é um botão que ocupa a célula inteira (alvo de toque grande no celular) e
 * seleciona o dia; a lista do dia aparece ao lado (computador) ou embaixo (celular).
 *
 * Teclado (padrão de "grade de datas" do WAI-ARIA): só o dia selecionado entra na ordem do Tab; as setas
 * andam um dia (← →) ou uma semana (↑ ↓), e Home/End vão ao início e ao fim da semana. Assim o Tab não
 * precisa passar por 42 botões para sair do calendário.
 *
 * No computador, a célula também mostra os títulos das tarefas: clicar num deles abre a tarefa. Esses
 * atalhos ficam fora da ordem do Tab (tabIndex -1): pelo teclado, a mesma tarefa é aberta pela lista do
 * dia, sem duplicar paradas.
 */
export function MonthGrid({
  month,
  days,
  tasksByDay,
  categoriesById,
  selectedDay,
  today,
  onSelectDay,
  onOpenTask,
  labelledBy,
}: MonthGridProps) {
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const first = days[0] ?? selectedDay
  const last = days.at(-1) ?? selectedDay

  const moveTo = (day: string) => {
    if (day < first || day > last) return
    onSelectDay(day)
    buttons.current.get(day)?.focus()
  }

  const onKeyDown = (event: KeyboardEvent, day: string) => {
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -weekdayIndex(day),
      End: 6 - weekdayIndex(day),
    }
    const offset = offsets[event.key]
    if (offset === undefined) return
    event.preventDefault()
    moveTo(addDays(day, offset))
  }

  return (
    <div role="grid" aria-labelledby={labelledBy} className="flex flex-col">
      <div role="row" className="grid grid-cols-7 border-b border-line">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday.full}
            role="columnheader"
            aria-label={weekday.full}
            className="py-2 text-center text-xs font-semibold text-muted uppercase"
          >
            <span aria-hidden="true" className="sm:hidden">
              {weekday.letter}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              {weekday.short}
            </span>
          </div>
        ))}
      </div>
      {toWeeks(days).map((week) => (
        <div key={week[0]} role="row" className="grid grid-cols-7">
          {week.map((day) => {
            const tasks = tasksByDay.get(day) ?? []
            const isSelected = day === selectedDay
            const isToday = day === today
            const inMonth = monthOf(day) === month
            const hidden = tasks.length - VISIBLE_TASKS
            return (
              <div
                key={day}
                role="gridcell"
                aria-selected={isSelected}
                className={cn(
                  'relative flex min-h-14 flex-col gap-1 border-b border-l border-line p-1 first:border-l-0 sm:min-h-20 md:min-h-28 md:p-1.5',
                  !inMonth && 'bg-surface-muted/50',
                  isSelected && 'bg-primary-soft',
                )}
              >
                {/* O botão cobre a célula inteira; o conteúdo visual fica por cima, sem capturar o clique. */}
                <button
                  ref={(element) => {
                    if (element) buttons.current.set(day, element)
                    else buttons.current.delete(day)
                  }}
                  type="button"
                  tabIndex={isSelected ? 0 : -1}
                  aria-label={`${formatLongLocalDate(day)}, ${tasksCount(tasks.length)}`}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => onSelectDay(day)}
                  onKeyDown={(event) => onKeyDown(event, day)}
                  className={cn(
                    'absolute inset-0 rounded-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                    isSelected && 'ring-2 ring-primary ring-inset',
                  )}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none relative flex size-7 items-center justify-center self-center rounded-full text-sm tabular-nums md:self-start',
                    isToday
                      ? 'bg-primary-solid font-bold text-on-primary'
                      : inMonth
                        ? 'text-fg'
                        : 'text-muted',
                  )}
                >
                  {parseLocalDate(day).getUTCDate()}
                </span>

                {/* Celular e tablet: bolinhas na cor da categoria (até 3) indicam que há tarefas. */}
                {tasks.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none relative flex items-center justify-center gap-0.5 md:hidden"
                  >
                    {tasks.slice(0, VISIBLE_TASKS).map((task) => (
                      <span
                        key={task.id}
                        className={cn(
                          'size-1.5 rounded-full',
                          task.status === 'COMPLETED' && 'opacity-40',
                        )}
                        style={{ backgroundColor: categoriesById.get(task.categoryId)?.color }}
                      />
                    ))}
                    {hidden > 0 && <span className="text-[10px] leading-none text-muted">+</span>}
                  </span>
                )}

                {/* Computador: os títulos, já na ordem da API (maior prioridade primeiro). */}
                {tasks.length > 0 && (
                  <ul className="relative hidden flex-col gap-0.5 md:flex">
                    {tasks.slice(0, VISIBLE_TASKS).map((task) => {
                      const done = task.status === 'COMPLETED'
                      return (
                        <li key={task.id} className="min-w-0">
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => onOpenTask(task)}
                            title={task.title}
                            className={cn(
                              'flex w-full items-center gap-1 truncate rounded border-l-3 bg-surface px-1.5 py-0.5 text-left text-xs shadow-xs hover:bg-surface-muted',
                              done ? 'text-muted line-through' : 'text-fg',
                            )}
                            style={{ borderLeftColor: categoriesById.get(task.categoryId)?.color }}
                          >
                            <span className="truncate">{task.title}</span>
                            {done && <span className="sr-only"> (concluída)</span>}
                          </button>
                        </li>
                      )
                    })}
                    {hidden > 0 && (
                      <li>
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => onSelectDay(day)}
                          className="px-1.5 text-xs font-semibold text-primary-solid hover:underline"
                        >
                          +{hidden} {hidden === 1 ? 'outra' : 'outras'}
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
