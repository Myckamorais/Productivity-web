import axios from 'axios'

/**
 * Cliente HTTP único da aplicação (pense num RestClient configurado como @Bean no Spring).
 * As telas NUNCA usam este objeto direto: cada feature expõe funções no seu api.ts e hooks que as
 * chamam. Na F1 entram aqui os interceptors (token JWT e tratamento do 401).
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

export const apiClient = axios.create({
  baseURL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})
