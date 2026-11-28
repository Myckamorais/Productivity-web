/**
 * Chaves do cache do calendário. Ficam num arquivo sem dependências porque as ações de tarefas e do
 * cronômetro também as usam (criar, editar, concluir ou cronometrar mudam o que aparece em cada dia).
 *
 * Por que não ficar debaixo de ['tasks'], que já é recarregada nessas ações? Porque a atualização
 * otimista do "concluir" percorre TODO o cache de ['tasks'] esperando páginas (Page<Task>), e o
 * calendário tem outro formato ({ from, to, days }). Uma raiz própria evita esse choque.
 */

/** Raiz: invalidar esta chave recarrega todos os meses já vistos. */
export const calendarQueryKey = ['calendar'] as const
