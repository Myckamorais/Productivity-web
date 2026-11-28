import { Tags } from 'lucide-react'
import { useId } from 'react'

import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDuration } from '@/lib/format'

import type { CategoryStat } from '../types'

const tasksText = (count: number) => (count === 1 ? '1 tarefa' : `${count} tarefas`)

/**
 * Ranking das categorias do período, na ordem em que a API mandou (mais tarefas concluídas primeiro,
 * desempate pelo foco). A barra de cada uma é só a comparação visual com a 1ª colocada; o número real
 * está no texto ao lado (a barra é decorativa para o leitor de tela). Cor = a que o usuário escolheu
 * para a categoria, e o nome sempre aparece: a cor nunca é a única pista.
 */
export function CategoryRanking({ categories }: { categories: CategoryStat[] }) {
  const titleId = useId()
  // Compara pelas tarefas; se nenhuma categoria concluiu tarefa (só houve foco), compara pelo foco.
  const byTasks = categories.some((category) => category.tasksCompleted > 0)
  const measure = (category: CategoryStat) =>
    byTasks ? category.tasksCompleted : category.focusSeconds
  const leader = Math.max(0, ...categories.map(measure))

  return (
    <Card role="region" aria-labelledby={titleId} className="flex flex-col gap-4 sm:p-5">
      <h3 id={titleId} className="text-center text-base font-semibold text-fg">
        Categorias mais produtivas
      </h3>
      {categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="Nenhuma categoria com atividade"
          description="As categorias aparecem aqui quando têm tarefas concluídas ou tempo de foco no período."
          className="py-6 sm:py-8"
        />
      ) : (
        <ol aria-label="Ranking das categorias" className="flex flex-col gap-4">
          {categories.map((category, index) => {
            // Mínimo de 4% para quem tem algum valor não sumir; zero fica zero.
            const value = measure(category)
            const width = value === 0 || leader === 0 ? 0 : Math.max(4, (value / leader) * 100)
            return (
              <li key={category.categoryId} className="flex items-start gap-3">
                <span className="w-7 shrink-0 pt-0.5 text-right text-sm font-semibold text-muted tabular-nums">
                  {index + 1}º
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="flex min-w-0 items-center gap-2 font-semibold text-fg">
                      <span
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <span className="truncate">{category.name}</span>
                    </span>
                    <span className="text-sm text-muted tabular-nums">
                      {tasksText(category.tasksCompleted)} ·{' '}
                      {category.focusSeconds === 0
                        ? 'sem foco'
                        : `${formatDuration(category.focusSeconds)} de foco`}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2 overflow-hidden rounded-full bg-surface-muted"
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${width}%`, backgroundColor: category.color }}
                    />
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
