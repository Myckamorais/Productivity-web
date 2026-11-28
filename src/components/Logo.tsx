import { cn } from '@/lib/cn'

interface LogoProps {
  className?: string
  /** Texto para leitores de tela. Vazio = decorativo (quando o nome já aparece ao lado). */
  title?: string
}

/**
 * Logo do Myck Productivity em SVG (D6), inspirado no logo.jpg: um círculo com seta (o ciclo do dia)
 * e um check (tarefa concluída). As cores vêm do tema (stroke-primary / stroke-fg), então o desenho
 * se adapta sozinho ao claro e ao escuro. O mesmo desenho está em public/favicon.svg.
 */
export function Logo({ className, title }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={cn('size-9', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d="M44.6 16A22 22 0 1 1 28.2 12.3" className="stroke-primary" strokeWidth="7" />
      <path d="M35.4 11 26 5.6 28.6 19.1Z" className="fill-primary" />
      <path
        d="M20.5 33.5 29 42.5 54 14.5"
        className="stroke-fg"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
