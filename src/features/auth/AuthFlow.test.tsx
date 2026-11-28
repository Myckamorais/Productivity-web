import { act, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { SESSION_STORAGE_KEY, sessionStore } from '@/api/session'
import { buildErrorResponse } from '@/test/factories/errorResponse'
import { buildUser } from '@/test/factories/auth'
import { apiUrl, server } from '@/test/msw/server'
import { renderApp } from '@/test/render'

describe('Sessão e rotas protegidas', () => {
  it('deve mandar para o login quem tenta abrir uma página sem estar logado', async () => {
    renderApp('/metas', { authenticated: false })

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Navegação principal' }),
    ).not.toBeInTheDocument()
  })

  it('deve voltar para a página pedida depois de entrar', async () => {
    // Given: abriu /metas sem sessão e foi mandado ao login
    const { user } = renderApp('/metas', { authenticated: false })
    await screen.findByRole('heading', { name: 'Entrar' })

    // When
    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-secreta')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    // Then
    expect(await screen.findByRole('heading', { level: 1, name: 'Metas' })).toBeInTheDocument()
  })

  it('deve levar ao Início quem já está logado e abre o login', async () => {
    renderApp('/login')

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
  })

  it('deve guardar o token no navegador para continuar logado ao recarregar', () => {
    renderApp('/')

    const stored = JSON.parse(window.localStorage.getItem(SESSION_STORAGE_KEY) ?? '{}') as {
      accessToken?: string
    }
    expect(stored.accessToken).toBe('token-de-teste')
  })

  it('deve voltar ao login com o aviso de sessão expirada quando a API responde 401', async () => {
    // Given: o token não vale mais
    server.use(
      http.get(apiUrl('/users/me'), () =>
        HttpResponse.json(
          buildErrorResponse({ status: 401, error: 'Unauthorized', message: 'Não autenticado.' }),
          { status: 401 },
        ),
      ),
    )

    // When
    renderApp('/tarefas')

    // Then
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByText(/sua sessão expirou/i)).toBeInTheDocument()
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('deve encerrar a sessão sozinho quando o prazo do token acaba', async () => {
    // Given: logado com um token que vale 0,05 s
    renderApp('/')
    await screen.findByRole('heading', { level: 1, name: 'Início' })

    // When
    act(() => sessionStore.start('token-curto', 0.05))

    // Then
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByText(/sua sessão expirou/i)).toBeInTheDocument()
  })

  it('deve sair pelo menu do usuário e voltar ao login', async () => {
    // Given
    server.use(http.get(apiUrl('/users/me'), () => HttpResponse.json(buildUser({ name: 'Ana' }))))
    const { user } = renderApp('/')

    // When
    await user.click(await screen.findByRole('button', { name: 'Menu do usuário Ana' }))
    await user.click(screen.getByRole('button', { name: 'Sair' }))

    // Then: no login, sem sessão, sem o aviso de "expirou" e com a confirmação de saída
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(sessionStore.getAccessToken()).toBeNull()
    expect(screen.queryByText(/sua sessão expirou/i)).not.toBeInTheDocument()
    const notices = screen.getByRole('region', { name: 'Avisos' })
    expect(within(notices).getByText('Você saiu da sua conta.')).toBeInTheDocument()
  })
})
