import { Tags } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function CategoriesPage() {
  return (
    <PagePlaceholder
      icon={Tags}
      title="Suas categorias vão aparecer aqui"
      description="Crie categorias com nome e cor para organizar as tarefas."
    />
  )
}
