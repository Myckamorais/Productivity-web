import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

interface AlertProps {
  /**
   * "error": algo deu errado (anunciado na hora pelo leitor de tela); "info": aviso neutro;
   * "success": algo deu certo (ex.: "Senha alterada"). Info e success usam as cores da marca e só
   * mudam o ícone: o verde dos indicadores não tem contraste suficiente sobre o branco.
   */
  tone?: 'error' | 'info' | 'success'
  children: ReactNode
  className?: string
}

const icons = { error: CircleAlert, info: Info, success: CircleCheck }

/**
 * Aviso em linha, dentro do formulário ou da tela (ex.: "E-mail ou senha inválidos.").
 * Diferente do toast, fica parado no lugar até o problema ser resolvido. Ícone + texto: a cor nunca é
 * a única pista.
 */
export function Alert({ tone = 'error', children, className }: AlertProps) {
  const Icon = icons[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm',
        tone === 'error'
          ? 'border-danger/40 bg-danger/10 text-fg'
          : 'border-primary/40 bg-primary-soft text-fg',
        className,
      )}
    >
      <Icon
        className={cn('mt-0.5 size-5 shrink-0', tone === 'error' ? 'text-danger' : 'text-primary')}
        aria-hidden="true"
      />
      <div className="flex-1">{children}</div>
    </div>
  )
}
