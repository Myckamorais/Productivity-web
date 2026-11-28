const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  // A data é montada em UTC e formatada em UTC: assim o fuso do navegador não "volta um dia".
  timeZone: 'UTC',
})

/**
 * Formata uma data sem hora da API (LocalDate, "2026-12-31") como "31 de dez. de 2026".
 * É um dia do calendário, não um instante: não há fuso a converter (diferente de createdAt).
 * Texto em formato inesperado volta como veio, em vez de virar "Invalid Date".
 */
export function formatLocalDate(value: string): string {
  const match = LOCAL_DATE.exec(value)
  if (!match) return value
  const [, year, month, day] = match
  return dateFormatter.format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))))
}
