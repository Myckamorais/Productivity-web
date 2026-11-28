import { Navigate, Outlet, useLocation } from 'react-router'

import { useSession } from '../hooks/useSession'
import { safeRedirect, type LoginLocationState } from '../redirect'

/**
 * O contrário do RequireAuth, para /login e /cadastro: quem já está logado não precisa ver essas telas
 * e vai direto para o Início (ou para a página que tinha pedido antes de entrar).
 */
export function RedirectIfAuthenticated() {
  const { session } = useSession()
  const state = useLocation().state as LoginLocationState | null

  if (session) return <Navigate to={safeRedirect(state?.from)} replace />
  return <Outlet />
}
