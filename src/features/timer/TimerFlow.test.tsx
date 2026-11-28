import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { setMotivationEnabled } from '@/features/motivation/preferences'
import { buildCategory, buildGoal, buildTask } from '@/test/factories/catalog'
import { buildPausedTimer, buildRunningTimer } from '@/test/factories/timer'
import { mockCategoriesApi, mockGoalsApi } from '@/test/msw/catalogApi'
import { mockTasksApi } from '@/test/msw/tasksApi'
import { renderApp } from '@/test/render'

import { timeUpAlert } from './alerts'

/** Catálogo mínimo para a tela de tarefas abrir (toda tarefa tem categoria). */
function givenCatalog() {
  const estudos = buildCategory({ name: 'Estudos' })
  mockCategoriesApi([estudos])
  return { estudos }
}

/** Notificação e som não existem no jsdom: os testes só conferem que o aviso foi disparado. */
function spyOnAlerts() {
  return {
    prepare: vi.spyOn(timeUpAlert, 'prepare').mockImplementation(() => undefined),
    notify: vi.spyOn(timeUpAlert, 'notify').mockImplementation(() => undefined),
  }
}

function indicator() {
  return screen.findByRole('region', { name: 'Cronômetro ativo' })
}

function timerDialog() {
  return screen.findByRole('dialog', { name: 'Cronômetro' })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('Cronômetro', () => {
  it('deve iniciar um bloco de 30 min pelo painel e mostrar o indicador global', async () => {
    // Given
    const { estudos } = givenCatalog()
    const alerts = spyOnAlerts()
    const task = buildTask({ title: 'Estudar Spring', categoryId: estudos.id })
    const db = mockTasksApi([task])
    const { user } = renderApp('/tarefas')

    // When
    await user.click(
      await screen.findByRole('button', { name: 'Iniciar cronômetro de Estudar Spring' }),
    )
    const dialog = within(await timerDialog())
    await user.click(dialog.getByRole('button', { name: '30 min' }))
    expect(dialog.getByRole('timer')).toHaveTextContent('30:00')
    await user.click(dialog.getByRole('button', { name: 'Iniciar' }))

    // Then: a API recebeu a duração, o painel passa a "rodando" e o indicador aparece
    expect(await dialog.findByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(dialog.getByText('Rodando · restam do bloco de 30 min')).toBeInTheDocument()
    expect(db.timerCalls).toEqual([
      { action: 'start', taskId: task.id, body: { durationMinutes: 30 } },
    ])
    expect(alerts.prepare).toHaveBeenCalled()
    const bar = within(await indicator())
    expect(bar.getByText('Estudar Spring')).toBeInTheDocument()
    expect(bar.getByRole('button', { name: 'Pausar Estudar Spring' })).toBeInTheDocument()
  })

  it('deve iniciar o cronômetro livre sem enviar duração', async () => {
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const task = buildTask({ title: 'Estudar Spring', categoryId: estudos.id })
    const db = mockTasksApi([task])
    const { user } = renderApp('/tarefas')

    await user.click(
      await screen.findByRole('button', { name: 'Iniciar cronômetro de Estudar Spring' }),
    )
    const dialog = within(await timerDialog())
    // "Livre" já vem escolhido; Enter no painel inicia
    expect(dialog.getByRole('button', { name: 'Livre' })).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('{Enter}')

    expect(await dialog.findByText('Rodando · cronômetro livre')).toBeInTheDocument()
    expect(db.timerCalls).toEqual([{ action: 'start', taskId: task.id, body: undefined }])
  })

  it('deve fazer a contagem regressiva local a partir do restante informado pelo servidor', async () => {
    // Given: relógio falso, para "passar" o tempo sem esperar de verdade
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { estudos } = givenCatalog()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'RUNNING',
    })
    mockTasksApi([task], {
      timers: { [task.id]: buildRunningTimer(task.id, { remainingSeconds: 600 }) },
    })
    renderApp('/tarefas', { advanceTimers: vi.advanceTimersByTime })

    // When: abriu o app com a tarefa rodando (achada pela lista) e passaram 45 s
    // (menos de 1 min: a cada minuto o app reconsulta o servidor, que neste teste não anda sozinho)
    const bar = within(await indicator())
    expect(bar.getByText('10:00')).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(45_000))

    // Then
    expect(bar.getByText('09:15')).toBeInTheDocument()
    expect(bar.getByText('Restam')).toBeInTheDocument()
  })

  it('deve confirmar no servidor quando o tempo acaba e então avisar', async () => {
    // Given: um bloco com 3 s restantes
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { estudos } = givenCatalog()
    const alerts = spyOnAlerts()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'RUNNING',
    })
    const db = mockTasksApi([task], {
      timers: { [task.id]: buildRunningTimer(task.id, { remainingSeconds: 3 }) },
    })
    renderApp('/tarefas', { advanceTimers: vi.advanceTimersByTime })
    const bar = within(await indicator())
    const readsBefore = db.timerReads.length
    // No servidor, o bloco acaba e a tarefa fica pausada com 0 restante
    db.setTimer(task.id, buildPausedTimer(task.id, { remainingSeconds: 0, totalSeconds: 1800 }))

    // When: a contagem local chega a 0 (e a espera de confirmação passa)
    await act(() => vi.advanceTimersByTimeAsync(5_000))

    // Then: consultou o /timer, avisou (notificação + som), mostrou o toast e destacou o indicador
    await waitFor(() => expect(alerts.notify).toHaveBeenCalledWith('Estudar Spring'))
    expect(db.timerReads.length).toBeGreaterThan(readsBefore)
    expect(alerts.notify).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/^⏰ Tempo esgotado em “Estudar Spring”/)).toBeInTheDocument()
    expect(bar.getByText('Tempo esgotado')).toBeInTheDocument()
    expect(
      bar.getByRole('button', { name: 'Começar novo bloco em Estudar Spring' }),
    ).toBeInTheDocument()
  })

  it('deve reconsultar o cronômetro ao voltar para a aba e avisar se o tempo acabou enquanto isso', async () => {
    // Given: bloco rodando com bastante tempo; a aba vai para o segundo plano
    const { estudos } = givenCatalog()
    const alerts = spyOnAlerts()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'RUNNING',
    })
    const db = mockTasksApi([task], {
      timers: { [task.id]: buildRunningTimer(task.id, { remainingSeconds: 1200 }) },
    })
    renderApp('/tarefas')
    const bar = within(await indicator())
    expect(bar.getByText('Restam')).toBeInTheDocument()
    // Enquanto a aba estava escondida, o navegador congelou os timers e o bloco acabou no servidor
    db.setTimer(task.id, buildPausedTimer(task.id, { remainingSeconds: 0 }))

    // When: a aba volta a ficar visível
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    // Then
    expect(await bar.findByText('Tempo esgotado')).toBeInTheDocument()
    expect(alerts.notify).toHaveBeenCalledWith('Estudar Spring')
  })

  it('deve pausar pelo indicador e depois retomar de onde parou', async () => {
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'RUNNING',
    })
    const db = mockTasksApi([task], {
      timers: { [task.id]: buildRunningTimer(task.id, { remainingSeconds: 900 }) },
    })
    const { user } = renderApp('/tarefas')
    const bar = within(await indicator())

    await user.click(bar.getByRole('button', { name: 'Pausar Estudar Spring' }))

    expect(await bar.findByText('Pausada')).toBeInTheDocument()
    await user.click(bar.getByRole('button', { name: 'Retomar Estudar Spring' }))

    expect(await bar.findByRole('button', { name: 'Pausar Estudar Spring' })).toBeInTheDocument()
    expect(db.timerCalls).toEqual([
      { action: 'pause', taskId: task.id, body: undefined },
      // Sem duração: a API continua o mesmo bloco com o que sobrou
      { action: 'resume', taskId: task.id, body: undefined },
    ])
  })

  it('deve retomar continuando o bloco ou começando um bloco novo com outra duração', async () => {
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'PAUSED',
    })
    const db = mockTasksApi([task], {
      timers: { [task.id]: buildPausedTimer(task.id, { remainingSeconds: 300 }) },
    })
    const { user } = renderApp('/tarefas')

    // Retomar sem mudar nada: continua o bloco
    await user.click(await screen.findByRole('button', { name: 'Cronômetro de Estudar Spring' }))
    let dialog = within(await timerDialog())
    expect(dialog.getByRole('timer')).toHaveTextContent('05:00')
    expect(dialog.getByRole('button', { name: 'Continuar bloco' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(dialog.getByRole('button', { name: 'Retomar' }))
    await user.click(await dialog.findByRole('button', { name: 'Pausar' }))
    await dialog.findByRole('button', { name: 'Retomar' })

    // Retomar escolhendo 45 min: bloco novo
    dialog = within(await timerDialog())
    await user.click(dialog.getByRole('button', { name: '45 min' }))
    await user.click(dialog.getByRole('button', { name: 'Retomar' }))

    expect(await dialog.findByText('Rodando · restam do bloco de 45 min')).toBeInTheDocument()
    expect(db.timerCalls).toEqual([
      { action: 'resume', taskId: task.id, body: undefined },
      { action: 'pause', taskId: task.id, body: undefined },
      { action: 'resume', taskId: task.id, body: { durationMinutes: 45 } },
    ])
  })

  it('deve exigir uma nova duração para retomar quando o tempo do bloco acabou', async () => {
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'PAUSED',
    })
    const db = mockTasksApi([task], {
      timers: { [task.id]: buildPausedTimer(task.id, { remainingSeconds: 0, blockMinutes: 15 }) },
    })
    const { user } = renderApp('/tarefas')

    await user.click(await screen.findByRole('button', { name: 'Cronômetro de Estudar Spring' }))
    const dialog = within(await timerDialog())

    // Sem a opção de "continuar" (a API recusaria com 409); sugere repetir os 15 min
    expect(dialog.getByText(/O tempo do bloco acabou/)).toBeInTheDocument()
    expect(dialog.queryByRole('button', { name: 'Continuar bloco' })).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: '15 min' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(dialog.getByRole('button', { name: 'Começar novo bloco' }))

    expect(await dialog.findByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(db.timerCalls).toEqual([
      { action: 'resume', taskId: task.id, body: { durationMinutes: 15 } },
    ])
  })

  it('deve mostrar qual tarefa está rodando no 409 e oferecer ir até ela', async () => {
    // Given: "Ler artigo" rodando; o usuário tenta iniciar "Estudar Spring"
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const running = buildTask({
      title: 'Ler artigo',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'RUNNING',
    })
    const idle = buildTask({ title: 'Estudar Spring', categoryId: estudos.id })
    mockTasksApi([running, idle], {
      timers: { [running.id]: buildRunningTimer(running.id, { remainingSeconds: 900 }) },
    })
    const { user } = renderApp('/tarefas')

    // When
    await user.click(
      await screen.findByRole('button', { name: 'Iniciar cronômetro de Estudar Spring' }),
    )
    const dialog = within(await timerDialog())
    await user.click(dialog.getByRole('button', { name: 'Iniciar' }))

    // Then: explica e leva à tarefa que está rodando
    expect(await dialog.findByText(/O cronômetro de “Ler artigo” está rodando/)).toBeInTheDocument()
    // A mudança otimista foi desfeita: continua "não iniciada"
    expect(dialog.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Ir para “Ler artigo”' }))

    const switched = await timerDialog()
    expect(within(switched).getByText('Ler artigo')).toBeInTheDocument()
    expect(await within(switched).findByRole('button', { name: 'Pausar' })).toBeInTheDocument()
  })

  it('deve finalizar com a frase de motivação, o tempo investido e a comemoração da meta', async () => {
    // Given: a última tarefa da meta, rodando há 25 min
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const goal = buildGoal({ title: 'Aprender Spring', totalTasks: 2, progressPercent: 50 })
    const goals = mockGoalsApi([goal])
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      goalId: goal.id,
      status: 'IN_PROGRESS',
      timerState: 'RUNNING',
    })
    const db = mockTasksApi([task], {
      timers: {
        [task.id]: buildRunningTimer(task.id, { remainingSeconds: 300, totalSeconds: 1500 }),
      },
      // Ao concluir, a API passa a calcular a meta em 100%
      onComplete: () => {
        goals.goals = goals.goals.map((item) => ({ ...item, progressPercent: 100 }))
      },
    })
    const { user } = renderApp('/tarefas')

    // When
    await user.click(await screen.findByRole('button', { name: 'Cronômetro de Estudar Spring' }))
    const dialog = within(await timerDialog())
    await user.click(await dialog.findByRole('button', { name: 'Finalizar' }))

    // Then
    expect(
      await screen.findByText(/^✅ Estudar Spring concluída\. Foram 25min de foco\. .+/),
    ).toBeInTheDocument()
    expect(await screen.findByRole('status', { name: 'Meta batida' })).toHaveTextContent(
      'Aprender Spring',
    )
    expect(screen.queryByRole('dialog', { name: 'Cronômetro' })).not.toBeInTheDocument()
    expect(db.timerCalls).toEqual([{ action: 'finish', taskId: task.id, body: undefined }])
    // Concluída: some da lista o botão do cronômetro e o indicador
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Cronômetro de Estudar Spring' }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.queryByRole('region', { name: 'Cronômetro ativo' })).not.toBeInTheDocument()
  })

  it('deve finalizar só com o aviso simples quando as frases estão desligadas', async () => {
    setMotivationEnabled(false)
    const { estudos } = givenCatalog()
    spyOnAlerts()
    const task = buildTask({
      title: 'Estudar Spring',
      categoryId: estudos.id,
      status: 'IN_PROGRESS',
      timerState: 'PAUSED',
    })
    mockTasksApi([task], {
      timers: {
        [task.id]: buildPausedTimer(task.id, { remainingSeconds: 60, totalSeconds: 2700 }),
      },
    })
    const { user } = renderApp('/tarefas')

    await user.click(await screen.findByRole('button', { name: 'Cronômetro de Estudar Spring' }))
    await user.click(await within(await timerDialog()).findByRole('button', { name: 'Finalizar' }))

    expect(
      await screen.findByText('Tarefa “Estudar Spring” concluída. Tempo investido: 45min.'),
    ).toBeInTheDocument()
  })
})
