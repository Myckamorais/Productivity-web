import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * Bloco cinza pulsando no lugar do conteúdo que ainda está carregando ("esqueleto"). Dá a sensação de
 * rapidez e evita a tela pular quando os dados chegam. Defina o tamanho com className (ex.: "h-4 w-32").
 * É decorativo (aria-hidden): quem anuncia o carregamento é o LoadingState em volta.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-md bg-surface-muted motion-reduce:animate-none',
        className,
      )}
    />
  )
}

interface LoadingStateProps {
  /** Texto lido pelo leitor de tela (fica invisível na tela). */
  label?: string
  /** Os esqueletos, no formato do conteúdo que vai aparecer. */
  children: ReactNode
}

/** Região de carregamento: mostra os esqueletos e avisa leitores de tela que está carregando. */
export function LoadingState({ label = 'Carregando…', children }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}
