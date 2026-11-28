import { lazy, Suspense } from 'react'

import { LoadingState, Skeleton } from '@/components/ui/Skeleton'

/**
 * A tela de Relatórios carregada sob demanda ("code splitting"). O Recharts é a maior dependência do
 * site; com o lazy, o navegador só baixa esse pedaço quando alguém abre Relatórios, e o primeiro acesso
 * ao app (login, Início) fica mais leve. Pense num bean @Lazy do Spring: só é criado quando usado.
 *
 * O Suspense fica DENTRO do layout: cabeçalho, menu e faixa aparecem na hora, e só a área do conteúdo
 * mostra o esqueleto enquanto o pedaço da tela chega (normalmente uma fração de segundo).
 */
const ReportsPage = lazy(async () => {
  const module = await import('./ReportsPage')
  return { default: module.ReportsPage }
})

export function ReportsRoute() {
  return (
    <Suspense
      fallback={
        <LoadingState label="Carregando os relatórios…">
          <div className="flex flex-col gap-6">
            <Skeleton className="h-11 w-full" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <Skeleton key={item} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </LoadingState>
      }
    >
      <ReportsPage />
    </Suspense>
  )
}
