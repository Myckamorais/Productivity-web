/** Tipos da autenticação, espelhando os DTOs do backend (pacotes auth e user). */

/** Corpo do POST /auth/login. */
export interface LoginRequest {
  email: string
  password: string
}

/** Corpo do POST /auth/register. timeZone é opcional na API; o front sempre manda o do navegador. */
export interface RegisterRequest {
  name: string
  email: string
  password: string
  timeZone?: string
}

/** Resposta do POST /auth/login (AuthResponse). */
export interface AuthResponse {
  accessToken: string
  tokenType: 'Bearer'
  /** Validade do token em segundos (3600 = 60 min). Não há refresh token. */
  expiresInSeconds: number
}

/** UserResponse: resposta do cadastro e do GET /users/me. */
export interface UserResponse {
  id: number
  name: string
  email: string
  /** Fuso IANA, ex.: "America/Sao_Paulo". */
  timeZone: string
  /** Meta diária de foco em minutos; ausente quando o usuário não definiu. */
  dailyFocusGoalMinutes?: number | null
  createdAt: string
}

/** Corpo do POST /auth/forgot-password (pedir o link de redefinição por e-mail). */
export interface ForgotPasswordRequest {
  email: string
}

/** Corpo do POST /auth/reset-password: o código do link do e-mail e a senha nova (8 a 72). */
export interface ResetPasswordRequest {
  token: string
  newPassword: string
}
