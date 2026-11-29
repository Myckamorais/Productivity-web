import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { Switch } from './Switch'

function Controlled() {
  const [on, setOn] = useState(false)
  return (
    <Switch
      label="Mostrar frases"
      hint="Uma frase a cada tarefa concluída."
      checked={on}
      onChange={(event) => setOn(event.target.checked)}
    />
  )
}

describe('Switch', () => {
  it('deve ser anunciada como chave, com o rótulo e a explicação', () => {
    render(<Controlled />)

    const toggle = screen.getByRole('switch', { name: 'Mostrar frases' })
    expect(toggle).not.toBeChecked()
    expect(toggle).toHaveAccessibleDescription('Uma frase a cada tarefa concluída.')
  })

  it('deve alternar ao clicar no rótulo', async () => {
    const user = userEvent.setup()
    render(<Controlled />)

    await user.click(screen.getByText('Mostrar frases'))

    expect(screen.getByRole('switch')).toBeChecked()
  })

  it('deve alternar com a tecla Espaço quando está com o foco', async () => {
    const user = userEvent.setup()
    render(<Controlled />)

    await user.tab()
    await user.keyboard(' ')

    expect(screen.getByRole('switch')).toBeChecked()
  })
})
