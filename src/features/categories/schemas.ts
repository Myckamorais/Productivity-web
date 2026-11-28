import { z } from 'zod'

/** Mesmas regras do CategoryRequest do backend (@NotBlank, @Size(max = 60), @Pattern #RRGGBB). */
export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .max(60, 'O nome deve ter no máximo 60 caracteres.'),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Escolha uma cor (formato #RRGGBB).')
    // A API guarda em maiúsculas; mandar assim evita "mudança" fantasma ao editar.
    .transform((color) => color.toUpperCase()),
})

export type CategoryFormInput = z.input<typeof categorySchema>
export type CategoryFormValues = z.output<typeof categorySchema>
