// Configuração do ESLint (formato "flat config").
// Papel parecido com o do Checkstyle/SpotBugs no Java: aponta erros e más práticas antes de rodar.
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      // "strict" inclui no-explicit-any: `any` é proibido no projeto.
      tseslint.configs.strict,
      // Regras dos hooks (ordem de chamada, dependências do useEffect, pureza da renderização).
      reactHooks.configs.flat['recommended-latest'],
      // Garante que o recarregamento instantâneo do Vite (HMR) funcione: arquivos de componente
      // exportam só componentes.
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    rules: {
      // Parâmetros/variáveis começando com "_" podem ficar sem uso de propósito.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Arquivos de teste podem exportar utilitários livremente.
    files: ['src/test/**', '**/*.test.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  // Sempre por último: desliga regras de formatação que brigariam com o Prettier.
  prettier,
])
