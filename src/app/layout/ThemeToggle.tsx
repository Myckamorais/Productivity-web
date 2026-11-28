import { Moon, Sun } from 'lucide-react'

import { cn } from '@/lib/cn'

import { useTheme } from '../theme/useTheme'

/**
 * Interruptor de tema (como no template). É um role="switch": o leitor de tela anuncia
 * "Tema escuro, ligado/desligado". O botão tem 44 px de altura para facilitar o toque.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Tema escuro"
      title={isDark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'}
      onClick={toggleTheme}
      className="inline-flex min-h-11 items-center rounded-full px-1"
    >
      <span className="relative flex h-7 w-13 items-center rounded-full bg-icon-circle transition-colors duration-200 dark:bg-primary-soft">
        <span
          className={cn(
            'absolute left-1 flex size-5 items-center justify-center rounded-full bg-white text-icon-circle shadow',
            'transition-transform duration-200',
            isDark && 'translate-x-6',
          )}
        >
          {isDark ? (
            <Moon className="size-3.5" aria-hidden="true" />
          ) : (
            <Sun className="size-3.5" aria-hidden="true" />
          )}
        </span>
      </span>
    </button>
  )
}
