/**
 * Avisos de "tempo esgotado" que saem da página: notificação do sistema e um som curto.
 * (O destaque na tela e o toast ficam nos componentes.)
 *
 * Os navegadores só liberam essas duas coisas depois de um gesto do usuário: o pedido de permissão de
 * notificação e o "destravamento" do áudio acontecem no clique de Iniciar/Retomar (prepare), e o aviso
 * em si (notify) pode sair depois, sozinho, quando o tempo acaba.
 *
 * É um objeto (e não funções soltas) para os testes poderem espioná-lo com vi.spyOn: jsdom não tem
 * notificação nem áudio de verdade.
 */

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null
  audioContext ??= new window.AudioContext()
  return audioContext
}

/** Três bipes curtos e suaves, gerados na hora (sem arquivo de áudio para baixar). */
function playBeeps(context: AudioContext) {
  const start = context.currentTime
  for (let i = 0; i < 3; i++) {
    const at = start + i * 0.35
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 880
    // Sobe e desce o volume rápido: evita o "estalo" de ligar/desligar o som de uma vez.
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.25)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.3)
  }
}

export const timeUpAlert = {
  /** Chamar num clique: pede permissão de notificação (só pergunta uma vez) e libera o áudio. */
  prepare(): void {
    try {
      if ('Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission()
      }
      void getAudioContext()?.resume()
    } catch {
      // Sem suporte ou bloqueado: o aviso na própria tela continua funcionando.
    }
  },

  /** O tempo acabou: notificação do sistema (útil com a aba em segundo plano) + som. */
  notify(taskTitle: string): void {
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Tempo esgotado', {
          body: `O bloco de foco de “${taskTitle}” terminou.`,
          // Mesma tag: um aviso novo substitui o anterior em vez de empilhar.
          tag: 'myck-timer',
        })
      }
    } catch {
      // Alguns navegadores de celular não deixam criar notificação fora de um service worker.
    }
    try {
      const context = getAudioContext()
      if (context) playBeeps(context)
    } catch {
      // Áudio indisponível: ficam o destaque e o aviso na tela.
    }
  },
}
