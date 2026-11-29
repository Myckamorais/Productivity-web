# Myck Productivity — Web

Front-end (React + TypeScript + Vite) do Myck Productivity: tarefas, metas, cronômetro de foco,
dashboard, relatórios, calendário e vínculo com o bot do Telegram. Consome a API REST
[Myck Productivity API](https://myck-productivity-api.onrender.com/swagger-ui.html).

## Rodando

Requisitos: Node.js 22+ e npm.

```bash
npm install
npm run dev      # http://localhost:5173 (usa a API local em http://localhost:8080)
npm run check    # lint + testes + build
```

### Testes ponta a ponta (Playwright)

Rodam num navegador de verdade (Chrome no computador, Safari/WebKit no iPhone 13 e no iPad Mini) contra
a **API local**, que precisa estar no ar (`docker compose up -d --wait` e `.\mvnw.cmd spring-boot:run` no
backend). O Playwright gera o build de produção e o serve em http://localhost:4173.

```bash
npx playwright install chromium webkit   # uma vez: baixa os navegadores
npm run e2e                              # fluxo principal + acessibilidade (axe) nos 3 tamanhos de tela
npm run e2e:ui                           # modo visual, passo a passo
npx playwright show-report               # relatório da última execução
```

## Deploy

Render Static Site, descrito em `render.yaml` (Blueprint): `npm ci && npm run build`, publica `dist/`,
devolve o `index.html` em qualquer rota (SPA) e envia cabeçalhos de segurança e de cache. O build usa
`VITE_API_URL` do `.env.production` (API publicada).

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · TanStack Query · Axios · lucide-react ·
Vitest + Testing Library + MSW · Playwright + axe-core · ESLint + Prettier.
