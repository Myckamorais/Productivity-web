import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SelectField, TextField } from './Field'

describe('Campos de formulário', () => {
  it('deve ligar o rótulo ao campo', () => {
    render(<TextField label="Título" />)

    expect(screen.getByLabelText('Título')).toBeInstanceOf(HTMLInputElement)
  })

  it('deve mostrar o erro perto do campo e marcá-lo como inválido', () => {
    render(<TextField label="E-mail" type="email" error="Informe um e-mail válido." />)

    const input = screen.getByLabelText('E-mail')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Informe um e-mail válido.')
  })

  it('deve mostrar a dica quando não há erro', () => {
    render(<TextField label="Meta diária" hint="De 1 a 1440 minutos." />)

    const input = screen.getByLabelText('Meta diária')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).toHaveAccessibleDescription('De 1 a 1440 minutos.')
  })

  it('deve renderizar as opções do campo de seleção', () => {
    render(
      <SelectField label="Prioridade" defaultValue="HIGH">
        <option value="LOW">Baixa</option>
        <option value="HIGH">Alta</option>
      </SelectField>,
    )

    expect(screen.getByLabelText('Prioridade')).toHaveDisplayValue('Alta')
  })
})
