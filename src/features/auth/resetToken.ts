/**
 * Código do link de redefinição. O e-mail leva a /redefinir-senha#token=CODIGO: o código vem no
 * FRAGMENTO (depois do #) de propósito, porque o navegador nunca envia o fragmento ao servidor; assim
 * ele não aparece nos logs da hospedagem nem no cabeçalho Referer.
 *
 * O código é base64url (letras, números, "-" e "_"). Só conferimos os caracteres, não o tamanho:
 * quem decide se o código vale é a API (desconhecido, usado ou vencido → 400 com a mensagem).
 * Algo fora do formato (ex.: link cortado pelo programa de e-mail com um caractere estranho) já é
 * tratado como link inválido, sem pedir a senha à toa.
 */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]+$/

/** Lê o código de um fragmento como "#token=abc" (com ou sem o "#"). null se ausente ou inválido. */
export function readResetToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token')?.trim()
  return token && TOKEN_PATTERN.test(token) ? token : null
}
