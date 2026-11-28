import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '@/test/render'

const NAV_LABELS = [
  'Início',
  'Tarefas',
  'Metas',
  'Calendário',
  'Relatórios',
  'Categorias',
  'Configurações',
]

/** A barra lateral fixa (tablet/computador). No celular ela é escondida por CSS e vira a gaveta. */
function sidebarNav() {
  return screen.getByRole('navigation', { name: 'Navegação principal' })
}

describe('Layout base', () => {
  it('deve mostrar os 7 itens de navegação na ordem definida', () => {
    // Given / When
    renderApp('/')

    // Then
    const links = within(sidebarNav()).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(NAV_LABELS)
  })

  it('deve destacar o item da página atual e mostrar o título na faixa', () => {
    renderApp('/tarefas')

    expect(screen.getByRole('heading', { level: 1, name: 'Tarefas' })).toBeInTheDocument()
    expect(within(sidebarNav()).getByRole('link', { name: 'Tarefas' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(sidebarNav()).getByRole('link', { name: 'Início' })).not.toHaveAttribute(
      'aria-current',
    )
    expect(document.title).toBe('Tarefas · Myck Productivity')
  })

  it('deve trocar de página ao clicar num item da barra lateral', async () => {
    const { user } = renderApp('/')

    await user.click(within(sidebarNav()).getByRole('link', { name: 'Metas' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Metas' })).toBeInTheDocument()
  })

  it('deve recolher a barra lateral e lembrar a escolha', async () => {
    const { user } = renderApp('/')

    await user.click(screen.getByRole('button', { name: 'Recolher menu lateral' }))

    expect(screen.getByRole('button', { name: 'Expandir menu lateral' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(window.localStorage.getItem('myck-sidebar-collapsed')).toBe('true')
  })

  it('deve abrir a gaveta pelo botão de menu e fechá-la ao escolher um item', async () => {
    // Given: tela de celular, gaveta fechada
    const { user } = renderApp('/')
    const menuButton = screen.getByRole('button', { name: 'Abrir menu' })
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')

    // When: abre a gaveta e escolhe "Calendário"
    await user.click(menuButton)
    const drawer = screen.getByRole('dialog', { name: 'Menu' })
    await user.click(within(drawer).getByRole('link', { name: 'Calendário' }))

    // Then: navegou, a gaveta fechou e o foco voltou para o botão de menu
    expect(screen.getByRole('heading', { level: 1, name: 'Calendário' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
    expect(menuButton).toHaveFocus()
  })

  it('deve fechar a gaveta com a tecla Esc', async () => {
    const { user } = renderApp('/')
    await user.click(screen.getByRole('button', { name: 'Abrir menu' }))

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
  })

  it('deve abrir o menu do usuário com a opção Sair', async () => {
    const { user } = renderApp('/')

    await user.click(screen.getByRole('button', { name: /menu do usuário/i }))

    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
  })

  it('deve mostrar a página de não encontrada para um endereço inexistente', () => {
    renderApp('/nao-existe')

    expect(screen.getByRole('heading', { name: 'Não encontramos esta página' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar ao Início' })).toHaveAttribute('href', '/')
  })
})
