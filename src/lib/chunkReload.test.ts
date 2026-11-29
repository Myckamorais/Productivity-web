import { describe, expect, it, vi } from 'vitest'

import { isChunkLoadError, reloadOnceForNewVersion } from './chunkReload'

function memorySession(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('reloadOnceForNewVersion', () => {
  it('deve recarregar a página quando não recarregou há pouco', () => {
    const reload = vi.fn()

    const reloaded = reloadOnceForNewVersion({
      reload,
      now: () => 100_000,
      session: memorySession(),
    })

    expect(reloaded).toBe(true)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('não deve recarregar de novo em menos de 10 s (evita laço infinito)', () => {
    // Given: recarregou 5 s atrás
    const session = memorySession({ 'myck-chunk-reload-at': '95000' })
    const reload = vi.fn()

    const reloaded = reloadOnceForNewVersion({ reload, now: () => 100_000, session })

    expect(reloaded).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })

  it('deve recarregar de novo depois de 10 s', () => {
    const session = memorySession({ 'myck-chunk-reload-at': '80000' })
    const reload = vi.fn()

    expect(reloadOnceForNewVersion({ reload, now: () => 100_000, session })).toBe(true)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('não deve recarregar quando o sessionStorage está bloqueado', () => {
    const blocked = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => undefined,
    }
    const reload = vi.fn()

    expect(reloadOnceForNewVersion({ reload, session: blocked })).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})

describe('isChunkLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://site/assets/TasksPage-abc.js',
    'Importing a module script failed.',
    'error loading dynamically imported module: https://site/assets/TasksPage-abc.js',
  ])('deve reconhecer a falha ao baixar uma tela: %s', (message) => {
    expect(isChunkLoadError(new Error(message))).toBe(true)
  })

  it('não deve confundir com outros erros', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(isChunkLoadError('texto solto')).toBe(false)
  })
})
