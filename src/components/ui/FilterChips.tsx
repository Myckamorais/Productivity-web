import { cn } from '@/lib/cn'

export interface FilterChipOption<T extends string> {
  value: T
  label: string
  /** Quantidade opcional mostrada ao lado do rótulo, ex.: "Concluídas 3". */
  count?: number
}

interface FilterChipsProps<T extends string> {
  /** Nome do grupo, lido pelo leitor de tela (ex.: "Filtrar metas por status"). */
  label: string
  options: readonly FilterChipOption<T>[]
  value: T
  onChange: (value: T) => void
}

/**
 * Seletor em "chips" (como o "Hoje · Ontem · 7 dias" do template). Cada chip é um botão com
 * aria-pressed: o leitor de tela anuncia "Concluídas, pressionado". No celular a fileira rola para o
 * lado dentro dela mesma, sem criar rolagem horizontal na página.
 */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold',
              'transition-colors duration-150',
              selected
                ? 'border-primary-solid bg-primary-solid text-on-primary'
                : 'border-line bg-surface text-fg hover:bg-surface-muted',
            )}
          >
            {option.label}
            {/* Espaço para o leitor de tela ler "Concluídas 3", e não "Concluídas3". */}
            {option.count !== undefined && ' '}
            {option.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-xs tabular-nums',
                  selected ? 'bg-white/20' : 'bg-surface-muted text-muted',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
