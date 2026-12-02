import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sessionStore } from '@/api/session'
import { buildAuthResponse } from '@/test/factories/auth'
import { buildErrorResponse } from '@/test/factories/errorResponse'
import { apiUrl, server } from '@/test/msw/server'
import { renderAppReady, TEST_ACCESS_TOKEN } from '@/test/render'

async function passwordCard() {
  return within(await screen.findByRole('region', { name: 'Alterar senha' }))
}

type User = Awaited<ReturnType<typeof renderAppReady>>['user']

/** Preenche os três campos do cartão e clica em "Alterar senha". */
async function submitChange(
  user: User,
  {
    current = 'senha-atual-1',
    next = 'senha-nova-123',
    confirm = next,
  }: { current?: string; next?: string; confirm?: string } = {},
) {
  const card = await passwordCard()
  await user.type(card.getByLabelText('Senha atual'), current)
  await user.type(card.getByLabelText('Nova senha'), next)
  await user.type(card.getByLabelText('Confirmar nova senha'), confirm)
  await user.click(card.getByRole('button', { name: /alterar senha|tente de novo/i }))
  return card
}

/** Resposta 400 da API com um erro de campo. */
function rejectField(field: string, message: string) {
  server.use(
    http.put(apiUrl('/users/me/password'), () =>
      HttpResponse.json(
        buildErrorResponse({ path: '/users/me/password', fieldErrors: [{ field, message }] }),
        { status: 400 },
      ),
    ),
  )
}

describe('Configurações: alterar senha', () => {
  it('deve trocar a senha, guardar o token novo, limpar o formulário e continuar logado', async () => {
    // Given: a API aceita a troca e devolve um token novo
    let body: unknown = null
    let authorization: string | null = null
    server.use(
      http.put(apiUrl('/users/me/password'), async ({ request }) => {
        body = await request.json()
        authorization = request.headers.get('Authorization')
        return HttpResponse.json(buildAuthResponse({ accessToken: 'token-novo' }))
      }),
    )
    const { user } = await renderAppReady('/configuracoes')

    // When
    const card = await submitChange(user)

    // Then
    expect(await screen.findByText('Senha alterada.')).toBeInTheDocument()
    expect(body).toEqual({ currentPassword: 'senha-atual-1', newPassword: 'senha-nova-123' })
    expect(authorization).toBe(`Bearer ${TEST_ACCESS_TOKEN}`)
    expect(sessionStore.getAccessToken()).toBe('token-novo')
    expect(card.getByLabelText('Senha atual')).toHaveValue('')
    expect(card.getByLabelText('Nova senha')).toHaveValue('')
    expect(card.getByLabelText('Confirmar nova senha')).toHaveValue('')
    expect(screen.getByRole('heading', { level: 1, name: 'Configurações' })).toBeInTheDocument()
  })

  it('deve avisar quando a confirmação não confere, sem chamar a API', async () => {
    let called = false
    server.use(
      http.put(apiUrl('/users/me/password'), () => {
        called = true
        return HttpResponse.json(buildAuthResponse())
      }),
    )
    const { user } = await renderAppReady('/configuracoes')

    const card = await submitChange(user, { confirm: 'outra-senha-1' })

    expect(
      await card.findByText('As senhas não conferem. Digite a mesma senha nos dois campos.'),
    ).toBeInTheDocument()
    expect(card.getByLabelText('Confirmar nova senha')).toHaveAttribute('aria-invalid', 'true')
    expect(called).toBe(false)
  })

  it('deve apontar os campos obrigatórios e a nova senha igual à atual antes de enviar', async () => {
    const { user } = await renderAppReady('/configuracoes')
    const card = await passwordCard()

    await user.click(card.getByRole('button', { name: 'Alterar senha' }))
    expect(await card.findByText('A senha atual é obrigatória.')).toBeInTheDocument()
    expect(card.getByText('A senha é obrigatória.')).toBeInTheDocument()

    await submitChange(user, { current: 'mesma-senha-1', next: 'mesma-senha-1' })
    expect(await card.findByText('A nova senha deve ser diferente da atual.')).toBeInTheDocument()
  })

  it('deve mostrar "Senha atual incorreta." no campo da senha atual (400)', async () => {
    rejectField('currentPassword', 'Senha atual incorreta.')
    const { user } = await renderAppReady('/configuracoes')

    const card = await submitChange(user)

    expect(await card.findByText('Senha atual incorreta.')).toBeInTheDocument()
    expect(card.getByLabelText('Senha atual')).toHaveAttribute('aria-invalid', 'true')
    expect(card.getByLabelText('Senha atual')).toHaveFocus()
    expect(sessionStore.getAccessToken()).toBe(TEST_ACCESS_TOKEN)
  })

  it('deve mostrar o erro da nova senha devolvido pela API no campo dela (400)', async () => {
    rejectField('newPassword', 'A nova senha deve ser diferente da atual.')
    const { user } = await renderAppReady('/configuracoes')

    const card = await submitChange(user)

    expect(await card.findByText('A nova senha deve ser diferente da atual.')).toBeInTheDocument()
    expect(card.getByLabelText('Nova senha')).toHaveAttribute('aria-invalid', 'true')
  })

  it('deve mostrar a mensagem da API e travar o botão após senhas erradas demais (429)', async () => {
    server.use(
      http.put(apiUrl('/users/me/password'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 429,
            error: 'Too Many Requests',
            message: 'Muitas tentativas. Tente novamente em 15 minutos.',
            path: '/users/me/password',
          }),
          { status: 429, headers: { 'Retry-After': '1' } },
        ),
      ),
    )
    const { user } = await renderAppReady('/configuracoes')

    const card = await submitChange(user)

    expect(await card.findByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Tente novamente em 15 minutos.',
    )
    expect(card.getByRole('button', { name: 'Tente de novo em 1 s' })).toBeDisabled()
    expect(
      await card.findByRole('button', { name: 'Alterar senha' }, { timeout: 3000 }),
    ).toBeEnabled()
  })

  it('deve mandar ao login com o aviso de sessão expirada quando o token não vale mais (401)', async () => {
    server.use(
      http.put(apiUrl('/users/me/password'), () =>
        HttpResponse.json(
          buildErrorResponse({
            status: 401,
            error: 'Unauthorized',
            message: 'Sessão expirada.',
            path: '/users/me/password',
          }),
          { status: 401 },
        ),
      ),
    )
    const { user } = await renderAppReady('/configuracoes')

    await submitChange(user)

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByText(/sua sessão expirou/i)).toBeInTheDocument()
    expect(sessionStore.getAccessToken()).toBeNull()
  })

  it('deve levar a "Esqueci minha senha" pelo link "Esqueceu a senha atual?"', async () => {
    const { user } = await renderAppReady('/configuracoes')
    const card = await passwordCard()

    await user.click(card.getByRole('link', { name: 'Esqueceu a senha atual?' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Esqueci minha senha' }),
    ).toBeInTheDocument()
  })

  it('deve ter um botão de mostrar/ocultar com nome próprio em cada campo de senha', async () => {
    const { user } = await renderAppReady('/configuracoes')
    const card = await passwordCard()

    await user.click(card.getByRole('button', { name: 'Mostrar senha atual' }))

    expect(card.getByLabelText('Senha atual')).toHaveAttribute('type', 'text')
    expect(card.getByLabelText('Nova senha')).toHaveAttribute('type', 'password')
    expect(card.getByRole('button', { name: 'Mostrar nova senha' })).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Mostrar confirmação da senha' })).toBeInTheDocument()
  })
})
