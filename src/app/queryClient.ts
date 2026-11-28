import { QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'

/**
 * Só vale tentar de novo quando o problema pode ser passageiro: sem resposta (rede) ou erro 5xx.
 * Um 4xx (400, 404, 409...) daria o mesmo resultado na 2ª tentativa, então não repete.
 */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false
  if (!isAxiosError(error)) return false
  const status = error.response?.status
  return status === undefined || status >= 500
}

/**
 * TanStack Query (D3): cache dos dados da API, com estados "carregando/erro" prontos e recarga
 * automática. Pense num cache do Spring (@Cacheable) que também sabe quando os dados envelheceram.
 * Criado por função para que cada teste tenha um cache novo e isolado.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // Dados "frescos" por 30 s: trocar de tela e voltar não refaz a chamada na hora.
        staleTime: 30_000,
      },
      mutations: { retry: false },
    },
  })
}
