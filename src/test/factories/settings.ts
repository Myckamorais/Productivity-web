import type { TelegramLinkCode, TelegramLinkStatus } from '@/features/settings/types'

/** Fábrica do GET /telegram/link: por padrão, não vinculado (a API omite linkedAt nesse caso). */
export function buildLinkStatus(overrides: Partial<TelegramLinkStatus> = {}): TelegramLinkStatus {
  return { linked: false, ...overrides }
}

/** Instante fixo do vínculo (17:05 UTC = 14:05 em São Paulo). */
export const TEST_LINKED_AT = '2026-11-26T17:05:00Z'

/** Fábrica do POST /telegram/link-code (o código vale até 14:15 em São Paulo). */
export function buildLinkCode(overrides: Partial<TelegramLinkCode> = {}): TelegramLinkCode {
  const code = overrides.code ?? 'K7M2QX9P'
  return {
    code,
    expiresAt: '2026-11-28T17:15:00Z',
    deepLink: `https://t.me/tarefanoar_bot?start=${code}`,
    ...overrides,
  }
}
