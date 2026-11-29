import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sessionStore } from '@/api/session'
import { buildErrorResponse } from '@/test/factories/errorResponse'
import { buildAuthResponse, buildUser } from '@/test/factories/auth'
import { apiUrl, server } from '@/test/msw/server'
import { renderAppReady } from '@/test/render'

function emailField() {
  return screen.getByLabelText('E-mail')
}

function passwordField() {
  return screen.getByLabelText('Senha')
}

function submitButton() {
  return screen.getByRole('button', { name: /entrar|tente de novo/i })
}

describe('Tela de login', () => {
  it('deve entrar, guardar o token e mostrar o nome do usuário no Início', async () => {
    // Given: a API aceita o login e devolve o usuário quando recebe o token
    let authorization: string | null = null
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(buildAuthResponse({ accessToken: 'token-da-ana' })),
      ),
      http.get(apiUrl('/users/me'), ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json(buildUser({ name: 'Ana Souza' }))
      }),
    )
    const { user } = await renderAppReady('/login', { authenticated: false })

    // When
    await user.type(emailField(), 'ana@exemplo.com')
    await user.type(passwordField(), 'senha-secreta')
    await user.click(submitButton())

    // Then: foi para o Início, com o nome no menu e o token enviado como Bearer
    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Menu do usuário Ana Souza' }),
    ).toBeInTheDocument()
    expect(authorization).toBe('Bearer token-da-ana')
    expect(sessionStore.getAccessToken()).toBe('token-da-ana')
  })

  it('deve começar com o foco no campo de e-mail', async () => {
    await renderAppReady('/login', { authenticated: false })

    await waitFor(() => expect(emailField()).toHaveFocus())
  })

  it('deve apontar os campos vazios sem chamar a API', async () => {
    let called = false
    server.use(
      http.post(apiUrl('/auth/login'), () => {
        called = true
        return HttpResponse.json(buildAuthResponse())
      }),
    )
    const { user } = await renderAppReady('/login', { authenticated: false })

    await user.click(submitButton())

    expect(await screen.findByText('O e-mail é obrigatório.')).toBeInTheDocument()
    expect(screen.getByText('A senha é obrigatória.')).toBeInTheDocument()
    expect(emailField()).toHaveAttribute('aria-invalid', 'true')
    expect(called).toBe(false)
  })

  it('deve avisar quando o e-mail tem formato inválido', async () => {
    const { user } = await renderAppReady('/login', { authenticated: false })

    await user.type(emailField(), 'ana-sem-arroba')
    await user.type(passwordField(), 'qualquer')
    await user.click(submitButton())

    expect(await screen.findByText(/informe um e-mail válido/i)).toBeInTheDocument()
  })

  it('deve mostrar a mensagem da API quando e-mail ou senha estão errados (401)', async () => {
    // Given
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 401,
            error: 'Unauthorized',
            message: 'E-mail ou senha inválidos.',
            path: '/auth/login',
          }),
          { status: 401 },
        ),
      ),
    )
    const { user } = await renderAppReady('/login', { authenticated: false })

    // When
    await user.type(emailField(), 'ana@exemplo.com')
    await user.type(passwordField(), 'senha-errada')
    await user.click(submitButton())

    // Then: continua no login, com o aviso e sem sessão
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.')
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStore.getAccessToken()).toBeNull()
  })

  it('deve mostrar os erros de campo devolvidos pela API (400) em cada campo', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          buildErrorResponse({
            path: '/auth/login',
            fieldErrors: [{ field: 'password', message: 'A senha é obrigatória.' }],
          }),
          { status: 400 },
        ),
      ),
    )
    const { user } = await renderAppReady('/login', { authenticated: false })

    await user.type(emailField(), 'ana@exemplo.com')
    await user.type(passwordField(), ' ')
    await user.click(submitButton())

    expect(await screen.findByText('A senha é obrigatória.')).toBeInTheDocument()
    expect(passwordField()).toHaveAttribute('aria-invalid', 'true')
    expect(passwordField()).toHaveFocus()
  })

  it('deve travar o botão após tentativas demais (429) e liberar quando o prazo passar', async () => {
    // Given: a API bloqueia por 1 segundo (Retry-After)
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 429,
            error: 'Too Many Requests',
            message: 'Muitas tentativas. Tente novamente em 15 minutos.',
            path: '/auth/login',
          }),
          { status: 429, headers: { 'Retry-After': '1' } },
        ),
      ),
    )
    const { user } = await renderAppReady('/login', { authenticated: false })

    // When
    await user.type(emailField(), 'ana@exemplo.com')
    await user.type(passwordField(), 'senha-errada')
    await user.click(submitButton())

    // Then: mensagem da API e botão desabilitado com a contagem
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Tente novamente em 15 minutos.',
    )
    expect(screen.getByRole('button', { name: 'Tente de novo em 1 s' })).toBeDisabled()

    // E depois do prazo o botão volta a ser "Entrar"
    expect(await screen.findByRole('button', { name: 'Entrar' }, { timeout: 3000 })).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('deve mostrar "Entrando…" e bloquear o botão enquanto envia', async () => {
    // Given: a resposta do login só chega quando o teste mandar
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post(apiUrl('/auth/login'), async () => {
        await gate
        return HttpResponse.json(buildAuthResponse())
      }),
    )
    const { user } = await renderAppReady('/login', { authenticated: false })

    // When
    await user.type(emailField(), 'ana@exemplo.com')
    await user.type(passwordField(), 'senha-secreta')
    await user.click(submitButton())

    // Then
    expect(await screen.findByRole('button', { name: 'Entrando…' })).toBeDisabled()
    release()
    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
  })

  it('deve levar ao cadastro pelo link "Criar conta"', async () => {
    const { user } = await renderAppReady('/login', { authenticated: false })

    await user.click(screen.getByRole('link', { name: 'Criar conta' }))

    expect(await screen.findByRole('heading', { name: 'Criar conta' })).toBeInTheDocument()
  })
})
