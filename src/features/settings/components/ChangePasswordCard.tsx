import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'

import { getErrorMessage, getErrorStatus, getRetryAfterSeconds } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PasswordField } from '@/features/auth/components/PasswordField'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { applyServerErrors } from '@/lib/form'
import { formatCountdown } from '@/lib/time'
import { useCountdown } from '@/lib/useCountdown'

import { useChangePassword } from '../hooks/useChangePassword'
import {
  changePasswordSchema,
  type ChangePasswordFormInput,
  type ChangePasswordFormValues,
} from '../schemas'
import { SectionHeader } from './SectionHeader'

const EMPTY_FORM: ChangePasswordFormInput = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

/**
 * Cartão "Alterar senha" (PUT /users/me/password). Dando certo, a sessão continua (com o token novo
 * que a API devolve), o formulário é limpo e um aviso confirma. Outros aparelhos e navegadores que
 * estavam logados com a senha antiga caem para o login na próxima chamada.
 */
export function ChangePasswordCard() {
  const headingId = useId()
  const toast = useToast()
  const userQuery = useCurrentUser()
  const changeMutation = useChangePassword()
  const lock = useCountdown()
  const [formError, setFormError] = useState<string | null>(null)
  const [lockMessage, setLockMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormInput, unknown, ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY_FORM,
  })

  const onSubmit = handleSubmit(({ currentPassword, newPassword }) => {
    setFormError(null)
    changeMutation.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          // Senhas não ficam na tela depois de usadas.
          reset(EMPTY_FORM)
          toast.success('Senha alterada.')
        },
        onError: (error) => {
          // 429: senhas atuais erradas demais (as mesmas falhas do login). A troca e o login deste
          // e-mail ficam bloqueados por um tempo: mensagem da API e botão travado até o Retry-After.
          if (getErrorStatus(error) === 429) {
            setLockMessage(getErrorMessage(error))
            lock.start(getRetryAfterSeconds(error))
            return
          }
          // 400: "Senha atual incorreta." vai para a senha atual; tamanho e "igual à atual", para a nova.
          // (401 não chega aqui como aviso: o interceptor encerra a sessão e as rotas levam ao login.)
          setFormError(applyServerErrors(error, setError, ['currentPassword', 'newPassword']))
        },
      },
    )
  })

  const isLocked = lock.isRunning

  return (
    <Card role="region" aria-labelledby={headingId} className="flex flex-col gap-5">
      <SectionHeader
        id={headingId}
        icon={KeyRound}
        title="Alterar senha"
        description="Ao trocar a senha, os outros aparelhos e navegadores em que você entrou precisarão entrar de novo."
      />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {/* Campo oculto com o e-mail: ajuda o gerenciador de senhas do navegador a saber de QUAL conta
            é a senha nova e oferecer para atualizá-la. Não aparece nem é lido pelo leitor de tela. */}
        {userQuery.data && (
          <input
            type="email"
            name="username"
            autoComplete="username"
            value={userQuery.data.email}
            readOnly
            hidden
          />
        )}
        <div className="flex flex-col">
          <PasswordField
            label="Senha atual"
            toggleName="senha atual"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <Link
            to="/esqueci-senha"
            className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary-solid underline-offset-4 hover:underline"
          >
            Esqueceu a senha atual?
          </Link>
        </div>
        <PasswordField
          label="Nova senha"
          toggleName="nova senha"
          autoComplete="new-password"
          hint="De 8 a 72 caracteres, diferente da atual."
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
          isLoading={changeMutation.isPending}
          loadingText="Alterando…"
          disabled={isLocked}
          className="w-full sm:w-auto sm:self-start"
        >
          {isLocked ? `Tente de novo em ${formatCountdown(lock.secondsLeft)}` : 'Alterar senha'}
        </Button>
      </form>
    </Card>
  )
}
