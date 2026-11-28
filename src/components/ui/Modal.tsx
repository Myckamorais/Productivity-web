import { X } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@/lib/cn'

import { IconButton } from './Button'
import { useDialogBehavior } from './useDialogBehavior'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children?: ReactNode
  /** Botões de ação. No celular ficam empilhados e com largura total (fáceis de tocar). */
  footer?: ReactNode
  /** false impede fechar com Esc, clique fora ou "X" (ex.: enquanto uma ação está em andamento). */
  dismissible?: boolean
  /** "alertdialog" para confirmações: o leitor de tela anuncia com mais ênfase. */
  role?: 'dialog' | 'alertdialog'
  className?: string
}

/**
 * Janela modal acessível (foco, Esc e Tab tratados pelo useDialogBehavior). Clique no fundo escuro
 * também fecha. No celular aparece como uma folha que sobe do rodapé, ocupando a largura toda.
 * Renderizada via portal no <body>, para não ser cortada por overflow/z-index de quem a usa.
 */
export function Modal(props: ModalProps) {
  if (!props.open) return null
  return createPortal(<ModalContent {...props} />, document.body)
}

function ModalContent({
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  role = 'dialog',
  className,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  useDialogBehavior(panelRef, { onClose, dismissible })

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-overlay sm:items-center sm:p-4"
      onMouseDown={(event) => {
        // Só fecha se o clique foi no fundo escuro, não dentro da janela.
        if (dismissible && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'flex max-h-[92dvh] w-full animate-slide-in flex-col rounded-t-2xl bg-surface shadow-xl',
          'sm:max-w-lg sm:rounded-2xl',
          className,
        )}
      >
        <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-lg font-bold text-fg">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-sm text-muted">
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <IconButton
              label="Fechar"
              icon={<X className="size-5" />}
              onClick={onClose}
              className="-mt-2 -mr-2"
            />
          )}
        </header>
        {children && (
          <div data-dialog-body className="overflow-y-auto px-5 py-2">
            {children}
          </div>
        )}
        {footer && (
          <footer className="flex flex-col-reverse gap-2 px-5 pt-3 pb-5 *:w-full sm:flex-row sm:justify-end sm:*:w-auto">
            {footer}
          </footer>
        )}
      </div>
    </div>
  )
}
