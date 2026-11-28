import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  /** Ensine o próximo passo: "Crie a primeira tarefa para começar o dia." */
  description?: string
  /** Normalmente o botão que resolve o vazio (ex.: "Nova tarefa"). */
  action?: ReactNode
  className?: string
}

/** Estado vazio que ensina (seção 5.1): ícone, mensagem e a ação para sair do vazio. */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center sm:py-14', className)}
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-icon-circle text-white">
        <Icon className="size-7" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <h2 className="text-lg font-bold text-fg">{title}</h2>
      {description && <p className="max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
