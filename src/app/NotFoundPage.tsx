import { MapPinOff } from 'lucide-react'
import { Link, useLocation } from 'react-router'

import { buttonClasses } from '@/components/ui/buttonStyles'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'

import { NAV_ITEMS } from './navigation'

/**
 * Endereço que não existe (rota "*"). Fica dentro do layout logado: o menu continua à mão, e a página
 * diz qual endereço falhou e oferece atalhos para as telas, em vez de um beco sem saída.
 * Quem não está logado nem chega aqui: o guarda de rotas leva ao login.
 *
 * No site publicado, a hospedagem devolve o index.html para QUALQUER caminho (regra de rewrite do
 * render.yaml); é o roteador do React que decide, aqui, que o caminho não existe.
 */
export function NotFoundPage() {
  const { pathname } = useLocation()
  // O Início já é o botão principal; os atalhos mostram as demais telas do menu.
  const shortcuts = NAV_ITEMS.filter((item) => item.path !== '/')

  return (
    <Card>
      <EmptyState
        icon={MapPinOff}
        title="Não encontramos esta página"
        description="O endereço pode ter sido digitado errado ou a página mudou de lugar."
        action={
          <div className="flex flex-col items-center gap-6">
            <p className="text-sm text-muted">
              Endereço procurado:{' '}
              <code className="font-semibold break-all text-fg">{pathname}</code>
            </p>
            <Link to="/" className={buttonClasses('primary')}>
              Voltar ao Início
            </Link>
            <nav aria-label="Atalhos para as telas" className="flex flex-col items-center gap-2">
              <span className="text-sm text-muted">Ou vá direto para:</span>
              <ul className="flex flex-wrap justify-center gap-2">
                {shortcuts.map(({ path, label, icon: Icon }) => (
                  <li key={path}>
                    <Link to={path} className={buttonClasses('secondary')}>
                      <Icon className="size-4 text-primary" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        }
      />
    </Card>
  )
}
