import { z } from 'zod'

import { TASK_PRIORITIES, TASK_STATUSES } from './types'

/** Id vindo de um <select>: "" (nada escolhido) ou o número em texto. */
const optionalId = z.string().transform((value) => (value === '' ? null : Number(value)))

/**
 * Mesmas regras do TaskRequest do backend (título obrigatório até 150, descrição até 1000, categoria
 * obrigatória). Campos vazios viram null, que no PUT significa "limpar" (meta e data).
 */
export const taskSchema = z.object({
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
  categoryId: z
    .string()
    .min(1, 'Escolha uma categoria.')
    .transform((value) => Number(value)),
  goalId: optionalId,
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(TASK_STATUSES),
  plannedDate: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Informe uma data válida.')
    .transform((value) => value || null),
})

export type TaskFormInput = z.input<typeof taskSchema>
export type TaskFormValues = z.output<typeof taskSchema>
