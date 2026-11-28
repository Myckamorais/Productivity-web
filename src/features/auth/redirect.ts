/** Estado passado ao /login: para onde voltar depois de entrar e o e-mail para preencher. */
export interface LoginLocationState {
  from?: string
  email?: string
}

/**
 * Destino depois do login. Só aceita caminhos internos ("/metas"), nunca um endereço externo
 * ("//site.com"), mesmo que venha do estado da navegação: evita redirecionamento aberto.
 */
export function safeRedirect(path: string | undefined): string {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : '/'
}
