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

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · TanStack Query · Axios · lucide-react ·
Vitest + Testing Library + MSW · ESLint + Prettier.
