import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sessionStore } from '@/api/session'
import { RESET_TOKEN, resetLink } from '@/test/factories/auth'
import { buildErrorResponse } from '@/test/factories/errorResponse'
import { apiUrl, server } from '@/test/msw/server'
import { renderAppReady } from '@/test/render'

const INVALID_LINK_API_MESSAGE = 'Link de redefinição inválido ou expirado. Peça um novo link.'

function newPasswordField() {
  return screen.getByLabelText('Nova senha')
}

function confirmField() {
  return screen.getByLabelText('Confirmar nova senha')
}

function saveButton() {
  return screen.getByRole('button', { name: /salvar nova senha|tente de novo/i })
}

describe('Tela "Redefinir senha"', () => {
  it('deve trocar a senha com o código do link e levar ao login com aviso de sucesso', async () => {
    // Given: a API aceita a troca (204)
    let body: unknown = null
    server.use(
      http.post(apiUrl('/auth/reset-password'), async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    // When
    await user.type(newPasswordField(), 'senha-nova-123')
    await user.type(confirmField(), 'senha-nova-123')
    await user.click(saveButton())

    // Then: login com a mensagem, sem sessão iniciada (a API não devolve token aqui)
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByText('Senha alterada. Entre com a nova senha.')).toBeInTheDocument()
    expect(body).toEqual({ token: RESET_TOKEN, newPassword: 'senha-nova-123' })
    expect(sessionStore.getAccessToken()).toBeNull()
  })

  it('deve apagar o código da barra de endereço logo ao abrir', async () => {
    const { router } = await renderAppReady(resetLink(), { authenticated: false })

    await waitFor(() => expect(router.state.location.hash).toBe(''))
    expect(router.state.location.pathname).toBe('/redefinir-senha')
    // O formulário continua usável: o código ficou guardado no estado da tela.
    expect(newPasswordField()).toBeInTheDocument()
    await waitFor(() => expect(newPasswordField()).toHaveFocus())
  })

  it('deve avisar quando a confirmação não confere, sem chamar a API', async () => {
    let called = false
    server.use(
      http.post(apiUrl('/auth/reset-password'), () => {
        called = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    await user.type(newPasswordField(), 'senha-nova-123')
    await user.type(confirmField(), 'senha-nova-321')
    await user.click(saveButton())

    expect(
      await screen.findByText('As senhas não conferem. Digite a mesma senha nos dois campos.'),
    ).toBeInTheDocument()
    expect(confirmField()).toHaveAttribute('aria-invalid', 'true')
    expect(called).toBe(false)
  })

  it('deve pedir de 8 a 72 caracteres antes de enviar', async () => {
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    await user.type(newPasswordField(), 'curta')
    await user.type(confirmField(), 'curta')
    await user.click(saveButton())

    expect(
      await screen.findByText('A senha precisa ter pelo menos 8 caracteres.'),
    ).toBeInTheDocument()
  })

  it('deve mostrar no campo o erro de senha da API (400) e deixar tentar de novo', async () => {
    // Given: 1ª tentativa recusada pela validação; o código não foi gasto, a 2ª dá certo
    let attempts = 0
    server.use(
      http.post(apiUrl('/auth/reset-password'), () => {
        attempts += 1
        if (attempts === 1) {
          return HttpResponse.json(
            buildErrorResponse({
              path: '/auth/reset-password',
              fieldErrors: [
                { field: 'newPassword', message: 'A senha deve ter entre 8 e 72 caracteres.' },
              ],
            }),
            { status: 400 },
          )
        }
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    // When
    await user.type(newPasswordField(), 'senha-nova-123')
    await user.type(confirmField(), 'senha-nova-123')
    await user.click(saveButton())

    // Then: erro no campo, ainda no formulário
    expect(await screen.findByText('A senha deve ter entre 8 e 72 caracteres.')).toBeInTheDocument()
    expect(newPasswordField()).toHaveAttribute('aria-invalid', 'true')
    expect(newPasswordField()).toHaveFocus()

    // When: tenta de novo
    await user.click(saveButton())

    // Then
    expect(await screen.findByText('Senha alterada. Entre com a nova senha.')).toBeInTheDocument()
  })

  it('deve mostrar a mensagem da API e oferecer um novo link quando o código não vale mais', async () => {
    // Given: código desconhecido, já usado ou vencido → 400 sem fieldErrors
    server.use(
      http.post(apiUrl('/auth/reset-password'), () =>
        HttpResponse.json(
          buildErrorResponse({ path: '/auth/reset-password', message: INVALID_LINK_API_MESSAGE }),
          { status: 400 },
        ),
      ),
    )
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    // When
    await user.type(newPasswordField(), 'senha-nova-123')
    await user.type(confirmField(), 'senha-nova-123')
    await user.click(saveButton())

    // Then: estado de link inválido, com a mensagem da API e o caminho para pedir outro
    expect(
      await screen.findByRole('heading', { name: 'Link inválido ou expirado' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(INVALID_LINK_API_MESSAGE)
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Pedir novo link' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Esqueci minha senha' }),
    ).toBeInTheDocument()
  })

  it('deve mostrar "link inválido" quando a página abre sem código', async () => {
    await renderAppReady('/redefinir-senha', { authenticated: false })

    expect(screen.getByRole('heading', { name: 'Link inválido ou expirado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pedir novo link' })).toHaveAttribute(
      'href',
      '/esqueci-senha',
    )
    expect(screen.getByRole('link', { name: 'Voltar ao login' })).toBeInTheDocument()
  })

  it('deve tratar um código com caracteres fora do formato como link inválido', async () => {
    await renderAppReady('/redefinir-senha#token=abc%20def!', { authenticated: false })

    expect(screen.getByRole('heading', { name: 'Link inválido ou expirado' })).toBeInTheDocument()
  })

  it('deve travar o botão após tentativas demais (429)', async () => {
    server.use(
      http.post(apiUrl('/auth/reset-password'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 429,
            error: 'Too Many Requests',
            message: 'Muitas tentativas. Tente novamente mais tarde.',
            path: '/auth/reset-password',
          }),
          { status: 429, headers: { 'Retry-After': '1' } },
        ),
      ),
    )
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    await user.type(newPasswordField(), 'senha-nova-123')
    await user.type(confirmField(), 'senha-nova-123')
    await user.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Tente novamente mais tarde.',
    )
    expect(screen.getByRole('button', { name: 'Tente de novo em 1 s' })).toBeDisabled()
    expect(
      await screen.findByRole('button', { name: 'Salvar nova senha' }, { timeout: 3000 }),
    ).toBeEnabled()
  })

  it('deve funcionar para quem já está logado e encerrar a sessão depois de trocar a senha', async () => {
    // Given: logado neste navegador, abre o link do e-mail
    const { user } = await renderAppReady(resetLink())

    // Then: a tela abre (não redireciona ao Início)
    expect(screen.getByRole('heading', { name: 'Criar nova senha' })).toBeInTheDocument()

    // When
    await user.type(newPasswordField(), 'senha-nova-123')
    await user.type(confirmField(), 'senha-nova-123')
    await user.click(saveButton())

    // Then: sessão encerrada e login com o aviso
    expect(await screen.findByText('Senha alterada. Entre com a nova senha.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStore.getAccessToken()).toBeNull()
  })

  it('deve mostrar e ocultar cada senha pelo seu próprio botão', async () => {
    const { user } = await renderAppReady(resetLink(), { authenticated: false })

    await user.click(screen.getByRole('button', { name: 'Mostrar nova senha' }))

    expect(newPasswordField()).toHaveAttribute('type', 'text')
    expect(confirmField()).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Mostrar confirmação da senha' })).toBeInTheDocument()
  })
})
