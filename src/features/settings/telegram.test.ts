import { describe, expect, it } from 'vitest'

import { botHandleFromDeepLink } from './telegram'

describe('botHandleFromDeepLink', () => {
  it('deve tirar o nome do bot do link que a API devolveu', () => {
    expect(botHandleFromDeepLink('https://t.me/tarefanoar_bot?start=K7M2QX9P')).toBe(
      '@tarefanoar_bot',
    )
  })

  it('deve devolver null para um link fora do formato esperado', () => {
    expect(botHandleFromDeepLink('isso não é um link')).toBeNull()
    expect(botHandleFromDeepLink('https://t.me/')).toBeNull()
  })
})
