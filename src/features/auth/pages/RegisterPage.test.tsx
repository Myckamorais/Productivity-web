import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sessionStore } from '@/api/session'
import { buildErrorResponse } from '@/test/factories/errorResponse'
import { buildUser } from '@/test/factories/auth'
import { apiUrl, server } from '@/test/msw/server'
import { renderAppReady } from '@/test/render'

async function fillForm(
  user: Awaited<ReturnType<typeof renderAppReady>>['user'],
  { name = 'Ana Souza', email = 'ana@exemplo.com', password = 'senha-secreta' } = {},
) {
  if (name) await user.type(screen.getByLabelText('Nome'), name)
  if (email) await user.type(screen.getByLabelText('E-mail'), email)
  if (password) await user.type(screen.getByLabelText('Senha'), password)
}

describe('Tela de cadastro', () => {
  it('deve criar a conta enviando o fuso do navegador e entrar automaticamente', async () => {
    // Given
    let body: unknown = null
    server.use(
      http.post(apiUrl('/auth/register'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(buildUser({ name: 'Ana Souza' }), { status: 201 })
      }),
    )
    const { user } = await renderAppReady('/cadastro', { authenticated: false })

    // When
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    // Then: o corpo levou o fuso do navegador, a sessão começou e o usuário foi recebido no Início
    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
    expect(body).toEqual({
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      password: 'senha-secreta',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    expect(sessionStore.getAccessToken()).not.toBeNull()
    expect(await screen.findByText('Conta criada. Boas-vindas, Ana!')).toBeInTheDocument()
  })

  it('deve mostrar o fuso horário que será usado', async () => {
    await renderAppReady('/cadastro', { authenticated: false })

    expect(screen.getByText(Intl.DateTimeFormat().resolvedOptions().timeZone)).toBeInTheDocument()
  })

  it('deve validar a senha curta antes de enviar', async () => {
    const { user } = await renderAppReady('/cadastro', { authenticated: false })

    await fillForm(user, { password: '1234567' })
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(
      await screen.findByText('A senha precisa ter pelo menos 8 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-invalid', 'true')
  })

  it('deve mostrar no campo de e-mail quando ele já está cadastrado (409)', async () => {
    // Given
    server.use(
      http.post(apiUrl('/auth/register'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 409,
            error: 'Conflict',
            message: 'Já existe uma conta com este e-mail.',
            path: '/auth/register',
          }),
          { status: 409 },
        ),
      ),
    )
    const { user } = await renderAppReady('/cadastro', { authenticated: false })

    // When
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    // Then
    expect(await screen.findByText('Já existe uma conta com este e-mail.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('E-mail')).toHaveFocus()
  })

  it('deve levar ao login com o e-mail preenchido se o login automático falhar', async () => {
    // Given: o cadastro funciona, mas o login seguinte é barrado
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(buildErrorResponse({ status: 429, message: 'Muitas tentativas.' }), {
          status: 429,
          headers: { 'Retry-After': '60' },
        }),
      ),
    )
    const { user } = await renderAppReady('/cadastro', { authenticated: false })

    // When
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    // Then
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com')
    expect(
      screen.getByText('Conta criada! Entre com seu e-mail e senha para começar.'),
    ).toBeInTheDocument()
  })

  it('deve mostrar ou ocultar a senha pelo botão do campo', async () => {
    const { user } = await renderAppReady('/cadastro', { authenticated: false })
    const password = screen.getByLabelText('Senha')

    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(password).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(password).toHaveAttribute('type', 'password')
  })
})
