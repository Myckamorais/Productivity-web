import type { ReactNode } from 'react'

import { Button } from './Button'
import { Modal } from './Modal'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  /** Diga o que VAI acontecer, ex.: "As tarefas desta meta continuam existindo, só ficam sem meta." */
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** "danger" para ações destrutivas (excluir, desvincular): botão vermelho. */
  tone?: 'danger' | 'primary'
  /** true enquanto a ação roda: botões travados e a janela não fecha no meio. */
  isConfirming?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Confirmação de ação (seção 5.1: ações destrutivas pedem confirmação).
 * O foco começa em "Cancelar": um Enter apressado não apaga nada.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  isConfirming = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      role="alertdialog"
      dismissible={!isConfirming}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={isConfirming} data-autofocus>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            isLoading={isConfirming}
            loadingText="Aguarde…"
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}
