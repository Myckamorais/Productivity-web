/**
 * Vale por 10 minutos o código de vinculação gerado pela API (regra do backend, que o contrato do front
 * documenta). A contagem regressiva na tela parte destes segundos, contados a partir do momento em que
 * a resposta chega, e NÃO da diferença entre `expiresAt` e o relógio do navegador: um relógio
 * adiantado ou atrasado faria o código parecer vencido (ou valer mais do que vale). Mesmo princípio
 * do cronômetro das tarefas. O fim real continua sendo decidido pela API: ela recusa código vencido.
 */
export const LINK_CODE_TTL_SECONDS = 10 * 60

/**
 * Nome do bot a partir do deepLink que a API devolveu ("https://t.me/tarefanoar_bot?start=ABC" →
 * "@tarefanoar_bot"). Vem do link, e não de um texto fixo no front, porque o nome do bot é
 * configuração do backend. Link fora do formato esperado: null (a tela só omite o nome).
 */
export function botHandleFromDeepLink(deepLink: string): string | null {
  try {
    const name = new URL(deepLink).pathname.split('/').find((part) => part !== '')
    return name ? `@${name}` : null
  } catch {
    return null
  }
}
