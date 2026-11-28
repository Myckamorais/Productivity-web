import { describe, expect, it } from 'vitest'

import { buildPausedTimer, buildRunningTimer, buildTimer } from '@/test/factories/timer'

import { formatClock, projectTimer } from './projection'

describe('projectTimer', () => {
  it('deve descontar do restante do servidor só o tempo que passou desde a resposta', () => {
    // Given: o servidor disse que faltam 10 min, com 10 min já investidos
    const timer = buildRunningTimer(1, { remainingSeconds: 600, totalSeconds: 600 })

    // When: 90,4 s depois
    const view = projectTimer(timer, 90.4)

    // Then
    expect(view.remainingSeconds).toBe(510) // arredonda para cima: 509,6 → 510
    expect(view.totalSeconds).toBe(690)
    expect(view.sessionSeconds).toBe(690)
    expect(view.isTimeUp).toBe(false)
  })

  it('deve parar em 0 e não somar ao total além do limite do bloco', () => {
    const timer = buildRunningTimer(1, { remainingSeconds: 30, totalSeconds: 600 })

    const view = projectTimer(timer, 120)

    expect(view.remainingSeconds).toBe(0)
    expect(view.totalSeconds).toBe(630)
  })

  it('deve contar para cima no cronômetro livre, sem tempo restante', () => {
    const timer = buildRunningTimer(1, { remainingSeconds: undefined, totalSeconds: 100 })

    const view = projectTimer(timer, 65)

    expect(view.remainingSeconds).toBeNull()
    expect(view.totalSeconds).toBe(165)
  })

  it('deve ignorar o tempo passado quando o cronômetro não está rodando', () => {
    const view = projectTimer(buildPausedTimer(1, { remainingSeconds: 300 }), 999)

    expect(view.remainingSeconds).toBe(300)
    expect(view.totalSeconds).toBe(600)
    expect(view.isTimeUp).toBe(false)
  })

  it('deve reconhecer o tempo esgotado: pausado com 0 restante', () => {
    expect(projectTimer(buildPausedTimer(1, { remainingSeconds: 0 }), 0).isTimeUp).toBe(true)
    expect(projectTimer(buildTimer(1), 0).isTimeUp).toBe(false)
  })
})

describe('formatClock', () => {
  it('deve mostrar minutos e segundos com dois dígitos', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(65)).toBe('01:05')
    expect(formatClock(30 * 60)).toBe('30:00')
  })

  it('deve incluir as horas a partir de 1 hora', () => {
    expect(formatClock(3600 + 2 * 60 + 9)).toBe('1:02:09')
  })
})
