import { http, HttpResponse, type RequestHandler } from 'msw'

import { buildAuthResponse, buildUser } from '../factories/auth'

const api = (path: string) => `${import.meta.env.VITE_API_URL}${path}`

/**
 * Respostas padrão da API simulada, válidas em todos os testes ("caminho feliz"). Um teste que precisa
 * de outra resposta usa server.use(...) só para ele; o setup desfaz isso ao fim de cada teste.
 */
export const handlers: RequestHandler[] = [
  http.post(api('/auth/login'), () => HttpResponse.json(buildAuthResponse())),
  http.post(api('/auth/register'), () => HttpResponse.json(buildUser(), { status: 201 })),
  http.get(api('/users/me'), () => HttpResponse.json(buildUser())),
  // Listas vazias por padrão: telas que as buscam (ex.: ao navegar para Metas) abrem no estado vazio.
  http.get(api('/categories'), () => HttpResponse.json([])),
  http.get(api('/goals'), () => HttpResponse.json([])),
  // O indicador global do cronômetro procura a tarefa rodando em toda tela interna (GET /tasks).
  http.get(api('/tasks'), () =>
    HttpResponse.json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }),
  ),
]
