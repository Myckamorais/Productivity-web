import { describe, expect, it } from 'vitest'

import { formatDateTime, formatDuration, formatLocalDate, formatLongLocalDate } from './format'

describe('formatDuration', () => {
  it('deve mostrar segundos abaixo de 1 minuto', () => {
    expect(formatDuration(0)).toBe('0s')
    expect(formatDuration(30)).toBe('30s')
  })

  it('deve mostrar só minutos abaixo de 1 hora', () => {
    expect(formatDuration(45 * 60 + 20)).toBe('45min')
  })

  it('deve mostrar horas e minutos, e só horas quando é hora cheia', () => {
    expect(formatDuration(5100)).toBe('1h 25min')
    expect(formatDuration(7200)).toBe('2h')
  })
})

describe('formatLocalDate', () => {
  it('deve formatar a data sem "voltar um dia" por causa do fuso', () => {
    expect(formatLocalDate('2026-01-01')).toBe('1 de jan. de 2026')
  })

  it('deve devolver o texto como veio se não for uma data AAAA-MM-DD', () => {
    expect(formatLocalDate('amanhã')).toBe('amanhã')
  })
})

describe('formatLongLocalDate', () => {
  it('deve mostrar o dia da semana e o mês por extenso, sem mudar o dia por causa do fuso', () => {
    expect(formatLongLocalDate('2026-11-28')).toBe('sábado, 28 de novembro')
    expect(formatLongLocalDate('2026-01-01')).toBe('quinta-feira, 1 de janeiro')
  })

  it('deve devolver o texto como veio se não for uma data AAAA-MM-DD', () => {
    expect(formatLongLocalDate('hoje')).toBe('hoje')
  })
})

describe('formatDateTime', () => {
  it('deve mostrar o instante no fuso do usuário, não no do navegador', () => {
    // 17:05 UTC = 14:05 em São Paulo (UTC−3)
    expect(formatDateTime('2026-11-28T17:05:00Z', 'America/Sao_Paulo')).toMatch(
      /28 de nov\.?,? 14:05/,
    )
  })
})
