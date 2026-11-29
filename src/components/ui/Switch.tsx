import { useId, type ComponentProps } from 'react'

import { cn } from '@/lib/cn'

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'role' | 'children'> & {
  label: string
  /** Explicação curta embaixo do rótulo ("o que muda quando liga"). */
  hint?: string
}

/**
 * Chave liga/desliga para preferências. Por baixo é um <input type="checkbox" role="switch">: o
 * navegador já cuida do teclado (Espaço alterna) e dos formulários (funciona com o `register` do React
 * Hook Form), e o leitor de tela anuncia "chave, ligada/desligada".
 * Acessibilidade: o rótulo inteiro é clicável e tem pelo menos 44 px de altura; a posição da bolinha
 * mostra o estado (a cor não é a única pista); a trilha desligada usa a cor do texto secundário, que
 * tem contraste de 3:1 ou mais com o cartão (regra WCAG para componentes de interface).
 */
export function Switch({ label, hint, id, className, ...rest }: SwitchProps) {
  const generatedId = useId()
  const switchId = id ?? generatedId
  const labelId = `${switchId}-label`
  const hintId = `${switchId}-hint`

  return (
    <label
      htmlFor={switchId}
      className={cn('flex min-h-11 cursor-pointer items-start gap-3 py-1.5', className)}
    >
      <span className="relative mt-0.5 inline-flex h-6 w-11 shrink-0">
        <input
          id={switchId}
          type="checkbox"
          role="switch"
          // O <label> envolve também a explicação (para o clique funcionar em toda a área), então o
          // nome acessível é apontado só para o rótulo; a explicação vira a descrição.
          aria-labelledby={labelId}
          aria-describedby={hint ? hintId : undefined}
          className={cn(
            'peer absolute inset-0 size-full cursor-pointer appearance-none rounded-full bg-muted',
            'transition-colors duration-150 checked:bg-primary-solid',
            'disabled:cursor-not-allowed disabled:opacity-60',
          )}
          {...rest}
        />
        {/* Bolinha: decorativa. peer-checked a empurra para a direita quando a chave está ligada. */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow',
            'transition-transform duration-150 peer-checked:translate-x-5',
          )}
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span id={labelId} className="text-sm font-semibold text-fg">
          {label}
        </span>
        {hint && (
          <span id={hintId} className="text-sm text-muted">
            {hint}
          </span>
        )}
      </span>
    </label>
  )
}
