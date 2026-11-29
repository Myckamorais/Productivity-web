import { act, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { setMotivationEnabled } from '@/features/motivation/preferences'
import { buildCategory, buildTask } from '@/test/factories/catalog'
import { buildErrorResponse } from '@/test/factories/errorResponse'
import { TEST_LINKED_AT } from '@/test/factories/settings'
import { mockCategoriesApi, mockGoalsApi } from '@/test/msw/catalogApi'
import { mockDashboardApi } from '@/test/msw/dashboardApi'
import { mockSettingsApi, mockTelegramApi } from '@/test/msw/settingsApi'
import { apiUrl, server } from '@/test/msw/server'
import { mockTasksApi } from '@/test/msw/tasksApi'
import { renderApp } from '@/test/render'

// O fuso "do aparelho" vem do navegador, que muda de máquina para máquina: nos testes é combinado.
const { browserTimeZone } = vi.hoisted(() => ({
  browserTimeZone: vi.fn<() => string | undefined>(),
}))
vi.mock('@/lib/timezone', () => ({ getBrowserTimeZone: browserTimeZone }))

beforeEach(() => {
  browserTimeZone.mockReturnValue('America/Sao_Paulo')
})

afterEach(() => {
  vi.useRealTimers()
})

function settingsCard() {
  return screen.findByRole('region', { name: 'Fuso horário e meta de foco' })
}

function telegramCard() {
  return screen.findByRole('region', { name: 'Telegram' })
}

function motivationCard() {
  return screen.findByRole('region', { name: 'Motivação' })
}

/** Preenche um campo numérico: apaga o que havia e digita o novo valor. */
async function fill(user: ReturnType<typeof renderApp>['user'], field: HTMLElement, value: string) {
  await user.clear(field)
  if (value) await user.type(field, value)
}

describe('Configurações', () => {
  describe('fuso horário e meta de foco', () => {
    it('deve mostrar o fuso e a meta atuais do usuário', async () => {
      // Given: meta de 2h30 e fuso de São Paulo
      mockSettingsApi({ timeZone: 'America/Sao_Paulo', dailyFocusGoalMinutes: 150 })
      mockTelegramApi()

      // When
      renderApp('/configuracoes')

      // Then
      const card = within(await settingsCard())
      expect(await card.findByLabelText('Fuso horário')).toHaveValue('America/Sao_Paulo')
      expect(card.getByRole('switch', { name: 'Ter uma meta diária de foco' })).toBeChecked()
      expect(card.getByLabelText('Horas')).toHaveValue('2')
      expect(card.getByLabelText('Minutos')).toHaveValue('30')
    })

    it('deve salvar o fuso e a meta (horas e minutos viram minutos) e avisar', async () => {
      // Given
      const db = mockSettingsApi({ dailyFocusGoalMinutes: 120 })
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())

      // When
      await user.selectOptions(await card.findByLabelText('Fuso horário'), 'Europe/Lisbon')
      await fill(user, card.getByLabelText('Horas'), '1')
      await fill(user, card.getByLabelText('Minutos'), '30')
      await user.click(card.getByRole('button', { name: 'Salvar alterações' }))

      // Then: a API recebeu o fuso e UM número de minutos
      expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument()
      expect(db.requests).toEqual([{ timeZone: 'Europe/Lisbon', dailyFocusGoalMinutes: 90 }])
      expect(card.getByLabelText('Fuso horário')).toHaveValue('Europe/Lisbon')
    })

    it('deve remover a meta (omitindo o campo) quando a chave é desligada', async () => {
      const db = mockSettingsApi({ dailyFocusGoalMinutes: 120 })
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())

      await user.click(await card.findByRole('switch', { name: 'Ter uma meta diária de foco' }))
      expect(card.queryByLabelText('Horas')).not.toBeInTheDocument()
      await user.click(card.getByRole('button', { name: 'Salvar alterações' }))

      expect(await screen.findByText('Configurações salvas.')).toBeInTheDocument()
      expect(db.requests).toEqual([{ timeZone: 'America/Sao_Paulo' }])
      expect(db.requests[0]).not.toHaveProperty('dailyFocusGoalMinutes')
    })

    it('deve sugerir 1h ao ligar a meta de quem ainda não tem uma', async () => {
      // Given: a API omite dailyFocusGoalMinutes quando não há meta
      const db = mockSettingsApi({ dailyFocusGoalMinutes: undefined })
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())
      const toggle = await card.findByRole('switch', { name: 'Ter uma meta diária de foco' })
      expect(toggle).not.toBeChecked()

      // When
      await user.click(toggle)

      // Then: campos já preenchidos e o atalho "1h" destacado; salvar envia 60
      expect(card.getByLabelText('Horas')).toHaveValue('1')
      expect(card.getByLabelText('Minutos')).toHaveValue('0')
      expect(card.getByRole('button', { name: '1h' })).toHaveAttribute('aria-pressed', 'true')
      await user.click(card.getByRole('button', { name: 'Salvar alterações' }))
      await screen.findByText('Configurações salvas.')
      expect(db.requests[0]).toEqual({ timeZone: 'America/Sao_Paulo', dailyFocusGoalMinutes: 60 })
    })

    it('deve preencher os campos ao escolher um atalho de meta', async () => {
      mockSettingsApi({ dailyFocusGoalMinutes: 30 })
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())

      await user.click(await card.findByRole('button', { name: '4h' }))

      expect(card.getByLabelText('Horas')).toHaveValue('4')
      expect(card.getByLabelText('Minutos')).toHaveValue('0')
      expect(card.getByRole('button', { name: '4h' })).toHaveAttribute('aria-pressed', 'true')
      expect(card.getByRole('button', { name: '30min' })).toHaveAttribute('aria-pressed', 'false')
    })

    it.each([
      [
        'mais de 59 minutos',
        '1',
        '75',
        'Os minutos vão de 0 a 59. Para mais tempo, aumente as horas.',
      ],
      ['mais de 24 horas', '25', '0', 'A meta diária deve ter de 1 minuto a 24 horas.'],
      ['meta zerada', '0', '0', 'A meta diária deve ter de 1 minuto a 24 horas.'],
      ['letras no lugar de números', 'ab', '0', 'Digite as horas só com números, como 2.'],
    ])(
      'deve avisar antes de enviar quando a meta tem %s',
      async (_name, hours, minutes, message) => {
        const db = mockSettingsApi({ dailyFocusGoalMinutes: 120 })
        mockTelegramApi()
        const { user } = renderApp('/configuracoes')
        const card = within(await settingsCard())

        await fill(user, await card.findByLabelText('Horas'), hours)
        await fill(user, card.getByLabelText('Minutos'), minutes)
        await user.click(card.getByRole('button', { name: 'Salvar alterações' }))

        expect(await card.findByText(message)).toBeInTheDocument()
        expect(card.getByLabelText('Horas')).toBeInvalid()
        expect(db.requests).toHaveLength(0)
      },
    )

    it('deve mostrar sob a meta o erro que a API apontou em dailyFocusGoalMinutes', async () => {
      // Given: a API recusa (a tela deixou passar, ou as regras mudaram)
      mockSettingsApi(
        { dailyFocusGoalMinutes: 120 },
        {
          rejectWith: [
            {
              field: 'dailyFocusGoalMinutes',
              message: 'A meta diária de foco deve ser de 1 a 1440 minutos.',
            },
          ],
        },
      )
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())

      await user.click(await card.findByRole('button', { name: 'Salvar alterações' }))

      // Then: a mensagem da API aparece sob o par horas/minutos, e não como erro genérico
      expect(
        await card.findByText('A meta diária de foco deve ser de 1 a 1440 minutos.'),
      ).toBeInTheDocument()
      expect(card.getByLabelText('Horas')).toBeInvalid()
      expect(screen.queryByText('Configurações salvas.')).not.toBeInTheDocument()
    })

    it('deve mostrar sob o campo o erro que a API apontou no fuso', async () => {
      mockSettingsApi(
        {},
        { rejectWith: [{ field: 'timeZone', message: 'O fuso horário informado não existe.' }] },
      )
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())

      await user.click(await card.findByRole('button', { name: 'Salvar alterações' }))

      expect(await card.findByText('O fuso horário informado não existe.')).toBeInTheDocument()
      expect(card.getByLabelText('Fuso horário')).toBeInvalid()
    })

    it('deve oferecer o fuso do aparelho quando é diferente do salvo e usá-lo ao clicar', async () => {
      // Given: conta em Lisboa, aparelho em São Paulo
      mockSettingsApi({ timeZone: 'Europe/Lisbon' })
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())
      expect(await card.findByText('Este aparelho está no fuso America/Sao_Paulo.')).toBeVisible()

      // When
      await user.click(card.getByRole('button', { name: 'Usar o fuso deste aparelho' }))

      // Then
      expect(card.getByLabelText('Fuso horário')).toHaveValue('America/Sao_Paulo')
      expect(card.queryByText(/Este aparelho está no fuso/)).not.toBeInTheDocument()
    })

    it('deve manter na lista o fuso já salvo, mesmo que o navegador não o liste', async () => {
      // "Etc/GMT+3" é aceito pela API (Java) mas não vem em Intl.supportedValuesOf
      mockSettingsApi({ timeZone: 'Etc/GMT+3' })
      mockTelegramApi()

      renderApp('/configuracoes')

      const card = within(await settingsCard())
      expect(await card.findByLabelText('Fuso horário')).toHaveValue('Etc/GMT+3')
    })

    it('deve recarregar o Início depois de salvar (o "hoje" e a meta vêm da API)', async () => {
      // Given: o Início já foi aberto uma vez
      const estudos = buildCategory({ name: 'Estudos' })
      mockCategoriesApi([estudos])
      mockGoalsApi([])
      mockTasksApi([])
      mockTelegramApi()
      mockSettingsApi({ dailyFocusGoalMinutes: 120 })
      const dashboard = mockDashboardApi()
      const { user } = renderApp('/')
      await screen.findByRole('group', { name: 'Foco de hoje' })
      expect(dashboard.reads).toBe(1)
      const nav = screen.getByRole('navigation', { name: 'Navegação principal' })

      // When: vai a Configurações, salva e volta ao Início
      await user.click(within(nav).getByRole('link', { name: 'Configurações' }))
      const card = within(await settingsCard())
      await user.click(await card.findByRole('button', { name: '4h' }))
      await user.click(card.getByRole('button', { name: 'Salvar alterações' }))
      await screen.findByText('Configurações salvas.')
      await user.click(within(nav).getByRole('link', { name: 'Início' }))

      // Then: o Início buscou os números de novo
      await screen.findByRole('group', { name: 'Foco de hoje' })
      await waitFor(() => expect(dashboard.reads).toBe(2))
    })

    it('deve mostrar o erro e permitir tentar de novo quando o usuário não carrega', async () => {
      // Given: a 1ª chamada a /users/me falha
      mockTelegramApi()
      server.use(
        http.get(
          apiUrl('/users/me'),
          () =>
            HttpResponse.json(
              buildErrorResponse({ status: 400, message: 'Não foi possível carregar seus dados.' }),
              { status: 400 },
            ),
          { once: true },
        ),
      )
      const { user } = renderApp('/configuracoes')
      const card = within(await settingsCard())

      // When
      expect(await card.findByText('Não foi possível carregar seus dados.')).toBeInTheDocument()
      await user.click(card.getByRole('button', { name: 'Tentar de novo' }))

      // Then
      expect(await card.findByLabelText('Fuso horário')).toBeInTheDocument()
    })
  })

  describe('Telegram', () => {
    it('deve mostrar desde quando a conta está vinculada, no fuso do usuário', async () => {
      mockSettingsApi()
      mockTelegramApi({ linked: true, linkedAt: TEST_LINKED_AT })

      renderApp('/configuracoes')

      const card = within(await telegramCard())
      expect(await card.findByText('Vinculado desde 26 de nov. de 2026')).toBeInTheDocument()
      expect(card.getByRole('button', { name: 'Desvincular' })).toBeInTheDocument()
      expect(card.queryByRole('button', { name: 'Vincular ao Telegram' })).not.toBeInTheDocument()
    })

    it('deve oferecer o botão de vincular quando a conta não está vinculada', async () => {
      mockSettingsApi()
      mockTelegramApi({ linked: false })

      renderApp('/configuracoes')

      const card = within(await telegramCard())
      expect(await card.findByRole('button', { name: 'Vincular ao Telegram' })).toBeInTheDocument()
      expect(card.queryByRole('button', { name: 'Desvincular' })).not.toBeInTheDocument()
    })

    it('deve gerar o código e mostrar o botão "Abrir no Telegram" e o comando para digitar', async () => {
      // Given
      mockSettingsApi()
      const db = mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())

      // When
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))

      // Then: o link abre o bot com o código, em outra aba, e já recebe o foco
      const open = await card.findByRole('link', { name: 'Abrir no Telegram' })
      expect(open).toHaveAttribute('href', 'https://t.me/tarefanoar_bot?start=K7M2QX91')
      expect(open).toHaveAttribute('target', '_blank')
      expect(open).toHaveAttribute('rel', expect.stringContaining('noopener'))
      expect(open).toHaveFocus()
      expect(card.getByText('/vincular K7M2QX91')).toBeInTheDocument()
      expect(card.getByText(/no chat com o bot @tarefanoar_bot/)).toBeInTheDocument()
      // Vale 10 min; o fim é mostrado na hora do usuário (17:15 UTC = 14:15 em São Paulo)
      expect(card.getByText(/vale por mais 10:00 \(até 14:15\)/)).toBeInTheDocument()
      expect(db.codes).toHaveLength(1)
    })

    it('deve copiar o comando de vinculação', async () => {
      mockSettingsApi()
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))

      await user.click(await card.findByRole('button', { name: 'Copiar comando' }))

      expect(await screen.findByText('Comando copiado.')).toBeInTheDocument()
      expect(await navigator.clipboard.readText()).toBe('/vincular K7M2QX91')
    })

    it('deve avisar quando o navegador não deixa copiar', async () => {
      mockSettingsApi()
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))
      vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('negado'))

      await user.click(await card.findByRole('button', { name: 'Copiar comando' }))

      expect(await screen.findByText(/Não foi possível copiar/)).toBeInTheDocument()
    })

    it('deve trocar o código ao gerar outro, e o anterior sai da tela', async () => {
      mockSettingsApi()
      const db = mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))
      await card.findByText('/vincular K7M2QX91')

      await user.click(card.getByRole('button', { name: 'Gerar outro código' }))

      expect(await card.findByText('/vincular K7M2QX92')).toBeInTheDocument()
      expect(card.queryByText('/vincular K7M2QX91')).not.toBeInTheDocument()
      expect(db.codes).toHaveLength(2)
    })

    it('deve mostrar o erro da API quando não consegue gerar o código', async () => {
      mockSettingsApi()
      mockTelegramApi({}, { failCodeRequest: true })
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())

      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))

      expect(await card.findByText(/Algo deu errado do nosso lado/)).toBeInTheDocument()
      // O botão continua ali para tentar de novo
      expect(card.getByRole('button', { name: 'Vincular ao Telegram' })).toBeEnabled()
    })

    it('deve conferir o vínculo a cada poucos segundos e mostrar "vinculado" quando acontece', async () => {
      // Given: código na tela; o usuário ainda não tocou em "Iniciar" no Telegram
      vi.useFakeTimers({ shouldAdvanceTime: true })
      mockSettingsApi()
      const db = mockTelegramApi()
      const { user } = renderApp('/configuracoes', { advanceTimers: vi.advanceTimersByTime })
      const card = within(await telegramCard())
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))
      await card.findByRole('link', { name: 'Abrir no Telegram' })
      const readsWithCode = db.statusReads

      // When: passam 8 s sem vínculo; depois o usuário vincula pelo bot e passam mais 4 s
      await act(() => vi.advanceTimersByTimeAsync(8_500))
      expect(db.statusReads).toBeGreaterThanOrEqual(readsWithCode + 2)
      expect(card.getByRole('link', { name: 'Abrir no Telegram' })).toBeInTheDocument()
      db.linkFromBot()
      await act(() => vi.advanceTimersByTimeAsync(4_500))

      // Then: o código sai, aparece o vínculo e um aviso; a consulta periódica para
      expect(await card.findByText('Vinculado desde 26 de nov. de 2026')).toBeInTheDocument()
      expect(card.queryByRole('link', { name: 'Abrir no Telegram' })).not.toBeInTheDocument()
      expect(screen.getByText(/Telegram vinculado! Já pode mandar/)).toBeInTheDocument()
      const readsLinked = db.statusReads
      await act(() => vi.advanceTimersByTimeAsync(12_000))
      expect(db.statusReads).toBe(readsLinked)
    })

    it('deve conferir o vínculo ao voltar para a aba (ex.: depois de abrir o Telegram no celular)', async () => {
      mockSettingsApi()
      const db = mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))
      await card.findByRole('link', { name: 'Abrir no Telegram' })
      const readsBefore = db.statusReads
      db.linkFromBot()

      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
      act(() => {
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
      })

      expect(await card.findByText('Vinculado desde 26 de nov. de 2026')).toBeInTheDocument()
      expect(db.statusReads).toBeGreaterThan(readsBefore)
    })

    it('deve avisar que o código venceu, parar de consultar e oferecer um novo', async () => {
      // Given: código na tela
      vi.useFakeTimers({ shouldAdvanceTime: true })
      mockSettingsApi()
      const db = mockTelegramApi()
      const { user } = renderApp('/configuracoes', { advanceTimers: vi.advanceTimersByTime })
      const card = within(await telegramCard())
      await user.click(await card.findByRole('button', { name: 'Vincular ao Telegram' }))
      await card.findByRole('link', { name: 'Abrir no Telegram' })
      const readsBeforeExpiry = db.statusReads

      // When: passam os 10 minutos do código
      vi.setSystemTime(Date.now() + 10 * 60_000 + 1000)
      await act(() => vi.advanceTimersByTimeAsync(1_500))

      // Then: aviso, nada de link, uma última conferência do vínculo e o polling parado
      expect(
        await card.findByText('O código venceu. Gere um novo para vincular.'),
      ).toBeInTheDocument()
      expect(card.queryByRole('link', { name: 'Abrir no Telegram' })).not.toBeInTheDocument()
      await waitFor(() => expect(db.statusReads).toBeGreaterThan(readsBeforeExpiry))
      await act(() => vi.advanceTimersByTimeAsync(500))
      const readsAfterExpiry = db.statusReads
      await act(() => vi.advanceTimersByTimeAsync(12_000))
      expect(db.statusReads).toBe(readsAfterExpiry)

      // E dá para gerar outro
      await user.click(card.getByRole('button', { name: 'Gerar novo código' }))
      expect(await card.findByText('/vincular K7M2QX92')).toBeInTheDocument()
    })

    it('deve pedir confirmação explicando o que acontece e desvincular', async () => {
      // Given
      mockSettingsApi()
      const db = mockTelegramApi({ linked: true, linkedAt: TEST_LINKED_AT })
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())

      // When
      await user.click(await card.findByRole('button', { name: 'Desvincular' }))
      const dialog = within(
        await screen.findByRole('alertdialog', { name: 'Desvincular o Telegram?' }),
      )
      expect(dialog.getByText(/As tarefas que ele já criou continuam/)).toBeInTheDocument()
      expect(db.unlinkCalls).toBe(0)
      await user.click(dialog.getByRole('button', { name: 'Desvincular' }))

      // Then
      expect(await screen.findByText('Telegram desvinculado.')).toBeInTheDocument()
      expect(db.unlinkCalls).toBe(1)
      expect(await card.findByRole('button', { name: 'Vincular ao Telegram' })).toBeInTheDocument()
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('deve manter o vínculo ao cancelar a confirmação', async () => {
      mockSettingsApi()
      const db = mockTelegramApi({ linked: true, linkedAt: TEST_LINKED_AT })
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())

      await user.click(await card.findByRole('button', { name: 'Desvincular' }))
      await user.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }),
      )

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(db.unlinkCalls).toBe(0)
      expect(card.getByText('Vinculado desde 26 de nov. de 2026')).toBeInTheDocument()
    })

    it('deve mostrar o erro e permitir tentar de novo quando o status não carrega', async () => {
      // Given: a 1ª consulta do vínculo falha
      mockSettingsApi()
      server.use(
        http.get(
          apiUrl('/telegram/link'),
          () =>
            HttpResponse.json(
              buildErrorResponse({
                status: 400,
                message: 'Não foi possível consultar o Telegram.',
              }),
              { status: 400 },
            ),
          { once: true },
        ),
      )
      const { user } = renderApp('/configuracoes')
      const card = within(await telegramCard())

      // When
      expect(await card.findByText('Não foi possível consultar o Telegram.')).toBeInTheDocument()
      await user.click(card.getByRole('button', { name: 'Tentar de novo' }))

      // Then
      expect(await card.findByRole('button', { name: 'Vincular ao Telegram' })).toBeInTheDocument()
    })
  })

  describe('frases de motivação', () => {
    it('deve começar ligada e guardar no navegador quando desligada e ligada de novo', async () => {
      mockSettingsApi()
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await motivationCard())
      const toggle = card.getByRole('switch', { name: 'Mostrar frases de motivação' })
      expect(toggle).toBeChecked()

      await user.click(toggle)

      expect(toggle).not.toBeChecked()
      expect(window.localStorage.getItem('myck-motivation')).toBe('off')
      expect(await screen.findByText('Frases de motivação desligadas.')).toBeInTheDocument()

      await user.click(toggle)

      expect(toggle).toBeChecked()
      expect(window.localStorage.getItem('myck-motivation')).toBe('on')
      expect(await screen.findByText('Frases de motivação ligadas.')).toBeInTheDocument()
    })

    it('deve mostrar a chave desligada quando a preferência guardada é "desligada"', async () => {
      setMotivationEnabled(false)
      mockSettingsApi()
      mockTelegramApi()

      renderApp('/configuracoes')

      const card = within(await motivationCard())
      expect(card.getByRole('switch', { name: 'Mostrar frases de motivação' })).not.toBeChecked()
    })

    it('deve concluir uma tarefa só com o aviso simples depois de desligar as frases', async () => {
      // Given: tarefa pendente e frases ligadas
      const estudos = buildCategory({ name: 'Estudos' })
      mockCategoriesApi([estudos])
      mockGoalsApi([])
      mockTasksApi([buildTask({ title: 'Estudar Spring', categoryId: estudos.id })])
      mockSettingsApi()
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const nav = screen.getByRole('navigation', { name: 'Navegação principal' })

      // When: desliga as frases, vai às Tarefas e conclui
      const card = within(await motivationCard())
      await user.click(card.getByRole('switch', { name: 'Mostrar frases de motivação' }))
      await user.click(within(nav).getByRole('link', { name: 'Tarefas' }))
      await user.click(await screen.findByRole('button', { name: 'Concluir Estudar Spring' }))

      // Then: sem frase de motivação
      expect(await screen.findByText('Tarefa “Estudar Spring” concluída.')).toBeInTheDocument()
    })

    it('deve avisar quando o navegador não deixa guardar a preferência', async () => {
      mockSettingsApi()
      mockTelegramApi()
      const { user } = renderApp('/configuracoes')
      const card = within(await motivationCard())
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('armazenamento bloqueado')
      })

      await user.click(card.getByRole('switch', { name: 'Mostrar frases de motivação' }))

      expect(await screen.findByText(/não deixou guardar a preferência/)).toBeInTheDocument()
      // Não "fingiu" que salvou: a chave continua como estava
      expect(card.getByRole('switch', { name: 'Mostrar frases de motivação' })).toBeChecked()
    })
  })
})
