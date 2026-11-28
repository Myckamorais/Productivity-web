import { describe, expect, it } from 'vitest'

import { formatCountdown } from './time'

describe('formatCountdown', () => {
  it('deve mostrar só os segundos abaixo de 1 minuto', () => {
    expect(formatCountdown(45)).toBe('45 s')
  })

  it('deve mostrar minutos e segundos com zero à esquerda', () => {
    expect(formatCountdown(900)).toBe('15:00')
    expect(formatCountdown(65)).toBe('1:05')
  })

  it('deve arredondar para cima e nunca ficar negativo', () => {
    expect(formatCountdown(0.2)).toBe('1 s')
    expect(formatCountdown(-3)).toBe('0 s')
  })
})
