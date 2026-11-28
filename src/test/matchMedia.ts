/**
 * O jsdom (navegador simulado dos testes) não implementa window.matchMedia. Este dublê responde às
 * consultas de mídia como se o sistema preferisse o tema escolhido em `mockPrefersDark`.
 */
let prefersDark = false

export function mockPrefersDark(value: boolean): void {
  prefersDark = value
}

export function installMatchMediaMock(): void {
  prefersDark = false
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: query.includes('prefers-color-scheme: dark') ? prefersDark : false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
}
