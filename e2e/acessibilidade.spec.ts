import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { expect, navigateTo, signIn, test } from './support/fixtures.ts'

/**
 * Revisão automática de acessibilidade (seção 5.1) com o axe-core, o mesmo motor do Lighthouse e do
 * "axe DevTools": confere contraste de cores (WCAG AA), rótulos de campos e botões, papéis ARIA, idioma
 * da página etc. Roda em cada tela, nos temas claro e escuro, no computador, no tablet e no celular, e
 * confere também que nenhuma tela rola para o lado.
 * Não substitui testar com teclado e leitor de tela, mas pega na hora as regressões mais comuns.
 */
const PAGES = [
  'Tarefas',
  'Metas',
  'Calendário',
  'Relatórios',
  'Categorias',
  'Configurações',
  'Início',
]

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    // Regras dos níveis A e AA das WCAG 2.0 a 2.2 (o nível AA é o exigido nas orientações).
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  // Mensagem legível quando falha: regra, impacto e onde está o problema.
  const summary = results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.help} → ` +
      violation.nodes.map((node) => node.target.join(' ')).join(', '),
  )
  expect(summary, 'violações de acessibilidade').toEqual([])
}

/** Responsivo (seção 5.1): a página nunca rola para o lado, em nenhuma largura. */
async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, 'rolagem horizontal na página (px)').toBeLessThanOrEqual(0)
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`Acessibilidade no tema ${colorScheme === 'light' ? 'claro' : 'escuro'}`, () => {
    // Sem tema salvo, o app segue o tema do sistema: aqui, o "sistema" do navegador de teste.
    test.use({ colorScheme })

    test('deve passar na tela de login', async ({ page }) => {
      await page.goto('/login')
      await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
      await expectNoViolations(page)
      await expectNoHorizontalScroll(page)
    })

    test('deve passar nas telas de esqueci e redefinir senha', async ({ page }) => {
      await page.goto('/esqueci-senha')
      await expect(page.getByRole('heading', { name: 'Esqueci minha senha' })).toBeVisible()
      await expectNoViolations(page)
      await expectNoHorizontalScroll(page)

      // Com um código no formato certo, a tela mostra o formulário (nada é enviado à API aqui).
      await page.goto(`/redefinir-senha#token=${'a'.repeat(43)}`)
      await expect(page.getByRole('heading', { name: 'Criar nova senha' })).toBeVisible()
      await expectNoViolations(page)
      await expectNoHorizontalScroll(page)

      // Sem código: o estado de link inválido.
      await page.goto('/redefinir-senha')
      await expect(page.getByRole('heading', { name: 'Link inválido ou expirado' })).toBeVisible()
      await expectNoViolations(page)
      await expectNoHorizontalScroll(page)
    })

    test('deve passar em todas as telas internas', async ({ page, user }) => {
      await signIn(page, user)
      // Navega pelo menu (sem recarregar a página a cada tela, como o usuário faria).
      for (const label of PAGES) {
        await navigateTo(page, label)
        // Espera os esqueletos saírem: a análise vale para a tela com os dados, não o carregamento.
        await expect(page.getByRole('status').filter({ hasText: /Carregando/ })).toHaveCount(0)
        await expectNoViolations(page)
        await expectNoHorizontalScroll(page)
      }
    })
  })
}
