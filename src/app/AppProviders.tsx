import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'

import { sessionStore } from '@/api/session'
import { ServerWakeNotice } from '@/components/ServerWakeNotice'
import { ToastProvider } from '@/components/toast/ToastProvider'
import { MotivationProvider } from '@/features/motivation/MotivationProvider'

import { createQueryClient } from './queryClient'
import { ThemeProvider } from './theme/ThemeProvider'

interface AppProvidersProps {
  children: ReactNode
  /** Os testes passam um cliente próprio; no app é criado um por sessão do navegador. */
  queryClient?: QueryClient
}

/**
 * "Contexto da aplicação": serviços globais disponíveis para todas as telas (tema, cache da API,
 * avisos). A sessão não precisa de provider: vive no sessionStore e é lida com useSession().
 */
export function AppProviders({ children, queryClient }: AppProvidersProps) {
  // useState com função: cria o cliente uma única vez, mesmo que o componente renderize de novo.
  const [client] = useState(() => queryClient ?? createQueryClient())

  // Quando a sessão acaba (sair, token vencido, 401), apaga o cache dos dados da API: o próximo a
  // entrar no mesmo navegador não pode ver nada do usuário anterior, nem por um instante.
  useEffect(
    () =>
      sessionStore.subscribe(() => {
        if (!sessionStore.getSnapshot().session) client.clear()
      }),
    [client],
  )

  return (
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <MotivationProvider>
            {children}
            <ServerWakeNotice />
          </MotivationProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
