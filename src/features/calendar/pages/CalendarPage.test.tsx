import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { Task } from '@/features/tasks/types'
import { buildCategory, buildTask } from '@/test/factories/catalog'
import { TEST_TODAY } from '@/test/factories/dashboard'
import { mockCalendarApi } from '@/test/msw/calendarApi'
import { mockCategoriesApi, mockGoalsApi } from '@/test/msw/catalogApi'
import { mockDashboardApi } from '@/test/msw/dashboardApi'
import { mockTasksApi } from '@/test/msw/tasksApi'
import { renderApp } from '@/test/render'

/**
 * Cenário padrão: hoje é sábado, 28/11/2026 (vem do /dashboard/today), uma categoria e as tarefas
 * informadas, servidas pelo /calendar a partir do mesmo "banco" do /tasks.
 */
function givenCalendar(tasks: (estudosId: number) => Task[] = () => []) {
  const estudos = buildCategory({ name: 'Estudos', color: '#22C55E' })
  mockCategoriesApi([estudos])
  mockGoalsApi([])
  mockDashboardApi({ date: TEST_TODAY })
  const tasksDb = mockTasksApi(tasks(estudos.id))
  const calendarDb = mockCalendarApi(tasksDb)
  return { estudos, tasksDb, calendarDb }
}

function dayButton(name: string | RegExp) {
  return screen.findByRole('button', { name })
}

function dayPanel(title: string) {
  return screen.findByRole('region', { name: title })
}

describe('Calendário', () => {
  it('deve abrir no mês de hoje da API, buscando a grade de semanas inteiras', async () => {
    // Given
    const { calendarDb } = givenCalendar()

    // When
    renderApp('/calendario')

    // Then: novembro/2026 começa num domingo e termina numa segunda → 26/10 a 06/12
    expect(await screen.findByRole('heading', { name: 'novembro de 2026' })).toBeVisible()
    await waitFor(() =>
      expect(calendarDb.requests).toContainEqual({ from: '2026-10-26', to: '2026-12-06' }),
    )
    const today = await dayButton(/^sábado, 28 de novembro/)
    expect(today).toHaveAttribute('aria-current', 'date')
    expect(screen.getByRole('gridcell', { selected: true })).toContainElement(today)
    expect(await dayPanel('sábado, 28 de novembro')).toBeInTheDocument()
  })

  it('deve mostrar as tarefas no dia planejado, da maior para a menor prioridade', async () => {
    givenCalendar((estudos) => [
      buildTask({
        title: 'Baixa',
        categoryId: estudos,
        plannedDate: '2026-11-10',
        priority: 'LOW',
      }),
      buildTask({
        title: 'Alta',
        categoryId: estudos,
        plannedDate: '2026-11-10',
        priority: 'HIGH',
      }),
      buildTask({ title: 'Sem data', categoryId: estudos }),
    ])
    const { user } = renderApp('/calendario')

    // When: seleciona o dia 10
    await user.click(await dayButton('terça-feira, 10 de novembro, 2 tarefas'))

    // Then: a lista do dia segue a ordem da API; a tarefa sem data não aparece no calendário
    const panel = await dayPanel('terça-feira, 10 de novembro')
    const titles = within(within(panel).getByRole('list', { name: 'Tarefas do dia' }))
      .getAllByRole('heading')
      .map((heading) => heading.textContent)
    expect(titles).toEqual(['Alta', 'Baixa'])
    expect(screen.queryByText('Sem data')).not.toBeInTheDocument()
  })

  it('deve abrir a tarefa ao clicar nela na grade', async () => {
    givenCalendar((estudos) => [
      buildTask({ title: 'Ler capítulo 3', categoryId: estudos, plannedDate: '2026-11-05' }),
    ])
    const { user } = renderApp('/calendario')

    await user.click(await screen.findByRole('button', { name: 'Ler capítulo 3' }))

    const dialog = within(await screen.findByRole('dialog', { name: 'Editar tarefa' }))
    expect(dialog.getByLabelText('Título')).toHaveValue('Ler capítulo 3')
    expect(dialog.getByLabelText('Data planejada (opcional)')).toHaveValue('2026-11-05')
  })

  it('deve mostrar o estado vazio num dia sem tarefas', async () => {
    givenCalendar()
    const { user } = renderApp('/calendario')

    await user.click(await dayButton('quarta-feira, 2 de dezembro, sem tarefas'))

    const panel = await dayPanel('quarta-feira, 2 de dezembro')
    expect(within(panel).getByText('Nenhuma tarefa planejada para este dia')).toBeInTheDocument()
  })

  describe('navegação entre meses', () => {
    it('deve ir para o próximo mês e voltar para hoje', async () => {
      // Given
      const { calendarDb } = givenCalendar()
      const { user, router } = renderApp('/calendario')
      await screen.findByRole('heading', { name: 'novembro de 2026' })

      // When
      await user.click(screen.getByRole('button', { name: 'Próximo mês' }))

      // Then: dezembro/2026 vai de terça a quinta → grade de 30/11 a 03/01/2027
      expect(await screen.findByRole('heading', { name: 'dezembro de 2026' })).toBeVisible()
      expect(router.state.location.search).toBe('?mes=2026-12')
      await waitFor(() =>
        expect(calendarDb.requests).toContainEqual({ from: '2026-11-30', to: '2027-01-03' }),
      )
      // Fora do mês de hoje, o dia selecionado é o dia 1
      expect(await dayPanel('terça-feira, 1 de dezembro')).toBeInTheDocument()

      // When
      await user.click(screen.getByRole('button', { name: 'Hoje' }))

      // Then
      expect(await screen.findByRole('heading', { name: 'novembro de 2026' })).toBeVisible()
      expect(router.state.location.search).toBe('')
      expect(await dayPanel('sábado, 28 de novembro')).toBeInTheDocument()
    })

    it('deve atravessar a virada do ano e mostrar o ano no dia de outro ano', async () => {
      const { calendarDb } = givenCalendar()
      const { user } = renderApp('/calendario?mes=2027-01')
      expect(await screen.findByRole('heading', { name: 'janeiro de 2027' })).toBeVisible()
      expect(await dayPanel('sexta-feira, 1 de janeiro de 2027')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Mês anterior' }))

      expect(await screen.findByRole('heading', { name: 'dezembro de 2026' })).toBeVisible()
      await waitFor(() =>
        expect(calendarDb.requests).toEqual([
          { from: '2026-12-28', to: '2027-01-31' },
          { from: '2026-11-30', to: '2027-01-03' },
        ]),
      )
    })

    it('deve ignorar um mês inválido na URL e abrir no mês de hoje', async () => {
      givenCalendar()

      renderApp('/calendario?mes=2026-13')

      expect(await screen.findByRole('heading', { name: 'novembro de 2026' })).toBeVisible()
    })
  })

  it('deve andar pelos dias com as setas do teclado', async () => {
    // Given: foco no dia selecionado (hoje, 28/11)
    givenCalendar()
    const { user } = renderApp('/calendario')
    const today = await dayButton(/^sábado, 28 de novembro/)
    today.focus()

    // When: → (um dia) e ↓ (uma semana)
    await user.keyboard('{ArrowRight}')
    await user.keyboard('{ArrowDown}')

    // Then: 28/11 + 1 dia + 7 dias = 06/12, selecionado e focado
    const target = await dayButton(/^domingo, 6 de dezembro/)
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('tabindex', '0')
    expect(today).toHaveAttribute('tabindex', '-1')
    expect(await dayPanel('domingo, 6 de dezembro')).toBeInTheDocument()

    // When: ↓ de novo sairia da grade (13/12 não está nela): nada muda
    await user.keyboard('{ArrowDown}')
    expect(target).toHaveFocus()
  })

  it('deve criar uma tarefa rápida já no dia selecionado', async () => {
    // Given
    const { tasksDb } = givenCalendar()
    const { user } = renderApp('/calendario')
    await user.click(await dayButton(/^quinta-feira, 3 de dezembro/))

    // When
    await user.type(await screen.findByLabelText('Nova tarefa para este dia'), 'Revisar PR{Enter}')

    // Then: vai com a data do dia e aparece na grade
    expect(await screen.findByText('Tarefa criada.')).toBeInTheDocument()
    expect(tasksDb.requests[0]?.plannedDate).toBe('2026-12-03')
    expect(await dayButton('quinta-feira, 3 de dezembro, 1 tarefa')).toBeInTheDocument()
  })

  it('deve concluir pela lista do dia e atualizar o calendário', async () => {
    const { tasksDb } = givenCalendar((estudos) => [
      buildTask({ title: 'Ler capítulo 3', categoryId: estudos, plannedDate: TEST_TODAY }),
    ])
    const { user } = renderApp('/calendario')

    await user.click(await screen.findByRole('button', { name: 'Concluir Ler capítulo 3' }))

    expect(await screen.findByText(/^✅ Ler capítulo 3 concluída\. .+/)).toBeInTheDocument()
    expect(tasksDb.completedIds).toHaveLength(1)
    // A grade recarrega e a tarefa passa a constar como concluída
    expect(await screen.findByText('(concluída)')).toBeInTheDocument()
  })

  it('deve mostrar o erro e tentar de novo', async () => {
    // Given: a 1ª busca do calendário falha, a 2ª funciona
    const estudos = buildCategory()
    mockCategoriesApi([estudos])
    mockGoalsApi([])
    mockDashboardApi({ date: TEST_TODAY })
    const tasksDb = mockTasksApi([])
    mockCalendarApi(tasksDb, { failFirstWith: 'Não foi possível carregar o calendário.' })
    const { user } = renderApp('/calendario')

    // When
    expect(await screen.findByText('Não foi possível carregar o calendário.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    // Then
    expect(await dayButton(/^sábado, 28 de novembro/)).toBeInTheDocument()
  })
})
