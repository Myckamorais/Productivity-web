import type { LucideIcon } from 'lucide-react'

interface SectionHeaderProps {
  /** id do título: o cartão o usa em aria-labelledby para virar uma região com nome. */
  id: string
  icon: LucideIcon
  title: string
  description?: string
}

/** Cabeçalho dos cartões de Configurações: ícone em círculo (como nos cartões do template), título e frase. */
export function SectionHeader({ id, icon: Icon, title, description }: SectionHeaderProps) {
  return (
    <header className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-icon-circle text-white">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id={id} className="text-lg font-bold text-fg">
          {title}
        </h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
    </header>
  )
}
