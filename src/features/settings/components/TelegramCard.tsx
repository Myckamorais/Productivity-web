import { CircleCheck, Send } from 'lucide-react'
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ErrorState } from '@/components/ui/ErrorState'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { formatInstantDate } from '@/lib/format'
import { useCountdown } from '@/lib/useCountdown'

import { useCreateLinkCode, useTelegramLink, useUnlinkTelegram } from '../hooks/useTelegram'
import { LINK_CODE_TTL_SECONDS } from '../telegram'
import type { TelegramLinkCode } from '../types'
import { LinkCodePanel } from './LinkCodePanel'
import { SectionHeader } from './SectionHeader'

/**
 * Cartão do Telegram: mostra se a conta está vinculada ao bot e permite vincular (código ou link) e
 * desvincular. O vínculo em si acontece FORA do front (o usuário toca em "Iniciar" no Telegram); aqui
 * só se gera o código e se acompanha o resultado.
 */
export function TelegramCard() {
  const toast = useToast()
  const headingId = useId()
  const linkQuery = useTelegramLink()
  const { data: user } = useCurrentUser()
  const linked = linkQuery.data?.linked

  // Avisa quando o vínculo acontece COM A TELA ABERTA (false → true). Na carga inicial não há "antes"
  // (undefined), então quem já estava vinculado não recebe aviso nenhum.
  const previousLinked = useRef<boolean | undefined>(undefined)
  useEffect(() => {
    if (previousLinked.current === false && linked === true) {
      toast.success('Telegram vinculado! Já pode mandar suas tarefas para o bot.')
    }
    previousLinked.current = linked
  }, [linked, toast])

  return (
    <Card role="region" aria-labelledby={headingId} className="flex flex-col gap-5">
      <SectionHeader
        id={headingId}
        icon={Send}
        title="Telegram"
        description="Crie tarefas mandando mensagens para o bot e receba o aviso de fim do cronômetro."
      />
      {linkQuery.data === undefined ? (
        linkQuery.isError ? (
          <ErrorState
            message={getErrorMessage(linkQuery.error)}
            onRetry={() => void linkQuery.refetch()}
            isRetrying={linkQuery.isFetching}
          />
        ) : (
          <LoadingState label="Carregando o vínculo com o Telegram…">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-11 w-full sm:w-48" />
            </div>
          </LoadingState>
        )
      ) : linkQuery.data.linked ? (
        <LinkedView linkedAt={linkQuery.data.linkedAt} timeZone={user?.timeZone} />
      ) : (
        <UnlinkedView timeZone={user?.timeZone} onCodeExpired={() => void linkQuery.refetch()} />
      )}
    </Card>
  )
}

function LinkedView({ linkedAt, timeZone }: { linkedAt?: string; timeZone?: string }) {
  const unlinkMutation = useUnlinkTelegram()
  const [confirming, setConfirming] = useState(false)

  // Os avisos de sucesso e de erro saem do hook. Aqui só se fecha a confirmação (no erro a tela
  // continua montada e o setConfirming vale; no sucesso ela já foi trocada e a janela some junto).
  const confirmUnlink = () => {
    unlinkMutation.mutate(undefined, { onSettled: () => setConfirming(false) })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-center gap-2 font-semibold text-fg">
        <CircleCheck className="size-5 shrink-0 text-kpi-green" aria-hidden="true" />
        {linkedAt ? `Vinculado desde ${formatInstantDate(linkedAt, timeZone)}` : 'Vinculado'}
      </p>
      <div className="flex flex-col gap-2 text-sm text-muted">
        <p>
          Mande ao bot uma tarefa por linha e elas viram tarefas de hoje, na categoria “Telegram”. O
          aviso de fim do tempo do cronômetro também chega lá.
        </p>
        <p>
          Comandos úteis: <code className="font-mono text-fg">/hoje</code> lista as tarefas de hoje
          e <code className="font-mono text-fg">/concluir 2</code> conclui a número 2.
        </p>
      </div>
      <Button
        variant="secondary"
        onClick={() => setConfirming(true)}
        className="w-full sm:w-auto sm:self-start"
      >
        Desvincular
      </Button>
      <ConfirmDialog
        open={confirming}
        title="Desvincular o Telegram?"
        description="O bot deixa de criar tarefas na sua conta e você para de receber por lá os avisos de fim do cronômetro. As tarefas que ele já criou continuam. Você pode vincular de novo quando quiser."
        confirmLabel="Desvincular"
        isConfirming={unlinkMutation.isPending}
        onConfirm={confirmUnlink}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}

interface UnlinkedViewProps {
  timeZone?: string
  /** O código venceu: uma última consulta, caso o vínculo tenha saído no limite do prazo. */
  onCodeExpired: () => void
}

/**
 * Conta ainda não vinculada. O código gerado vive aqui, no estado deste componente: quando o vínculo é
 * detectado o cartão troca esta tela pela de "vinculado" e o código (já usado) é descartado junto, sem
 * precisar de limpeza manual.
 */
function UnlinkedView({ timeZone, onCodeExpired }: UnlinkedViewProps) {
  const createCode = useCreateLinkCode()
  const countdown = useCountdown()
  const [issued, setIssued] = useState<TelegramLinkCode | null>(null)

  const generate = () => {
    createCode.mutate(undefined, {
      onSuccess: (code) => {
        setIssued(code)
        countdown.start(LINK_CODE_TTL_SECONDS)
      },
    })
  }

  const expired = issued !== null && !countdown.isRunning
  // useEffectEvent: o efeito abaixo roda só quando `expired` muda, mas chama sempre a versão mais recente
  // de onCodeExpired (que é uma função nova a cada render do cartão).
  const handleExpired = useEffectEvent(onCodeExpired)
  useEffect(() => {
    if (expired) handleExpired()
  }, [expired])

  return (
    <div className="flex flex-col gap-4">
      {createCode.isError && <Alert>{getErrorMessage(createCode.error)}</Alert>}
      {issued && !expired ? (
        <LinkCodePanel
          code={issued}
          secondsLeft={countdown.secondsLeft}
          timeZone={timeZone}
          onGenerateAnother={generate}
          isGenerating={createCode.isPending}
        />
      ) : (
        <>
          {expired ? (
            <Alert tone="info">O código venceu. Gere um novo para vincular.</Alert>
          ) : (
            <p className="text-sm text-muted">
              Sua conta ainda não está vinculada. Vincule para criar tarefas pelo bot e receber os
              avisos de fim do tempo no Telegram.
            </p>
          )}
          <Button
            onClick={generate}
            isLoading={createCode.isPending}
            loadingText="Gerando código…"
            className="w-full sm:w-auto sm:self-start"
          >
            {expired ? 'Gerar novo código' : 'Vincular ao Telegram'}
          </Button>
        </>
      )}
    </div>
  )
}
