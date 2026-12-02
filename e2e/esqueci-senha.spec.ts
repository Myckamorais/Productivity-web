import type { Page, Request } from '@playwright/test'

import { expect, test } from './support/fixtures.ts'

/**
 * Esqueci minha senha (F9), de ponta a ponta no navegador, com as DUAS rotas da API simuladas
 * (page.route). Diferente dos demais testes E2E, aqui a API real não serve: o código de redefinição
 * só existe no e-mail (ou no log da API local), fora do alcance do teste. O resto é real: build de
 * produção, rotas, telas sob demanda, CSP e o fragmento #token na barra de endereço.
 */
const TOKEN = 'Abc123_-Xyz789abcDEF456ghiJKL012mnoPQR345st'

/** Simula uma rota POST da API e devolve as requisições recebidas (para conferir o corpo). */
async function mockPost(page: Page, path: string, status: number, body?: unknown) {
  const requests: Request[] = []
  await page.route(`**${path}`, async (route) => {
    requests.push(route.request())
    await route.fulfill(
      body === undefined
        ? { status }
        : { status, contentType: 'application/json', body: JSON.stringify(body) },
    )
  })
  return requests
}

test.describe('Esqueci minha senha', () => {
  test('deve pedir o link pelo login e ver a mensagem neutra', async ({ page }) => {
    const requests = await mockPost(page, '/auth/forgot-password', 202)

    await page.goto('/login')
    await page.getByRole('link', { name: 'Esqueci minha senha' }).click()
    await expect(page).toHaveURL(/\/esqueci-senha$/)
    await page.getByLabel('E-mail').fill('ana@exemplo.com')
    await page.getByRole('button', { name: 'Enviar link' }).click()

    await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible()
    await expect(page.getByText(/Se existir uma conta com ana@exemplo.com/)).toBeVisible()
    expect(requests[0]?.postDataJSON()).toEqual({ email: 'ana@exemplo.com' })
  })

  test('deve redefinir a senha pelo link do e-mail e voltar ao login', async ({ page }) => {
    const requests = await mockPost(page, '/auth/reset-password', 204)

    await page.goto(`/redefinir-senha#token=${TOKEN}`)
    await expect(page.getByRole('heading', { name: 'Criar nova senha' })).toBeVisible()
    // O código sai da barra de endereço assim que a tela o lê.
    await expect(page).toHaveURL(/\/redefinir-senha$/)

    await page.getByLabel('Nova senha', { exact: true }).fill('senha-nova-123')
    await page.getByLabel('Confirmar nova senha', { exact: true }).fill('senha-nova-123')
    await page.getByRole('button', { name: 'Salvar nova senha' }).click()

    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
    await expect(page.getByText('Senha alterada. Entre com a nova senha.')).toBeVisible()
    expect(requests[0]?.postDataJSON()).toEqual({ token: TOKEN, newPassword: 'senha-nova-123' })
  })

  test('deve oferecer um novo link quando o código não vale mais', async ({ page }) => {
    await mockPost(page, '/auth/reset-password', 400, {
      timestamp: '2026-12-02T12:00:00Z',
      status: 400,
      error: 'Bad Request',
      message: 'Link de redefinição inválido ou expirado. Peça um novo link.',
      path: '/auth/reset-password',
    })

    await page.goto(`/redefinir-senha#token=${TOKEN}`)
    await page.getByLabel('Nova senha', { exact: true }).fill('senha-nova-123')
    await page.getByLabel('Confirmar nova senha', { exact: true }).fill('senha-nova-123')
    await page.getByRole('button', { name: 'Salvar nova senha' }).click()

    await expect(page.getByRole('heading', { name: 'Link inválido ou expirado' })).toBeVisible()
    await page.getByRole('link', { name: 'Pedir novo link' }).click()
    await expect(page.getByRole('heading', { name: 'Esqueci minha senha' })).toBeVisible()
  })
})
