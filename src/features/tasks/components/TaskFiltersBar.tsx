import { SlidersHorizontal, X } from 'lucide-react'
import { useId, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { SelectField, TextField } from '@/components/ui/Field'
import { FilterChips, type FilterChipOption } from '@/components/ui/FilterChips'
import type { Category } from '@/features/categories/types'
import type { Goal } from '@/features/goals/types'
import { cn } from '@/lib/cn'

import type { TaskFilters, TaskStatus } from '../types'

type StatusFilter = 'ALL' | TaskStatus

const STATUS_OPTIONS: FilterChipOption<StatusFilter>[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'IN_PROGRESS', label: 'Em andamento' },
  { value: 'COMPLETED', label: 'Concluídas' },
]

interface TaskFiltersBarProps {
  filters: TaskFilters
  onChange: (filters: TaskFilters) => void
  categories: Category[]
  goals: Goal[]
  /** Mensagem quando "De" vem depois de "Até" (a lista nem é buscada). */
  dateRangeError?: string
}

/**
 * Filtros da lista: status em chips (sempre à mostra) e categoria, meta e intervalo de datas.
 * No celular os demais filtros ficam num painel que abre pelo botão "Filtros", para não empurrar a
 * lista para baixo; do tablet para cima ficam sempre visíveis.
 */
export function TaskFiltersBar({
  filters,
  onChange,
  categories,
  goals,
  dateRangeError,
}: TaskFiltersBarProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const extraCount = [filters.categoryId, filters.goalId, filters.from, filters.to].filter(
    (value) => value !== undefined,
  ).length
  const hasAnyFilter = extraCount > 0 || filters.status !== undefined

  const update = (changes: Partial<TaskFilters>) => onChange({ ...filters, ...changes })
  const toNumber = (value: string) => (value === '' ? undefined : Number(value))
  const toText = (value: string) => (value === '' ? undefined : value)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <FilterChips
            label="Filtrar tarefas por status"
            options={STATUS_OPTIONS}
            value={filters.status ?? 'ALL'}
            onChange={(value) => update({ status: value === 'ALL' ? undefined : value })}
          />
        </div>
        <Button
          variant="secondary"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          icon={<SlidersHorizontal className="size-4" aria-hidden="true" />}
          className="shrink-0 md:hidden"
        >
          Filtros{extraCount > 0 && ` (${extraCount})`}
        </Button>
      </div>

      <div
        id={panelId}
        role="group"
        aria-label="Mais filtros"
        className={cn(
          'grid gap-3 sm:grid-cols-2 md:grid md:grid-cols-4 md:items-start',
          open ? 'grid' : 'hidden',
        )}
      >
        <SelectField
          label="Categoria"
          value={filters.categoryId ?? ''}
          onChange={(event) => update({ categoryId: toNumber(event.target.value) })}
        >
          <option value="">Todas as categorias</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Meta"
          value={filters.goalId ?? ''}
          onChange={(event) => update({ goalId: toNumber(event.target.value) })}
        >
          <option value="">Todas as metas</option>
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Planejada de"
          type="date"
          value={filters.from ?? ''}
          onChange={(event) => update({ from: toText(event.target.value) })}
        />
        <TextField
          label="Até"
          type="date"
          value={filters.to ?? ''}
          error={dateRangeError}
          onChange={(event) => update({ to: toText(event.target.value) })}
        />
      </div>

      {hasAnyFilter && (
        <div>
          <Button
            variant="ghost"
            onClick={() => onChange({})}
            icon={<X className="size-4" aria-hidden="true" />}
            className="-ml-2"
          >
            Limpar filtros
          </Button>
        </div>
      )}
    </div>
  )
}
