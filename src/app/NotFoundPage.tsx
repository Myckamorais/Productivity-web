import { MapPinOff } from 'lucide-react'
import { Link } from 'react-router'

import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'

/**
 * Endereço que não existe. Versão mínima para a navegação nunca cair numa tela de erro técnica;
 * a página 404 definitiva é revisada na F8.
 */
export function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={MapPinOff}
        title="Não encontramos esta página"
        description="O endereço pode ter sido digitado errado ou a página mudou de lugar."
        action={
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary-solid px-4 text-sm font-semibold text-on-primary hover:bg-primary-solid-hover"
          >
            Voltar ao Início
          </Link>
        }
      />
    </Card>
  )
}
