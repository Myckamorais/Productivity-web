import '@fontsource-variable/nunito'
import './styles/index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import { reloadOnceForNewVersion } from './lib/chunkReload'

// O Vite avisa por este evento quando o código de uma tela (import dinâmico) não carrega, o que
// acontece com o app aberto durante um deploy novo. Recarregar uma vez traz a versão nova; se não
// recarregar (já tentou há pouco), o erro segue para a página de erro (RouteErrorPage).
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceForNewVersion()) event.preventDefault()
})

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado em index.html.')

// StrictMode: em desenvolvimento, o React roda certas coisas duas vezes de propósito para revelar
// efeitos colaterais mal feitos. Não afeta o build de produção.
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
