import { Check } from 'lucide-react'
import { useId } from 'react'

import { cn } from '@/lib/cn'

import { PRESET_COLORS } from '../colors'

interface ColorPickerProps {
  label: string
  value: string
  onChange: (color: string) => void
  error?: string
}

/**
 * Seletor de cor acessível:
 * - as cores sugeridas são um grupo de "radio" de verdade: Tab entra no grupo, as setas trocam a cor e
 *   o leitor de tela anuncia o nome ("Verde, selecionado");
 * - a cor escolhida também tem um ✓ (a cor nunca é a única pista);
 * - "Outra cor" abre o seletor nativo do sistema, para qualquer #RRGGBB.
 */
export function ColorPicker({ label, value, onChange, error }: ColorPickerProps) {
  const groupName = useId()
  const customId = useId()
  const errorId = useId()
  const current = value.toUpperCase()
  const isCustom = !PRESET_COLORS.some((color) => color.value === current)

  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-1.5 text-sm font-semibold text-fg">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {PRESET_COLORS.map((color) => {
          const checked = color.value === current
          return (
            // O <label> envolve o radio: a área de toque inteira (44 px) seleciona a cor.
            <label key={color.value} className="relative inline-flex size-11 cursor-pointer">
              <input
                type="radio"
                name={groupName}
                value={color.value}
                checked={checked}
                onChange={() => onChange(color.value)}
                aria-label={color.name}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'm-1.5 flex flex-1 items-center justify-center rounded-full ring-offset-2 ring-offset-surface',
                  'transition-shadow duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-primary',
                  checked && 'ring-2 ring-fg',
                )}
                style={{ backgroundColor: color.value }}
              >
                {checked && <Check className="size-4 text-white drop-shadow" strokeWidth={3} />}
              </span>
            </label>
          )
        })}
      </div>
      <div className="flex items-center gap-3">
        <input
          id={customId}
          type="color"
          value={current.toLowerCase()}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className={cn(
            'h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1',
            isCustom && 'ring-2 ring-fg ring-offset-2 ring-offset-surface',
          )}
        />
        <label htmlFor={customId} className="text-sm text-fg">
          Outra cor
          <span className="ml-2 font-mono text-xs text-muted">{current}</span>
        </label>
      </div>
      {error && (
        <p id={errorId} className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}
