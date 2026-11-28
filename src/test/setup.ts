// Executado antes de cada arquivo de teste (configurado em vite.config.ts → test.setupFiles).
import '@testing-library/jest-dom/vitest'

import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'

import { sessionStore } from '@/api/session'
import { slowRequests } from '@/api/slow-requests'

import { installMatchMediaMock } from './matchMedia'
import { server } from './msw/server'

// onUnhandledFrame 'error': se algum código chamar um endpoint sem resposta simulada, o teste falha
// (em vez de tentar a rede de verdade em silêncio).
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

// findBy/waitFor esperam até 3 s (o padrão é 1 s). Telas que montam o app inteiro, com várias
// chamadas simuladas, às vezes passam de 1 s quando a máquina está ocupada, e o teste falharia por
// lentidão, não por erro. Só aumenta a espera máxima: um teste que passa continua rápido.
configure({ asyncUtilTimeout: 3000 })

/**
 * O jsdom não tem ResizeObserver, que o ResponsiveContainer do Recharts usa para acompanhar a largura
 * do cartão. Este dublê não mede nada: o gráfico fica no tamanho inicial (initialDimension), o que basta
 * para os testes, que conferem os dados pela tabela e não pelos pixels.
 */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub

beforeEach(() => {
  installMatchMediaMock()
})

// Cada teste começa do zero: sem telas montadas, sem respostas trocadas, sem preferências salvas.
afterEach(() => {
  cleanup()
  server.resetHandlers()
  window.localStorage.clear()
  // Os stores vivem fora do React (são "singletons" do módulo): precisam ser zerados à mão.
  sessionStore.load()
  slowRequests.reset()
  document.documentElement.className = ''
  document.documentElement.removeAttribute('style')
  document.body.removeAttribute('style')
})

afterAll(() => server.close())
