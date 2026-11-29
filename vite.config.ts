import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
// defineConfig vem de 'vitest/config' para que o mesmo arquivo configure o Vite (dev/build) e o Vitest
// (testes): um só lugar com plugins e aliases, assim teste e app enxergam o projeto do mesmo jeito.
import { defineConfig } from 'vitest/config'

import { contentSecurityPolicy } from './vite/csp-plugin.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  resolve: {
    // "@/..." aponta para src/: evita imports frágeis como "../../../components/ui/Button".
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              // React + React Router num arquivo próprio ("framework"). Eles quase nunca mudam, então o
              // navegador continua usando a cópia em cache quando só o código do app muda num novo
              // deploy (o nome do arquivo leva um hash do conteúdo). As demais bibliotecas ficam com a
              // divisão automática: vão junto das telas que as usam (ex.: Recharts só em Relatórios).
              name: 'framework',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
            },
            {
              // Bibliotecas que toda tela interna usa: chamadas à API (Axios + TanStack Query) e classes.
              name: 'vendor',
              test: /[\\/]node_modules[\\/](axios|@tanstack|tailwind-merge|clsx)[\\/]/,
            },
            {
              // Formulários (React Hook Form + Zod): só baixam com a 1ª tela que tem formulário.
              name: 'forms',
              test: /[\\/]node_modules[\\/](zod|react-hook-form|@hookform)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    // Porta fixa: o CORS da API libera exatamente http://localhost:5173.
    port: 5173,
    strictPort: true,
  },
  preview: {
    // Só para os testes ponta a ponta (npm run e2e), que sobem o build na porta 4173 com
    // VITE_API_URL=/api (.env.e2e): o próprio servidor do preview repassa /api/* para a API local.
    // Para o navegador tudo vem da mesma origem, então os testes não dependem do CORS da API local
    // (que libera só a 5173) e podem rodar com o `npm run dev` aberto. O build publicado não usa isto:
    // ele chama a API pelo endereço completo do .env.production.
    proxy: {
      '/api': {
        target: process.env.E2E_API_URL ?? 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        // O navegador manda "Origin: http://localhost:4173"; repassado, o filtro de CORS do Spring
        // recusaria (origem fora da lista). Sem ele, a API trata como chamada de servidor para servidor.
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    // O jsdom aplica CORS como um navegador de verdade. Com a "página" de teste na mesma origem da API
    // simulada (VITE_API_URL do .env.test), as respostas do MSW não são barradas por CORS.
    environmentOptions: { jsdom: { url: 'http://localhost:8080' } },
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // Cada teste começa com os mocks restaurados, para não depender da ordem de execução.
    restoreMocks: true,
    css: false,
  },
})
