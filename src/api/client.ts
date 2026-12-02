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
    /** Já foi repetida com um token mais novo depois de um 401 (só se repete uma vez). */
    tokenRetried?: boolean
  }
  interface AxiosRequestConfig {
    /** A chamada troca o token (ex.: alterar senha): um 401 dela não espera pela própria troca. */
    rotatesToken?: boolean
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
  async (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const config = error.config
      slowRequests.finish(config?.slowRequestId)
      // 401 numa chamada que levou o token = token vencido ou inválido. (O 401 do próprio login
      // significa "senha errada" e não entra aqui, porque essa chamada não leva token.)
      if (error.response?.status === 401 && config?.headers.has('Authorization')) {
        const usedToken = bearerToken(config.headers.get('Authorization'))
        // Trocar a senha invalida na hora os tokens emitidos antes. Uma chamada que saiu com o token
        // antigo enquanto a troca acontecia (ex.: a recarga do Início) leva 401 sem a sessão ter
        // acabado: espera a troca terminar e repete UMA vez com o token novo. A chamada da própria
        // troca não espera (esperaria por ela mesma).
        if (!config.rotatesToken) await sessionStore.waitForRotation()
        const newer = config.tokenRetried ? null : sessionStore.adoptNewerToken(usedToken)
        if (newer) {
          config.tokenRetried = true
          return apiClient.request(config)
        }
        // Sem token melhor: a sessão acabou de verdade (venceu, ou a senha foi trocada em outro
        // aparelho). As rotas protegidas mandam para o login com o aviso de sessão expirada.
        sessionStore.end('expired')
      }
    }
    return Promise.reject(error)
  },
)

/** "Bearer abc" → "abc" (o header pode vir como texto ou, em tese, outro tipo do Axios). */
function bearerToken(header: unknown): string {
  return typeof header === 'string' ? header.replace(/^Bearer\s+/i, '') : ''
}
