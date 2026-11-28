import type { RouteObject } from 'react-router'

import { RedirectIfAuthenticated } from '@/features/auth/components/RedirectIfAuthenticated'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { CalendarPage } from '@/features/calendar/pages/CalendarPage'
import { CategoriesPage } from '@/features/categories/pages/CategoriesPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { GoalsPage } from '@/features/goals/pages/GoalsPage'
import { ReportsRoute } from '@/features/reports/pages/ReportsRoute'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { TasksPage } from '@/features/tasks/pages/TasksPage'

import { AppLayout } from './layout/AppLayout'
import { AuthLayout } from './layout/AuthLayout'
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
 *
 * Dois grupos, cada um com seu "guarda" (pense nas regras de acesso do Spring Security):
 * - /login e /cadastro: públicas; quem já está logado é levado ao Início;
 * - todas as demais: exigem sessão; sem ela, vão para o login (inclusive endereços inexistentes).
 */
export const routes: RouteObject[] = [
  {
    element: <RedirectIfAuthenticated />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <LoginPage />, handle: { title: 'Entrar' } },
          { path: 'cadastro', element: <RegisterPage />, handle: { title: 'Criar conta' } },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage />, handle: { title: 'Início' } },
          { path: 'tarefas', element: <TasksPage />, handle: { title: 'Tarefas' } },
          { path: 'metas', element: <GoalsPage />, handle: { title: 'Metas' } },
          { path: 'calendario', element: <CalendarPage />, handle: { title: 'Calendário' } },
          // Relatórios é carregada sob demanda (ver ReportsRoute): os gráficos só baixam quando usados.
          { path: 'relatorios', element: <ReportsRoute />, handle: { title: 'Relatórios' } },
          { path: 'categorias', element: <CategoriesPage />, handle: { title: 'Categorias' } },
          { path: 'configuracoes', element: <SettingsPage />, handle: { title: 'Configurações' } },
          ...devRoutes,
          { path: '*', element: <NotFoundPage />, handle: { title: 'Página não encontrada' } },
        ],
      },
    ],
  },
]
