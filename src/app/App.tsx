import { useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'

import { AppProviders } from './AppProviders'
import { prefetchPages } from './lazyPages'
import { routes } from './router'

// Roteador do navegador: usa a URL real (/tarefas, /metas...). Criado uma vez, fora do componente.
const router = createBrowserRouter(routes)

export function App() {
  // Depois da 1ª tela, baixa as demais em segundo plano (ver lazyPages.ts). Fica aqui, e não no layout,
  // porque App só existe no navegador de verdade: os testes montam as rotas sem ele e não baixam nada extra.
  useEffect(() => prefetchPages(), [])

  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
