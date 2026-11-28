import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/lib/cn'

interface UserMenuProps {
  userName: string
  onLogout: () => void
}

/**
 * Menu do usuário: "nome ▾" → Sair. Padrão "disclosure" (botão que mostra/esconde uma lista): simples
 * e bem suportado por leitores de tela. Fecha com Esc, clique fora ou ao escolher a opção.
 */
export function UserMenu({ userName, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Menu do usuário ${userName}`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-1.5 text-sm text-muted hover:bg-surface-muted hover:text-fg sm:pr-3"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-icon-circle text-white">
          <UserRound className="size-4" aria-hidden="true" />
        </span>
        <span className="hidden max-w-40 truncate sm:inline">{userName}</span>
        <ChevronDown
          className={cn(
            'hidden size-4 transition-transform duration-150 sm:block',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute right-0 z-40 mt-2 w-56 animate-fade-in rounded-xl border border-line bg-surface p-2 shadow-lg"
        >
          <p className="truncate px-3 py-2 text-sm font-semibold text-fg">{userName}</p>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-fg hover:bg-surface-muted"
          >
            <LogOut className="size-4 text-primary" aria-hidden="true" />
            Sair
          </button>
        </div>
      )}
    </div>
  )
}
