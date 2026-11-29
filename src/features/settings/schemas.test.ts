import { describe, expect, it } from 'vitest'

import { buildUser } from '@/test/factories/auth'

import { goalTotalMinutes, settingsSchema, toFormValues } from './schemas'

/** Formulário válido com meta de 1h30; cada teste muda só o que importa. */
function form(overrides: Partial<Parameters<typeof settingsSchema.parse>[0]> = {}) {
  return {
    timeZone: 'America/Sao_Paulo',
    hasGoal: true,
    goalHours: '1',
    goalMinutes: '30',
    ...overrides,
  }
}

function firstError(input: ReturnType<typeof form>) {
  const result = settingsSchema.safeParse(input)
  if (result.success) return undefined
  const issue = result.error.issues[0]
  return issue && { path: issue.path.join('.'), message: issue.message }
}

describe('settingsSchema', () => {
  it('deve converter horas e minutos em um único número de minutos', () => {
    expect(settingsSchema.parse(form())).toEqual({
      timeZone: 'America/Sao_Paulo',
      dailyFocusGoalMinutes: 90,
    })
  })

  it('deve tratar campo vazio como zero', () => {
    expect(settingsSchema.parse(form({ goalHours: '', goalMinutes: '45' }))).toMatchObject({
      dailyFocusGoalMinutes: 45,
    })
  })

  it('deve omitir a meta quando a chave está desligada, ignorando o que sobrou nos campos', () => {
    const result = settingsSchema.parse(form({ hasGoal: false, goalHours: 'abc' }))

    expect(result.dailyFocusGoalMinutes).toBeUndefined()
  })

  it('deve aceitar o limite de 24 horas', () => {
    expect(
      settingsSchema.parse(form({ goalHours: '24', goalMinutes: '0' })).dailyFocusGoalMinutes,
    ).toBe(1440)
  })

  it('deve recusar fuso vazio', () => {
    expect(firstError(form({ timeZone: ' ' }))).toEqual({
      path: 'timeZone',
      message: 'Escolha um fuso horário.',
    })
  })

  it.each([
    ['25h', { goalHours: '25', goalMinutes: '0' }],
    ['24h01', { goalHours: '24', goalMinutes: '1' }],
    ['zero', { goalHours: '0', goalMinutes: '0' }],
    ['vazio', { goalHours: '', goalMinutes: '' }],
  ])('deve recusar meta fora de 1 minuto a 24 horas (%s)', (_name, values) => {
    expect(firstError(form(values))).toEqual({
      path: 'goalHours',
      message: 'A meta diária deve ter de 1 minuto a 24 horas.',
    })
  })

  it('deve recusar mais de 59 minutos, apontando o campo dos minutos', () => {
    expect(firstError(form({ goalMinutes: '75' }))?.path).toBe('goalMinutes')
  })

  it.each(['1,5', '-1', 'abc', '1e2'])(
    'deve recusar horas que não são só números (%s)',
    (hours) => {
      expect(firstError(form({ goalHours: hours }))?.path).toBe('goalHours')
    },
  )
})

describe('toFormValues', () => {
  it('deve separar a meta do usuário em horas e minutos', () => {
    expect(toFormValues(buildUser({ dailyFocusGoalMinutes: 150 }))).toEqual({
      timeZone: 'America/Sao_Paulo',
      hasGoal: true,
      goalHours: '2',
      goalMinutes: '30',
    })
  })

  it('deve deixar a chave desligada quando o usuário não tem meta (a API omite o campo)', () => {
    expect(toFormValues(buildUser({ dailyFocusGoalMinutes: undefined }))).toMatchObject({
      hasGoal: false,
      goalHours: '',
      goalMinutes: '',
    })
  })
})

describe('goalTotalMinutes', () => {
  it('deve somar horas e minutos e devolver null quando algum campo é inválido', () => {
    expect(goalTotalMinutes('2', '15')).toBe(135)
    expect(goalTotalMinutes('', '')).toBe(0)
    expect(goalTotalMinutes('x', '15')).toBeNull()
  })
})
