import { http, HttpResponse, type RequestHandler } from 'msw'

import { buildAuthResponse, buildUser } from '../factories/auth'
import { buildDashboardToday } from '../factories/dashboard'

const api = (path: string) => `${import.meta.env.VITE_API_URL}${path}`

/**
 * Respostas padrão da API simulada, válidas em todos os testes ("caminho feliz"). Um teste que precisa
 * de outra resposta usa server.use(...) só para ele; o setup desfaz isso ao fim de cada teste.
 */
export const handlers: RequestHandler[] = [
  http.post(api('/auth/login'), () => HttpResponse.json(buildAuthResponse())),
  http.post(api('/auth/register'), () => HttpResponse.json(buildUser(), { status: 201 })),
  http.get(api('/users/me'), () => HttpResponse.json(buildUser())),
  // Esqueci/redefinir senha: 202 e 204 sem corpo, como a API.
  http.post(api('/auth/forgot-password'), () => new HttpResponse(null, { status: 202 })),
  http.post(api('/auth/reset-password'), () => new HttpResponse(null, { status: 204 })),
  // Alterar senha: devolve um token novo (o antigo deixa de valer).
  http.put(api('/users/me/password'), () =>
    HttpResponse.json(buildAuthResponse({ accessToken: 'token-depois-da-troca' })),
  ),
  // Listas vazias por padrão: telas que as buscam (ex.: ao navegar para Metas) abrem no estado vazio.
  http.get(api('/categories'), () => HttpResponse.json([])),
  http.get(api('/goals'), () => HttpResponse.json([])),
  // Configurações abre o cartão do Telegram: padrão, conta ainda não vinculada.
  http.get(api('/telegram/link'), () => HttpResponse.json({ linked: false })),
  // O indicador global do cronômetro procura a tarefa rodando em toda tela interna (GET /tasks).
  http.get(api('/tasks'), () =>
    HttpResponse.json({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }),
  ),
  // O Início é a tela padrão depois do login, e toda conclusão de tarefa com data planejada consulta o
  // resumo de hoje (frase de "dia completo"). Padrão: um dia sem nada planejado.
  http.get(api('/dashboard/today'), () =>
    HttpResponse.json(
      buildDashboardToday({
        tasksCompleted: 0,
        plannedTasks: 0,
        plannedTasksCompleted: 0,
        completionPercent: undefined,
        focusSeconds: 0,
        focusPercent: 0,
      }),
    ),
  ),
]
