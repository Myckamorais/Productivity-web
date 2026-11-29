import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'

import { createTelegramLinkCode, deleteTelegramLink, fetchTelegramLink } from '../api'
import { telegramLinkQueryKey } from '../queryKeys'
import type { TelegramLinkStatus } from '../types'

/** De quantos em quantos ms conferir o vínculo enquanto o código está na tela (alguns segundos). */
export const LINK_POLL_INTERVAL_MS = 4000

interface TelegramLinkOptions {
  /**
   * true enquanto há um código na tela esperando o usuário tocar em "Iniciar" no Telegram. A API não
   * avisa o front quando o vínculo acontece, então a única forma de descobrir é perguntar de novo,
   * de tempos em tempos (polling). O TanStack Query já pausa isso com a aba em segundo plano.
   */
  polling?: boolean
}

/**
 * Situação do vínculo com o Telegram (GET /telegram/link).
 *
 * staleTime 0: o dado sempre conta como "velho", então voltar para a aba (por exemplo depois de abrir
 * o Telegram no celular e tocar em Iniciar) refaz a consulta na hora, sem esperar o próximo ciclo.
 */
export function useTelegramLink({ polling = false }: TelegramLinkOptions = {}) {
  return useQuery({
    queryKey: telegramLinkQueryKey,
    queryFn: fetchTelegramLink,
    staleTime: 0,
    refetchInterval: polling ? LINK_POLL_INTERVAL_MS : false,
    // O cartão já consultou ao montar; o painel do código só acrescenta o intervalo.
    refetchOnMount: polling ? false : true,
  })
}

/** Gerar um código de vinculação (POST /telegram/link-code). Nada vai para o cache: o código é só da tela. */
export function useCreateLinkCode() {
  return useMutation({ mutationFn: createTelegramLinkCode })
}

/**
 * Desvincular (DELETE /telegram/link). O cache passa direto para "não vinculado", sem nova consulta.
 *
 * Os avisos ficam AQUI, e não no `mutate(..., { onSuccess })` da tela: ao mudar o cache, o cartão troca a
 * tela "vinculado" pela "não vinculado" e a primeira some; callbacks passados ao mutate de um componente
 * que já saiu de cena não rodam (o mesmo cuidado do useRegister).
 */
export function useUnlinkTelegram() {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: deleteTelegramLink,
    onSuccess: async () => {
      // Cancela uma consulta em andamento: ela poderia chegar depois e repor o "vinculado" antigo.
      await queryClient.cancelQueries({ queryKey: telegramLinkQueryKey })
      queryClient.setQueryData<TelegramLinkStatus>(telegramLinkQueryKey, { linked: false })
      toast.success('Telegram desvinculado.')
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}
