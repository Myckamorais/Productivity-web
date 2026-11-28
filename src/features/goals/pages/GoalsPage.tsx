import { Target } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function GoalsPage() {
  return (
    <PagePlaceholder
      icon={Target}
      title="Suas metas vão aparecer aqui"
      description="Metas com barra de progresso calculada a partir das tarefas ligadas a cada uma."
    />
  )
}
