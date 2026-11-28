import type { AuthResponse, UserResponse } from '@/features/auth/types'

/** Fábrica do UserResponse (GET /users/me e cadastro). */
export function buildUser(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: 1,
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    timeZone: 'America/Sao_Paulo',
    dailyFocusGoalMinutes: 120,
    createdAt: '2026-11-27T12:00:00Z',
    ...overrides,
  }
}

/** Fábrica da resposta do login (token válido por 60 min). */
export function buildAuthResponse(overrides: Partial<AuthResponse> = {}): AuthResponse {
  return {
    accessToken: 'token-de-teste',
    tokenType: 'Bearer',
    expiresInSeconds: 3600,
    ...overrides,
  }
}
