import { useMutation } from '@tanstack/react-query'

import { sessionStore } from '@/api/session'
import { useToast } from '@/components/toast/useToast'
import { getBrowserTimeZone } from '@/lib/timezone'

import { login, register } from '../api'
import type { RegisterRequest, UserResponse } from '../types'

export interface RegisterResult {
  user: UserResponse
  /** false quando a conta foi criada mas o login automático falhou (ex.: 429): a tela manda ao login. */
  loggedIn: boolean
}

/**
 * Criar conta e já entrar: o cadastro (POST /auth/register) não devolve token, então em seguida o hook
 * faz o login com o mesmo e-mail e senha. Um passo a menos para o usuário.
 * O fuso do navegador vai junto, para "hoje" e os relatórios baterem com o relógio de quem usa.
 */
export function useRegister() {
  const toast = useToast()
  return useMutation({
    // As boas-vindas ficam aqui, e não na tela: com a sessão iniciada, a tela de cadastro some na hora
    // (o guarda redireciona ao Início) e callbacks de uma tela que já saiu não rodam mais.
    onSuccess: ({ user, loggedIn }) => {
      if (loggedIn) toast.success(`Conta criada. Boas-vindas, ${firstName(user.name)}!`)
    },
    mutationFn: async (request: Omit<RegisterRequest, 'timeZone'>): Promise<RegisterResult> => {
      const user = await register({ ...request, timeZone: getBrowserTimeZone() })
      try {
        const auth = await login({ email: request.email, password: request.password })
        sessionStore.start(auth.accessToken, auth.expiresInSeconds)
        return { user, loggedIn: true }
      } catch {
        // A conta existe; só o login automático falhou. Não é erro do cadastro.
        return { user, loggedIn: false }
      }
    },
  })
}

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName
}
