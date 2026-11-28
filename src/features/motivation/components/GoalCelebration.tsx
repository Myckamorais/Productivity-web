import { Trophy, X } from 'lucide-react'
import { useEffect, useRef } from 'react'

interface GoalCelebrationProps {
  goalTitle: string
  phrase: string
  onClose: () => void
}

/**
 * Comemoração de meta batida (seção 5.2): cartão com troféu, nome da meta e uma frase.
 * - Não é modal: fica por cima, mas não trava o resto da tela nem rouba o foco do usuário;
 * - fecha com Esc, com o botão "Fechar" ou com um clique em qualquer lugar fora dele;
 * - a animação (cartão subindo + troféu pulando) some para quem pediu menos movimento ao sistema.
 */
export function GoalCelebration({ goalTitle, phrase, onClose }: GoalCelebrationProps) {
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!cardRef.current?.contains(event.target as Node)) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [onClose])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-60 flex justify-center px-4 sm:bottom-8">
      <div
        ref={cardRef}
        role="status"
        aria-label="Meta batida"
        className="pointer-events-auto relative w-full max-w-sm animate-celebrate overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl motion-reduce:animate-none"
      >
        <div className="h-1.5 bg-linear-to-r from-band-from to-band-to" aria-hidden="true" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar comemoração"
          className="absolute top-3 right-2 inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-fg"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <div className="flex flex-col items-center gap-3 px-6 pt-6 pb-6 text-center">
          <span className="flex size-16 animate-trophy items-center justify-center rounded-full bg-kpi-amber/15 text-kpi-amber motion-reduce:animate-none">
            <Trophy className="size-8" aria-hidden="true" />
          </span>
          <p className="text-lg font-bold text-fg">
            <span aria-hidden="true">🏆 </span>Meta “{goalTitle}” batida!
          </p>
          <p className="text-sm text-muted">{phrase}</p>
        </div>
      </div>
    </div>
  )
}
