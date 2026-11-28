import { useContext } from 'react'

import { ToastContext, type ToastApi } from './toast-context'

/** Mostra avisos rápidos. Só funciona dentro do <ToastProvider>. */
export function useToast(): ToastApi {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast precisa estar dentro de <ToastProvider>.')
  return context
}
