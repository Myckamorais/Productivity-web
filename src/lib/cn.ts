import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * O tailwind-merge precisa conhecer as cores do NOSSO tema (index.css): sem isso ele não saberia que
 * "text-fg" é uma cor e poderia confundi-la com um tamanho de fonte ("text-sm").
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        'page',
        'surface',
        'surface-muted',
        'line',
        'fg',
        'muted',
        'primary',
        'primary-solid',
        'primary-solid-hover',
        'on-primary',
        'primary-soft',
        'icon-circle',
        'danger',
        'danger-hover',
        'overlay',
        'band-from',
        'band-to',
        'kpi-indigo',
        'kpi-red',
        'kpi-green',
        'kpi-amber',
      ],
    },
  },
})

/**
 * Junta classes CSS condicionalmente: cn('px-4', ativo && 'bg-primary') → "px-4 bg-primary".
 *
 * Além de juntar (clsx), resolve conflitos (tailwind-merge): em cn('p-4', 'p-2') fica só "p-2", a
 * última. Sem isso, as duas classes iriam para o HTML e quem "ganha" seria a que o CSS gerou por
 * último, não a que o componente pediu (era o que acontecia ao ajustar o espaçamento de um <Card>).
 */
export function cn(...values: ClassValue[]): string {
  return twMerge(clsx(values))
}
