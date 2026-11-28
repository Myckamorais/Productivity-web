import { ChevronLeft } from 'lucide-react'

import { cn } from '@/lib/cn'

import { SidebarNav } from './SidebarNav'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapsed: () => void
}

/**
 * Barra lateral fixa do tablet e do computador (no celular ela some e vira a gaveta).
 * - tablet (md, ~768 px): sempre só ícones, para sobrar espaço para o conteúdo;
 * - computador (lg, ≥1024 px): ícones + rótulos, com o botão índigo redondo para recolher.
 */
export function Sidebar({ collapsed, onToggleCollapsed }: SidebarProps) {
  return (
    <aside
      className={cn(
        'sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 flex-col border-r border-line bg-surface md:flex',
        'w-20 transition-[width] duration-200',
        collapsed ? 'lg:w-20' : 'lg:w-60',
      )}
    >
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav collapsed={collapsed} responsive />
      </div>
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
        // Visual de 36 px como no template; o ::after amplia a área clicável para 44 px.
        className={cn(
          'absolute -right-4.5 bottom-6 hidden size-9 items-center justify-center rounded-full bg-primary-solid text-on-primary shadow-md lg:flex',
          'after:absolute after:-inset-1 hover:bg-primary-solid-hover',
        )}
      >
        <ChevronLeft
          className={cn('size-5 transition-transform duration-200', collapsed && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
    </aside>
  )
}
