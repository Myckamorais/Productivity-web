import { NavLink } from 'react-router'

import { cn } from '@/lib/cn'

import { NAV_ITEMS } from '../navigation'

interface SidebarNavProps {
  /** true: só ícones (o rótulo continua existindo para leitores de tela e aparece como dica). */
  collapsed?: boolean
  /** true: no tablet (md) mostra só ícones e no computador (lg) mostra os rótulos. */
  responsive?: boolean
  /** Chamado ao escolher um item (a gaveta do celular usa para se fechar). */
  onNavigate?: () => void
}

/**
 * Lista de links da navegação principal. Usada na barra lateral (tablet/computador) e na gaveta
 * (celular): um só componente, então os dois menus nunca ficam diferentes.
 */
export function SidebarNav({ collapsed = false, responsive = false, onNavigate }: SidebarNavProps) {
  // Rótulo: escondido visualmente (mas lido pelo leitor de tela) quando a barra está recolhida.
  const labelClass = collapsed ? 'sr-only' : responsive ? 'sr-only lg:not-sr-only' : undefined

  return (
    <nav aria-label="Navegação principal">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <NavLink
              to={path}
              // "end" no Início: sem ele, "/" ficaria ativo em todas as páginas.
              end={path === '/'}
              title={label}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-xs font-semibold tracking-wide uppercase',
                  'transition-colors duration-150',
                  isActive
                    ? 'bg-primary-soft text-fg before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary'
                    : 'text-muted hover:bg-surface-muted hover:text-fg',
                  (collapsed || responsive) && 'justify-center',
                  responsive && !collapsed && 'lg:justify-start',
                )
              }
            >
              <Icon className="size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
              <span className={labelClass}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
