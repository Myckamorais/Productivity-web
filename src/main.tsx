import '@fontsource-variable/nunito'
import './styles/index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html.')

// StrictMode: em desenvolvimento, o React roda certas coisas duas vezes de propósito para revelar
// efeitos colaterais mal feitos. Não afeta o build de produção.
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
