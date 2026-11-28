import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { buildCategory } from '@/test/factories/catalog'
import { mockCategoriesApi } from '@/test/msw/catalogApi'
import { apiUrl, server } from '@/test/msw/server'
import { renderApp } from '@/test/render'

function categoryList() {
  return screen.findByRole('list', { name: 'Categorias' })
}

describe('Tela de categorias', () => {
  it('deve listar as categorias com nome e ações', async () => {
    mockCategoriesApi([buildCategory({ name: 'Trabalho' }), buildCategory({ name: 'Estudos' })])

    renderApp('/categorias')

    const items = within(await categoryList()).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['Estudos', 'Trabalho'])
    expect(screen.getByRole('button', { name: 'Editar Estudos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Excluir Trabalho' })).toBeInTheDocument()
  })

  it('deve mostrar o estado vazio com o botão para criar a primeira', async () => {
    mockCategoriesApi([])

    renderApp('/categorias')

    expect(await screen.findByText('Nenhuma categoria ainda')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar categoria' })).toBeInTheDocument()
  })

  it('deve mostrar o erro e tentar de novo', async () => {
    // Given: a 1ª busca falha, a 2ª funciona
    let calls = 0
    server.use(
      http.get(apiUrl('/categories'), () => {
        calls++
        return calls === 1
          ? HttpResponse.json({ status: 404, message: 'Não encontrado.' }, { status: 404 })
          : HttpResponse.json([buildCategory({ name: 'Saúde' })])
      }),
    )
    const { user } = renderApp('/categorias')

    // When
    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }))

    // Then
    expect(await screen.findByText('Saúde')).toBeInTheDocument()
  })

  it('deve criar uma categoria com a cor escolhida e mostrá-la na lista', async () => {
    // Given
    const db = mockCategoriesApi([])
    const { user } = renderApp('/categorias')
    await user.click(await screen.findByRole('button', { name: 'Nova categoria' }))
    const dialog = screen.getByRole('dialog', { name: 'Nova categoria' })

    // When: digita o nome, escolhe "Verde" e salva
    await user.type(within(dialog).getByLabelText('Nome'), 'Saúde')
    await user.click(within(dialog).getByRole('radio', { name: 'Verde' }))
    await user.click(within(dialog).getByRole('button', { name: 'Criar categoria' }))

    // Then
    expect(await screen.findByText('Categoria criada.')).toBeInTheDocument()
    expect(within(await categoryList()).getByText('Saúde')).toBeInTheDocument()
    expect(db.requests).toEqual([{ name: 'Saúde', color: '#22C55E' }])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('deve abrir o formulário com o foco no nome e a primeira cor marcada', async () => {
    mockCategoriesApi([])
    const { user } = renderApp('/categorias')

    await user.click(await screen.findByRole('button', { name: 'Nova categoria' }))

    expect(screen.getByLabelText('Nome')).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'Índigo' })).toBeChecked()
  })

  it('deve apontar o nome vazio sem chamar a API', async () => {
    const db = mockCategoriesApi([])
    const { user } = renderApp('/categorias')
    await user.click(await screen.findByRole('button', { name: 'Nova categoria' }))

    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Criar categoria' }),
    )

    expect(await screen.findByText('O nome é obrigatório.')).toBeInTheDocument()
    expect(db.requests).toHaveLength(0)
  })

  it('deve mostrar no campo quando o nome já existe (409), sem diferenciar maiúsculas', async () => {
    mockCategoriesApi([buildCategory({ name: 'Estudos' })])
    const { user } = renderApp('/categorias')
    await user.click(await screen.findByRole('button', { name: 'Nova categoria' }))

    await user.type(screen.getByLabelText('Nome'), 'ESTUDOS')
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Criar categoria' }),
    )

    expect(await screen.findByText('Já existe uma categoria com esse nome.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('dialog', { name: 'Nova categoria' })).toBeInTheDocument()
  })

  it('deve editar nome e cor de uma categoria', async () => {
    // Given
    const estudos = buildCategory({ name: 'Estudos', color: '#6366F1' })
    const db = mockCategoriesApi([estudos])
    const { user } = renderApp('/categorias')
    await user.click(await screen.findByRole('button', { name: 'Editar Estudos' }))

    // When
    const name = screen.getByLabelText('Nome')
    expect(name).toHaveValue('Estudos')
    await user.clear(name)
    await user.type(name, 'Faculdade')
    await user.click(screen.getByRole('radio', { name: 'Azul' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    // Then
    expect(await screen.findByText('Categoria atualizada.')).toBeInTheDocument()
    expect(await screen.findByText('Faculdade')).toBeInTheDocument()
    expect(db.requests).toEqual([{ name: 'Faculdade', color: '#3B82F6' }])
  })

  it('deve excluir depois de confirmar', async () => {
    mockCategoriesApi([buildCategory({ name: 'Lazer' })])
    const { user } = renderApp('/categorias')

    await user.click(await screen.findByRole('button', { name: 'Excluir Lazer' }))
    const confirm = screen.getByRole('alertdialog', { name: 'Excluir a categoria “Lazer”?' })
    await user.click(within(confirm).getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText('Categoria “Lazer” excluída.')).toBeInTheDocument()
    expect(await screen.findByText('Nenhuma categoria ainda')).toBeInTheDocument()
  })

  it('não deve excluir quando o usuário cancela', async () => {
    const db = mockCategoriesApi([buildCategory({ name: 'Lazer' })])
    const { user } = renderApp('/categorias')

    await user.click(await screen.findByRole('button', { name: 'Excluir Lazer' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(db.categories).toHaveLength(1)
  })

  it('deve explicar por que não excluiu uma categoria com tarefas (409)', async () => {
    // Given: a categoria tem tarefas
    const trabalho = buildCategory({ name: 'Trabalho' })
    mockCategoriesApi([trabalho], { withTasks: [trabalho.id] })
    const { user } = renderApp('/categorias')

    // When
    await user.click(await screen.findByRole('button', { name: 'Excluir Trabalho' }))
    await user.click(screen.getByRole('button', { name: 'Excluir' }))

    // Then: aviso de erro com a explicação da API, e a categoria continua na lista
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Apague ou mude a categoria das tarefas antes.',
    )
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(within(await categoryList()).getByText('Trabalho')).toBeInTheDocument()
  })
})
