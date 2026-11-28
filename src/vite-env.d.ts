/// <reference types="vite/client" />

// Tipagem das variáveis de ambiente do Vite: sem isto, import.meta.env.VITE_API_URL seria "any".
// Lembrete: tudo que começa com VITE_ é público (vai para o JavaScript do navegador).
interface ImportMetaEnv {
  readonly VITE_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
