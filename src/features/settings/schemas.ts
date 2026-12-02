import { z } from 'zod'

import { newPassword } from '@/features/auth/schemas'
import type { UserResponse } from '@/features/auth/types'

/**
 * Validação do formulário de Configurações com Zod (D3): as MESMAS regras do UserSettingsRequest do
 * backend (@NotBlank no fuso; @Min(1) e @Max(1440) na meta), para avisar antes de enviar.
 *
 * A meta é digitada em HORAS e MINUTOS (é assim que se pensa em foco: "2h"), mas a API recebe um único
 * número de minutos: o schema faz essa conversão no fim (transform), e o formulário não precisa saber.
 */

export const MAX_GOAL_MINUTES = 1440

/** "" → 0 (campo vazio vale zero); só dígitos → número; qualquer outra coisa → null (inválido). */
function parseWhole(text: string): number | null {
  if (text === '') return 0
  return /^\d{1,4}$/.test(text) ? Number(text) : null
}

export const settingsSchema = z
  .object({
    timeZone: z.string().trim().min(1, 'Escolha um fuso horário.'),
    /** A chave "Ter uma meta diária de foco". Desligada, a meta é removida ao salvar. */
    hasGoal: z.boolean(),
    goalHours: z.string().trim(),
    goalMinutes: z.string().trim(),
  })
  .superRefine((values, context) => {
    // Sem meta, as horas e os minutos digitados antes não importam.
    if (!values.hasGoal) return

    const hours = parseWhole(values.goalHours)
    const minutes = parseWhole(values.goalMinutes)
    if (hours === null) {
      context.addIssue({
        code: 'custom',
        path: ['goalHours'],
        message: 'Digite as horas só com números, como 2.',
      })
    }
    if (minutes === null) {
      context.addIssue({
        code: 'custom',
        path: ['goalMinutes'],
        message: 'Digite os minutos só com números, como 30.',
      })
    }
    if (hours === null || minutes === null) return

    if (minutes > 59) {
      context.addIssue({
        code: 'custom',
        path: ['goalMinutes'],
        message: 'Os minutos vão de 0 a 59. Para mais tempo, aumente as horas.',
      })
      return
    }
    const total = hours * 60 + minutes
    if (total < 1 || total > MAX_GOAL_MINUTES) {
      context.addIssue({
        code: 'custom',
        path: ['goalHours'],
        message: 'A meta diária deve ter de 1 minuto a 24 horas.',
      })
    }
  })
  .transform((values) => ({
    timeZone: values.timeZone,
    // undefined = a chave some do JSON, e é isso que "remover a meta" significa para a API.
    dailyFocusGoalMinutes: values.hasGoal
      ? (parseWhole(values.goalHours) ?? 0) * 60 + (parseWhole(values.goalMinutes) ?? 0)
      : undefined,
  }))

/** Valores como o formulário guarda (entrada) e como saem depois da validação (saída = corpo da API). */
export type SettingsFormInput = z.input<typeof settingsSchema>
export type SettingsFormValues = z.output<typeof settingsSchema>

/** Usuário vindo da API → valores iniciais do formulário. */
export function toFormValues(user: UserResponse): SettingsFormInput {
  const goal = user.dailyFocusGoalMinutes
  if (typeof goal !== 'number' || goal <= 0) {
    return { timeZone: user.timeZone, hasGoal: false, goalHours: '', goalMinutes: '' }
  }
  return {
    timeZone: user.timeZone,
    hasGoal: true,
    goalHours: String(Math.floor(goal / 60)),
    goalMinutes: String(goal % 60),
  }
}

/** Atalhos de meta (em minutos) oferecidos como chips. */
export const GOAL_PRESETS = [
  { minutes: 30, label: '30min' },
  { minutes: 60, label: '1h' },
  { minutes: 120, label: '2h' },
  { minutes: 240, label: '4h' },
] as const

/** Total de minutos digitado (ou null se algum campo não for número válido), para destacar o atalho. */
export function goalTotalMinutes(goalHours: string, goalMinutes: string): number | null {
  const hours = parseWhole(goalHours.trim())
  const minutes = parseWhole(goalMinutes.trim())
  return hours === null || minutes === null ? null : hours * 60 + minutes
}

/**
 * "Alterar senha": as regras do ChangePasswordRequest do backend (senha atual obrigatória; nova com 8 a
 * 72 caracteres e diferente da atual) mais a confirmação, que só existe no front (pega erro de
 * digitação: a API recebe apenas currentPassword e newPassword). Os refine olham dois campos juntos,
 * como uma validação de classe no Bean Validation, e apontam o erro no campo certo.
 */
export const changePasswordSchema = z
  .object({
    // A senha nunca é "aparada": espaços podem fazer parte dela.
    currentPassword: z.string().min(1, 'A senha atual é obrigatória.'),
    newPassword,
    confirmPassword: z.string().min(1, 'Repita a nova senha.'),
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ['newPassword'],
    message: 'A nova senha deve ser diferente da atual.',
  })
  .refine((values) => values.confirmPassword === values.newPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem. Digite a mesma senha nos dois campos.',
  })

export type ChangePasswordFormInput = z.input<typeof changePasswordSchema>
export type ChangePasswordFormValues = z.output<typeof changePasswordSchema>
