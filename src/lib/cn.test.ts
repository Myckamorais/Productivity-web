import { describe, expect, it } from 'vitest'

import { cn } from './cn'

describe('cn', () => {
  it('deve juntar classes condicionais e ignorar valores vazios', () => {
    const active = false
    expect(cn('px-4', active && 'bg-primary', undefined, 'rounded')).toBe('px-4 rounded')
  })

  it('deve deixar valer a última classe quando duas mexem na mesma propriedade', () => {
    // Given: o padrão do componente (p-4 sm:p-6) e o ajuste de quem o usa (p-2 sm:p-3)
    expect(cn('p-4 sm:p-6', 'p-2 sm:p-3')).toBe('p-2 sm:p-3')
    expect(cn('bg-surface', 'bg-primary-soft')).toBe('bg-primary-soft')
  })

  it('deve entender as cores do tema como cor, sem apagar o tamanho do texto', () => {
    expect(cn('text-sm text-muted', 'text-fg')).toBe('text-sm text-fg')
    expect(cn('text-danger', 'text-xs')).toBe('text-danger text-xs')
  })
})
