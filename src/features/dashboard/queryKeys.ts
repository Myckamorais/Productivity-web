/**
 * Chaves do cache do Início. Ficam num arquivo sem dependências porque as features de tarefas, metas e
 * cronômetro também as usam (concluir uma tarefa ou pausar o cronômetro mudam os números de hoje) e
 * assim não há import circular, o mesmo cuidado do timer/queryKeys.ts.
 */

/** Raiz: invalidar esta chave recarrega tudo do Início. */
export const dashboardQueryKey = ['dashboard'] as const

/** GET /dashboard/today. */
export const dashboardTodayQueryKey = [...dashboardQueryKey, 'today'] as const
