import type { RequestHandler } from 'msw'

/**
 * Respostas padrão da API simulada, válidas em todos os testes. Cada feature acrescenta as suas a
 * partir da F1 (ex.: GET /users/me). Um teste que precisa de outra resposta usa server.use(...) só
 * para ele; o setup desfaz isso ao fim de cada teste.
 */
export const handlers: RequestHandler[] = []
