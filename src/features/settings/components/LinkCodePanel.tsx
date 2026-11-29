import { Copy, ExternalLink } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { useToast } from '@/components/toast/useToast'
import { Button, IconButton } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { Spinner } from '@/components/ui/Spinner'
import { formatInstantTime } from '@/lib/format'
import { formatCountdown } from '@/lib/time'

import { useTelegramLink } from '../hooks/useTelegram'
import { botHandleFromDeepLink } from '../telegram'
import type { TelegramLinkCode } from '../types'

interface LinkCodePanelProps {
  code: TelegramLinkCode
  /** Segundos que faltam para o código vencer (a contagem fica com quem gerou o código). */
  secondsLeft: number
  /** Fuso do usuário, para mostrar "até 14:15" no horário dele. */
  timeZone?: string
  onGenerateAnother: () => void
  isGenerating: boolean
}

/**
 * O código de vinculação na tela: botão "Abrir no Telegram" (o caminho curto, principalmente no celular) e,
 * como alternativa, o comando para digitar no chat com o bot.
 *
 * Enquanto este painel existe, ele pergunta à API se o vínculo já aconteceu (polling a cada poucos
 * segundos), porque o back-end não consegue avisar o front. Quando o vínculo é detectado, o cartão troca
 * este painel pela tela de "vinculado" e a consulta para sozinha: o ciclo de vida do painel É o ciclo do polling.
 */
export function LinkCodePanel({
  code,
  secondsLeft,
  timeZone,
  onGenerateAnother,
  isGenerating,
}: LinkCodePanelProps) {
  const toast = useToast()
  const openLinkRef = useRef<HTMLAnchorElement>(null)
  useTelegramLink({ polling: true })

  // Quem clicou em "Vincular" quer o passo seguinte: leva o teclado e o leitor de tela direto ao botão.
  useEffect(() => {
    openLinkRef.current?.focus()
  }, [])

  const command = `/vincular ${code.code}`
  const botHandle = botHandleFromDeepLink(code.deepLink)

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(command)
      toast.success('Comando copiado.')
    } catch {
      // Sem permissão ou fora de HTTPS o navegador nega a cópia; o texto continua selecionável.
      toast.error('Não foi possível copiar. Selecione o comando e copie à mão.')
    }
  }

  return (
    <div
      role="group"
      aria-label="Código de vinculação"
      className="flex flex-col gap-4 rounded-xl border border-line bg-surface-muted p-4"
    >
      <div className="flex flex-col gap-2">
        <a
          ref={openLinkRef}
          href={code.deepLink}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses('primary', { fullWidth: true })}
        >
          Abrir no Telegram
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
        <p className="text-sm text-muted">
          No celular, abre o bot: toque em <strong className="text-fg">Iniciar</strong> e pronto.
        </p>
      </div>

      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <p className="text-sm text-muted">
          Ou, no chat com o bot{botHandle ? ` ${botHandle}` : ''}, envie este comando:
        </p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2.5 font-mono text-base font-bold break-all text-fg select-all sm:text-lg">
            {command}
          </code>
          <IconButton
            label="Copiar comando"
            icon={<Copy className="size-5" />}
            onClick={() => void copyCommand()}
            className="border border-line bg-surface"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-line pt-4 text-sm text-muted">
        {/* role="status" só nesta frase fixa; a contagem abaixo muda a cada segundo e não deve ser
            anunciada a cada mudança pelo leitor de tela. */}
        <p role="status" className="flex items-center gap-2 text-fg">
          <Spinner className="size-4 shrink-0 text-primary" />
          Aguardando você iniciar o bot no Telegram…
        </p>
        <p className="tabular-nums">
          O código vale por mais {formatCountdown(secondsLeft)} (até{' '}
          {formatInstantTime(code.expiresAt, timeZone)}) e só funciona uma vez.
        </p>
        <Button
          variant="secondary"
          onClick={onGenerateAnother}
          isLoading={isGenerating}
          loadingText="Gerando…"
          className="mt-2 w-full sm:w-auto sm:self-start"
        >
          Gerar outro código
        </Button>
        <p>O código anterior deixa de valer assim que você gera um novo.</p>
      </div>
    </div>
  )
}
