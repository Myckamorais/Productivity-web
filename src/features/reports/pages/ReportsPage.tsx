import { ChartColumn } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function ReportsPage() {
  return (
    <PagePlaceholder
      icon={ChartColumn}
      title="Seus relatórios vão aparecer aqui"
      description="Tempo de foco e tarefas concluídas por semana, mês e ano, com o ranking das categorias."
    />
  )
}
