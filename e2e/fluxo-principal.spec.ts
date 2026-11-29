import { expect, navigateTo, signIn, test } from './support/fixtures.ts'

/**
 * Fluxo principal do dia a dia (decisão D5): entrar → criar tarefa → cronometrar → finalizar.
 * Roda duas vezes, no projeto "computador" (1280 px) e no "celular" (iPhone 13), contra a API real.
 */
test.describe('Fluxo principal', () => {
  test('deve entrar, criar uma tarefa, cronometrar um bloco e finalizar', async ({
    page,
    user,
  }) => {
    const title = `Estudar Playwright ${Date.now()}`

    // Given: usuário logado, na tela de Tarefas
    await signIn(page, user)
    await navigateTo(page, 'Tarefas')

    // When: cria a tarefa pelo botão flutuante "Nova tarefa"
    await page.getByRole('button', { name: 'Nova tarefa' }).click()
    const form = page.getByRole('dialog', { name: 'Nova tarefa' })
    await form.getByLabel('Título').fill(title)
    await form.getByLabel('Categoria').selectOption({ label: 'E2E' })
    await form.getByRole('button', { name: 'Criar tarefa' }).click()

    // Then: o formulário fecha, o aviso aparece e a tarefa entra na lista
    await expect(form).toBeHidden()
    await expect(page.getByText('Tarefa criada.')).toBeVisible()
    await expect(page.getByText(title)).toBeVisible()

    // When: inicia um bloco de 15 minutos
    await page.getByRole('button', { name: `Iniciar cronômetro de ${title}` }).click()
    const timerDialog = page.getByRole('dialog', { name: 'Cronômetro' })
    await timerDialog.getByRole('button', { name: '15 min' }).click()
    await timerDialog.getByRole('button', { name: 'Iniciar' }).click()

    // Then: o relógio mostra o bloco rodando e a contagem desce (a partir do remainingSeconds da API)
    const clock = timerDialog.getByRole('timer')
    await expect(clock).toHaveAccessibleName(/Rodando · restam do bloco de 15 min/)
    const first = await clock.textContent()
    await expect.poll(() => clock.textContent(), { timeout: 5_000 }).not.toBe(first)

    // When: fecha o painel com Esc. Enquanto a ação "Iniciar" termina (atualizando a lista), o painel
    // fica travado de propósito (melhoria da F4) e o "X" some; espera ele voltar antes do Esc.
    await expect(timerDialog.getByRole('button', { name: 'Fechar' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(timerDialog).toBeHidden()

    // Then: o indicador global mostra a tarefa rodando (cabeçalho no computador, rodapé no celular)
    const indicator = page.getByRole('region', { name: 'Cronômetro ativo' })
    await expect(indicator).toBeVisible()
    await expect(indicator.getByRole('button', { name: `Pausar ${title}` })).toBeVisible()

    // When: recarrega a página numa rota interna
    await page.reload()

    // Then: continua logado (token no localStorage) e o cronômetro continua rodando (estado da API);
    // no site publicado, isto também confere a regra que devolve o index.html em qualquer rota
    await expect(page.getByRole('heading', { level: 1, name: 'Tarefas' })).toBeVisible()
    await expect(indicator.getByRole('button', { name: `Pausar ${title}` })).toBeVisible()

    // When: pausa e retoma pelo indicador, de fora do painel
    await indicator.getByRole('button', { name: `Pausar ${title}` }).click()
    await expect(indicator.getByRole('button', { name: `Retomar ${title}` })).toBeVisible()
    await indicator.getByRole('button', { name: `Retomar ${title}` }).click()
    await expect(indicator.getByRole('button', { name: `Pausar ${title}` })).toBeVisible()

    // When: abre o painel pelo indicador e finaliza
    await indicator
      .getByRole('button', { name: new RegExp(`^Abrir cronômetro de ${title}`) })
      .click()
    await timerDialog.getByRole('button', { name: 'Finalizar' }).click()

    // Then: aviso com o tempo investido, indicador some e a tarefa aparece como concluída
    await expect(
      page.getByText(new RegExp(`${title} concluída\\. Foram .+ de foco\\.`)),
    ).toBeVisible()
    await expect(timerDialog).toBeHidden()
    await expect(indicator).toBeHidden()
    await expect(page.getByRole('button', { name: `Concluir ${title}` })).toHaveCount(0)
  })

  test('deve abrir todas as telas pelo menu', async ({ page, user }) => {
    // Cada tela é um pedaço de código baixado sob demanda: aqui se confere que todos chegam (inclusive
    // Relatórios, com os gráficos) e que nenhum é bloqueado pela política de segurança.
    await signIn(page, user)

    for (const label of ['Tarefas', 'Metas', 'Calendário', 'Relatórios', 'Categorias']) {
      await navigateTo(page, label)
    }
    await navigateTo(page, 'Configurações')
    await expect(page.getByRole('heading', { name: 'Telegram' })).toBeVisible()
    await navigateTo(page, 'Início')
  })

  test('deve sair e voltar ao login, sem acesso às telas internas', async ({ page, user }) => {
    // Given
    await signIn(page, user)

    // When
    await page.getByRole('button', { name: /^Menu do usuário/ }).click()
    await page.getByRole('button', { name: 'Sair' }).click()

    // Then: voltou ao login e uma rota interna leva de volta a ele
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
    await page.goto('/tarefas')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('deve mostrar a página não encontrada com atalhos para as telas', async ({ page, user }) => {
    // Given
    await signIn(page, user)

    // When
    await page.goto('/endereco/que-nao-existe')

    // Then
    await expect(page.getByRole('heading', { name: 'Não encontramos esta página' })).toBeVisible()
    await page
      .getByRole('navigation', { name: 'Atalhos para as telas' })
      .getByRole('link', { name: 'Metas' })
      .click()
    await expect(page.getByRole('heading', { level: 1, name: 'Metas' })).toBeVisible()
  })

  test('deve mostrar a página de erro quando o código de uma tela não chega', async ({
    page,
    user,
    isMobile,
  }) => {
    // Given: o arquivo da tela de Metas está indisponível (como após um deploy, ou sem conexão)
    await page.route(/\/assets\/GoalsPage-[\w-]+\.js$/, (route) => route.abort())
    await signIn(page, user)

    // When: tenta abrir Metas (o app recarrega uma vez sozinho e, falhando de novo, desiste)
    if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('link', { name: 'Metas' }).first().click()

    // Then: mensagem humana com "Recarregar", sem tela em branco
    await expect(
      page.getByRole('heading', { name: 'Não foi possível abrir esta tela' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Recarregar' })).toBeVisible()

    // When: o arquivo volta a ficar disponível e o usuário recarrega
    await page.unroute(/\/assets\/GoalsPage-[\w-]+\.js$/)
    await page.getByRole('button', { name: 'Recarregar' }).click()

    // Then
    await expect(page.getByRole('heading', { level: 1, name: 'Metas' })).toBeVisible()
  })
})
