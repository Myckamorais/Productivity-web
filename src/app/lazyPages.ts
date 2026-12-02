import { lazy } from 'react'

/**
 * Carregamento sob demanda ("code splitting") das telas.
 *
 * Cada `import()` dinâmico abaixo vira um arquivo .js separado no build: o navegador só baixa o código
 * de uma tela quando ela é aberta, e o primeiro acesso (login ou Início) fica bem mais leve. É a mesma
 * ideia de um bean @Lazy no Spring: só é criado quando alguém usa. Relatórios (com o Recharts, a maior
 * biblioteca do site) já era assim desde a F6; na F8 a regra passou a valer para todas as telas.
 *
 * Os "loaders" ficam num objeto para serem usados em dois lugares:
 * - `lazy(...)`: o React chama o loader na 1ª vez que a tela aparece (com Suspense mostrando o esqueleto);
 * - `prefetchPages()`: depois que o app abriu, baixa as demais telas em segundo plano, para a navegação
 *   continuar instantânea. O navegador guarda cada módulo: chamar o mesmo import() de novo não baixa nada.
 */
const loaders = {
  login: () => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
  register: () =>
    import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
  forgotPassword: () =>
    import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({
      default: m.ForgotPasswordPage,
    })),
  resetPassword: () =>
    import('@/features/auth/pages/ResetPasswordPage').then((m) => ({
      default: m.ResetPasswordPage,
    })),
  dashboard: () =>
    import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
  tasks: () => import('@/features/tasks/pages/TasksPage').then((m) => ({ default: m.TasksPage })),
  goals: () => import('@/features/goals/pages/GoalsPage').then((m) => ({ default: m.GoalsPage })),
  calendar: () =>
    import('@/features/calendar/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
  reports: () =>
    import('@/features/reports/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
  categories: () =>
    import('@/features/categories/pages/CategoriesPage').then((m) => ({
      default: m.CategoriesPage,
    })),
  settings: () =>
    import('@/features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
  // Não é uma tela, mas é o formulário do botão flutuante "Nova tarefa" (presente em todas as telas
  // internas). Carregá-lo sob demanda tira o React Hook Form e o Zod do pacote inicial.
  taskForm: () =>
    import('@/features/tasks/components/TaskFormModal').then((m) => ({
      default: m.TaskFormModal,
    })),
}

export const LoginPage = lazy(loaders.login)
export const RegisterPage = lazy(loaders.register)
export const ForgotPasswordPage = lazy(loaders.forgotPassword)
export const ResetPasswordPage = lazy(loaders.resetPassword)
export const DashboardPage = lazy(loaders.dashboard)
export const TasksPage = lazy(loaders.tasks)
export const GoalsPage = lazy(loaders.goals)
export const CalendarPage = lazy(loaders.calendar)
export const ReportsPage = lazy(loaders.reports)
export const CategoriesPage = lazy(loaders.categories)
export const SettingsPage = lazy(loaders.settings)
export const TaskFormModal = lazy(loaders.taskForm)

let prefetched = false

/**
 * Baixa em segundo plano as telas internas, quando o navegador estiver ocioso (requestIdleCallback),
 * para não disputar a rede com os dados da tela atual. Roda uma vez por carregamento da página.
 * Falha de rede aqui é ignorada: a tela será baixada de novo (com esqueleto) quando for aberta.
 */
export function prefetchPages() {
  if (prefetched) return
  prefetched = true
  const run = () => {
    const internal = [
      loaders.dashboard,
      loaders.tasks,
      loaders.goals,
      loaders.calendar,
      loaders.reports,
      loaders.categories,
      loaders.settings,
      loaders.taskForm,
    ]
    for (const load of internal) load().catch(() => undefined)
  }
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run)
  else window.setTimeout(run, 1500)
}
