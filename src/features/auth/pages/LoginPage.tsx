import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'

import { getErrorMessage, getErrorStatus, getRetryAfterSeconds } from '@/api/errors'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { applyServerErrors } from '@/lib/form'
import { formatCountdown } from '@/lib/time'
import { useCountdown } from '@/lib/useCountdown'

import { PasswordField } from '../components/PasswordField'
import { useLogin } from '../hooks/useLogin'
import { useSession } from '../hooks/useSession'
import type { LoginLocationState } from '../redirect'
import { loginSchema, type LoginFormInput, type LoginFormValues } from '../schemas'

const linkClasses =
  'inline-flex min-h-11 items-center font-semibold text-primary-solid underline-offset-4 hover:underline'

/**
 * Tela de login. Depois de entrar, quem leva ao Início (ou à página pedida antes) é o
 * RedirectIfAuthenticated: ao começar a sessão, ele percebe e redireciona sozinho.
 */
export function LoginPage() {
  const state = useLocation().state as LoginLocationState | null
  const { endReason } = useSession()
  const loginMutation = useLogin()
  const lock = useCountdown()
  const [formError, setFormError] = useState<string | null>(null)
  const [lockMessage, setLockMessage] = useState<string | null>(null)

  // React Hook Form guarda os valores e erros dos campos; o zodResolver aplica o loginSchema no envio.
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormInput, unknown, LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: state?.email ?? '', password: '' },
  })

  // Foco no primeiro campo vazio (se veio do cadastro, o e-mail já está preenchido).
  const prefilledEmail = Boolean(state?.email)
  useEffect(() => {
    setFocus(prefilledEmail ? 'password' : 'email')
  }, [setFocus, prefilledEmail])

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    loginMutation.mutate(values, {
      onError: (error) => {
        // 429: tentativas demais. Mostra a mensagem da API e trava o botão até o Retry-After passar.
        if (getErrorStatus(error) === 429) {
          setLockMessage(getErrorMessage(error))
          lock.start(getRetryAfterSeconds(error))
          return
        }
        setFormError(applyServerErrors(error, setError, ['email', 'password']))
      },
    })
  })

  const isLocked = lock.isRunning

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-fg">Entrar</h1>
        <p className="text-sm text-muted">Que bom te ver! Entre para organizar o seu dia.</p>
      </div>

      {state?.passwordReset ? (
        <Alert tone="success">Senha alterada. Entre com a nova senha.</Alert>
      ) : (
        endReason === 'expired' && (
          <Alert tone="info">Sua sessão expirou. Entre de novo para continuar de onde parou.</Alert>
        )
      )}

      {/* noValidate: quem valida é o Zod, com mensagens em português perto de cada campo. */}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Senha"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {/* Logo abaixo da senha, onde o usuário percebe que esqueceu. -mt-2 aproxima do campo sem
            perder os 44 px de área de toque do link. */}
        <div className="-mt-2 flex justify-end">
          <Link to="/esqueci-senha" className={`${linkClasses} text-sm`}>
            Esqueci minha senha
          </Link>
        </div>

        {isLocked && lockMessage && <Alert>{lockMessage}</Alert>}
        {!isLocked && formError && <Alert>{formError}</Alert>}

        <Button
          type="submit"
          fullWidth
          isLoading={loginMutation.isPending}
          loadingText="Entrando…"
          disabled={isLocked}
          className="mt-2"
        >
          {isLocked ? `Tente de novo em ${formatCountdown(lock.secondsLeft)}` : 'Entrar'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Ainda não tem conta?{' '}
        <Link to="/cadastro" className={linkClasses}>
          Criar conta
        </Link>
      </p>
    </div>
  )
}
