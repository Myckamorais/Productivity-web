import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { buttonClasses, type ButtonVariant } from './buttonStyles'
import { Spinner } from './Spinner'

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  /** Enquanto true, o botão fica desabilitado e mostra o spinner: evita o clique duplo. */
  isLoading?: boolean
  /** Texto durante o carregamento, ex.: "Salvando…". Sem ele, mantém o texto normal. */
  loadingText?: string
  icon?: ReactNode
  fullWidth?: boolean
}

/**
 * Botão padrão. Toda ação que fala com a API usa isLoading para dar retorno imediato ao usuário.
 * type="button" por padrão: dentro de <form>, o padrão do HTML ("submit") enviaria o formulário sem
 * querer; o botão de envio declara type="submit" explicitamente.
 */
export function Button({
  variant = 'primary',
  isLoading = false,
  loadingText,
  icon,
  fullWidth = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={buttonClasses(variant, { fullWidth, className })}
      {...rest}
    >
      {isLoading ? <Spinner className="size-4" /> : icon}
      {isLoading && loadingText ? loadingText : children}
    </button>
  )
}

export interface IconButtonProps extends ComponentProps<'button'> {
  /** Obrigatório: botão só com ícone precisa de nome para leitores de tela. */
  label: string
  icon: ReactNode
}

/** Botão só de ícone (44 × 44 px). O `label` vira aria-label e dica (title). */
export function IconButton({ label, icon, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted',
        'transition-colors duration-150 hover:bg-surface-muted hover:text-fg disabled:opacity-60',
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  )
}
