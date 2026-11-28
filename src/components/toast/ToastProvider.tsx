import { CircleAlert, CircleCheck, Info, X, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { ToastContext, type ToastApi, type ToastMessage, type ToastTone } from './toast-context'

/** Erro fica mais tempo na tela: o usuário precisa ler o que deu errado. */
const DURATION_MS: Record<ToastTone, number> = { success: 5000, info: 5000, error: 8000 }

const TONE_STYLE: Record<ToastTone, { icon: LucideIcon; className: string; label: string }> = {
  success: { icon: CircleCheck, className: 'text-kpi-green', label: 'Sucesso' },
  error: { icon: CircleAlert, className: 'text-danger', label: 'Erro' },
  info: { icon: Info, className: 'text-primary', label: 'Aviso' },
}

/**
 * Guarda a fila de avisos e a desenha num canto fixo da tela (embaixo no celular, perto do polegar;
 * no alto à direita no computador). A região é "aria-live": leitores de tela anunciam cada aviso.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback((tone: ToastTone, message: string) => {
    const id = nextId.current++
    // No máximo 3 avisos ao mesmo tempo: os mais antigos saem primeiro.
    setToasts((current) => [...current, { id, tone, message }].slice(-3))
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message),
      info: (message) => show('info', message),
      dismiss,
    }),
    [show, dismiss],
  )

  return (
    <ToastContext value={api}>
      {children}
      <section
        aria-label="Avisos"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-60 flex flex-col gap-2 sm:inset-x-auto sm:top-20 sm:right-6 sm:bottom-auto sm:w-96"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </section>
    </ToastContext>
  )
}

function ToastItem({ toast, onDismiss }: { toast: ToastMessage; onDismiss: (id: number) => void }) {
  // Com o mouse ou o foco em cima, o aviso não some (dá tempo de ler; WCAG 2.2.1).
  const [paused, setPaused] = useState(false)
  const { icon: Icon, className, label } = TONE_STYLE[toast.tone]

  useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => onDismiss(toast.id), DURATION_MS[toast.tone])
    return () => window.clearTimeout(timer)
  }, [paused, toast.id, toast.tone, onDismiss])

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto flex animate-slide-in items-start gap-3 rounded-xl border border-line bg-surface p-3 pl-4 shadow-lg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon className={cn('mt-2.5 size-5 shrink-0', className)} aria-hidden="true" />
      <p className="flex-1 py-2.5 text-sm text-fg">
        <span className="sr-only">{label}: </span>
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={() => onDismiss(toast.id)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-fg"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
