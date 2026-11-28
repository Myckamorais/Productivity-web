import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ToastProvider } from './ToastProvider'
import { useToast } from './useToast'

function ToastButtons() {
  const toast = useToast()
  return (
    <>
      <button type="button" onClick={() => toast.success('Tarefa criada.')}>
        Criar
      </button>
      <button type="button" onClick={() => toast.error('Já existe uma categoria com esse nome.')}>
        Falhar
      </button>
    </>
  )
}

function renderToasts() {
  render(
    <ToastProvider>
      <ToastButtons />
    </ToastProvider>,
  )
}

describe('Avisos rápidos (toast)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('deve mostrar o aviso de sucesso como status', async () => {
    renderToasts()

    await userEvent.click(screen.getByRole('button', { name: 'Criar' }))

    expect(screen.getByRole('status')).toHaveTextContent('Tarefa criada.')
  })

  it('deve mostrar o aviso de erro como alerta', async () => {
    renderToasts()

    await userEvent.click(screen.getByRole('button', { name: 'Falhar' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Já existe uma categoria com esse nome.')
  })

  it('deve fechar o aviso pelo botão', async () => {
    renderToasts()
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }))

    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))

    expect(screen.queryByText('Tarefa criada.')).not.toBeInTheDocument()
  })

  it('deve sumir sozinho depois de alguns segundos', () => {
    // Given: relógio controlado pelo teste
    vi.useFakeTimers()
    renderToasts()
    act(() => screen.getByRole('button', { name: 'Criar' }).click())
    expect(screen.getByText('Tarefa criada.')).toBeInTheDocument()

    // When: passam 5 segundos
    act(() => vi.advanceTimersByTime(5000))

    // Then
    expect(screen.queryByText('Tarefa criada.')).not.toBeInTheDocument()
  })
})
