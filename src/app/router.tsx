import type { RouteObject } from 'react-router'

import { CalendarPage } from '@/features/calendar/pages/CalendarPage'
import { CategoriesPage } from '@/features/categories/pages/CategoriesPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { GoalsPage } from '@/features/goals/pages/GoalsPage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { TasksPage } from '@/features/tasks/pages/TasksPage'

import { AppLayout } from './layout/AppLayout'
import type { RouteHandle } from './navigation'
import { NotFoundPage } from './NotFoundPage'

// Vitrine de componentes: só em desenvolvimento e carregada sob demanda ("lazy"). No build,
// import.meta.env.DEV vira `false` e o Vite descarta este trecho (não vai para o site publicado).
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'dev/componentes',
        lazy: async () => {
          const module = await import('./dev/ComponentShowcasePage')
          return { Component: module.ComponentShowcasePage }
        },
        handle: { title: 'Componentes' } satisfies RouteHandle,
      },
    ]
  : []

/**
 * Tabela de rotas (o equivalente aos @GetMapping das telas). Fica separada da criação do roteador
 * para que os testes montem a MESMA tabela num roteador em memória.
 * Na F1 entram /login e /cadastro (fora do layout) e a proteção das rotas internas.
 */
export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage />, handle: { title: 'Início' } },
      { path: 'tarefas', element: <TasksPage />, handle: { title: 'Tarefas' } },
      { path: 'metas', element: <GoalsPage />, handle: { title: 'Metas' } },
      { path: 'calendario', element: <CalendarPage />, handle: { title: 'Calendário' } },
      { path: 'relatorios', element: <ReportsPage />, handle: { title: 'Relatórios' } },
      { path: 'categorias', element: <CategoriesPage />, handle: { title: 'Categorias' } },
      { path: 'configuracoes', element: <SettingsPage />, handle: { title: 'Configurações' } },
      ...devRoutes,
      { path: '*', element: <NotFoundPage />, handle: { title: 'Página não encontrada' } },
    ],
  },
]
