import { LoaderCircle } from 'lucide-react'

import { cn } from '@/lib/cn'

/** Ícone girando. Decorativo: quem o usa informa o estado em texto (ex.: "Salvando…"). */
export function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn('size-5 animate-spin motion-reduce:animate-none', className)}
    />
  )
}
