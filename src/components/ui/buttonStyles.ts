import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary-solid text-on-primary hover:bg-primary-solid-hover',
  secondary: 'border border-line bg-surface text-fg hover:bg-surface-muted',
  ghost: 'text-fg hover:bg-surface-muted',
  danger: 'bg-danger text-white hover:bg-danger-hover dark:text-page',
}

// Base comum. min-h-11 = 44 px: alvo de toque mínimo recomendado (seção 5.1).
const baseClasses =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ' +
  'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60'

/**
 * Classes do botão, separadas do componente para um LINK poder ter a cara de botão (ex.: "Abrir no
 * Telegram" é um <a>, não um <button>: abre outro site). Fica em arquivo próprio porque o ESLint
 * (react-refresh) pede que arquivos de componente exportem só componentes.
 */
export function buttonClasses(
  variant: ButtonVariant = 'primary',
  { fullWidth = false, className }: { fullWidth?: boolean; className?: string } = {},
): string {
  return cn(baseClasses, variantClasses[variant], fullWidth && 'w-full', className)
}
