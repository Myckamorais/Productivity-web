# Myck Productivity — Web

Interface do **Myck Productivity**, um sistema pessoal que eu fiz para me ajudar a **manter o foco nos estudos
e no dia a dia**: anotar tarefas, cronometrar o tempo de cada uma e acompanhar a evolução no Início, nos
Relatórios e no Calendário.

Tarefas, metas, cronômetro de foco, dashboard, relatórios, calendário, vínculo com o bot do Telegram e
"esqueci minha senha" (link de redefinição por e-mail).
Feito em React + TypeScript + Vite, consumindo a [API REST do projeto](https://github.com/Myckamorais/Productivity)
publicada em https://myck-productivity-api.onrender.com (documentação em `/swagger-ui.html`).

- **Site publicado:** https://myck-productivity-web.onrender.com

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
