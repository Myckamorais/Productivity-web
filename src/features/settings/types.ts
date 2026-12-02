/**
 * Tipos de Configurações e Telegram, espelhando os DTOs do backend (pacotes user.dto e telegram.dto).
 * O usuário (UserResponse) fica no types.ts da feature de autenticação, onde o GET /users/me nasceu.
 */

/**
 * Corpo do PUT /users/me/settings. A API SUBSTITUI as duas configurações de uma vez: omitir a meta
 * (ou mandar null) remove a meta diária, então "sem meta" é simplesmente não enviar o campo.
 */
export interface UserSettingsRequest {
  /** Fuso IANA, ex.: "America/Sao_Paulo". Precisa ser um identificador que o Java conheça. */
  timeZone: string
  /** Meta diária de foco em minutos (1 a 1440). Ausente = sem meta. */
  dailyFocusGoalMinutes?: number
}

/** GET /telegram/link. `linkedAt` só existe quando vinculado (a API omite campos nulos). */
export interface TelegramLinkStatus {
  linked: boolean
  /** Instante (ISO-8601, UTC) em que o vínculo foi feito. */
  linkedAt?: string
}

/** POST /telegram/link-code (201). */
export interface TelegramLinkCode {
  /** Código de uso único, 8 caracteres (ex.: "K7M2QX9P"). Para mandar ao bot como "/vincular CÓDIGO". */
  code: string
  /** Quando o código deixa de valer (10 min depois de gerado). */
  expiresAt: string
  /** Link que abre o bot já com o código: https://t.me/<bot>?start=CÓDIGO. */
  deepLink: string
}

/**
 * Corpo do PUT /users/me/password ("Alterar senha" logado). A resposta é o mesmo AuthResponse do
 * login: um token NOVO, porque a troca invalida na hora os tokens emitidos antes dela.
 */
export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}
