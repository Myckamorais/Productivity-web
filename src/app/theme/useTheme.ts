import { useContext } from 'react'

import { ThemeContext, type ThemeContextValue } from './theme-context'

/** Lê o tema atual e as funções para trocá-lo. Só funciona dentro do <ThemeProvider>. */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme precisa estar dentro de <ThemeProvider>.')
  return context
}
