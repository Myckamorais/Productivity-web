import { test as base, expect, type Page } from '@playwright/test'

import { pauseRunningTimers, type E2EUser } from './api.ts'

/**
 * "Fixtures" do Playwright: o que cada teste recebe pronto, parecido com a injeção de dependências do
 * Spring (o teste declara `{ page, user }` e o Playwright entrega). Aqui:
 * - `page`: a aba do navegador, vigiando erros no console;
 * - `user`: o usuário criado no global-setup;
 * - depois de cada teste, pausa um cronômetro que tenha ficado rodando (limpeza, como um @AfterEach).
 */
export const test = base.extend<{ user: E2EUser }>({
  // Sobrescreve a `page` padrão para vigiar o console: erro de JavaScript não tratado ou bloqueio da
  // política de segurança (CSP, ver vite/csp-plugin.ts) reprovam o teste, mesmo que a tela "pareça" ok.
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(`Erro não tratado: ${error.message}`))
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        /content security policy|refused to/i.test(message.text())
      ) {
        problems.push(`CSP: ${message.text()}`)
      }
    })
    await use(page)
    expect(problems, 'problemas no console do navegador').toEqual([])
  },
  user: async ({}, use) => {
    const raw = process.env.E2E_USER
    if (!raw) throw new Error('E2E_USER ausente: o global-setup não rodou.')
    const user = JSON.parse(raw) as E2EUser
    await use(user)
    await pauseRunningTimers(user)
  },
})

export { expect }

/** Entra pela tela de login, como o usuário faria. */
export async function signIn(page: Page, user: E2EUser) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(user.email)
  await page.getByLabel('Senha', { exact: true }).fill(user.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Início' })).toBeVisible()
}

/**
 * Navega pelo menu, como o usuário: se a tela mostra o botão ☰ (celular), abre a gaveta; senão (tablet
 * e computador), usa a barra lateral. Assim cada tamanho exercita a navegação que existe nele.
 */
export async function navigateTo(page: Page, label: string) {
  const menuButton = page.getByRole('button', { name: 'Abrir menu' })
  if (await menuButton.isVisible()) {
    await menuButton.click()
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: label }).click()
  } else {
    await page.getByRole('navigation').getByRole('link', { name: label }).first().click()
  }
  await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible()
}
