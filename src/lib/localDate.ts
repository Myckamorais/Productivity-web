/**
 * Contas com datas SEM hora da API (LocalDate, "AAAA-MM-DD"), como "dia anterior" ou "primeiro dia do
 * mês". É o equivalente ao java.time.LocalDate do backend, feito sobre o Date do JavaScript.
 *
 * O cuidado: Date sempre carrega um instante. Para o fuso do navegador nunca "voltar um dia", toda
 * conta é feita em UTC (Date.UTC / getUTC*): a data entra em UTC, sai em UTC, e o fuso não participa.
 * Nada aqui olha o relógio: "hoje" sempre vem da API.
 */

const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

/** "AAAA-MM-DD" válido (inclusive o dia existir: 2026-02-30 não passa). */
export function isLocalDate(value: string | null | undefined): value is string {
  if (!value) return false
  const match = LOCAL_DATE.exec(value)
  if (!match) return false
  return toLocalDate(parseLocalDate(value)) === value
}

/** "2026-11-28" → Date à meia-noite UTC desse dia. */
export function parseLocalDate(value: string): Date {
  const match = LOCAL_DATE.exec(value)
  if (!match) throw new Error(`Data inválida: ${value}`)
  const [, year, month, day] = match
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
}

/** Date (meia-noite UTC) → "AAAA-MM-DD". */
export function toLocalDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Soma (ou subtrai, com número negativo) dias: como LocalDate.plusDays. */
export function addDays(value: string, days: number): string {
  return toLocalDate(new Date(parseLocalDate(value).getTime() + days * DAY_MS))
}

/** Dias de `from` até `to`, contando os dois (2026-11-01 a 2026-11-30 = 30). */
export function daysInclusive(from: string, to: string): number {
  return Math.round((parseLocalDate(to).getTime() - parseLocalDate(from).getTime()) / DAY_MS) + 1
}

/**
 * Dia da semana com a SEGUNDA como 0 e o domingo como 6 (a semana da API vai de segunda a domingo).
 * O getUTCDay do JavaScript começa no domingo (0), daí o ajuste.
 */
export function weekdayIndex(value: string): number {
  return (parseLocalDate(value).getUTCDay() + 6) % 7
}

/** Mês de uma data, "AAAA-MM" (o formato do <input type="month"> e da URL do calendário). */
export function monthOf(value: string): string {
  return value.slice(0, 7)
}

const YEAR_MONTH = /^(\d{4})-(\d{2})$/

/** "AAAA-MM" válido (mês de 01 a 12). */
export function isYearMonth(value: string | null | undefined): value is string {
  if (!value) return false
  const match = YEAR_MONTH.exec(value)
  if (!match) return false
  const month = Number(match[2])
  return month >= 1 && month <= 12
}

/** Primeiro dia do mês: "2026-11" → "2026-11-01". */
export function firstDayOfMonth(yearMonth: string): string {
  return `${yearMonth}-01`
}

/** Último dia do mês (considera ano bissexto): "2028-02" → "2028-02-29". */
export function lastDayOfMonth(yearMonth: string): string {
  return addDays(firstDayOfMonth(addMonths(yearMonth, 1)), -1)
}

/** Soma meses a um "AAAA-MM" (atravessa o ano: "2026-12" + 1 = "2027-01"). */
export function addMonths(yearMonth: string, months: number): string {
  const [year, month] = yearMonth.split('-').map(Number) as [number, number]
  const date = new Date(Date.UTC(year, month - 1 + months, 1))
  return toLocalDate(date).slice(0, 7)
}
