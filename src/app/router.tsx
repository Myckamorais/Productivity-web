import type { RouteObject } from 'react-router'

import { RedirectIfAuthenticated } from '@/features/auth/components/RedirectIfAuthenticated'
import { RequireAuth } from '@/features/auth/components/RequireAuth'

import { AppLayout } from './layout/AppLayout'
import { AuthLayout } from './layout/AuthLayout'
import {
  CalendarPage,
  CategoriesPage,
  DashboardPage,
  ForgotPasswordPage,
  GoalsPage,
  LoginPage,
  RegisterPage,
  ReportsPage,
  ResetPasswordPage,
  SettingsPage,
  TasksPage,
} from './lazyPages'
import type { RouteHandle } from './navigation'
import { NotFoundPage } from './NotFoundPage'
import { RouteErrorPage } from './RouteErrorPage'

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
 * Três grupos (pense nas regras de acesso do Spring Security):
 * - /login e /cadastro: públicas; quem já está logado é levado ao Início;
 * - /esqueci-senha e /redefinir-senha: públicas e SEM guarda (como um permitAll): o link do e-mail
 *   precisa funcionar mesmo para quem já está logado neste navegador;
 * - todas as demais: exigem sessão; sem ela, vão para o login (inclusive endereços inexistentes).
 *
 * As telas vêm de lazyPages.ts (carregadas sob demanda); o <Suspense> que mostra o esqueleto enquanto
 * o código de uma tela chega fica nos layouts (AppLayout e AuthLayout), em volta do <Outlet />.
 */
export const routes: RouteObject[] = [
  {
    element: <RedirectIfAuthenticated />,
    // Erro fora das telas (no layout): página de erro ocupando a tela toda.
    errorElement: <RouteErrorPage fullPage />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            // Rota sem caminho só para o "errorElement": um erro numa tela aparece dentro do layout.
            errorElement: <RouteErrorPage />,
            children: [
              { path: 'login', element: <LoginPage />, handle: { title: 'Entrar' } },
              { path: 'cadastro', element: <RegisterPage />, handle: { title: 'Criar conta' } },
            ],
          },
        ],
      },
    ],
  },
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorPage fullPage />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          {
            path: 'esqueci-senha',
            element: <ForgotPasswordPage />,
            handle: { title: 'Esqueci minha senha' },
          },
          {
            path: 'redefinir-senha',
            element: <ResetPasswordPage />,
            handle: { title: 'Redefinir senha' },
          },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage fullPage />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            // Idem: erro numa tela interna aparece no lugar dela, com o menu à mão.
            errorElement: <RouteErrorPage />,
            children: [
              { index: true, element: <DashboardPage />, handle: { title: 'Início' } },
              { path: 'tarefas', element: <TasksPage />, handle: { title: 'Tarefas' } },
              { path: 'metas', element: <GoalsPage />, handle: { title: 'Metas' } },
              { path: 'calendario', element: <CalendarPage />, handle: { title: 'Calendário' } },
              { path: 'relatorios', element: <ReportsPage />, handle: { title: 'Relatórios' } },
              { path: 'categorias', element: <CategoriesPage />, handle: { title: 'Categorias' } },
              {
                path: 'configuracoes',
                element: <SettingsPage />,
                handle: { title: 'Configurações' },
              },
              ...devRoutes,
              { path: '*', element: <NotFoundPage />, handle: { title: 'Página não encontrada' } },
            ],
          },
        ],
      },
    ],
  },
]
