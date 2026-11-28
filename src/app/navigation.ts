import {
  CalendarDays,
  ChartColumn,
  House,
  ListTodo,
  Settings,
  Tags,
  Target,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  /** Rótulo normal ("Início"); a barra lateral mostra em MAIÚSCULAS só pelo CSS, assim o leitor de
   *  tela lê a palavra normalmente em vez de soletrar. */
  label: string
  icon: LucideIcon
}

/** Os 7 itens da barra lateral, na ordem das orientações (seção 5). Fonte única para menu e rotas. */
export const NAV_ITEMS: readonly NavItem[] = [
  { path: '/', label: 'Início', icon: House },
  { path: '/tarefas', label: 'Tarefas', icon: ListTodo },
  { path: '/metas', label: 'Metas', icon: Target },
  { path: '/calendario', label: 'Calendário', icon: CalendarDays },
  { path: '/relatorios', label: 'Relatórios', icon: ChartColumn },
  { path: '/categorias', label: 'Categorias', icon: Tags },
  { path: '/configuracoes', label: 'Configurações', icon: Settings },
]

/** Dados extras de cada rota (o "handle" do React Router): aqui, o título da faixa em degradê. */
export interface RouteHandle {
  title: string
}

export function isRouteHandle(value: unknown): value is RouteHandle {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).title === 'string'
  )
}
