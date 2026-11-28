import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

import { Logo } from '@/components/Logo'
import { IconButton } from '@/components/ui/Button'
import { useDialogBehavior } from '@/components/ui/useDialogBehavior'

import { SidebarNav } from './SidebarNav'

interface MobileNavDrawerProps {
  open: boolean
  onClose: () => void
}

/** Gaveta com a navegação no celular (abre pelo botão ☰ do cabeçalho). */
export function MobileNavDrawer({ open, onClose }: MobileNavDrawerProps) {
  if (!open) return null
  return createPortal(<DrawerContent onClose={onClose} />, document.body)
}

/** A partir desta largura (md do Tailwind) a barra lateral fixa aparece e a gaveta não faz sentido. */
const DESKTOP_QUERY = '(min-width: 768px)'

function DrawerContent({ onClose }: { onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialogBehavior(panelRef, { onClose })

  // Se a tela crescer com a gaveta aberta (girar o tablet), fecha: a barra lateral assume.
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const listener = (event: MediaQueryListEvent) => {
      if (event.matches) onClose()
    }
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        className="absolute inset-0 animate-fade-in bg-overlay"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        id="menu-celular"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        className="relative flex h-full w-72 max-w-[85vw] animate-fade-in flex-col bg-surface shadow-xl"
      >
        <div className="flex h-16 items-center justify-between border-b border-line pr-2 pl-4">
          <span className="flex items-center gap-2 font-bold text-fg">
            <Logo className="size-8" />
            Myck Productivity
          </span>
          <IconButton label="Fechar menu" icon={<X className="size-5" />} onClick={onClose} />
        </div>
        <div data-dialog-body className="flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav onNavigate={onClose} />
        </div>
      </div>
    </div>
  )
}
