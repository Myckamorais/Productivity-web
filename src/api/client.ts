import axios from 'axios'

import { sessionStore } from './session'
import { slowRequests } from './slow-requests'

/**
 * Cliente HTTP único da aplicação (pense num RestClient configurado como @Bean no Spring).
 * As telas NUNCA usam este objeto direto: cada feature expõe funções no seu api.ts e hooks que as
 * chamam. Os interceptors abaixo fazem o papel de um filtro (como um OncePerRequestFilter): rodam em
 * toda requisição/resposta sem que cada chamada precise lembrar disso.
 */

const baseURL = import.meta.env.VITE_API_URL

if (!baseURL) {
  // Falha cedo e com mensagem clara, em vez de mandar requisições para "undefined/tasks".
  throw new Error('VITE_API_URL não definida. Confira os arquivos .env.* do projeto.')
}

/**
 * 90 s de limite: no plano gratuito a API "dorme" depois de 15 min parada e a 1ª chamada pode levar
 * cerca de 1 min para responder. Um limite curto transformaria essa espera normal em erro.
 */
export const API_TIMEOUT_MS = 90_000

// Dado extra que o interceptor guarda em cada requisição (o TypeScript precisa saber que existe).
declare module 'axios' {
  interface InternalAxiosRequestConfig {
    slowRequestId?: number
  }
}

export const apiClient = axios.create({
  baseURL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  // Toda rota exige o token, exceto as públicas de /auth/: login e cadastro (que justamente o geram) e
  // esqueci/redefinir senha (usadas por quem não consegue entrar).
  const token = sessionStore.getAccessToken()
  if (token && !config.url?.startsWith('/auth/')) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  config.slowRequestId = slowRequests.start()
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    slowRequests.finish(response.config.slowRequestId)
    return response
  },
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      slowRequests.finish(error.config?.slowRequestId)
      // 401 numa chamada que levou o token = token vencido ou inválido: a sessão acaba e as rotas
      // protegidas mandam para o login com o aviso. (O 401 do próprio login significa "senha errada"
      // e não entra aqui, porque essa chamada não leva token.)
      if (error.response?.status === 401 && error.config?.headers.has('Authorization')) {
        sessionStore.end('expired')
      }
    }
    return Promise.reject(error)
  },
)
