import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { setMotivationEnabled } from '@/features/motivation/preferences'
import { buildCategory, buildGoal, buildTask } from '@/test/factories/catalog'
import { mockCategoriesApi, mockGoalsApi } from '@/test/msw/catalogApi'
import { mockTasksApi } from '@/test/msw/tasksApi'
import { renderApp } from '@/test/render'

/** Cenário comum: duas categorias e uma meta em andamento. */
function givenCatalog() {
  const estudos = buildCategory({ name: 'Estudos', color: '#6366F1' })
  const trabalho = buildCategory({ name: 'Trabalho', color: '#F97316' })
  const spring = buildGoal({ title: 'Aprender Spring', totalTasks: 2, progressPercent: 50 })
  const categories = mockCategoriesApi([estudos, trabalho])
  const goals = mockGoalsApi([spring])
  return { estudos, trabalho, spring, categories, goals }
}

function taskList() {
  return screen.findByRole('list', { name: 'Tarefas' })
}

/** Só os itens de 1º nível da lista (cada cartão tem uma listinha interna com categoria, data...). */
function taskItems(list: HTMLElement) {
  return Array.from(list.children) as HTMLElement[]
}

function moreFilters() {
  return within(screen.getByRole('group', { name: 'Mais filtros' }))
}

describe('Tela de tarefas', () => {
  it('deve mostrar cada tarefa com categoria, prioridade, data, meta, tempo e cronômetro da própria lista', async () => {
    // Given
    const { estudos, spring } = givenCatalog()
    mockTasksApi([
      buildTask({
        title: 'Ler capítulo 3',
        categoryId: estudos.id,
        goalId: spring.id,
        priority: 'HIGH',
        plannedDate: '2026-11-30',
        totalSeconds: 5100,
        timerState: 'RUNNING',
        status: 'IN_PROGRESS',
      }),
    ])

    // When
    renderApp('/tarefas')

    // Then: tudo vem do GET /tasks (o MSW falharia o teste se a tela chamasse /timer)
    const [item] = taskItems(await taskList())
    expect(item).toHaveTextContent('Ler capítulo 3')
    expect(item).toHaveTextContent('Categoria: Estudos')
    expect(item).toHaveTextContent('Prioridade: Alta')
    expect(item).toHaveTextContent('Data planejada: 30 de nov. de 2026')
    expect(item).toHaveTextContent('Meta: Aprender Spring')
    expect(item).toHaveTextContent('Tempo investido: 1h 25min')
    expect(item).toHaveTextContent('Cronômetro: Rodando')
    expect(item).toHaveTextContent('Em andamento')
  })

  it('deve ensinar a criar uma categoria quando ainda não há nenhuma', async () => {
    mockCategoriesApi([])
    mockGoalsApi([])

    renderApp('/tarefas')

    expect(await screen.findByText('Crie uma categoria para começar')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir para Categorias' })).toHaveAttribute(
      'href',
      '/categorias',
    )
  })

  it('deve mostrar o estado vazio quando não há tarefas', async () => {
    givenCatalog()
    mockTasksApi([])

    renderApp('/tarefas')

    expect(await screen.findByText('Nenhuma tarefa ainda')).toBeInTheDocument()
  })

  it('deve filtrar por status, enviando o filtro à API e guardando-o na URL', async () => {
    // Given
    givenCatalog()
    const db = mockTasksApi([
      buildTask({ title: 'Pendente A' }),
      buildTask({ title: 'Feita B', status: 'COMPLETED' }),
    ])
    const { user, router } = renderApp('/tarefas')
    await taskList()

    // When
    await user.click(screen.getByRole('button', { name: 'Concluídas' }))

    // Then
    await waitFor(() =>
      expect(taskItems(screen.getByRole('list', { name: 'Tarefas' }))).toHaveLength(1),
    )
    expect(screen.getByText('Feita B')).toBeInTheDocument()
    expect(db.searches.at(-1)?.get('status')).toBe('COMPLETED')
    expect(router.state.location.search).toBe('?status=COMPLETED')
  })

  it('deve filtrar por categoria, meta e intervalo de datas', async () => {
    // Given
    const { estudos, spring } = givenCatalog()
    const db = mockTasksApi([
      buildTask({
        title: 'Certa',
        categoryId: estudos.id,
        goalId: spring.id,
        plannedDate: '2026-12-05',
      }),
      buildTask({
        title: 'Fora do prazo',
        categoryId: estudos.id,
        goalId: spring.id,
        plannedDate: '2027-01-10',
      }),
    ])
    const { user } = renderApp('/tarefas')
    await taskList()

    // When
    await user.selectOptions(moreFilters().getByLabelText('Categoria'), 'Estudos')
    await user.selectOptions(moreFilters().getByLabelText('Meta'), 'Aprender Spring')
    await user.type(screen.getByLabelText('Planejada de'), '2026-12-01')
    await user.type(screen.getByLabelText('Até'), '2026-12-31')

    // Then
    await waitFor(() => expect(screen.queryByText('Fora do prazo')).not.toBeInTheDocument())
    expect(screen.getByText('Certa')).toBeInTheDocument()
    const last = db.searches.at(-1)
    expect(last?.get('categoryId')).toBe(String(estudos.id))
    expect(last?.get('goalId')).toBe(String(spring.id))
    expect(last?.get('from')).toBe('2026-12-01')
    expect(last?.get('to')).toBe('2026-12-31')
  })

  it('deve avisar quando a data final vem antes da inicial, sem chamar a API', async () => {
    givenCatalog()
    const db = mockTasksApi([buildTask()])
    renderApp('/tarefas?de=2026-12-10&ate=2026-12-01')

    expect(
      await screen.findByText('A data final precisa ser igual ou depois da inicial.'),
    ).toBeInTheDocument()
    expect(db.searches).toHaveLength(0)
  })

  it('deve limpar os filtros', async () => {
    givenCatalog()
    mockTasksApi([buildTask({ title: 'Qualquer' })])
    const { user, router } = renderApp('/tarefas?status=COMPLETED')

    await user.click(await screen.findByRole('button', { name: 'Limpar filtros' }))

    expect(await screen.findByText('Qualquer')).toBeInTheDocument()
    expect(router.state.location.search).toBe('')
  })

  it('deve paginar a lista de 20 em 20', async () => {
    // Given: 25 tarefas
    givenCatalog()
    const db = mockTasksApi(
      Array.from({ length: 25 }, (_, index) =>
        buildTask({ title: `Tarefa ${String(index + 1).padStart(2, '0')}` }),
      ),
    )
    const { user } = renderApp('/tarefas')
    expect(await screen.findByText('Página 1 de 2 · 25 tarefas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()

    // When
    await user.click(screen.getByRole('button', { name: 'Próxima' }))

    // Then
    expect(await screen.findByText('Tarefa 21')).toBeInTheDocument()
    expect(screen.getByText('Página 2 de 2 · 25 tarefas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled()
    expect(db.searches.at(-1)?.get('page')).toBe('1')
  })

  it('deve criar uma tarefa rápida com título + Enter na categoria escolhida', async () => {
    // Given
    const { trabalho } = givenCatalog()
    const db = mockTasksApi([])
    const { user } = renderApp('/tarefas')
    const title = await screen.findByLabelText('Tarefa rápida')

    // When
    await user.selectOptions(
      within(title.closest('form') as HTMLElement).getByLabelText('Categoria'),
      'Trabalho',
    )
    await user.type(title, 'Responder e-mails{Enter}')

    // Then
    expect(await screen.findByText('Tarefa criada.')).toBeInTheDocument()
    expect(db.requests).toEqual([
      {
        title: 'Responder e-mails',
        description: null,
        categoryId: trabalho.id,
        goalId: null,
        priority: 'MEDIUM',
        plannedDate: null,
      },
    ])
    expect(title).toHaveValue('')
    expect(title).toHaveFocus()
    expect(await screen.findByText('Responder e-mails')).toBeInTheDocument()
  })

  it('deve criar pelo botão flutuante com o formulário completo', async () => {
    // Given
    const { estudos, spring } = givenCatalog()
    const db = mockTasksApi([])
    const { user } = renderApp('/tarefas')
    await screen.findByText('Nenhuma tarefa ainda')

    // When
    await user.click(screen.getByRole('button', { name: 'Nova tarefa' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nova tarefa' })
    const form = within(dialog)
    await user.type(form.getByLabelText('Título'), 'Revisar JPA')
    await user.selectOptions(form.getByLabelText('Categoria'), 'Estudos')
    await user.selectOptions(form.getByLabelText('Meta (opcional)'), 'Aprender Spring')
    await user.selectOptions(form.getByLabelText('Prioridade'), 'Alta')
    await user.type(form.getByLabelText('Data planejada (opcional)'), '2026-12-02')
    await user.click(form.getByRole('button', { name: 'Criar tarefa' }))

    // Then
    expect(await screen.findByText('Tarefa criada.')).toBeInTheDocument()
    expect(db.requests).toEqual([
      {
        title: 'Revisar JPA',
        description: null,
        categoryId: estudos.id,
        goalId: spring.id,
        priority: 'HIGH',
        plannedDate: '2026-12-02',
      },
    ])
  })

  it('deve pedir a categoria antes de enviar o formulário', async () => {
    givenCatalog()
    const db = mockTasksApi([])
    const { user } = renderApp('/tarefas')
    await screen.findByText('Nenhuma tarefa ainda')

    await user.click(screen.getByRole('button', { name: 'Nova tarefa' }))
    const form = within(await screen.findByRole('dialog', { name: 'Nova tarefa' }))
    await user.type(form.getByLabelText('Título'), 'Sem categoria')
    await user.click(form.getByRole('button', { name: 'Criar tarefa' }))

    expect(await form.findByText('Escolha uma categoria.')).toBeInTheDocument()
    expect(db.requests).toHaveLength(0)
  })

  it('deve editar mandando a tarefa inteira (meta "Sem meta" vira null)', async () => {
    // Given
    const { estudos, spring } = givenCatalog()
    const task = buildTask({
      title: 'Ler',
      categoryId: estudos.id,
      goalId: spring.id,
      priority: 'LOW',
      plannedDate: '2026-12-01',
    })
    const db = mockTasksApi([task])
    const { user } = renderApp('/tarefas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Editar Ler' }))
    const form = within(await screen.findByRole('dialog', { name: 'Editar tarefa' }))
    await user.clear(form.getByLabelText('Título'))
    await user.type(form.getByLabelText('Título'), 'Ler 20 páginas')
    await user.selectOptions(form.getByLabelText('Meta (opcional)'), 'Sem meta')
    await user.click(form.getByRole('button', { name: 'Salvar' }))

    // Then
    expect(await screen.findByText('Tarefa atualizada.')).toBeInTheDocument()
    expect(db.requests).toEqual([
      {
        title: 'Ler 20 páginas',
        description: null,
        categoryId: estudos.id,
        goalId: null,
        priority: 'LOW',
        status: 'PENDING',
        plannedDate: '2026-12-01',
      },
    ])
  })

  it('deve concluir direto da lista e mostrar a frase de motivação', async () => {
    // Given
    givenCatalog()
    const db = mockTasksApi([buildTask({ title: 'Estudar Spring' })])
    const { user } = renderApp('/tarefas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Concluir Estudar Spring' }))

    // Then
    expect(await screen.findByText(/^✅ Estudar Spring concluída\. .+/)).toBeInTheDocument()
    expect(db.completedIds).toHaveLength(1)
    expect(
      screen.queryByRole('button', { name: 'Concluir Estudar Spring' }),
    ).not.toBeInTheDocument()
  })

  it('deve desfazer a conclusão otimista e avisar quando a API recusa', async () => {
    givenCatalog()
    mockTasksApi([buildTask({ title: 'Estudar Spring' })], { failCompleteWith: 404 })
    const { user } = renderApp('/tarefas')

    await user.click(await screen.findByRole('button', { name: 'Concluir Estudar Spring' }))

    expect(await screen.findByText('Tarefa não encontrada.')).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Concluir Estudar Spring' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/✅/)).not.toBeInTheDocument()
  })

  it('deve comemorar a meta quando a tarefa concluída a leva a 100%', async () => {
    // Given: a meta está em 50% e, ao concluir a tarefa, a API passa a dizer 100%
    const { estudos, spring, goals } = givenCatalog()
    mockTasksApi([buildTask({ title: 'Última aula', categoryId: estudos.id, goalId: spring.id })], {
      onComplete: () => {
        goals.goals = goals.goals.map((goal) =>
          goal.id === spring.id ? { ...goal, completedTasks: 2, progressPercent: 100 } : goal,
        )
      },
    })
    const { user } = renderApp('/tarefas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Concluir Última aula' }))

    // Then
    expect(await screen.findByRole('status', { name: 'Meta batida' })).toHaveTextContent(
      'Meta “Aprender Spring” batida!',
    )
  })

  it('não deve comemorar quando a meta continua abaixo de 100%', async () => {
    const { estudos, spring } = givenCatalog()
    mockTasksApi([buildTask({ title: 'Aula 1', categoryId: estudos.id, goalId: spring.id })])
    const { user } = renderApp('/tarefas')

    await user.click(await screen.findByRole('button', { name: 'Concluir Aula 1' }))

    expect(await screen.findByText(/^✅ Aula 1 concluída/)).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Meta batida' })).not.toBeInTheDocument()
  })

  it('deve mostrar só o aviso simples quando as frases estão desligadas', async () => {
    setMotivationEnabled(false)
    givenCatalog()
    mockTasksApi([buildTask({ title: 'Estudar Spring' })])
    const { user } = renderApp('/tarefas')

    await user.click(await screen.findByRole('button', { name: 'Concluir Estudar Spring' }))

    expect(await screen.findByText('Tarefa “Estudar Spring” concluída.')).toBeInTheDocument()
  })

  it('deve concluir pelo formulário de edição também com a frase', async () => {
    givenCatalog()
    mockTasksApi([buildTask({ title: 'Ler' })])
    const { user } = renderApp('/tarefas')

    await user.click(await screen.findByRole('button', { name: 'Editar Ler' }))
    const form = within(await screen.findByRole('dialog', { name: 'Editar tarefa' }))
    await user.selectOptions(form.getByLabelText('Status'), 'Concluída')
    await user.click(form.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText(/^✅ Ler concluída/)).toBeInTheDocument()
  })

  it('deve excluir depois de confirmar, avisando que o tempo registrado também vai embora', async () => {
    // Given
    givenCatalog()
    mockTasksApi([buildTask({ title: 'Velha', totalSeconds: 2700 })])
    const { user } = renderApp('/tarefas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Excluir Velha' }))
    const confirm = screen.getByRole('alertdialog', { name: 'Excluir a tarefa “Velha”?' })

    // Then
    expect(confirm).toHaveAccessibleDescription(
      'Essa ação não pode ser desfeita. O tempo registrado nela (45min) também será apagado.',
    )
    await user.click(within(confirm).getByRole('button', { name: 'Excluir' }))
    expect(await screen.findByText('Tarefa “Velha” excluída.')).toBeInTheDocument()
    expect(await screen.findByText('Nenhuma tarefa ainda')).toBeInTheDocument()
  })

  it('deve ter o botão flutuante "Nova tarefa" em outras telas', async () => {
    givenCatalog()
    const { user } = renderApp('/metas')

    await user.click(await screen.findByRole('button', { name: 'Nova tarefa' }))

    expect(await screen.findByRole('dialog', { name: 'Nova tarefa' })).toBeInTheDocument()
  })
})
