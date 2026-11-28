/**
 * Fuso horário do navegador no formato IANA ("America/Sao_Paulo"), enviado no cadastro.
 * Se o navegador não informar, devolve undefined e a API usa o padrão dela (America/Sao_Paulo).
 */
export function getBrowserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}
