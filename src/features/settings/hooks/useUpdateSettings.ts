import { useMutation, useQueryClient } from '@tanstack/react-query'

import { currentUserQueryKey } from '@/features/auth/hooks/useCurrentUser'
import { calendarQueryKey } from '@/features/calendar/queryKeys'
import { dashboardQueryKey } from '@/features/dashboard/queryKeys'
import { reportsQueryKey } from '@/features/reports/queryKeys'

import { updateSettings } from '../api'

/**
 * Salvar fuso horário e meta diária de foco (PUT /users/me/settings).
 *
 * A resposta já é o usuário atualizado, então ela entra direto no cache de "usuário logado"
 * (setQueryData): o cabeçalho, o formulário e as datas do cronômetro enxergam o fuso novo sem chamar
 * a API de novo. Já o que a API CALCULA a partir dessas duas configurações (o "hoje" do Início, os
 * períodos dos relatórios, o calendário, o percentual da meta) ficou desatualizado: essas chaves são
 * marcadas como velhas e recarregam quando alguém voltar a olhar para elas. O front não recalcula nada.
 */
export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserQueryKey, user)
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKey })
      void queryClient.invalidateQueries({ queryKey: reportsQueryKey })
      void queryClient.invalidateQueries({ queryKey: calendarQueryKey })
    },
  })
}
