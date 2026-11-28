import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { mockPrefersDark } from '@/test/matchMedia'
import { renderApp } from '@/test/render'

function themeSwitch() {
  return screen.getByRole('switch', { name: 'Tema escuro' })
}

describe('Troca de tema', () => {
  it('deve começar no tema claro quando o sistema prefere claro e não há escolha salva', () => {
    mockPrefersDark(false)

    renderApp('/')

    expect(themeSwitch()).toHaveAttribute('aria-checked', 'false')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('deve seguir a preferência do sistema quando ela é o tema escuro', () => {
    mockPrefersDark(true)

    renderApp('/')

    expect(themeSwitch()).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement).toHaveClass('dark')
  })

  it('deve alternar para o escuro e lembrar a escolha no navegador', async () => {
    const { user } = renderApp('/')

    await user.click(themeSwitch())

    expect(themeSwitch()).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem('myck-theme')).toBe('dark')
  })

  it('deve voltar ao claro ao alternar de novo', async () => {
    const { user } = renderApp('/')

    await user.click(themeSwitch())
    await user.click(themeSwitch())

    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem('myck-theme')).toBe('light')
  })

  it('deve respeitar a escolha salva mesmo que o sistema prefira outro tema', () => {
    // Given: o usuário escolheu claro antes, mas o sistema está no escuro
    window.localStorage.setItem('myck-theme', 'light')
    mockPrefersDark(true)

    // When
    renderApp('/')

    // Then
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
