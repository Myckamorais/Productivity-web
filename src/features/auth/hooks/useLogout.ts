import { useCallback } from 'react'
import { useNavigate } from 'react-router'

import { sessionStore } from '@/api/session'
import { useToast } from '@/components/toast/useToast'

/**
 * Sair: encerra a sessão (apaga o token do navegador) e vai para o login. O cache dos dados da API é
 * limpo pelo AppProviders sempre que a sessão acaba, para o próximo usuário não ver nada do anterior.
 * Não há chamada à API: o JWT é "stateless", o servidor não guarda sessão para encerrar.
 */
export function useLogout() {
  const navigate = useNavigate()
  const toast = useToast()

  return useCallback(() => {
    sessionStore.end('logout')
    navigate('/login', { replace: true })
    toast.info('Você saiu da sua conta.')
  }, [navigate, toast])
}
