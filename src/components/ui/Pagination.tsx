import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from './Button'

interface PaginationProps {
  /** Página atual, começando em 0 (como a API). */
  page: number
  totalPages: number
  totalElements: number
  /** Nome dos itens no plural, para o resumo ("57 tarefas"). */
  itemLabel: { singular: string; plural: string }
  onChange: (page: number) => void
  disabled?: boolean
}

/**
 * Paginação simples "Anterior / Próxima" com o resumo "Página 2 de 3 · 57 tarefas".
 * Para o usuário a contagem começa em 1; a API começa em 0, por isso o +1 só na exibição.
 */
export function Pagination({
  page,
  totalPages,
  totalElements,
  itemLabel,
  onChange,
  disabled = false,
}: PaginationProps) {
  const label = totalElements === 1 ? itemLabel.singular : itemLabel.plural
  return (
    <nav
      aria-label="Paginação"
      className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between"
    >
      <p className="text-sm text-muted tabular-nums" aria-live="polite">
        {totalPages > 1 && `Página ${page + 1} de ${totalPages} · `}
        {totalElements} {label}
      </p>
      {totalPages > 1 && (
        <div className="flex w-full gap-2 sm:w-auto">
          <Button
            variant="secondary"
            onClick={() => onChange(page - 1)}
            disabled={disabled || page === 0}
            icon={<ChevronLeft className="size-4" aria-hidden="true" />}
            className="flex-1 sm:flex-none"
          >
            Anterior
          </Button>
          <Button
            variant="secondary"
            onClick={() => onChange(page + 1)}
            disabled={disabled || page >= totalPages - 1}
            className="flex-1 flex-row-reverse sm:flex-none"
            icon={<ChevronRight className="size-4" aria-hidden="true" />}
          >
            Próxima
          </Button>
        </div>
      )}
    </nav>
  )
}
