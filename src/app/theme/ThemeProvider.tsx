import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { storage } from '@/lib/storage'

import { THEME_STORAGE_KEY, ThemeContext, type Theme } from './theme-context'

/** Tema inicial: o que o usuário escolheu antes; se nunca escolheu, a preferência do sistema. */
function getInitialTheme(): Theme {
  const saved = storage.get(THEME_STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Guarda o tema atual e o aplica em <html> (classe "dark"). Um Context do React funciona como um bean
 * de escopo de aplicação: qualquer componente abaixo dele pega o valor com useTheme(), sem precisar
 * receber por parâmetro em cada nível.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme)

  // Sincroniza o DOM com o estado: é um efeito colateral (mexe fora do React), por isso useEffect.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

  const setTheme = useCallback((next: Theme) => {
    storage.set(THEME_STORAGE_KEY, next)
    setThemeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setTheme])

  // useMemo evita criar um objeto novo a cada renderização (o que re-renderizaria todos os consumidores).
  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme])

  return <ThemeContext value={value}>{children}</ThemeContext>
}
