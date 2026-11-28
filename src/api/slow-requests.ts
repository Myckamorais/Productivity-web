/**
 * Detecta chamadas à API que estão demorando, para mostrar "Acordando o servidor…".
 *
 * No plano gratuito a API "dorme" após 15 min sem uso e a 1ª chamada leva cerca de 1 min. Isso não é
 * erro: o aviso só explica a espera. Cada requisição registra um cronômetro de 3 s; se terminar antes,
 * nada aparece. Store fora do React (como o da sessão), alimentado pelos interceptors do Axios.
 */

export const SLOW_REQUEST_THRESHOLD_MS = 3000

type Listener = () => void

function createSlowRequestTracker() {
  let nextId = 1
  const timers = new Map<number, number>()
  const slow = new Set<number>()
  const listeners = new Set<Listener>()
  let isSlow = false

  const update = () => {
    const next = slow.size > 0
    if (next !== isSlow) {
      isSlow = next
      listeners.forEach((listener) => listener())
    }
  }

  return {
    /** true enquanto houver pelo menos uma chamada passando de 3 s. */
    getSnapshot: (): boolean => isSlow,

    subscribe(listener: Listener): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /** Chamado quando a requisição sai; devolve o id usado em finish(). */
    start(): number {
      const id = nextId++
      const timer = window.setTimeout(() => {
        slow.add(id)
        update()
      }, SLOW_REQUEST_THRESHOLD_MS)
      timers.set(id, timer)
      return id
    },

    /** Chamado quando a resposta (ou o erro) chega. */
    finish(id: number | undefined): void {
      if (id === undefined) return
      window.clearTimeout(timers.get(id))
      timers.delete(id)
      slow.delete(id)
      update()
    },

    /** Zera tudo (usado entre os testes). */
    reset(): void {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
      slow.clear()
      update()
    },
  }
}

export const slowRequests = createSlowRequestTracker()
