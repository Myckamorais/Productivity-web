# CLAUDE.md — Myck Productivity (front-end)

## Antes de qualquer coisa
As orientações e o plano do front-end ficam **fora do repositório**, em:

```
C:\Users\Myckael\Documents\Front-end Productivity.txt   ← regras, stack, arquitetura, design, contrato da API
C:\Users\Myckael\Documents\Front-end Planejamento.txt   ← ambiente, decisões D1–D7, fases F0–F8 e STATUS
```

- Ler os **dois arquivos inteiros** no início de toda sessão, antes de escrever código.
- Eles são a fonte oficial. Se algo aqui conflitar com eles, valem os arquivos .txt.
- Trabalhar só na fase marcada como atual no STATUS; avançar só com "autorizo a fase FN" do Myckael.
- Se os arquivos não estiverem acessíveis, parar e avisar.
- Commits e push só pelo Myckael. Não alterar o backend (`C:\course\productivity`).
- Nenhum segredo no front: tudo que começa com `VITE_` vai para o navegador.

## Comandos
| Comando | Faz |
|---|---|
| `npm run dev` | Sobe em http://localhost:5173 (API em `VITE_API_URL` do `.env.development`) |
| `npm run lint` | ESLint + verificação do Prettier |
| `npm run format` | Formata tudo com o Prettier |
| `npm run test` / `npm run test:watch` | Vitest + Testing Library + MSW |
| `npm run build` | Checa tipos e gera `dist/` |
| `npm run check` | lint + test + build — critério de entrega de cada fase |
| `npm run e2e` | Playwright (fluxo principal + acessibilidade) contra a API LOCAL, no build servido na 4173 |

Em desenvolvimento, `/dev/componentes` mostra a vitrine dos componentes de UX (não vai para o build).

## Estrutura (pastas por funcionalidade)
```
src/
├── app/         rotas (router.tsx), providers, tema, layout (cabeçalho, barra lateral, gaveta, faixa)
├── api/         cliente Axios + interceptors (client.ts), sessão/JWT (session.ts), aviso de API lenta
│                (slow-requests.ts), ErrorResponse/Page (types.ts), mensagens de erro e 429 (errors.ts)
├── features/    <feature>/{api.ts, types.ts, hooks/, components/, pages/}
├── components/  UI compartilhada (ui/: Button, Field, Modal, ConfirmDialog, Skeleton, EmptyState,
│                KpiCard, ProgressBar...; toast/)
├── lib/         utilitários (cn, storage)
├── styles/      index.css (tema Tailwind: tokens claro/escuro)
└── test/        setup, MSW (server/handlers), fábricas, renderApp/renderAppReady/renderWithProviders
e2e/             Playwright: specs, global-setup (cria o usuário de teste), support/ (API, fixtures)
vite/            plugin da CSP (Content-Security-Policy no index.html do build)
render.yaml      Blueprint do Render Static Site (rewrite SPA, cabeçalhos)
```

Telas são carregadas sob demanda (`src/app/lazyPages.ts`); o `<Suspense>` fica nos layouts. Nos testes,
use `renderAppReady` quando consultar a tela logo após montar sem um `findBy` antes.

## Regras de código
- TypeScript estrito, sem `any`; tipos da API espelham os DTOs do backend
- Telas usam hooks da feature, nunca o Axios direto; o front exibe o que a API calcula
- Cores só pelos tokens do tema (`bg-surface`, `text-fg`, `text-muted`, `bg-primary-solid`...), nunca hex solto
- Mobile-first; conferir celular (~375 px), tablet (~768 px) e computador (≥1280 px) nos dois temas
- Alvos de toque ≥ 44 px; rótulo em todo campo; `aria-label` em botão só de ícone
- Comentários em português explicando o porquê
- Testes: `it('deve ...')`, Given/When/Then, fábricas em `src/test/factories`, consultas por papel/rótulo/texto
