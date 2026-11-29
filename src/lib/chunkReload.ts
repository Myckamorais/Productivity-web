/**
 * Recuperação de "pedaço de código que sumiu" depois de um deploy.
 *
 * Com as telas carregadas sob demanda (app/lazyPages.ts), quem está com o app aberto continua usando a
 * versão antiga, que conhece os arquivos antigos (TasksPage-AbC123.js). Publicada uma versão nova, esses
 * arquivos deixam de existir e abrir uma tela ainda não visitada falha. A saída padrão de mercado é
 * recarregar a página uma vez: o navegador pega o index.html novo, com os nomes novos.
 *
 * A trava (sessionStorage com o horário) evita laço infinito: se falhar de novo logo em seguida, o
 * problema é outro (ex.: sem internet) e o erro segue para a página de erro, com o botão "Recarregar".
 */
const RELOAD_KEY = 'myck-chunk-reload-at'
const MIN_INTERVAL_MS = 10_000

interface ChunkReloadDeps {
  reload?: () => void
  now?: () => number
  session?: Pick<Storage, 'getItem' | 'setItem'>
}

/** Recarrega a página se não recarregou há pouco. Devolve true quando recarregou. */
export function reloadOnceForNewVersion({
  reload = () => window.location.reload(),
  now = Date.now,
  session,
}: ChunkReloadDeps = {}): boolean {
  try {
    const store = session ?? window.sessionStorage
    const last = Number(store.getItem(RELOAD_KEY) ?? 0)
    if (now() - last < MIN_INTERVAL_MS) return false
    store.setItem(RELOAD_KEY, String(now()))
  } catch {
    // Sem sessionStorage não há como travar o laço: melhor mostrar a página de erro.
    return false
  }
  reload()
  return true
}

/** O erro é de um import() dinâmico que não carregou? (mensagens do Chrome, Firefox e Safari) */
export function isChunkLoadError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /dynamically imported module|importing a module script failed|error loading dynamically imported module/i.test(
      error.message,
    )
  )
}
