import {
  addDays,
  daysInclusive,
  firstDayOfMonth,
  lastDayOfMonth,
  weekdayIndex,
} from '@/lib/localDate'

/**
 * A grade do mês é sempre de semanas inteiras, de segunda a domingo (a mesma semana da API): começa na
 * segunda-feira anterior (ou igual) ao dia 1 e termina no domingo posterior (ou igual) ao último dia.
 * Assim os dias do mês anterior e do seguinte completam a 1ª e a última linha.
 *
 * Resultado: de 4 a 6 semanas (28 a 42 dias), uma única consulta ao /calendar, longe do limite de 92.
 */
export function monthGridRange(yearMonth: string): { from: string; to: string } {
  const first = firstDayOfMonth(yearMonth)
  const last = lastDayOfMonth(yearMonth)
  return {
    from: addDays(first, -weekdayIndex(first)),
    to: addDays(last, 6 - weekdayIndex(last)),
  }
}

/** Todos os dias da grade, em ordem ("AAAA-MM-DD"). */
export function gridDays(yearMonth: string): string[] {
  const { from, to } = monthGridRange(yearMonth)
  return Array.from({ length: daysInclusive(from, to) }, (_, index) => addDays(from, index))
}

/** Divide os dias em semanas de 7 (as linhas da grade). */
export function toWeeks<T>(days: T[]): T[][] {
  const weeks: T[][] = []
  for (let index = 0; index < days.length; index += 7) weeks.push(days.slice(index, index + 7))
  return weeks
}
