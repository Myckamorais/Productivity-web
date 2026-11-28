import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'

import { getErrorMessage, getErrorStatus, getRetryAfterSeconds } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { applyServerErrors } from '@/lib/form'
import { formatCountdown } from '@/lib/time'
import { getBrowserTimeZone } from '@/lib/timezone'
import { useCountdown } from '@/lib/useCountdown'

import { PasswordField } from '../components/PasswordField'
import { useRegister } from '../hooks/useRegister'
import type { LoginLocationState } from '../redirect'
import { registerSchema, type RegisterFormInput, type RegisterFormValues } from '../schemas'

/** Tela de cadastro. Cria a conta e já entra (o hook faz o login logo em seguida). */
export function RegisterPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const registerMutation = useRegister()
  const lock = useCountdown()
  const [formError, setFormError] = useState<string | null>(null)
  const [lockMessage, setLockMessage] = useState<string | null>(null)
  const timeZone = getBrowserTimeZone()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<RegisterFormInput, unknown, RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  useEffect(() => {
    setFocus('name')
  }, [setFocus])

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    registerMutation.mutate(values, {
      onSuccess: ({ user, loggedIn }) => {
        // Com login feito, o RedirectIfAuthenticated já levou ao Início (e o hook deu as boas-vindas).
        if (loggedIn) return
        // Conta criada, mas o login automático não deu certo: leva ao login com o e-mail preenchido.
        toast.info('Conta criada! Entre com seu e-mail e senha para começar.')
        const state: LoginLocationState = { email: user.email }
        navigate('/login', { state })
      },
      onError: (error) => {
        const status = getErrorStatus(error)
        if (status === 429) {
          setLockMessage(getErrorMessage(error))
          lock.start(getRetryAfterSeconds(error))
          return
        }
        if (status === 409) {
          // 409 no cadastro = e-mail já cadastrado: o problema é desse campo, então o aviso fica nele.
          setError(
            'email',
            { type: 'server', message: getErrorMessage(error) },
            { shouldFocus: true },
          )
          return
        }
        setFormError(applyServerErrors(error, setError, ['name', 'email', 'password']))
      },
    })
  })

  const isLocked = lock.isRunning

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-fg">Criar conta</h1>
        <p className="text-sm text-muted">
          Anote suas tarefas, cronometre o foco e acompanhe suas metas.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Nome"
          autoComplete="name"
          autoCapitalize="words"
          error={errors.name?.message}
          {...register('name')}
        />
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
          autoComplete="new-password"
          hint="De 8 a 72 caracteres."
          error={errors.password?.message}
          {...register('password')}
        />

        {timeZone && (
          <p className="text-sm text-muted">
            Fuso horário: <span className="font-semibold text-fg">{timeZone}</span> (deste
            navegador). Dá para mudar depois em Configurações.
          </p>
        )}

        {isLocked && lockMessage && <Alert>{lockMessage}</Alert>}
        {!isLocked && formError && <Alert>{formError}</Alert>}

        <Button
          type="submit"
          fullWidth
          isLoading={registerMutation.isPending}
          loadingText="Criando conta…"
          disabled={isLocked}
          className="mt-2"
        >
          {isLocked ? `Tente de novo em ${formatCountdown(lock.secondsLeft)}` : 'Criar conta'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Já tem conta?{' '}
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary-solid underline-offset-4 hover:underline"
        >
          Entrar
        </Link>
      </p>
    </div>
  )
}
