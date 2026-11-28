import { ListTodo } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function TasksPage() {
  return (
    <PagePlaceholder
      icon={ListTodo}
      title="Suas tarefas vão aparecer aqui"
      description="Lista com filtros por status, categoria, meta e data, com o tempo investido em cada tarefa."
    />
  )
}
