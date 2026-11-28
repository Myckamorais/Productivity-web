import { House } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function DashboardPage() {
  return (
    <PagePlaceholder
      icon={House}
      title="Seu dia em um só lugar"
      description="Indicadores de hoje, foco × meta diária, metas em andamento e as tarefas do dia com ações rápidas."
    />
  )
}
