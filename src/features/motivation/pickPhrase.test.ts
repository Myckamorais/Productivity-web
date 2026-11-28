import { describe, expect, it } from 'vitest'

import { PHRASES, type PhraseKind } from './phrases'
import { createPhrasePicker } from './pickPhrase'

describe('Banco de frases de motivação', () => {
  it('deve ter a quantidade combinada de frases por evento', () => {
    expect(PHRASES.task.length).toBeGreaterThanOrEqual(30)
    expect(PHRASES.focus.length).toBeGreaterThanOrEqual(10)
    expect(PHRASES.dayComplete.length).toBeGreaterThanOrEqual(10)
    expect(PHRASES.goal.length).toBeGreaterThanOrEqual(15)
  })

  it('deve ter frases curtas (até ~90 caracteres) e sem repetição', () => {
    for (const phrases of Object.values(PHRASES)) {
      expect(new Set(phrases).size).toBe(phrases.length)
      for (const phrase of phrases) expect(phrase.length).toBeLessThanOrEqual(90)
    }
  })
})

describe('Sorteio de frases', () => {
  it('não deve repetir a última frase do mesmo tipo', () => {
    // Given: um "aleatório" que sempre escolheria a primeira opção
    const pick = createPhrasePicker(() => 0)

    // When
    const first = pick('goal')
    const second = pick('goal')
    const third = pick('goal')

    // Then
    expect(second).not.toBe(first)
    expect(third).not.toBe(second)
  })

  it('deve lembrar a última frase separadamente para cada tipo', () => {
    const pick = createPhrasePicker(() => 0)
    const kinds: PhraseKind[] = ['task', 'goal']

    const [task, goal] = kinds.map((kind) => pick(kind))

    expect(PHRASES.task).toContain(task)
    expect(PHRASES.goal).toContain(goal)
  })

  it('deve sortear dentro das frases do tipo pedido mesmo no limite do aleatório', () => {
    const pick = createPhrasePicker(() => 0.9999)

    expect(PHRASES.dayComplete).toContain(pick('dayComplete'))
  })
})
