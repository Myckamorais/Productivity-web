import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

import { TextField, type TextFieldProps } from '@/components/ui/Field'

/**
 * Campo de senha com o botão "mostrar/ocultar": no celular é fácil errar a digitação sem ver.
 * Recebe as mesmas props do TextField (inclusive o register do React Hook Form).
 */
export function PasswordField({
  toggleName = 'senha',
  ...props
}: Omit<TextFieldProps, 'type' | 'trailing'> & {
  /**
   * O que o botão mostra/oculta ("Mostrar <toggleName>"). Com dois campos de senha na tela (nova e
   * confirmação), nomes diferentes evitam dois botões "Mostrar senha" iguais para o leitor de tela.
   */
  toggleName?: string
}) {
  const [visible, setVisible] = useState(false)
  const toggleLabel = `${visible ? 'Ocultar' : 'Mostrar'} ${toggleName}`
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      // Sem corretor nem maiúscula automática no celular, mesmo com a senha visível.
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={toggleLabel}
          aria-pressed={visible}
          title={toggleLabel}
          className="inline-flex size-11 items-center justify-center rounded-lg text-muted hover:text-fg"
        >
          {visible ? (
            <EyeOff className="size-5" aria-hidden="true" />
          ) : (
            <Eye className="size-5" aria-hidden="true" />
          )}
        </button>
      }
    />
  )
}
