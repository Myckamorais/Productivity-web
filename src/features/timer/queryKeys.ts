/**
 * Chaves do cache do cronômetro. Ficam num arquivo sem dependências porque a feature de tarefas também
 * as usa (concluir/editar/excluir uma tarefa muda o cronômetro dela) e assim não há import circular.
 */

/** Raiz: invalidar esta chave reconsulta tudo do cronômetro (ex.: ao voltar à aba). */
export const timerQueryKey = ['timer'] as const

/** GET /tasks/{id}/timer de uma tarefa. */
export const taskTimerQueryKey = (taskId: number) => [...timerQueryKey, 'task', taskId] as const

/** Qual tarefa está rodando agora (achada pela lista, pois a API não tem um endpoint para isso). */
export const runningTaskQueryKey = [...timerQueryKey, 'running'] as const
