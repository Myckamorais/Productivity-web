import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { setMotivationEnabled } from '@/features/motivation/preferences'
import { timeUpAlert } from '@/features/timer/alerts'
import { buildCategory, buildGoal, buildTask } from '@/test/factories/catalog'
import { TEST_TODAY } from '@/test/factories/dashboard'
import { buildPausedTimer } from '@/test/factories/timer'
import { mockCategoriesApi, mockGoalsApi } from '@/test/msw/catalogApi'
import { mockDashboardApi } from '@/test/msw/dashboardApi'
import { mockTasksApi } from '@/test/msw/tasksApi'
import { renderApp } from '@/test/render'

/** Catálogo mínimo: uma categoria (toda tarefa precisa de uma) e nenhuma meta. */
function givenCatalog() {
  const estudos = buildCategory({ name: 'Estudos' })
  mockCategoriesApi([estudos])
  mockGoalsApi([])
  return { estudos }
}

/** Cartão de um indicador, pelo rótulo ("Concluídas hoje", "Foco de hoje"...). */
function indicator(label: string) {
  return screen.findByRole('group', { name: label })
}

function todayList() {
  return screen.findByRole('list', { name: 'Tarefas de hoje' })
}

/** Só os itens de 1º nível da lista (cada cartão de tarefa tem uma listinha interna). */
function items(list: HTMLElement) {
  return Array.from(list.children) as HTMLElement[]
}

describe('Início', () => {
  describe('indicadores', () => {
    it('deve mostrar os números de hoje que a API calculou', async () => {
      // Given
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({
        tasksCompleted: 5,
        plannedTasks: 4,
        plannedTasksCompleted: 3,
        completionPercent: 75,
        focusSeconds: 5400,
        focusGoalMinutes: 120,
        focusPercent: 75,
        goalsInProgress: [buildGoal(), buildGoal({ title: 'Correr 10 km' })],
      })

      // When
      renderApp('/')

      // Then
      expect(await indicator('Concluídas hoje')).toHaveTextContent('5')
      const planned = await indicator('Rendimento do planejado')
      expect(planned).toHaveTextContent('75%')
      expect(planned).toHaveTextContent('3 de 4 planejadas concluídas')
      const focus = await indicator('Foco de hoje')
      expect(focus).toHaveTextContent('1h 30min')
      expect(focus).toHaveTextContent('75% da meta de 2h')
      expect(await indicator('Metas em andamento')).toHaveTextContent('2')
    })

    it('deve cumprimentar pelo primeiro nome e mostrar a data de hoje que veio da API', async () => {
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({ date: TEST_TODAY })

      renderApp('/')

      expect(await screen.findByRole('heading', { name: 'Olá, Ana!' })).toBeInTheDocument()
      expect(screen.getByText('sábado, 28 de novembro')).toBeInTheDocument()
    })

    it('deve mostrar "—" e não 0% quando não há tarefas planejadas para hoje', async () => {
      // Given: a API omite completionPercent quando nada foi planejado
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({ plannedTasks: 0, plannedTasksCompleted: 0, completionPercent: undefined })

      // When
      renderApp('/')

      // Then
      const planned = await indicator('Rendimento do planejado')
      expect(planned).toHaveTextContent('—')
      expect(planned).toHaveTextContent('Nada planejado para hoje.')
      expect(planned).not.toHaveTextContent('0%')
      // O leitor de tela não lê "travessão": ouve o que o símbolo quer dizer
      expect(within(planned).getByText('sem tarefas planejadas')).toBeInTheDocument()
    })

    it('deve convidar a definir a meta diária quando o usuário não tem uma', async () => {
      // Given: sem meta, a API omite focusGoalMinutes e focusPercent
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({
        focusSeconds: 1500,
        focusGoalMinutes: undefined,
        focusPercent: undefined,
      })

      // When
      renderApp('/')

      // Then
      const focus = await indicator('Foco de hoje')
      expect(focus).toHaveTextContent('25min')
      expect(focus).toHaveTextContent('Sem meta diária de foco.')
      expect(within(focus).getByRole('link', { name: 'Definir meta diária' })).toHaveAttribute(
        'href',
        '/configuracoes',
      )
      expect(within(focus).queryByRole('progressbar')).not.toBeInTheDocument()
    })

    it('deve comemorar a meta diária batida quando o foco passa de 100%', async () => {
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({ focusSeconds: 9360, focusGoalMinutes: 120, focusPercent: 130 })

      renderApp('/')

      const focus = await indicator('Foco de hoje')
      expect(focus).toHaveTextContent('Meta diária batida! 130% de 2h')
      // A barra fica cheia, mas o leitor de tela ouve o valor real
      const bar = within(focus).getByRole('progressbar')
      expect(bar).toHaveAttribute('aria-valuenow', '100')
      expect(bar).toHaveAttribute('aria-valuetext', '130%')
    })

    it('deve mostrar o erro e tentar de novo', async () => {
      // Given: a 1ª busca do resumo falha, a 2ª funciona
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({ tasksCompleted: 2 }, { failFirstWith: 'Fuso horário inválido.' })
      const { user } = renderApp('/')

      // When
      expect(await screen.findByText('Fuso horário inválido.')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

      // Then
      expect(await indicator('Concluídas hoje')).toHaveTextContent('2')
    })
  })

  describe('metas em andamento', () => {
    it('deve listar as metas em andamento com o progresso que veio da API', async () => {
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({
        goalsInProgress: [
          buildGoal({
            title: 'Aprender Spring',
            totalTasks: 5,
            completedTasks: 2,
            progressPercent: 40,
            deadline: '2026-12-31',
          }),
        ],
      })

      renderApp('/')

      const list = await screen.findByRole('list', { name: 'Metas em andamento' })
      expect(list).toHaveTextContent('Aprender Spring')
      expect(list).toHaveTextContent('2 de 5 tarefas')
      expect(list).toHaveTextContent('Prazo: 31 de dez. de 2026')
      expect(
        within(list).getByRole('progressbar', { name: 'Progresso da meta Aprender Spring' }),
      ).toHaveAttribute('aria-valuenow', '40')
    })

    it('deve convidar a criar uma meta quando não há nenhuma em andamento', async () => {
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi({ goalsInProgress: [] })

      renderApp('/')

      expect(await screen.findByText('Nenhuma meta em andamento')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Criar uma meta' })).toHaveAttribute('href', '/metas')
    })
  })

  describe('tarefas de hoje', () => {
    it('deve buscar as tarefas pela data de hoje da API e mostrar as pendentes primeiro', async () => {
      // Given
      const { estudos } = givenCatalog()
      const db = mockTasksApi([
        buildTask({
          title: 'Já feita',
          categoryId: estudos.id,
          plannedDate: TEST_TODAY,
          status: 'COMPLETED',
        }),
        buildTask({ title: 'Ler capítulo 3', categoryId: estudos.id, plannedDate: TEST_TODAY }),
        buildTask({ title: 'De amanhã', categoryId: estudos.id, plannedDate: '2026-11-29' }),
        buildTask({ title: 'Sem data', categoryId: estudos.id }),
      ])
      mockDashboardApi()

      // When
      renderApp('/')

      // Then
      const list = await todayList()
      expect(items(list).map((item) => item.querySelector('h3')?.textContent)).toEqual([
        'Ler capítulo 3',
        'Já feita',
      ])
      const search = db.searches.at(-1)
      expect(search?.get('from')).toBe(TEST_TODAY)
      expect(search?.get('to')).toBe(TEST_TODAY)
      // No Início todas são de hoje: a data não é repetida em cada tarefa
      expect(list).not.toHaveTextContent('Data planejada')
    })

    it('deve mostrar o estado vazio quando não há tarefas planejadas para hoje', async () => {
      givenCatalog()
      mockTasksApi([])
      mockDashboardApi()

      renderApp('/')

      expect(await screen.findByText('Nenhuma tarefa planejada para hoje')).toBeInTheDocument()
      expect(screen.getByLabelText('Nova tarefa para hoje')).toBeInTheDocument()
    })

    it('deve ensinar a criar uma categoria quando ainda não há nenhuma', async () => {
      mockCategoriesApi([])
      mockGoalsApi([])
      mockTasksApi([])
      mockDashboardApi()

      renderApp('/')

      expect(await screen.findByText('Crie uma categoria para começar')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Ir para Categorias' })).toHaveAttribute(
        'href',
        '/categorias',
      )
    })

    it('deve criar a tarefa rápida já planejada para hoje', async () => {
      // Given
      givenCatalog()
      const db = mockTasksApi([])
      mockDashboardApi({}, { tasksDb: db })
      const { user } = renderApp('/')

      // When
      await user.type(await screen.findByLabelText('Nova tarefa para hoje'), 'Revisar PR{Enter}')

      // Then
      expect(await screen.findByText('Tarefa criada.')).toBeInTheDocument()
      expect(db.requests[0]?.plannedDate).toBe(TEST_TODAY)
      expect(within(await todayList()).getByText('Revisar PR')).toBeInTheDocument()
    })

    it('deve concluir pelo Início com a frase de motivação e atualizar os indicadores', async () => {
      // Given: 2 planejadas para hoje, nenhuma concluída
      const { estudos } = givenCatalog()
      const db = mockTasksApi([
        buildTask({ title: 'Ler capítulo 3', categoryId: estudos.id, plannedDate: TEST_TODAY }),
        buildTask({ title: 'Fazer exercícios', categoryId: estudos.id, plannedDate: TEST_TODAY }),
      ])
      mockDashboardApi({}, { tasksDb: db })
      const { user } = renderApp('/')
      expect(await indicator('Rendimento do planejado')).toHaveTextContent('0 de 2')

      // When
      await user.click(await screen.findByRole('button', { name: 'Concluir Ler capítulo 3' }))

      // Then: frase de tarefa, sem "dia completo" (ainda falta uma)
      expect(await screen.findByText(/^✅ Ler capítulo 3 concluída\. .+/)).toBeInTheDocument()
      await waitFor(async () =>
        expect(await indicator('Rendimento do planejado')).toHaveTextContent('1 de 2'),
      )
      expect(screen.queryByText(/Dia completo/)).not.toBeInTheDocument()
      expect(db.completedIds).toHaveLength(1)
    })

    it('deve mostrar o aviso de dia completo ao concluir a última tarefa planejada', async () => {
      // Given: das 2 planejadas para hoje, 1 já está concluída
      const { estudos } = givenCatalog()
      const db = mockTasksApi([
        buildTask({
          title: 'Já feita',
          categoryId: estudos.id,
          plannedDate: TEST_TODAY,
          status: 'COMPLETED',
        }),
        buildTask({ title: 'Última do dia', categoryId: estudos.id, plannedDate: TEST_TODAY }),
      ])
      mockDashboardApi({}, { tasksDb: db })
      const { user } = renderApp('/')

      // When
      await user.click(await screen.findByRole('button', { name: 'Concluir Última do dia' }))

      // Then
      expect(await screen.findByText(/^✅ Última do dia concluída\. .+/)).toBeInTheDocument()
      expect(await screen.findByText(/^🎉 Dia completo! .+/)).toBeInTheDocument()
      await waitFor(async () =>
        expect(await indicator('Rendimento do planejado')).toHaveTextContent('100%'),
      )
    })

    it('deve mostrar só o aviso simples, sem dia completo, com as frases desligadas', async () => {
      setMotivationEnabled(false)
      const { estudos } = givenCatalog()
      const db = mockTasksApi([
        buildTask({ title: 'Última do dia', categoryId: estudos.id, plannedDate: TEST_TODAY }),
      ])
      mockDashboardApi({}, { tasksDb: db })
      const { user } = renderApp('/')

      await user.click(await screen.findByRole('button', { name: 'Concluir Última do dia' }))

      expect(await screen.findByText('Tarefa “Última do dia” concluída.')).toBeInTheDocument()
      // Espera o resumo recarregado (é nele que o dia aparece completo) antes de conferir a ausência
      await waitFor(async () =>
        expect(await indicator('Rendimento do planejado')).toHaveTextContent('100%'),
      )
      expect(screen.queryByText(/Dia completo/)).not.toBeInTheDocument()
    })

    it('deve mostrar o dia completo também ao finalizar a última tarefa pelo cronômetro', async () => {
      // Given: a única planejada de hoje está pausada no cronômetro
      vi.spyOn(timeUpAlert, 'prepare').mockImplementation(() => undefined)
      vi.spyOn(timeUpAlert, 'notify').mockImplementation(() => undefined)
      const { estudos } = givenCatalog()
      const task = buildTask({
        title: 'Estudar Spring',
        categoryId: estudos.id,
        plannedDate: TEST_TODAY,
        status: 'IN_PROGRESS',
        timerState: 'PAUSED',
      })
      const db = mockTasksApi([task], {
        timers: {
          [task.id]: buildPausedTimer(task.id, { remainingSeconds: 60, totalSeconds: 2700 }),
        },
      })
      mockDashboardApi({}, { tasksDb: db })
      const { user } = renderApp('/')

      // When
      await user.click(await screen.findByRole('button', { name: 'Cronômetro de Estudar Spring' }))
      const dialog = within(await screen.findByRole('dialog', { name: 'Cronômetro' }))
      await user.click(await dialog.findByRole('button', { name: 'Finalizar' }))

      // Then
      expect(
        await screen.findByText(/^✅ Estudar Spring concluída\. Foram 45min de foco\. .+/),
      ).toBeInTheDocument()
      expect(await screen.findByText(/^🎉 Dia completo! .+/)).toBeInTheDocument()
    })

    it('deve abrir o painel do cronômetro direto da lista de hoje', async () => {
      const { estudos } = givenCatalog()
      mockTasksApi([
        buildTask({ title: 'Ler capítulo 3', categoryId: estudos.id, plannedDate: TEST_TODAY }),
      ])
      mockDashboardApi()
      const { user } = renderApp('/')

      await user.click(
        await screen.findByRole('button', { name: 'Iniciar cronômetro de Ler capítulo 3' }),
      )

      const dialog = within(await screen.findByRole('dialog', { name: 'Cronômetro' }))
      expect(dialog.getByText('Ler capítulo 3')).toBeInTheDocument()
      expect(await dialog.findByRole('button', { name: 'Iniciar' })).toBeInTheDocument()
    })

    it('não deve oferecer excluir no Início (só concluir, cronometrar e editar)', async () => {
      const { estudos } = givenCatalog()
      mockTasksApi([
        buildTask({ title: 'Ler capítulo 3', categoryId: estudos.id, plannedDate: TEST_TODAY }),
      ])
      mockDashboardApi()

      renderApp('/')

      const list = await todayList()
      expect(
        within(list).getByRole('button', { name: 'Editar Ler capítulo 3' }),
      ).toBeInTheDocument()
      expect(
        within(list).queryByRole('button', { name: 'Excluir Ler capítulo 3' }),
      ).not.toBeInTheDocument()
    })
  })
})
