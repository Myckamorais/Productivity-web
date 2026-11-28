import { describe, expect, it } from 'vitest'

import { addMonths, daysInclusive, weekdayIndex } from '@/lib/localDate'

import { MAX_CALENDAR_DAYS } from './api'
import { gridDays, monthGridRange, toWeeks } from './monthGrid'

describe('grade do mês', () => {
  it('deve completar a 1ª e a última semana com dias dos meses vizinhos', () => {
    // Given: novembro/2026 começa num domingo e termina numa segunda
    // When
    const range = monthGridRange('2026-11')

    // Then: de segunda 26/10 a domingo 06/12 (6 semanas)
    expect(range).toEqual({ from: '2026-10-26', to: '2026-12-06' })
    expect(daysInclusive(range.from, range.to)).toBe(42)
  })

  it('deve usar só 4 semanas quando o mês começa na segunda e termina no domingo', () => {
    // fevereiro/2027: dia 1 é segunda e dia 28 é domingo
    expect(monthGridRange('2027-02')).toEqual({ from: '2027-02-01', to: '2027-02-28' })
  })

  it('deve atravessar a virada do ano', () => {
    // janeiro/2027 começa numa sexta (a grade começa em dezembro de 2026) e termina num domingo
    expect(monthGridRange('2027-01')).toEqual({ from: '2026-12-28', to: '2027-01-31' })
  })

  it('deve sempre começar na segunda, terminar no domingo e caber no limite da API', () => {
    let month = '2026-01'
    for (let index = 0; index < 120; index++) {
      const { from, to } = monthGridRange(month)
      const length = daysInclusive(from, to)

      expect(weekdayIndex(from)).toBe(0)
      expect(weekdayIndex(to)).toBe(6)
      expect(length % 7).toBe(0)
      expect(length).toBeLessThanOrEqual(42)
      expect(length).toBeLessThanOrEqual(MAX_CALENDAR_DAYS)
      month = addMonths(month, 1)
    }
  })

  it('deve dividir os dias da grade em semanas de 7', () => {
    const weeks = toWeeks(gridDays('2026-11'))

    expect(weeks).toHaveLength(6)
    expect(weeks[0]?.[0]).toBe('2026-10-26')
    expect(weeks[5]?.[6]).toBe('2026-12-06')
  })
})
