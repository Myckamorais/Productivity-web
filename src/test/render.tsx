import { render, type RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { sessionStore } from '@/api/session'
import { AppProviders } from '@/app/AppProviders'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/router'

type UserEventInstance = ReturnType<typeof userEvent.setup>

/** Token usado pelos testes que começam já logados. */
export const TEST_ACCESS_TOKEN = 'token-de-teste'

interface RenderAppOptions {
  /** true (padrão): começa com uma sessão ativa; false: começa deslogado. */
  authenticated?: boolean
  /**
   * Em testes com relógio falso (vi.useFakeTimers), passe vi.advanceTimersByTime: o user-event espera
   * entre as teclas/cliques com setTimeout e, sem isso, ficaria esperando um relógio parado.
   */
  advanceTimers?: (ms: number) => unknown
}

/**
 * Monta a aplicação inteira (providers + rotas reais) num roteador em memória, começando na URL
 * informada. É o "teste de integração" do front: tela, navegação, sessão e layout funcionando juntos.
 */
export function renderApp(
  route = '/',
  { authenticated = true, advanceTimers }: RenderAppOptions = {},
): RenderResult & { user: UserEventInstance; router: ReturnType<typeof createMemoryRouter> } {
  if (authenticated) sessionStore.start(TEST_ACCESS_TOKEN, 3600)
  const router = createMemoryRouter(routes, { initialEntries: [route] })
  const user = userEvent.setup(advanceTimers ? { advanceTimers } : {})
  const result = render(
    <AppProviders queryClient={createQueryClient()}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { ...result, user, router }
}

/** Monta um componente isolado com os providers globais (tema, cache, avisos). */
export function renderWithProviders(ui: ReactElement): RenderResult & { user: UserEventInstance } {
  const user = userEvent.setup()
  const result = render(<AppProviders queryClient={createQueryClient()}>{ui}</AppProviders>)
  return { ...result, user }
}
