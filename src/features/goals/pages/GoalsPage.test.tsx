import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { setMotivationEnabled } from '@/features/motivation/preferences'
import { buildGoal } from '@/test/factories/catalog'
import { mockGoalsApi } from '@/test/msw/catalogApi'
import { renderApp } from '@/test/render'

describe('Tela de metas', () => {
  it('deve mostrar cada meta com status, prazo e o progresso calculado pela API', async () => {
    mockGoalsApi([
      buildGoal({
        title: 'Aprender Spring',
        deadline: '2026-12-31',
        totalTasks: 5,
        completedTasks: 2,
        progressPercent: 40,
      }),
    ])

    renderApp('/metas')

    const card = (await screen.findByRole('heading', { name: 'Aprender Spring' })).closest('li')
    expect(card).not.toBeNull()
    const goal = within(card as HTMLElement)
    expect(goal.getByText('Em andamento')).toBeInTheDocument()
    expect(goal.getByText('Prazo: 31 de dez. de 2026')).toBeInTheDocument()
    expect(goal.getByText('2 de 5 tarefas')).toBeInTheDocument()
    expect(
      goal.getByRole('progressbar', { name: 'Progresso da meta Aprender Spring' }),
    ).toHaveAttribute('aria-valuenow', '40')
  })

  it('deve avisar quando a meta ainda não tem tarefas', async () => {
    mockGoalsApi([buildGoal({ title: 'Ler mais' })])

    renderApp('/metas')

    expect(await screen.findByText('Nenhuma tarefa ligada ainda')).toBeInTheDocument()
  })

  it('deve mostrar o estado vazio com o botão para criar a primeira', async () => {
    mockGoalsApi([])

    renderApp('/metas')

    expect(await screen.findByText('Nenhuma meta ainda')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar meta' })).toBeInTheDocument()
  })

  it('deve criar uma meta com prazo e descrição', async () => {
    // Given
    const db = mockGoalsApi([])
    const { user } = renderApp('/metas')
    await user.click(await screen.findByRole('button', { name: 'Nova meta' }))

    // When
    await user.type(screen.getByLabelText('Título'), 'Correr 5 km')
    await user.type(screen.getByLabelText('Descrição (opcional)'), 'Treinar 3x por semana')
    await user.type(screen.getByLabelText('Prazo (opcional)'), '2027-03-01')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Criar meta' }))

    // Then
    expect(await screen.findByText('Meta criada.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Correr 5 km' })).toBeInTheDocument()
    expect(db.requests).toEqual([
      {
        title: 'Correr 5 km',
        description: 'Treinar 3x por semana',
        deadline: '2027-03-01',
        status: 'IN_PROGRESS',
      },
    ])
  })

  it('deve mandar descrição e prazo vazios como null e não mostrar o status na criação', async () => {
    const db = mockGoalsApi([])
    const { user } = renderApp('/metas')
    await user.click(await screen.findByRole('button', { name: 'Nova meta' }))

    expect(screen.queryByLabelText('Status')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Título'), 'Meditar')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Criar meta' }))

    await screen.findByText('Meta criada.')
    expect(db.requests[0]).toMatchObject({ description: null, deadline: null })
  })

  it('deve apontar o título vazio sem chamar a API', async () => {
    const db = mockGoalsApi([])
    const { user } = renderApp('/metas')
    await user.click(await screen.findByRole('button', { name: 'Nova meta' }))

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Criar meta' }))

    expect(await screen.findByText('O título é obrigatório.')).toBeInTheDocument()
    expect(db.requests).toHaveLength(0)
  })

  it('deve comemorar quando o usuário marca a meta como Concluída', async () => {
    // Given
    mockGoalsApi([buildGoal({ title: 'Aprender Spring' })])
    const { user } = renderApp('/metas')
    await user.click(await screen.findByRole('button', { name: 'Editar Aprender Spring' }))

    // When
    await user.selectOptions(screen.getByLabelText('Status'), 'Concluída')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    // Then: comemoração com o nome da meta e uma frase; o cartão já aparece como concluída
    const celebration = await screen.findByRole('status', { name: 'Meta batida' })
    expect(celebration).toHaveTextContent('Meta “Aprender Spring” batida!')
    expect(await screen.findByText('Concluída')).toBeInTheDocument()

    // E fecha com Esc, sem atrapalhar a tela
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('status', { name: 'Meta batida' })).not.toBeInTheDocument()
  })

  it('não deve comemorar ao editar uma meta sem concluí-la', async () => {
    mockGoalsApi([buildGoal({ title: 'Aprender Spring' })])
    const { user } = renderApp('/metas')
    await user.click(await screen.findByRole('button', { name: 'Editar Aprender Spring' }))

    await user.type(screen.getByLabelText('Título'), ' Boot')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Meta atualizada.')).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Meta batida' })).not.toBeInTheDocument()
  })

  it('deve mostrar só o aviso simples quando as frases de motivação estão desligadas', async () => {
    setMotivationEnabled(false)
    mockGoalsApi([buildGoal({ title: 'Aprender Spring' })])
    const { user } = renderApp('/metas')
    await user.click(await screen.findByRole('button', { name: 'Editar Aprender Spring' }))

    await user.selectOptions(screen.getByLabelText('Status'), 'Concluída')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Meta “Aprender Spring” concluída.')).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Meta batida' })).not.toBeInTheDocument()
  })

  it('deve explicar na confirmação que as tarefas da meta continuam existindo', async () => {
    // Given
    mockGoalsApi([buildGoal({ title: 'Aprender Spring', totalTasks: 3 })])
    const { user } = renderApp('/metas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Excluir Aprender Spring' }))

    // Then
    const confirm = screen.getByRole('alertdialog', { name: 'Excluir a meta “Aprender Spring”?' })
    expect(confirm).toHaveAccessibleDescription(
      'Essa ação não pode ser desfeita. As 3 tarefas ligadas a ela continuam existindo, só ficam sem meta.',
    )

    // When: confirma
    await user.click(within(confirm).getByRole('button', { name: 'Excluir' }))

    // Then
    expect(await screen.findByText('Meta “Aprender Spring” excluída.')).toBeInTheDocument()
    expect(await screen.findByText('Nenhuma meta ainda')).toBeInTheDocument()
  })
  it('deve concluir a meta direto pelo cartão e comemorar', async () => {
    // Given
    const db = mockGoalsApi([buildGoal({ title: 'Ler 12 livros', deadline: '2026-12-31' })])
    const { user } = renderApp('/metas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Concluir meta Ler 12 livros' }))

    // Then: o PUT reenviou a meta inteira só com o status novo, e veio a comemoração
    expect(await screen.findByRole('status', { name: 'Meta batida' })).toHaveTextContent(
      'Meta “Ler 12 livros” batida!',
    )
    expect(db.requests).toEqual([
      { title: 'Ler 12 livros', description: null, deadline: '2026-12-31', status: 'COMPLETED' },
    ])
    expect(
      screen.queryByRole('button', { name: 'Concluir meta Ler 12 livros' }),
    ).not.toBeInTheDocument()
  })

  it('deve filtrar as metas por status, com a quantidade em cada filtro', async () => {
    // Given
    mockGoalsApi([
      buildGoal({ title: 'Correr' }),
      buildGoal({ title: 'Ler', status: 'COMPLETED' }),
      buildGoal({ title: 'Viajar', status: 'CANCELLED' }),
    ])
    const { user } = renderApp('/metas')
    const filters = within(await screen.findByRole('group', { name: 'Filtrar metas por status' }))
    expect(filters.getByRole('button', { name: 'Todas 3' })).toHaveAttribute('aria-pressed', 'true')

    // When
    await user.click(filters.getByRole('button', { name: 'Concluídas 1' }))

    // Then
    const list = within(screen.getByRole('list', { name: 'Metas' }))
    expect(list.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Ler'])
    expect(filters.getByRole('button', { name: 'Concluídas 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('deve oferecer voltar a ver todas quando o filtro não tem metas', async () => {
    mockGoalsApi([buildGoal({ title: 'Correr' })])
    const { user } = renderApp('/metas')

    await user.click(await screen.findByRole('button', { name: 'Canceladas 0' }))
    expect(screen.getByText('Nenhuma meta em “Canceladas”')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ver todas' }))

    expect(screen.getByRole('heading', { name: 'Correr' })).toBeInTheDocument()
  })
})
