import type { ComponentProps } from 'react'

import { cn } from '@/lib/cn'

/** Cartão branco (escuro no tema escuro) com borda e sombra leve, como no template. */
export function Card({ className, ...rest }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-6', className)}
      {...rest}
    />
  )
}
