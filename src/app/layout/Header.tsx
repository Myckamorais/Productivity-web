import { Menu } from 'lucide-react'
import { Link } from 'react-router'

import { Logo } from '@/components/Logo'
import { IconButton } from '@/components/ui/Button'
import { ActiveTimerIndicator } from '@/features/timer/components/ActiveTimerIndicator'

import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'

interface HeaderProps {
  isMenuOpen: boolean
  onOpenMenu: () => void
  userName?: string
  userEmail?: string
  onLogout: () => void
}

/**
 * Cabeçalho fixo: ☰ (só no celular), logo + nome à esquerda; tema e usuário à direita. Com um
 * cronômetro em uso, o indicador aparece no meio (no celular ele vira uma barra no rodapé).
 */
export function Header({ isMenuOpen, onOpenMenu, userName, userEmail, onLogout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface px-2 sm:px-4">
      <IconButton
        label="Abrir menu"
        icon={<Menu className="size-6" />}
        onClick={onOpenMenu}
        aria-expanded={isMenuOpen}
        aria-controls="menu-celular"
        className="md:hidden"
      />
      {/* min-w-0 + truncate: em telas muito estreitas o nome encurta em vez de criar rolagem lateral. */}
      <Link to="/" className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg pr-2">
        <Logo className="shrink-0" />
        <span className="truncate text-base font-bold text-fg sm:text-lg">
          Myck <span className="font-light">Productivity</span>
        </span>
      </Link>
      <ActiveTimerIndicator />
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
        <ThemeToggle />
        <UserMenu userName={userName} userEmail={userEmail} onLogout={onLogout} />
      </div>
    </header>
  )
}
