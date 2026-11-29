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

/**
 * Duração vinda da API em segundos (totalSeconds, focusSeconds...) no formato combinado nas
 * orientações: "1h 25min", "45min", "30s". Com hora cheia mostra só "2h"; abaixo de 1 min, segundos.
 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  if (seconds < 60) return `${seconds}s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours === 0) return `${minutes}min`
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}min`
}

/**
 * Instante da API (ISO-8601 em UTC, ex.: startedAt) mostrado no fuso do USUÁRIO (o do /users/me), e não
 * no do navegador: "28 de nov., 14:05". Sem fuso conhecido ainda, usa o do navegador.
 */
export function formatDateTime(value: string, timeZone?: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(date)
}

/**
 * Só o DIA de um instante da API, com o ano, no fuso do usuário: "26 de nov. de 2026". Usada onde a
 * hora não importa (ex.: "Vinculado desde ..."). Mesmo cuidado do formatDateTime com o fuso.
 */
export function formatInstantDate(value: string, timeZone?: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(date)
}

/** Só a HORA de um instante da API no fuso do usuário: "14:15" (ex.: até quando o código vale). */
export function formatInstantTime(value: string, timeZone?: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(date)
}

const longDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

/**
 * Data sem hora da API ("2026-11-28") por extenso, com o dia da semana: "sábado, 28 de novembro".
 * Usada no Início para dizer de que dia são os números (o "hoje" que a API calculou no fuso do usuário).
 * Mesmo cuidado do formatLocalDate: montada e formatada em UTC, para o fuso do navegador não mudar o dia.
 */
export function formatLongLocalDate(value: string): string {
  const match = LOCAL_DATE.exec(value)
  if (!match) return value
  const [, year, month, day] = match
  return longDateFormatter.format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))))
}
