import { z } from 'zod'

/**
 * Validação dos formulários com Zod (D3): as MESMAS regras do backend (LoginRequest e RegisterRequest),
 * para avisar antes de enviar. É como as anotações @NotBlank/@Size/@Email do DTO, só que no navegador.
 * A API continua validando: se algo escapar daqui, os fieldErrors dela aparecem nos mesmos campos.
 */

const email = z
  .string()
  .trim()
  .min(1, 'O e-mail é obrigatório.')
  .max(255, 'O e-mail deve ter no máximo 255 caracteres.')
  .pipe(z.email('Informe um e-mail válido, como nome@exemplo.com.'))

export const loginSchema = z.object({
  email,
  // A senha nunca é "aparada" (espaços podem fazer parte dela).
  password: z.string().min(1, 'A senha é obrigatória.'),
})

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .max(100, 'O nome deve ter no máximo 100 caracteres.'),
  email,
  password: z
    .string()
    .min(1, 'A senha é obrigatória.')
    .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
    .max(72, 'A senha deve ter no máximo 72 caracteres.'),
})

/** Valores como o formulário guarda (entrada) e como saem depois da validação (saída). */
export type LoginFormInput = z.input<typeof loginSchema>
export type LoginFormValues = z.output<typeof loginSchema>
export type RegisterFormInput = z.input<typeof registerSchema>
export type RegisterFormValues = z.output<typeof registerSchema>
