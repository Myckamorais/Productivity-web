import { createContext } from 'react'

export type Theme = 'light' | 'dark'

/** Chave no localStorage. O script em index.html usa a mesma, para aplicar o tema antes do React. */
export const THEME_STORAGE_KEY = 'myck-theme'

export interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
