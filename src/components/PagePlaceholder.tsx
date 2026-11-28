import type { LucideIcon } from 'lucide-react'

import { Card } from './ui/Card'
import { EmptyState } from './ui/EmptyState'

interface PagePlaceholderProps {
  icon: LucideIcon
  title: string
  description: string
}

/** Conteúdo provisório das páginas enquanto a funcionalidade não é construída (F0). */
export function PagePlaceholder({ icon, title, description }: PagePlaceholderProps) {
  return (
    <Card>
      <EmptyState
        icon={icon}
        title={title}
        description={`Em breve: ${description.charAt(0).toLowerCase()}${description.slice(1)}`}
      />
    </Card>
  )
}
