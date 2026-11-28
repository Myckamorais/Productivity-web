import { cn } from '@/lib/cn'

interface ProgressBarProps {
  /** Percentual que a API calculou. Pode passar de 100 (ex.: foco acima da meta diária). */
  value: number
  /** Nome acessível, ex.: "Progresso da meta Aprender Spring". */
  label: string
  /** Cor da parte preenchida (classe do Tailwind, ex.: "bg-kpi-green"). */
  barClassName?: string
  className?: string
}

/**
 * Barra de progresso (metas, rendimento e foco do dia). Só desenha o número que recebe: o percentual
 * vem pronto da API. Acima de 100% a barra fica cheia, e o leitor de tela ouve o valor real
 * (aria-valuetext), já que aria-valuenow não pode passar do máximo.
 */
export function ProgressBar({
  value,
  label,
  barClassName = 'bg-primary',
  className,
}: ProgressBarProps) {
  const filled = Math.min(Math.max(value, 0), 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={filled}
      aria-valuetext={`${value}%`}
      className={cn('h-2 overflow-hidden rounded-full bg-surface-muted', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-300', barClassName)}
        style={{ width: `${filled}%` }}
      />
    </div>
  )
}
