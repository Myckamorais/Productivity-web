import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import { ToastProvider } from '@/components/toast/ToastProvider'

import { createQueryClient } from './queryClient'
import { ThemeProvider } from './theme/ThemeProvider'

interface AppProvidersProps {
  children: ReactNode
  /** Os testes passam um cliente próprio; no app é criado um por sessão do navegador. */
  queryClient?: QueryClient
}

/**
 * "Contexto da aplicação": serviços globais disponíveis para todas as telas (tema, cache da API,
 * avisos). Na F1 entra aqui o provider da sessão (usuário logado).
 */
export function AppProviders({ children, queryClient }: AppProvidersProps) {
  // useState com função: cria o cliente uma única vez, mesmo que o componente renderize de novo.
  const [client] = useState(() => queryClient ?? createQueryClient())
  return (
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
