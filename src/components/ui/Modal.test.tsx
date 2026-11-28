import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { TextField } from './Field'
import { Modal } from './Modal'

/** Tela mínima com um botão que abre o modal, para testar a ida e a volta do foco. */
function ModalHarness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Nova categoria</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Nova categoria">
        <TextField label="Nome" />
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('deve abrir com o foco no primeiro campo', async () => {
    render(<ModalHarness />)

    await userEvent.click(screen.getByRole('button', { name: 'Nova categoria' }))

    expect(screen.getByRole('dialog', { name: 'Nova categoria' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveFocus()
  })

  it('deve fechar com Esc e devolver o foco ao botão que o abriu', async () => {
    render(<ModalHarness />)
    const openButton = screen.getByRole('button', { name: 'Nova categoria' })
    await userEvent.click(openButton)

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(openButton).toHaveFocus()
  })

  it('deve fechar pelo botão Fechar', async () => {
    render(<ModalHarness />)
    await userEvent.click(screen.getByRole('button', { name: 'Nova categoria' }))

    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('não deve fechar com Esc quando não pode ser dispensado', async () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="Salvando" dismissible={false} />)

    await userEvent.keyboard('{Escape}')

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument()
  })
})

describe('ConfirmDialog', () => {
  const renderConfirm = (props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Excluir a meta?"
        description="As tarefas da meta continuam existindo, só ficam sem meta."
        confirmLabel="Excluir"
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...props}
      />,
    )
    return { onConfirm, onCancel }
  }

  it('deve explicar o que vai acontecer e começar com o foco em Cancelar', () => {
    renderConfirm()

    const dialog = screen.getByRole('alertdialog', { name: 'Excluir a meta?' })
    expect(dialog).toHaveAccessibleDescription(
      'As tarefas da meta continuam existindo, só ficam sem meta.',
    )
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
  })

  it('deve chamar onConfirm ao confirmar e onCancel ao cancelar', async () => {
    const { onConfirm, onCancel } = renderConfirm()

    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('deve travar os botões enquanto a ação está em andamento', () => {
    renderConfirm({ isConfirming: true })

    expect(screen.getByRole('button', { name: 'Aguarde…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
  })
})
