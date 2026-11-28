import { describe, expect, it } from 'vitest'

import {
  addDays,
  addMonths,
  daysInclusive,
  isLocalDate,
  isYearMonth,
  lastDayOfMonth,
  weekdayIndex,
} from './localDate'

describe('localDate', () => {
  it('deve somar e subtrair dias atravessando mês e ano', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('deve contar os dias de um intervalo incluindo as duas pontas', () => {
    expect(daysInclusive('2026-11-01', '2026-11-30')).toBe(30)
    expect(daysInclusive('2026-11-28', '2026-11-28')).toBe(1)
    // Atravessa a mudança de horário de verão de outros fusos sem perder ou ganhar um dia
    expect(daysInclusive('2026-01-01', '2026-12-31')).toBe(365)
  })

  it('deve numerar a semana de segunda (0) a domingo (6)', () => {
    expect(weekdayIndex('2026-11-23')).toBe(0) // segunda
    expect(weekdayIndex('2026-11-28')).toBe(5) // sábado
    expect(weekdayIndex('2026-11-29')).toBe(6) // domingo
  })

  it('deve achar o último dia do mês, inclusive em fevereiro bissexto', () => {
    expect(lastDayOfMonth('2026-11')).toBe('2026-11-30')
    expect(lastDayOfMonth('2026-02')).toBe('2026-02-28')
    expect(lastDayOfMonth('2028-02')).toBe('2028-02-29')
    expect(lastDayOfMonth('2026-12')).toBe('2026-12-31')
  })

  it('deve somar meses atravessando o ano', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })

  it('deve recusar datas e meses inválidos', () => {
    expect(isLocalDate('2026-02-30')).toBe(false)
    expect(isLocalDate('28/11/2026')).toBe(false)
    expect(isLocalDate(null)).toBe(false)
    expect(isLocalDate('2026-11-28')).toBe(true)
    expect(isYearMonth('2026-13')).toBe(false)
    expect(isYearMonth('2026-1')).toBe(false)
    expect(isYearMonth('2026-11')).toBe(true)
  })
})
