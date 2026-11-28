import { useSyncExternalStore } from 'react'

import { slowRequests } from '@/api/slow-requests'

import { Spinner } from './ui/Spinner'

/**
 * Aviso fixo no topo enquanto alguma chamada à API passa de 3 s: no plano gratuito, a API "dorme"
 * e a 1ª chamada pode levar cerca de 1 min. Explica a espera em vez de parecer travado ou erro.
 * Some sozinho quando a resposta chega.
 */
export function ServerWakeNotice() {
  const isSlow = useSyncExternalStore(slowRequests.subscribe, slowRequests.getSnapshot)

  return (
    // A região existe sempre (vazia) para o leitor de tela anunciar quando o texto aparecer.
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-70 flex justify-center px-4"
    >
      {isSlow && (
        <div
          role="status"
          className="pointer-events-auto flex max-w-md animate-slide-in items-center gap-3 rounded-full border border-line bg-surface px-4 py-2.5 text-sm text-fg shadow-lg"
        >
          <Spinner className="size-4 shrink-0 text-primary" />
          <span>
            <strong className="font-semibold">Acordando o servidor…</strong>{' '}
            <span className="text-muted">a primeira conexão pode levar até 1 minuto.</span>
          </span>
        </div>
      )}
    </div>
  )
}
