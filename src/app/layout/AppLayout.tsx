import { useCallback, useEffect, useState } from 'react'
import { Outlet, useMatches } from 'react-router'

import { useToast } from '@/components/toast/useToast'
import { storage } from '@/lib/storage'

import { isRouteHandle } from '../navigation'
import { Header } from './Header'
import { MobileNavDrawer } from './MobileNavDrawer'
import { PageBand } from './PageBand'
import { Sidebar } from './Sidebar'

const SIDEBAR_STORAGE_KEY = 'myck-sidebar-collapsed'
const APP_NAME = 'Myck Productivity'

/**
 * Moldura de todas as telas internas: cabeçalho, barra lateral (gaveta no celular), faixa de título e
 * a área onde cada página é desenhada (<Outlet />, parecido com um "layout" de template no backend).
 */
export function AppLayout() {
  const toast = useToast()
  const [isMenuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => storage.get(SIDEBAR_STORAGE_KEY) === 'true')
  const title = usePageTitle()

  // Título da aba do navegador acompanha a tela (ajuda a achar a aba e o histórico).
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      storage.set(SIDEBAR_STORAGE_KEY, String(!value))
      return !value
    })
  }

  // useCallback: a gaveta usa onClose num efeito; uma função nova a cada render refaria o efeito.
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // Provisório até a F1 (autenticação): ainda não há usuário nem sessão para encerrar.
  const userName = 'Usuário'
  const handleLogout = () => toast.info('O login chega na próxima etapa do projeto.')

  return (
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
        userName={userName}
        onLogout={handleLogout}
      />
      <div className="flex">
        <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        <div className="min-w-0 flex-1">
          {title && <PageBand title={title} />}
          <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
      <MobileNavDrawer open={isMenuOpen} onClose={closeMenu} />
    </div>
  )
}

/** Título da tela atual: vem do "handle" da rota mais específica que tiver um. */
function usePageTitle(): string | undefined {
  const matches = useMatches()
  for (let i = matches.length - 1; i >= 0; i--) {
    const handle = matches[i]?.handle
    if (isRouteHandle(handle)) return handle.title
  }
  return undefined
}
