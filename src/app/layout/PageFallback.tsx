import { LoadingState, Skeleton } from '@/components/ui/Skeleton'

/**
 * O que aparece na área de conteúdo enquanto o código de uma tela ainda está chegando (telas carregadas
 * sob demanda, ver app/lazyPages.ts). Normalmente dura uma fração de segundo, e só na 1ª vez: depois o
 * navegador já tem o arquivo. Esqueleto genérico (barra + cartões), no formato da maioria das telas.
 */
export function PageFallback() {
  return (
    <LoadingState label="Carregando a tela…">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-11 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-32 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </LoadingState>
  )
}

/** Versão compacta para as telas de entrada (login e cadastro), dentro do cartão do formulário. */
export function AuthPageFallback() {
  return (
    <LoadingState label="Carregando a tela…">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </LoadingState>
  )
}
