import { useEffect } from 'react'
import { useMatches } from 'react-router'

import { isRouteHandle } from './navigation'

const APP_NAME = 'Myck Productivity'

/**
 * Título da tela atual (vem do "handle" da rota mais específica que tiver um) e, de brinde, o título da
 * aba do navegador, que ajuda a achar a aba e o histórico.
 */
export function usePageTitle(): string | undefined {
  const matches = useMatches()
  let title: string | undefined
  for (let i = matches.length - 1; i >= 0 && !title; i--) {
    const handle = matches[i]?.handle
    if (isRouteHandle(handle)) title = handle.title
  }

  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  return title
}
