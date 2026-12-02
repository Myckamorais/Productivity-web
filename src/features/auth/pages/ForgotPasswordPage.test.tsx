import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { buildErrorResponse } from '@/test/factories/errorResponse'
import { apiUrl, server } from '@/test/msw/server'
import { renderAppReady } from '@/test/render'

function emailField() {
  return screen.getByLabelText('E-mail')
}

function sendButton() {
  return screen.getByRole('button', { name: /enviar link|tente de novo/i })
}

describe('Tela "Esqueci minha senha"', () => {
  it('deve abrir pelo link "Esqueci minha senha" do login', async () => {
    const { user } = await renderAppReady('/login', { authenticated: false })

    await user.click(screen.getByRole('link', { name: 'Esqueci minha senha' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Esqueci minha senha' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(emailField()).toHaveFocus())
  })

  it('deve enviar o e-mail e mostrar a mensagem neutra, sem dizer se a conta existe', async () => {
    // Given: a API aceita o pedido (202 sem corpo)
    let body: unknown = null
    server.use(
      http.post(apiUrl('/auth/forgot-password'), async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 202 })
      }),
    )
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })

    // When
    await user.type(emailField(), 'ana@exemplo.com')
    await user.click(sendButton())

    // Then
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Confira seu e-mail' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Se existir uma conta com/).closest('[role="status"]'),
    ).toHaveTextContent(
      'Se existir uma conta com ana@exemplo.com, enviamos um link para redefinir a senha. ' +
        'Confira também a caixa de spam. O link vale por 30 minutos.',
    )
    expect(body).toEqual({ email: 'ana@exemplo.com' })
  })

  it('deve voltar ao login com o e-mail já preenchido', async () => {
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })
    await user.type(emailField(), 'ana@exemplo.com')
    await user.click(sendButton())

    await user.click(await screen.findByRole('link', { name: 'Voltar ao login' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com')
  })

  it('deve permitir trocar o e-mail depois de enviar', async () => {
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })
    await user.type(emailField(), 'ana@exemplo.com')
    await user.click(sendButton())

    await user.click(await screen.findByRole('button', { name: 'Usar outro e-mail' }))

    expect(screen.getByRole('heading', { name: 'Esqueci minha senha' })).toBeInTheDocument()
    expect(emailField()).toHaveValue('ana@exemplo.com')
  })

  it('deve apontar o e-mail vazio ou inválido sem chamar a API', async () => {
    let called = false
    server.use(
      http.post(apiUrl('/auth/forgot-password'), () => {
        called = true
        return new HttpResponse(null, { status: 202 })
      }),
    )
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })

    await user.click(sendButton())
    expect(await screen.findByText('O e-mail é obrigatório.')).toBeInTheDocument()

    await user.type(emailField(), 'ana-sem-arroba')
    await user.click(sendButton())
    expect(await screen.findByText(/informe um e-mail válido/i)).toBeInTheDocument()
    expect(emailField()).toHaveAttribute('aria-invalid', 'true')
    expect(called).toBe(false)
  })

  it('deve mostrar no campo o erro de validação devolvido pela API (400)', async () => {
    server.use(
      http.post(apiUrl('/auth/forgot-password'), () =>
        HttpResponse.json(
          buildErrorResponse({
            path: '/auth/forgot-password',
            fieldErrors: [{ field: 'email', message: 'Informe um e-mail válido.' }],
          }),
          { status: 400 },
        ),
      ),
    )
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })

    await user.type(emailField(), 'ana@exemplo.com')
    await user.click(sendButton())

    expect(await screen.findByText('Informe um e-mail válido.')).toBeInTheDocument()
    expect(emailField()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByRole('heading', { name: 'Confira seu e-mail' })).not.toBeInTheDocument()
  })

  it('deve mostrar a mensagem da API e travar o botão após pedidos demais (429)', async () => {
    // Given: a API bloqueia por 1 segundo (Retry-After)
    server.use(
      http.post(apiUrl('/auth/forgot-password'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 429,
            error: 'Too Many Requests',
            message: 'Muitos pedidos de redefinição. Tente novamente mais tarde.',
            path: '/auth/forgot-password',
          }),
          { status: 429, headers: { 'Retry-After': '1' } },
        ),
      ),
    )
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })

    // When
    await user.type(emailField(), 'ana@exemplo.com')
    await user.click(sendButton())

    // Then: mensagem da API, botão travado e, depois do prazo, liberado de novo
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Muitos pedidos de redefinição. Tente novamente mais tarde.',
    )
    expect(screen.getByRole('button', { name: 'Tente de novo em 1 s' })).toBeDisabled()
    expect(
      await screen.findByRole('button', { name: 'Enviar link' }, { timeout: 3000 }),
    ).toBeEnabled()
  })

  it('deve mostrar "Enviando…" e bloquear o botão enquanto envia', async () => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post(apiUrl('/auth/forgot-password'), async () => {
        await gate
        return new HttpResponse(null, { status: 202 })
      }),
    )
    const { user } = await renderAppReady('/esqueci-senha', { authenticated: false })

    await user.type(emailField(), 'ana@exemplo.com')
    await user.click(sendButton())

    expect(await screen.findByRole('button', { name: 'Enviando…' })).toBeDisabled()
    release()
    expect(await screen.findByRole('heading', { name: 'Confira seu e-mail' })).toBeInTheDocument()
  })

  it('deve abrir mesmo para quem já está logado', async () => {
    await renderAppReady('/esqueci-senha')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Esqueci minha senha' }),
    ).toBeInTheDocument()
  })
})
