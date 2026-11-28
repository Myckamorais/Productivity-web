import { useEffect, useEffectEvent, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface DialogBehaviorOptions {
  onClose: () => void
  /** false: Esc não fecha (ex.: enquanto uma ação está em andamento). */
  dismissible?: boolean
}

/**
 * Comportamento comum de janelas sobrepostas (modal, confirmação, gaveta do menu no celular):
 * - ao abrir: foco no elemento com data-autofocus ou no 1º focável; a página de fundo para de rolar;
 * - Esc fecha; Tab circula só dentro da janela;
 * - ao fechar: o foco volta para quem abriu (ex.: o botão ☰), para o teclado não "se perder".
 * Deve ser chamado por um componente que só existe enquanto a janela está aberta.
 */
export function useDialogBehavior(
  panelRef: RefObject<HTMLElement | null>,
  { onClose, dismissible = true }: DialogBehaviorOptions,
) {
  // useEffectEvent: função que sempre enxerga as props mais recentes (onClose, dismissible) sem
  // obrigar o efeito abaixo a ser refeito (o que roubaria o foco do usuário a cada renderização).
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && dismissible) {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key === 'Tab') trapFocus(event, panelRef.current)
  })

  // Roda uma vez ao abrir; o retorno do useEffect é a "limpeza", executada ao fechar.
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const panel = panelRef.current
    // Prioridade do foco inicial: elemento marcado com data-autofocus → 1º campo do conteúdo
    // (data-dialog-body, para não cair no "X" do cabeçalho) → 1º focável → a própria janela.
    const initial =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel?.querySelector('[data-dialog-body]')?.querySelector<HTMLElement>(FOCUSABLE) ??
      panel?.querySelector<HTMLElement>(FOCUSABLE) ??
      panel
    initial?.focus()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const listener = (event: KeyboardEvent) => handleKeyDown(event)
    document.addEventListener('keydown', listener)

    return () => {
      document.removeEventListener('keydown', listener)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [panelRef])
}

/** Mantém o Tab circulando entre os elementos focáveis da janela. */
function trapFocus(event: KeyboardEvent, panel: HTMLElement | null) {
  if (!panel) return
  const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (!first || !last) {
    event.preventDefault()
    return
  }
  if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
