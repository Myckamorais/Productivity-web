import { z } from 'zod'

import { GOAL_STATUSES } from './types'

/**
 * Mesmas regras do GoalRequest do backend (título obrigatório até 150, descrição até 1000).
 * Os campos vazios do formulário viram null, que é o "sem valor" que a API espera.
 */
export const goalSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'O título é obrigatório.')
    .max(150, 'O título deve ter no máximo 150 caracteres.'),
  description: z
    .string()
    .trim()
    .max(1000, 'A descrição deve ter no máximo 1000 caracteres.')
    .transform((value) => value || null),
  // <input type="date"> entrega "AAAA-MM-DD" ou "" (sem prazo).
  deadline: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Informe uma data válida.')
    .transform((value) => value || null),
  status: z.enum(GOAL_STATUSES),
})

export type GoalFormInput = z.input<typeof goalSchema>
export type GoalFormValues = z.output<typeof goalSchema>
