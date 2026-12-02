import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'

import { getErrorMessage, getErrorStatus, getFieldErrors, getRetryAfterSeconds } from '@/api/errors'
import { sessionStore } from '@/api/session'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { applyServerErrors } from '@/lib/form'
import { formatCountdown } from '@/lib/time'
import { useCountdown } from '@/lib/useCountdown'

import { PasswordField } from '../components/PasswordField'
import { useResetPassword } from '../hooks/usePasswordReset'
import { useSession } from '../hooks/useSession'
import type { LoginLocationState } from '../redirect'
import { readResetToken } from '../resetToken'
import {
  resetPasswordSchema,
  type ResetPasswordFormInput,
  type ResetPasswordFormValues,
} from '../schemas'

const linkClasses =
  'inline-flex min-h-11 items-center font-semibold text-primary-solid underline-offset-4 hover:underline'

const INVALID_LINK_MESSAGE =
  'Este link de redefinição não é válido. Confira se abriu o link completo do e-mail ou peça um novo.'

/**
 * Redefinir senha: a tela aberta pelo link do e-mail (/redefinir-senha#token=CODIGO).
 *
 * O código é lido do fragmento UMA vez, guardado no estado do componente e em seguida apagado da barra
 * de endereço (navigate com replace = history.replaceState): assim ele não fica no histórico do
 * navegador nem vai junto se a pessoa copiar o endereço para alguém.
 *
 * Funciona com ou sem sessão (a rota não tem o guarda do login): quem está logado e abre o link do
 * e-mail também consegue trocar a senha.
 */
export function ResetPasswordPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { session } = useSession()
  const resetMutation = useResetPassword()
  const lock = useCountdown()
  // useState com função: lê o fragmento só na 1ª renderização; depois o endereço fica sem ele.
  const [token] = useState(() => readResetToken(location.hash))
  // Mensagem da API quando o código é desconhecido, já usado ou vencido (400 sem fieldErrors).
  const [linkError, setLinkError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [lockMessage, setLockMessage] = useState<string | null>(null)
  const invalidHeadingRef = useRef<HTMLHeadingElement>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<ResetPasswordFormInput, unknown, ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  // Tira o código da barra de endereço (sem criar entrada nova no histórico).
  useEffect(() => {
    if (location.hash) {
      navigate({ pathname: location.pathname, search: location.search }, { replace: true })
    }
  }, [location.hash, location.pathname, location.search, navigate])

  const linkIsInvalid = !token || linkError !== null

  // Foco no 1º campo; no estado de link inválido, no título (o leitor de tela anuncia a troca).
  useEffect(() => {
    if (linkIsInvalid) invalidHeadingRef.current?.focus()
    else setFocus('newPassword')
  }, [linkIsInvalid, setFocus])

  const onSubmit = handleSubmit(({ newPassword }) => {
    if (!token) return
    setFormError(null)
    resetMutation.mutate(
      { token, newPassword },
      {
        onSuccess: () => {
          // A senha mudou: quem estava logado neste navegador entra de novo, já com a senha nova
          // (a API não devolve token aqui). O cache dos dados é limpo junto com a sessão.
          if (sessionStore.getAccessToken()) sessionStore.end('logout')
          const state: LoginLocationState = { passwordReset: true }
          navigate('/login', { replace: true, state })
        },
        onError: (error) => {
          const status = getErrorStatus(error)
          // 429: tentativas demais (20 por IP por hora). Mensagem da API + botão travado.
          if (status === 429) {
            setLockMessage(getErrorMessage(error))
            lock.start(getRetryAfterSeconds(error))
            return
          }
          // 400 SEM fieldErrors = o código não vale mais (desconhecido, usado ou vencido): não adianta
          // tentar outra senha, só pedir um link novo. Com fieldErrors é a senha (8 a 72): o código NÃO
          // foi gasto e dá para corrigir no próprio formulário.
          if (status === 400 && getFieldErrors(error).length === 0) {
            setLinkError(getErrorMessage(error))
            return
          }
          setFormError(applyServerErrors(error, setError, ['newPassword']))
        },
      },
    )
  })

  if (linkIsInvalid) {
    return (
      <div className="flex flex-col gap-6">
        <h1
          ref={invalidHeadingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-fg outline-none"
        >
          Link inválido ou expirado
        </h1>
        <Alert>{linkError ?? INVALID_LINK_MESSAGE}</Alert>
        <div className="flex flex-col gap-3">
          <Link to="/esqueci-senha" className={buttonClasses('primary', { fullWidth: true })}>
            Pedir novo link
          </Link>
          <p className="text-center text-sm text-muted">
            {session ? (
              <Link to="/" className={linkClasses}>
                Voltar ao Início
              </Link>
            ) : (
              <Link to="/login" className={linkClasses}>
                Voltar ao login
              </Link>
            )}
          </p>
        </div>
      </div>
    )
  }

  const isLocked = lock.isRunning

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-fg">Criar nova senha</h1>
        <p className="text-sm text-muted">
          Escolha uma senha nova para a sua conta. Depois é só entrar com ela.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <PasswordField
          label="Nova senha"
          toggleName="nova senha"
          autoComplete="new-password"
          hint="De 8 a 72 caracteres."
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <PasswordField
          label="Confirmar nova senha"
          toggleName="confirmação da senha"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        {isLocked && lockMessage && <Alert>{lockMessage}</Alert>}
        {!isLocked && formError && <Alert>{formError}</Alert>}

        <Button
          type="submit"
          fullWidth
          isLoading={resetMutation.isPending}
          loadingText="Salvando…"
          disabled={isLocked}
          className="mt-2"
        >
          {isLocked ? `Tente de novo em ${formatCountdown(lock.secondsLeft)}` : 'Salvar nova senha'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        {session ? (
          <Link to="/" className={linkClasses}>
            Voltar ao Início
          </Link>
        ) : (
          <Link to="/login" className={linkClasses}>
            Voltar ao login
          </Link>
        )}
      </p>
    </div>
  )
}
