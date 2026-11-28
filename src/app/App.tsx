import { createBrowserRouter, RouterProvider } from 'react-router'

import { AppProviders } from './AppProviders'
import { routes } from './router'

// Roteador do navegador: usa a URL real (/tarefas, /metas...). Criado uma vez, fora do componente.
const router = createBrowserRouter(routes)

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
