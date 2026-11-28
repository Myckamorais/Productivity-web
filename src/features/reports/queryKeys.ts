/**
 * Chaves do cache dos relatórios. Ficam num arquivo sem dependências porque as ações de tarefas, do
 * cronômetro e de categorias também as usam (concluir uma tarefa ou cronometrar mudam os números; renomear
 * ou recolorir uma categoria muda o ranking) e assim não há import circular, o mesmo cuidado do
 * dashboard/queryKeys.ts.
 */

/** Raiz: invalidar esta chave recarrega todos os relatórios já vistos. */
export const reportsQueryKey = ['reports'] as const
