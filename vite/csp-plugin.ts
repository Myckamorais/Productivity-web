import { createHash } from 'node:crypto'

import type { Plugin } from 'vite'

/**
 * Política de segurança de conteúdo (CSP) do site publicado, como <meta> no index.html.
 *
 * Por quê: o JWT fica no localStorage (decisão D2), e o risco disso é um XSS — um script estranho rodando
 * na página conseguiria ler o token. O React já escapa o conteúdo; a CSP é a segunda camada: o navegador
 * só executa scripts vindos do próprio site (e o script de tema do index.html, autorizado pelo hash) e só
 * deixa a página chamar o próprio site e a API. Pense no `http.headers().contentSecurityPolicy(...)` do
 * Spring Security, só que valendo para o front.
 *
 * Só no build (`apply: 'build'`): em desenvolvimento o Vite injeta scripts próprios (recarga instantânea)
 * que a política bloquearia. Os testes ponta a ponta usam o build, então conferem a política de verdade.
 * Como <meta> não aceita `frame-ancestors`, a proteção contra o site ser embutido em outro (clickjacking)
 * vai como cabeçalho no render.yaml.
 */
export function contentSecurityPolicy(): Plugin {
  let apiUrl = ''

  return {
    name: 'myck-content-security-policy',
    apply: 'build',
    configResolved(config) {
      apiUrl = config.env.VITE_API_URL ?? ''
    },
    transformIndexHtml(html) {
      // Hash de cada <script> embutido (sem src): autoriza exatamente aquele código e nada mais.
      const inlineHashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
        ([, code = '']) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
      )
      // VITE_API_URL absoluta (produção) libera a origem da API; relativa ("/api" nos testes e2e) já é
      // o próprio site ('self').
      const apiOrigin = /^https?:\/\//.test(apiUrl) ? new URL(apiUrl).origin : ''

      const policy = [
        "default-src 'self'",
        `script-src 'self' ${inlineHashes.join(' ')}`.trim(),
        // 'unsafe-inline' só em estilos: bibliotecas de gráfico e componentes aplicam style="" pelo
        // JavaScript. Estilo não executa código; o que protege o token é o script-src acima.
        "style-src 'self' 'unsafe-inline'",
        `connect-src 'self' ${apiOrigin}`.trim(),
        "img-src 'self' data:",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')

      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}
