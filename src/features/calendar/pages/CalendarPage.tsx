import { CalendarDays } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function CalendarPage() {
  return (
    <PagePlaceholder
      icon={CalendarDays}
      title="Seu calendário vai aparecer aqui"
      description="Visão mensal com as tarefas planejadas para cada dia."
    />
  )
}
