import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * Campos de formulário (texto, área de texto e seleção) com o mesmo comportamento:
 * - rótulo sempre visível e ligado ao campo (clicar no rótulo foca o campo; leitor de tela o anuncia);
 * - erro perto do campo, em texto, ligado por aria-describedby e marcado com aria-invalid;
 * - altura mínima de 44 px e texto de 16 px (abaixo disso o iPhone dá zoom ao focar).
 * Na F1 eles recebem o `register` do React Hook Form direto pelas props (inclusive a ref).
 */

interface FieldBaseProps {
  label: string
  error?: string
  hint?: string
}

const controlClasses =
  'block w-full rounded-lg border border-line bg-surface px-3 text-base text-fg ' +
  'placeholder:text-muted transition-colors duration-150 focus:border-primary ' +
  'disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger'

interface FieldWrapperProps extends FieldBaseProps {
  id: string
  required?: boolean
  children: ReactNode
}

function FieldWrapper({ id, label, error, hint, required, children }: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-fg">
        {label}
        {required && (
          <span className="text-danger" aria-hidden="true">
            {' *'}
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/** Atributos de acessibilidade comuns a todos os campos. */
function describedBy(id: string, error?: string, hint?: string) {
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  }
}

export type TextFieldProps = FieldBaseProps &
  ComponentProps<'input'> & {
    /** Botão dentro do campo, à direita (ex.: mostrar/ocultar a senha). */
    trailing?: ReactNode
  }

export function TextField({
  label,
  error,
  hint,
  id,
  className,
  trailing,
  ...rest
}: TextFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const input = (
    <input
      id={fieldId}
      className={cn(controlClasses, 'min-h-11', trailing ? 'pr-12' : undefined, className)}
      {...describedBy(fieldId, error, hint)}
      {...rest}
    />
  )
  return (
    <FieldWrapper id={fieldId} label={label} error={error} hint={hint} required={rest.required}>
      {trailing ? (
        <div className="relative">
          {input}
          <div className="absolute inset-y-0 right-0 flex items-center">{trailing}</div>
        </div>
      ) : (
        input
      )}
    </FieldWrapper>
  )
}

export type TextAreaFieldProps = FieldBaseProps & ComponentProps<'textarea'>

export function TextAreaField({ label, error, hint, id, className, ...rest }: TextAreaFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  return (
    <FieldWrapper id={fieldId} label={label} error={error} hint={hint} required={rest.required}>
      <textarea
        id={fieldId}
        rows={4}
        className={cn(controlClasses, 'py-2', className)}
        {...describedBy(fieldId, error, hint)}
        {...rest}
      />
    </FieldWrapper>
  )
}

export type SelectFieldProps = FieldBaseProps & ComponentProps<'select'>

export function SelectField({ label, error, hint, id, className, ...rest }: SelectFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  return (
    <FieldWrapper id={fieldId} label={label} error={error} hint={hint} required={rest.required}>
      <select
        id={fieldId}
        className={cn(controlClasses, 'min-h-11', className)}
        {...describedBy(fieldId, error, hint)}
        {...rest}
      />
    </FieldWrapper>
  )
}
