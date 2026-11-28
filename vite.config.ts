import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
// defineConfig vem de 'vitest/config' para que o mesmo arquivo configure o Vite (dev/build) e o Vitest
// (testes): um só lugar com plugins e aliases, assim teste e app enxergam o projeto do mesmo jeito.
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // "@/..." aponta para src/: evita imports frágeis como "../../../components/ui/Button".
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Porta fixa: o CORS da API libera exatamente http://localhost:5173.
    port: 5173,
    strictPort: true,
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
