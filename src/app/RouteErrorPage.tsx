import { CircleAlert, RotateCw } from 'lucide-react'
import { Link, useRouteError } from 'react-router'

import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { Card } from '@/components/ui/Card'
import { isChunkLoadError } from '@/lib/chunkReload'
import { cn } from '@/lib/cn'

/**
 * Página de erro inesperado de uma tela (o "errorElement" do React Router). Pense no
 * @ControllerAdvice do Spring: um erro não tratado numa tela cai aqui, em vez de deixar a tela em
 * branco ou mostrar a mensagem técnica padrão do roteador.
 *
 * Erros de API não chegam aqui: cada tela já os trata (mensagem + "Tentar de novo"). Sobram erros de
 * programação e, principalmente, a falha ao baixar o código de uma tela (ex.: versão nova publicada
 * com o app aberto, ou internet caiu), que se resolve recarregando a página.
 *
 * - `fullPage`: erro fora das telas (no próprio layout), ocupa a página inteira;
 * - padrão: erro dentro de uma tela; o menu continua à mão.
 */
export function RouteErrorPage({ fullPage = false }: { fullPage?: boolean }) {
  const error = useRouteError()
  const chunkError = isChunkLoadError(error)

  return (
    <div className={cn(fullPage && 'flex min-h-dvh items-center justify-center bg-page p-4')}>
      <Card className={cn(fullPage && 'w-full max-w-lg')}>
        <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
          <CircleAlert className="size-10 text-danger" strokeWidth={1.5} aria-hidden="true" />
          <h2 className="text-lg font-bold text-fg">
            {chunkError ? 'Não foi possível abrir esta tela' : 'Algo deu errado nesta tela'}
          </h2>
          <p className="max-w-md text-sm text-muted">
            {chunkError
              ? 'Pode haver uma versão nova do app ou a conexão caiu. Recarregue a página para continuar.'
              : 'Recarregue a página para tentar de novo. Seus dados estão salvos.'}
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button
              onClick={() => window.location.reload()}
              icon={<RotateCw className="size-4" aria-hidden="true" />}
            >
              Recarregar
            </Button>
            {/* reloadDocument: abre o Início recarregando a página, o que também traz o código novo. */}
            <Link to="/" reloadDocument className={buttonClasses('secondary')}>
              Ir para o Início
            </Link>
          </div>
        </div>
      </Card>
    </div>
  )
}
