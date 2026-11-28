import { Plus } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { Category } from '@/features/categories/types'
import { storage } from '@/lib/storage'

import { useCreateTask } from '../hooks/useTasks'

/** Última categoria usada na criação rápida: quem anota várias tarefas seguidas não escolhe de novo. */
const QUICK_CATEGORY_KEY = 'myck-quick-category'

interface QuickAddTaskProps {
  categories: Category[]
  /**
   * Data planejada das tarefas criadas aqui ("AAAA-MM-DD"). Na tela de Tarefas fica sem data (padrão
   * aprovado na F3); no Início, é o "hoje" da API, para a tarefa entrar direto na lista do dia.
   */
  plannedDate?: string
  /** Rótulo do campo de título (no Início: "Nova tarefa para hoje"). */
  label?: string
  /** Sem o cartão em volta, para usar dentro de outro cartão (Início). */
  bare?: boolean
}

/**
 * Criação rápida (seção 5.1, "menos cliques no que é diário"): título + Enter.
 * Usa a última categoria escolhida aqui (lembrada no navegador), prioridade média e, se informada, a
 * data planejada; os demais campos ficam para o formulário completo. Depois de criar, o campo limpa e continua focado para a próxima.
 */
export function QuickAddTask({
  categories,
  plannedDate,
  label = 'Tarefa rápida',
  bare = false,
}: QuickAddTaskProps) {
  const toast = useToast()
  const createMutation = useCreateTask()
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const categoryId = useId()
  const errorId = useId()
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState(() => {
    const saved = Number(storage.get(QUICK_CATEGORY_KEY))
    return categories.some((item) => item.id === saved) ? saved : (categories[0]?.id ?? 0)
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setError('Digite o título da tarefa.')
      inputRef.current?.focus()
      return
    }
    if (trimmed.length > 150) {
      setError('O título deve ter no máximo 150 caracteres.')
      return
    }
    setError(null)
    createMutation.mutate(
      {
        title: trimmed,
        description: null,
        categoryId: category,
        goalId: null,
        priority: 'MEDIUM',
        plannedDate: plannedDate ?? null,
      },
      {
        onSuccess: () => {
          setTitle('')
          toast.success('Tarefa criada.')
          inputRef.current?.focus()
        },
        onError: (apiError) => setError(getErrorMessage(apiError)),
      },
    )
  }

  // @container: o layout em linha depende da largura do ESPAÇO do componente (container query), e não
  // da tela. Em Tarefas e no Início ele ocupa a largura toda e fica em linha; na coluna lateral do
  // Calendário (estreita mesmo num monitor grande) os campos ficam empilhados, sem transbordar.
  const content = (
    <div className="@container">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3 @lg:flex-row @lg:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor={titleId} className="text-sm font-semibold text-fg">
            {label}
          </label>
          <input
            id={titleId}
            ref={inputRef}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            autoComplete="off"
            placeholder="O que precisa ser feito?"
            // No teclado do celular, a tecla Enter vira "Concluir/OK" (o que ela faz aqui: adicionar).
            enterKeyHint="done"
            title="Digite e aperte Enter para adicionar"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-fg placeholder:text-muted focus:border-primary aria-invalid:border-danger"
          />
        </div>
        <div className="flex gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 @lg:w-48 @lg:flex-none">
            <label htmlFor={categoryId} className="text-sm font-semibold text-fg">
              Categoria
            </label>
            <select
              id={categoryId}
              value={category}
              onChange={(event) => {
                setCategory(Number(event.target.value))
                storage.set(QUICK_CATEGORY_KEY, event.target.value)
              }}
              className="block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-fg focus:border-primary"
            >
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="submit"
            isLoading={createMutation.isPending}
            loadingText="Adicionando…"
            icon={<Plus className="size-4" aria-hidden="true" />}
            className="self-end"
          >
            Adicionar
          </Button>
        </div>
      </form>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )

  return bare ? <div>{content}</div> : <Card className="sm:p-4">{content}</Card>
}
