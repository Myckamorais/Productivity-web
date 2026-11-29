import { defineConfig, devices } from '@playwright/test'

/**
 * Testes ponta a ponta (decisão D5): um navegador de verdade, abrindo o site e falando com uma API de
 * verdade (nada simulado, ao contrário do Vitest + MSW). Pense nos testes de integração do backend com
 * Testcontainers: mais lentos, mas provam que as peças funcionam juntas (login/JWT, cronômetro, rotas,
 * telas carregadas sob demanda). Apontado para o site publicado, confere também o CORS de produção.
 *
 * Padrão: o próprio Playwright gera o build de produção (com as telas divididas em pedaços, como no site
 * publicado) e o serve em http://localhost:4173, repassando /api para a API LOCAL (ver .env.e2e e
 * "preview.proxy" no vite.config.ts). Porta própria: não conflita com um `npm run dev` aberto na 5173,
 * que pode estar apontando para a API publicada. A API local precisa estar no ar (docker compose +
 * spring-boot:run no backend); o global-setup confere e avisa se não estiver.
 *
 * Variáveis opcionais:
 * - E2E_API_URL: endereço da API (padrão http://localhost:8080);
 * - E2E_BASE_URL: testar um site JÁ no ar em vez de subir o build local. Para conferir o site publicado,
 *   use as duas juntas (E2E_BASE_URL=<site> e E2E_API_URL=<API publicada>): cria um usuário de teste
 *   lá, então é uma conferência pontual pós-deploy, não para o dia a dia.
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:4173'

export default defineConfig({
  testDir: './e2e',
  // Um só usuário de teste (criado uma vez e reaproveitado, ver global-setup) e um cronômetro ativo por
  // usuário: os testes rodam em fila, um de cada vez, para não brigarem pelo cronômetro.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './e2e/global-setup.ts',
  // A 1ª chamada a uma API "dormindo" pode levar ~1 min; o restante é rápido.
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    // Em caso de falha, guarda o "filme" do teste (DOM, rede, console) para abrir com
    // `npx playwright show-trace`; em sucesso não guarda nada.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'computador',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      // iPhone 13: tela de 390 px, toque e o motor do Safari (WebKit), como nas orientações (seção 8).
      name: 'celular',
      use: { ...devices['iPhone 13'] },
    },
    {
      // Tablet (768 px): só a revisão de acessibilidade e layout, que confere todas as telas.
      name: 'tablet',
      use: { ...devices['iPad Mini'] },
      testMatch: /acessibilidade/,
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run build:e2e && npm run preview:e2e',
        url: baseURL,
        // Sempre um build novo: reaproveitar um servidor já aberto poderia testar código antigo ou
        // outra API sem ninguém perceber.
        reuseExistingServer: false,
        timeout: 120_000,
      },
})
