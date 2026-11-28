import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Button } from './Button'

describe('Button', () => {
  it('deve chamar onClick ao ser clicado', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Salvar</Button>)

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('deve mostrar o texto de carregamento e bloquear novos cliques enquanto envia', async () => {
    // Given
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} isLoading loadingText="Salvando…">
        Salvar
      </Button>,
    )

    // When
    const button = screen.getByRole('button', { name: 'Salvando…' })
    await userEvent.click(button)

    // Then
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(onClick).not.toHaveBeenCalled()
  })

  it('não deve enviar o formulário por padrão (type="button")', () => {
    render(<Button>Cancelar</Button>)

    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveAttribute('type', 'button')
  })
})
