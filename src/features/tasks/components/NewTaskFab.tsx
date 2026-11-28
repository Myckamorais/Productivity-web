import { Plus } from 'lucide-react'

interface NewTaskFabProps {
  onClick: () => void
}

/**
 * Botão flutuante "Nova tarefa" (como no template): redondo, índigo, no canto inferior direito, sempre
 * ao alcance do polegar no celular. É um atalho global: fica em todas as telas internas.
 */
export function NewTaskFab({ onClick }: NewTaskFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Nova tarefa"
      title="Nova tarefa"
      className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-primary-solid text-on-primary shadow-lg transition-transform duration-150 hover:scale-105 hover:bg-primary-solid-hover motion-reduce:transition-none sm:right-6 sm:bottom-6"
      // Respeita a área do gesto de "home" em celulares com tela até a borda.
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <Plus className="size-7" aria-hidden="true" />
    </button>
  )
}
