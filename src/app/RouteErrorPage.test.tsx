import { screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { RouteErrorPage } from './RouteErrorPage'

function Broken({ error }: { error: Error }): never {
  throw error
}

function renderBrokenRoute(error: Error) {
  // O React registra no console todo erro capturado por um errorElement; aqui o erro é proposital.
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const router = createMemoryRouter([
    { path: '/', element: <Broken error={error} />, errorElement: <RouteErrorPage /> },
  ])
  return renderWithProviders(<RouterProvider router={router} />)
}

describe('Página de erro da tela', () => {
  it('deve mostrar uma mensagem humana e o botão Recarregar num erro inesperado', () => {
    renderBrokenRoute(new Error('Cannot read properties of undefined'))

    expect(screen.getByRole('heading', { name: 'Algo deu errado nesta tela' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recarregar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir para o Início' })).toHaveAttribute('href', '/')
    // Nada de texto técnico para o usuário.
    expect(screen.queryByText(/Cannot read properties/)).not.toBeInTheDocument()
  })

  it('deve explicar a falha ao baixar o código da tela (versão nova ou sem conexão)', () => {
    renderBrokenRoute(new Error('Failed to fetch dynamically imported module: /assets/x.js'))

    expect(
      screen.getByRole('heading', { name: 'Não foi possível abrir esta tela' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Pode haver uma versão nova do app/)).toBeInTheDocument()
  })
})
