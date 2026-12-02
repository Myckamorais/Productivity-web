import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'

import { getErrorMessage, getErrorStatus, getRetryAfterSeconds } from '@/api/errors'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { TextField } from '@/components/ui/Field'
import { applyServerErrors } from '@/lib/form'
import { formatCountdown } from '@/lib/time'
import { useCountdown } from '@/lib/useCountdown'

import { useForgotPassword } from '../hooks/usePasswordReset'
import type { LoginLocationState } from '../redirect'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormInput,
  type ForgotPasswordFormValues,
} from '../schemas'

const linkClasses =
  'inline-flex min-h-11 items-center font-semibold text-primary-solid underline-offset-4 hover:underline'

/**
 * Esqueci minha senha: o usuário informa o e-mail e a API manda um link de redefinição (válido por
 * 30 minutos). A resposta é SEMPRE a mesma (202), exista a conta ou não: se a tela dissesse "e-mail
 * não encontrado", qualquer pessoa descobriria quem tem conta (enumeração de usuários). Por isso a
 * mensagem de sucesso é neutra ("Se existir uma conta com este e-mail...").
 */
export function ForgotPasswordPage() {
  const forgotMutation = useForgotPassword()
  const lock = useCountdown()
  const [formError, setFormError] = useState<string | null>(null)
  const [lockMessage, setLockMessage] = useState<string | null>(null)
  // E-mail para o qual o pedido foi aceito: com ele preenchido, a tela mostra a confirmação.
  const [sentTo, setSentTo] = useState<string | null>(null)
  const confirmationRef = useRef<HTMLHeadingElement>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<ForgotPasswordFormInput, unknown, ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  // Foco no e-mail ao abrir (e ao voltar do "Usar outro e-mail"); na confirmação, foco no título,
  // para o leitor de tela anunciar a mudança de conteúdo.
  useEffect(() => {
    if (sentTo) confirmationRef.current?.focus()
    else setFocus('email')
  }, [sentTo, setFocus])

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    forgotMutation.mutate(values, {
      onSuccess: () => setSentTo(values.email),
      onError: (error) => {
        // 429: pedidos demais (3 por e-mail ou 10 por IP por hora). Mensagem da API + botão travado.
        if (getErrorStatus(error) === 429) {
          setLockMessage(getErrorMessage(error))
          lock.start(getRetryAfterSeconds(error))
          return
        }
        setFormError(applyServerErrors(error, setError, ['email']))
      },
    })
  })

  if (sentTo) {
    const loginState: LoginLocationState = { email: sentTo }
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1
            ref={confirmationRef}
            tabIndex={-1}
            className="text-2xl font-bold text-fg outline-none"
          >
            Confira seu e-mail
          </h1>
        </div>

        <Alert tone="success">
          Se existir uma conta com <strong className="break-all">{sentTo}</strong>, enviamos um link
          para redefinir a senha. Confira também a caixa de spam. O link vale por 30 minutos.
        </Alert>

        <div className="flex flex-col gap-3">
          <Link
            to="/login"
            state={loginState}
            className={buttonClasses('primary', { fullWidth: true })}
          >
            Voltar ao login
          </Link>
          <Button variant="secondary" fullWidth onClick={() => setSentTo(null)}>
            Usar outro e-mail
          </Button>
        </div>
      </div>
    )
  }

  const isLocked = lock.isRunning

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-fg">Esqueci minha senha</h1>
        <p className="text-sm text-muted">
          Informe o e-mail da sua conta e enviaremos um link para você criar uma senha nova.
        </p>
      </div>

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

        {isLocked && lockMessage && <Alert>{lockMessage}</Alert>}
        {!isLocked && formError && <Alert>{formError}</Alert>}

        <Button
          type="submit"
          fullWidth
          isLoading={forgotMutation.isPending}
          loadingText="Enviando…"
          disabled={isLocked}
          className="mt-2"
        >
          {isLocked ? `Tente de novo em ${formatCountdown(lock.secondsLeft)}` : 'Enviar link'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        Lembrou a senha?{' '}
        <Link to="/login" className={linkClasses}>
          Voltar ao login
        </Link>
      </p>
    </div>
  )
}
