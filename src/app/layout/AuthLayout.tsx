import { Suspense } from 'react'
import { Outlet } from 'react-router'

import { Logo } from '@/components/Logo'

import { usePageTitle } from '../usePageTitle'
import { AuthPageFallback } from './PageFallback'
import { ThemeToggle } from './ThemeToggle'

/**
 * Moldura das telas de entrada (login e cadastro): sem barra lateral, com a marca centralizada acima
 * do formulário e o botão de tema no canto.
 * - Celular: marca no topo, centralizada, e o formulário em tela cheia logo abaixo (seção 5.1).
 * - Tablet e computador: marca + cartão formam um bloco centralizado na tela.
 *
 * A centralização vertical usa `my-auto` (e não `justify-center`): numa tela baixa (ex.: 1280×600 ou
 * com o teclado aberto), se o bloco não couber, a página rola normalmente em vez de cortar o topo.
 */
export function AuthLayout() {
  usePageTitle()

  return (
    <div className="relative flex min-h-dvh flex-col bg-surface sm:bg-page">
      <div className="absolute top-2 right-2 sm:top-4 sm:right-4">
        <ThemeToggle />
      </div>
      <main id="conteudo" className="flex flex-1 flex-col sm:px-6">
        <div className="flex w-full flex-col items-center sm:my-auto sm:py-10">
          <div className="flex flex-col items-center gap-2 px-4 pt-8 pb-5 sm:gap-3 sm:pt-0 sm:pb-8">
            <Logo className="size-12 sm:size-16" />
            <span className="text-xl font-bold text-fg sm:text-2xl">
              Myck <span className="font-light">Productivity</span>
            </span>
          </div>
          <div className="w-full overflow-hidden bg-surface sm:max-w-md sm:rounded-2xl sm:border sm:border-line sm:shadow-lg">
            {/* Fio com o degradê da marca, ligando estas telas à faixa de título do app. */}
            <div className="h-1.5 bg-linear-to-r from-band-from to-band-to" aria-hidden="true" />
            <div className="px-4 pt-6 pb-8 sm:px-8 sm:pt-8">
              <Suspense fallback={<AuthPageFallback />}>
                <Outlet />
              </Suspense>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
