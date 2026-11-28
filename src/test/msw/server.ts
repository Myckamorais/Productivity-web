import { setupServer } from 'msw/node'

import { handlers } from './handlers'

/**
 * Servidor do MSW (Mock Service Worker): intercepta as requisições HTTP feitas nos testes e responde
 * com dados simulados. É o equivalente a um mock do Mockito colocado na fronteira HTTP: o código do
 * front (Axios, hooks, telas) roda de verdade; só a API é falsa. Nenhum teste chama a API real.
 */
export const server = setupServer(...handlers)

/** URL completa de um endpoint da API simulada, ex.: apiUrl('/tasks'). */
export function apiUrl(path: string): string {
  return `${import.meta.env.VITE_API_URL}${path}`
}
