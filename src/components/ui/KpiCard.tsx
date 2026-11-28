import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { Card } from './Card'

/** As quatro cores dos indicadores (seção 5 das orientações): iguais nos dois temas. */
export type KpiTone = 'indigo' | 'red' | 'green' | 'amber'

// Classes escritas por inteiro (e não montadas com `bg-kpi-${tone}`): o Tailwind só gera as classes
// que encontra literalmente no código.
const TONE_STYLE: Record<KpiTone, { icon: string; border: string }> = {
  indigo: { icon: 'bg-kpi-indigo/15 text-kpi-indigo', border: 'border-b-kpi-indigo' },
  red: { icon: 'bg-kpi-red/15 text-kpi-red', border: 'border-b-kpi-red' },
  green: { icon: 'bg-kpi-green/15 text-kpi-green', border: 'border-b-kpi-green' },
  amber: { icon: 'bg-kpi-amber/15 text-kpi-amber', border: 'border-b-kpi-amber' },
}

interface KpiCardProps {
  icon: LucideIcon
  tone: KpiTone
  /** Rótulo embaixo do número; também é o nome do cartão para o leitor de tela. */
  label: string
  /** O número grande, já formatado ("3", "75%", "1h 25min", "—"). */
  value: string
  /**
   * Como o leitor de tela deve ler o valor, quando o texto visível não basta (ex.: "—" vira "sem
   * tarefas planejadas"). Sem ele, lê o próprio valor.
   */
  valueLabel?: string
  /** Detalhe abaixo do rótulo: "3 de 4 planejadas", barra de progresso, link... */
  children?: ReactNode
}

/**
 * Cartão de indicador no estilo do dashboard.png: ícone num quadrado de fundo claro da mesma cor, número
 * grande à direita, rótulo embaixo e borda inferior colorida. É um "group" com nome, para o leitor de
 * tela anunciar "Concluídas hoje, 3" como uma coisa só. A cor é só enfeite: o rótulo diz o que é.
 */
export function KpiCard({ icon: Icon, tone, label, value, valueLabel, children }: KpiCardProps) {
  const style = TONE_STYLE[tone]
  return (
    <Card
      role="group"
      aria-label={label}
      className={cn('flex h-full flex-col gap-2 border-b-4 sm:p-5', style.border)}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn('flex size-12 shrink-0 items-center justify-center rounded-lg', style.icon)}
        >
          <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="text-right text-3xl font-light text-fg tabular-nums sm:text-4xl">
          {valueLabel ? (
            <>
              <span aria-hidden="true">{value}</span>
              <span className="sr-only">{valueLabel}</span>
            </>
          ) : (
            value
          )}
        </p>
      </div>
      <p className="text-base text-fg">{label}</p>
      {children && <div className="flex flex-col gap-1.5 text-sm text-muted">{children}</div>}
    </Card>
  )
}
