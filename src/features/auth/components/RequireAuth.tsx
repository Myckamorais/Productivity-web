import { Navigate, Outlet, useLocation } from 'react-router'

import { useSession } from '../hooks/useSession'
import type { LoginLocationState } from '../redirect'

/**
 * Guarda das rotas internas (como um filtro do Spring Security que exige autenticação): sem sessão,
 * manda para o login lembrando a página pedida, para voltar a ela depois de entrar.
 * Reage sozinho quando a sessão acaba (token vencido, 401, sair), porque useSession é reativo.
 */
export function RequireAuth() {
  const { session } = useSession()
  const location = useLocation()

  if (!session) {
    const state: LoginLocationState = { from: location.pathname + location.search }
    return <Navigate to="/login" replace state={state} />
  }
  return <Outlet />
}
