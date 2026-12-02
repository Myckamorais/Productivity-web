import { API_URL, login } from './support/api.ts'
import { expect, navigateTo, signIn, test } from './support/fixtures.ts'

/**
 * Alterar senha (F10) contra a API real: a troca devolve um token novo para esta aba e derruba as
 * sessões abertas ANTES dela (outro navegador cai para o login na próxima chamada).
 *
 * Usa o usuário compartilhado dos testes e devolve a senha original no fim (também no `finally`, pela
 * API, se algo falhar no meio). Se mesmo assim a senha ficar trocada, o global-setup da próxima
 * execução percebe que o login falhou e cria outro usuário.
 */
test.describe('Alterar senha', () => {
  test('deve trocar a senha, continuar logado e derrubar a sessão de outro navegador', async ({
    page,
    user,
    browser,
  }) => {
    const temporary = `${user.password}-trocada`
    // "Outro navegador": um contexto separado, com o próprio armazenamento, logado com a senha antiga.
    const otherContext = await browser.newContext({ baseURL: test.info().project.use.baseURL })
    const otherPage = await otherContext.newPage()
    // Se a senha ficar trocada por uma falha no meio, o finally a devolve pela API.
    let changed = false
    try {
      await signIn(otherPage, user)
      await signIn(page, user)
      await navigateTo(page, 'Configurações')

      // When: troca a senha pela tela
      const card = page.getByRole('region', { name: 'Alterar senha' })
      await card.getByLabel('Senha atual', { exact: true }).fill(user.password)
      await card.getByLabel('Nova senha', { exact: true }).fill(temporary)
      await card.getByLabel('Confirmar nova senha', { exact: true }).fill(temporary)
      await card.getByRole('button', { name: 'Alterar senha' }).click()
      changed = true

      // Then: aviso, formulário limpo e esta aba continua logada (as próximas chamadas usam o token novo)
      await expect(page.getByText('Senha alterada.')).toBeVisible()
      await expect(card.getByLabel('Senha atual', { exact: true })).toHaveValue('')
      await navigateTo(page, 'Tarefas')
      await expect(page.getByRole('heading', { level: 1, name: 'Tarefas' })).toBeVisible()

      // And: o outro navegador, com o token antigo, vai para o login na próxima chamada
      await otherPage.reload()
      await expect(otherPage.getByRole('heading', { name: 'Entrar' })).toBeVisible()
      await expect(otherPage.getByText(/sua sessão expirou/i)).toBeVisible()

      // Restaura a senha original pela tela (troca de volta)
      await navigateTo(page, 'Configurações')
      await card.getByLabel('Senha atual', { exact: true }).fill(temporary)
      await card.getByLabel('Nova senha', { exact: true }).fill(user.password)
      await card.getByLabel('Confirmar nova senha', { exact: true }).fill(user.password)
      await card.getByRole('button', { name: 'Alterar senha' }).click()
      await expect(page.getByText('Senha alterada.').first()).toBeVisible()
      await expect(card.getByLabel('Senha atual', { exact: true })).toHaveValue('')
      changed = false
    } finally {
      await otherContext.close()
      if (changed) await restorePassword(user.email, temporary, user.password)
    }
  })
})

/** Se a senha ficou trocada (teste falhou no meio), volta à original pela API. */
async function restorePassword(email: string, temporary: string, original: string) {
  let token: string
  try {
    token = await login({ name: '', email, password: temporary })
  } catch {
    return // A troca não chegou a acontecer: a senha original continua valendo.
  }
  await fetch(`${API_URL}/users/me/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword: temporary, newPassword: original }),
  })
}
