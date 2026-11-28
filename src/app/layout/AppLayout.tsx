import { useCallback, useState } from 'react'
import { Outlet } from 'react-router'

import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { NewTaskFab } from '@/features/tasks/components/NewTaskFab'
import { TaskFormModal } from '@/features/tasks/components/TaskFormModal'
import { TimerProvider } from '@/features/timer/TimerProvider'
import { storage } from '@/lib/storage'

import { usePageTitle } from '../usePageTitle'
import { Header } from './Header'
import { MobileNavDrawer } from './MobileNavDrawer'
import { PageBand } from './PageBand'
import { Sidebar } from './Sidebar'

const SIDEBAR_STORAGE_KEY = 'myck-sidebar-collapsed'

/**
 * Moldura de todas as telas internas (só para quem está logado): cabeçalho, barra lateral (gaveta no
 * celular), faixa de título e a área onde cada página é desenhada (<Outlet />, parecido com um
 * "layout" de template no backend).
 */
export function AppLayout() {
  const [isMenuOpen, setMenuOpen] = useState(false)
  // Formulário aberto pelo botão flutuante "Nova tarefa" (atalho global, de qualquer tela).
  const [isNewTaskOpen, setNewTaskOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => storage.get(SIDEBAR_STORAGE_KEY) === 'true')
  const title = usePageTitle()
  const { data: user } = useCurrentUser()
  const logout = useLogout()

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      storage.set(SIDEBAR_STORAGE_KEY, String(!value))
      return !value
    })
  }

  // useCallback: a gaveta usa onClose num efeito; uma função nova a cada render refaria o efeito.
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    // TimerProvider: cronômetro global (indicador no cabeçalho, painel e aviso de fim do tempo).
    <TimerProvider>
      <div className="min-h-dvh">
        {/* Atalho para quem usa teclado pular o menu (aparece só ao receber foco com Tab). */}
        <a
          href="#conteudo"
          className="sr-only z-50 rounded-lg bg-surface px-4 py-3 font-semibold text-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Pular para o conteúdo
        </a>
        <Header
          isMenuOpen={isMenuOpen}
          onOpenMenu={() => setMenuOpen(true)}
          userName={user?.name}
          userEmail={user?.email}
          onLogout={logout}
        />
        <div className="flex">
          <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
          <div className="min-w-0 flex-1">
            {title && <PageBand title={title} />}
            <main
              id="conteudo"
              tabIndex={-1}
              className="mx-auto w-full max-w-7xl p-4 pb-24 sm:p-6 sm:pb-28 lg:p-8 lg:pb-28"
            >
              <Outlet />
            </main>
          </div>
        </div>
        <MobileNavDrawer open={isMenuOpen} onClose={closeMenu} />
        <NewTaskFab onClick={() => setNewTaskOpen(true)} />
        {isNewTaskOpen && <TaskFormModal onClose={() => setNewTaskOpen(false)} />}
      </div>
    </TimerProvider>
  )
}
