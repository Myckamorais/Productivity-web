import { CircleAlert, RotateCw } from 'lucide-react'

import { Button } from './Button'

interface ErrorStateProps {
  /** Mensagem humana (use getErrorMessage do api/errors.ts). */
  message: string
  onRetry?: () => void
  isRetrying?: boolean
}

/** Estado de erro de uma tela ou bloco: mensagem em português e "Tentar de novo". */
export function ErrorState({ message, onRetry, isRetrying = false }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <CircleAlert className="size-10 text-danger" strokeWidth={1.5} aria-hidden="true" />
      <p className="max-w-md text-sm text-fg">{message}</p>
      {onRetry && (
        <Button
          variant="secondary"
          onClick={onRetry}
          isLoading={isRetrying}
          loadingText="Tentando…"
          icon={<RotateCw className="size-4" aria-hidden="true" />}
        >
          Tentar de novo
        </Button>
      )}
    </div>
  )
}
