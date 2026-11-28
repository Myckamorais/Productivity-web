/**
 * Acesso seguro ao localStorage. Em janela anônima, com cookies bloqueados ou sem espaço, o navegador
 * pode lançar exceção só de LER o localStorage; preferências (tema, barra recolhida) não podem derrubar a
 * tela por isso, então o erro é engolido e a tela segue com o valor padrão.
 */
export const storage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      // Sem armazenamento: a preferência vale só até recarregar a página.
    }
  },
  remove(key: string): void {
    try {
      window.localStorage.removeItem(key)
    } catch {
      // Idem.
    }
  },
}
