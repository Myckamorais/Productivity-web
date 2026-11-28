import { screen, waitFor, within } from '@testing-library/react'
import { beforeAll, describe, expect, it } from 'vitest'

import { addDays, weekdayIndex } from '@/lib/localDate'
import { buildCategoryStat, buildDailyStats, buildReport } from '@/test/factories/reports'
import { mockReportsApi, type ReportRequest } from '@/test/msw/reportsApi'
import { renderApp } from '@/test/render'

/** "Hoje" dos testes: sábado, 28/11/2026 (a semana atual vai de 23 a 29/11). */
const TODAY = '2026-11-28'

/**
 * Imita o backend: devolve o período que contém a data pedida (sem data, o de hoje). Semanas passadas
 * vêm completas (7 dias decorridos); a atual, com 6. O ano de 2025 tem atividade em janeiro e março.
 */
function respondLikeBackend({ period, date }: ReportRequest) {
  const reference = date ?? TODAY
  if (period === 'WEEK') {
    const from = addDays(reference, -weekdayIndex(reference))
    const isCurrent = from === '2026-11-23'
    return buildReport({
      from,
      to: addDays(from, 6),
      daily: buildDailyStats(from, 7, { [addDays(from, 1)]: [1, 1800] }),
      summary: { elapsedDays: isCurrent ? 6 : 7 },
    })
  }
  if (period === 'MONTH') {
    return buildReport({
      period: 'MONTH',
      from: '2026-11-01',
      to: '2026-11-30',
      daily: buildDailyStats('2026-11-01', 30, { '2026-11-24': [1, 1800] }),
      summary: { elapsedDays: 28 },
    })
  }
  return buildReport({
    period: 'YEAR',
    from: '2025-01-01',
    to: '2025-12-31',
    daily: buildDailyStats('2025-01-01', 365, {
      '2025-01-10': [2, 3600],
      '2025-01-11': [1, 1800],
      '2025-03-02': [4, 7200],
    }),
    summary: { tasksCompleted: 7, focusSeconds: 12_600, elapsedDays: 365 },
  })
}

function indicator(label: string) {
  return screen.findByRole('group', { name: label })
}

/** Abre a tabela de um gráfico (pelo título do cartão) e devolve as linhas do corpo. */
async function openChartTable(
  user: ReturnType<typeof renderApp>['user'],
  chartTitle: string,
): Promise<string[][]> {
  const card = await screen.findByRole('region', { name: chartTitle })
  await user.click(within(card).getByText('Ver os dados em tabela'))
  const rows = within(within(card).getByRole('table')).getAllByRole('row').slice(1)
  return rows.map((row) => [
    within(row).getByRole('rowheader').textContent ?? '',
    within(row).getByRole('cell').textContent ?? '',
  ])
}

describe('Relatórios', () => {
  // A rota de Relatórios é carregada sob demanda (lazy). Na 1ª vez, o Vitest ainda precisa transformar
  // a tela e o Recharts, o que pode passar do tempo de espera do 1º teste. Carregar antes deixa esse
  // custo fora dos testes, que passam a medir só o comportamento da tela.
  beforeAll(async () => {
    await import('./ReportsPage')
  })

  it('deve mostrar o resumo do período atual que a API calculou', async () => {
    // Given
    mockReportsApi(() =>
      buildReport({
        summary: {
          tasksCompleted: 12,
          focusSeconds: 19_800,
          activeDays: 4,
          elapsedDays: 6,
          averageFocusSecondsPerDay: 3300,
        },
      }),
    )

    // When
    renderApp('/relatorios')

    // Then
    expect(await indicator('Tarefas concluídas')).toHaveTextContent('12')
    expect(await indicator('Tempo de foco')).toHaveTextContent('5h 30min')
    expect(await indicator('Dias ativos')).toHaveTextContent('4Dias ativosde 6 dias até agora')
    expect(await indicator('Média de foco por dia')).toHaveTextContent('55min')
    expect(screen.getByRole('heading', { name: '23 – 29 de nov. de 2026' })).toBeInTheDocument()
  })

  it('deve pedir o período atual sem data e não deixar avançar para o futuro', async () => {
    const api = mockReportsApi(respondLikeBackend)

    renderApp('/relatorios')

    expect(await screen.findByRole('heading', { name: '23 – 29 de nov. de 2026' })).toBeVisible()
    expect(api.requests[0]).toEqual({ period: 'WEEK', date: null })
    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Esta semana' })).not.toBeInTheDocument()
  })

  it('deve navegar para a semana anterior e voltar para a atual', async () => {
    // Given
    const api = mockReportsApi(respondLikeBackend)
    const { user, router } = renderApp('/relatorios')
    await screen.findByRole('heading', { name: '23 – 29 de nov. de 2026' })

    // When: volta uma semana
    await user.click(screen.getByRole('button', { name: 'Semana anterior' }))

    // Then: pede à API o dia antes do início (22/11) e mostra a semana passada
    expect(await screen.findByRole('heading', { name: '16 – 22 de nov. de 2026' })).toBeVisible()
    expect(api.requests.at(-1)).toEqual({ period: 'WEEK', date: '2026-11-22' })
    expect(router.state.location.search).toBe('?data=2026-11-22')
    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeEnabled()

    // When: atalho de volta ao período atual
    await user.click(screen.getByRole('button', { name: 'Esta semana' }))

    // Then
    expect(await screen.findByRole('heading', { name: '23 – 29 de nov. de 2026' })).toBeVisible()
    expect(router.state.location.search).toBe('')
  })

  it('deve avançar de uma semana passada para a seguinte', async () => {
    const api = mockReportsApi(respondLikeBackend)
    const { user } = renderApp('/relatorios?data=2026-11-10')
    await screen.findByRole('heading', { name: '9 – 15 de nov. de 2026' })

    await user.click(screen.getByRole('button', { name: 'Próxima semana' }))

    expect(await screen.findByRole('heading', { name: '16 – 22 de nov. de 2026' })).toBeVisible()
    expect(api.requests.at(-1)).toEqual({ period: 'WEEK', date: '2026-11-16' })
  })

  it('deve trocar para Mês mantendo a data de referência', async () => {
    // Given: vendo uma semana passada
    const api = mockReportsApi(respondLikeBackend)
    const { user, router } = renderApp('/relatorios?data=2026-11-10')
    await screen.findByRole('heading', { name: '9 – 15 de nov. de 2026' })

    // When
    await user.click(screen.getByRole('button', { name: 'Mês' }))

    // Then
    expect(await screen.findByRole('heading', { name: 'novembro de 2026' })).toBeVisible()
    expect(api.requests.at(-1)).toEqual({ period: 'MONTH', date: '2026-11-10' })
    expect(router.state.location.search).toBe('?periodo=mes&data=2026-11-10')
    expect(screen.getByRole('button', { name: 'Mês' })).toHaveAttribute('aria-pressed', 'true')
  })

  describe('gráficos', () => {
    it('deve mostrar no gráfico um ponto por dia da semana com os números da API', async () => {
      mockReportsApi(() =>
        buildReport({
          daily: buildDailyStats('2026-11-23', 7, {
            '2026-11-24': [1, 1800],
            '2026-11-26': [2, 5400],
          }),
        }),
      )
      const { user } = renderApp('/relatorios')

      const focus = await openChartTable(user, 'Tempo de foco por dia')
      expect(focus).toHaveLength(7)
      expect(focus[0]).toEqual(['seg., 23 de nov.', '0min'])
      expect(focus[1]).toEqual(['ter., 24 de nov.', '30min'])
      expect(focus[3]).toEqual(['qui., 26 de nov.', '1h 30min'])

      const tasks = await openChartTable(user, 'Tarefas concluídas por dia')
      expect(tasks.map((row) => row[1])).toEqual(['0', '1', '0', '2', '0', '0', '0'])
    })

    it('deve agrupar o ano por mês (12 pontos)', async () => {
      // Given: ano de 2025 vindo de um link salvo
      const api = mockReportsApi(respondLikeBackend)

      // When
      const { user } = renderApp('/relatorios?periodo=ano&data=2025-06-01')

      // Then
      expect(await screen.findByRole('heading', { name: '2025' })).toBeVisible()
      expect(api.requests[0]).toEqual({ period: 'YEAR', date: '2025-06-01' })
      const tasks = await openChartTable(user, 'Tarefas concluídas por mês')
      expect(tasks).toHaveLength(12)
      expect(tasks[0]).toEqual(['janeiro de 2025', '3'])
      expect(tasks[2]).toEqual(['março de 2025', '4'])
      const focus = await openChartTable(user, 'Tempo de foco por mês')
      expect(focus[0]).toEqual(['janeiro de 2025', '1h 30min'])
      expect(focus[2]).toEqual(['março de 2025', '2h'])
    })
  })

  it('deve listar as categorias na ordem do ranking da API', async () => {
    mockReportsApi(() =>
      buildReport({
        categories: [
          buildCategoryStat({
            categoryId: 1,
            name: 'Trabalho',
            tasksCompleted: 5,
            focusSeconds: 7200,
          }),
          buildCategoryStat({ categoryId: 2, name: 'Estudos', tasksCompleted: 1, focusSeconds: 0 }),
        ],
      }),
    )

    renderApp('/relatorios')

    const ranking = await screen.findByRole('list', { name: 'Ranking das categorias' })
    const items = within(ranking).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('1ºTrabalho5 tarefas · 2h de foco')
    expect(items[1]).toHaveTextContent('2ºEstudos1 tarefa · sem foco')
  })

  it('deve mostrar o estado vazio quando nada foi registrado no período', async () => {
    mockReportsApi(() =>
      buildReport({
        daily: buildDailyStats('2026-11-23', 7),
        categories: [],
        summary: {
          tasksCompleted: 0,
          focusSeconds: 0,
          activeDays: 0,
          averageFocusSecondsPerDay: 0,
        },
      }),
    )

    renderApp('/relatorios')

    expect(await screen.findByText('Nada registrado neste período')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir para Tarefas' })).toHaveAttribute(
      'href',
      '/tarefas',
    )
    expect(screen.queryByText('Ver os dados em tabela')).not.toBeInTheDocument()
    expect(await indicator('Tempo de foco')).toHaveTextContent('0min')
  })

  it('deve mostrar o erro e tentar de novo', async () => {
    mockReportsApi(() => buildReport({ summary: { tasksCompleted: 9 } }), {
      failFirstWith: 'Período inválido.',
    })
    const { user } = renderApp('/relatorios')

    expect(await screen.findByText('Período inválido.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    await waitFor(async () => expect(await indicator('Tarefas concluídas')).toHaveTextContent('9'))
  })
})
