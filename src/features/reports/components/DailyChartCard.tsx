import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'

import { Card } from '@/components/ui/Card'
import { formatDuration } from '@/lib/format'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

import type { ChartPoint } from '../chartData'

/**
 * As cores do gráfico são as variáveis do tema (as mesmas das classes do Tailwind): no tema escuro o
 * índigo clareia sozinho, sem o componente saber qual tema está ativo. Eixos e grade ficam discretos
 * (cor de borda e de texto secundário) para o dado ser o que chama a atenção.
 */
const COLORS = {
  focus: 'var(--app-primary)',
  tasks: 'var(--color-kpi-green)',
  grid: 'var(--app-line)',
  axis: 'var(--app-muted)',
  cursor: 'var(--app-surface-muted)',
}

const CHART_HEIGHT = 240

export type DailyChartKind = 'focus' | 'tasks'

/** O que muda entre os dois gráficos: título, rótulo do valor e como formatar. */
const KIND: Record<
  DailyChartKind,
  { valueLabel: string; format: (point: ChartPoint) => string; axis: (value: number) => string }
> = {
  focus: {
    valueLabel: 'Foco',
    format: (point) => (point.focusSeconds === 0 ? '0min' : formatDuration(point.focusSeconds)),
    // O eixo está em minutos: 90 → "1h 30min"; 0 fica só "0".
    axis: (minutes) => (minutes === 0 ? '0' : formatDuration(minutes * 60)),
  },
  tasks: {
    valueLabel: 'Tarefas concluídas',
    format: (point) => String(point.tasksCompleted),
    axis: (count) => String(count),
  },
}

interface DailyChartCardProps {
  kind: DailyChartKind
  title: string
  points: ChartPoint[]
  /** "Dia" (semana e mês) ou "Mês" (ano): cabeçalho da 1ª coluna da tabela. */
  pointLabel: string
}

/**
 * Gráfico de um período em cartão, com título centralizado (estilo do template). Foco em área com linha
 * suave (evolução ao longo do tempo); tarefas em barras (contagem por dia). São dois gráficos e não um com
 * dois eixos: minutos e quantidade de tarefas têm escalas diferentes, e dois eixos no mesmo desenho
 * enganam a leitura.
 *
 * Acessibilidade: a dica (tooltip) aparece com o mouse e também pelo teclado (o Recharts deixa o gráfico
 * focável e navegável com as setas). Para quem usa leitor de tela, ou prefere números, os mesmos dados
 * ficam numa tabela logo abaixo ("Ver os dados em tabela").
 */
export function DailyChartCard({ kind, title, points, pointLabel }: DailyChartCardProps) {
  const titleId = useId()
  const reducedMotion = usePrefersReducedMotion()
  const config = KIND[kind]
  const gradientId = `${useId().replace(/:/g, '')}-fill`

  const axisProps = {
    tickLine: false,
    tick: { fill: COLORS.axis, fontSize: 12 },
  } as const
  // Com muitos pontos (mês no celular), o Recharts pula rótulos para não sobrepor; o 1º e o último ficam.
  const xAxis = (
    <XAxis
      dataKey="label"
      {...axisProps}
      axisLine={{ stroke: COLORS.grid }}
      interval="preserveStartEnd"
      minTickGap={6}
    />
  )
  const yAxis = (
    <YAxis
      {...axisProps}
      axisLine={false}
      allowDecimals={false}
      width={kind === 'focus' ? 64 : 32}
      tickFormatter={config.axis}
    />
  )
  const grid = <CartesianGrid vertical={false} stroke={COLORS.grid} strokeDasharray="3 3" />
  const tooltip = (
    <Tooltip
      cursor={kind === 'tasks' ? { fill: COLORS.cursor } : { stroke: COLORS.grid }}
      content={(props) => <ChartTooltip {...props} kind={kind} />}
    />
  )

  return (
    <Card aria-labelledby={titleId} role="region" className="flex flex-col gap-3 sm:p-5">
      <h3 id={titleId} className="text-center text-base font-semibold text-fg">
        {title}
      </h3>
      <div style={{ height: CHART_HEIGHT }}>
        {/* initialDimension: o gráfico já nasce com um tamanho antes de medir o cartão (evita o aviso
            de "largura 0" no primeiro desenho e permite desenhá-lo nos testes). */}
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 320, height: CHART_HEIGHT }}
        >
          {kind === 'focus' ? (
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.focus} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={COLORS.focus} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              {grid}
              {xAxis}
              {yAxis}
              {tooltip}
              <Area
                type="monotone"
                dataKey="focusMinutes"
                name={config.valueLabel}
                stroke={COLORS.focus}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--app-surface)' }}
                isAnimationActive={!reducedMotion}
              />
            </AreaChart>
          ) : (
            <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              {grid}
              {xAxis}
              {yAxis}
              {tooltip}
              <Bar
                dataKey="tasksCompleted"
                name={config.valueLabel}
                fill={COLORS.tasks}
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                isAnimationActive={!reducedMotion}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption={title}
        pointLabel={pointLabel}
        valueLabel={config.valueLabel}
        rows={points.map((point) => ({
          key: point.key,
          label: point.fullLabel,
          value: config.format(point),
        }))}
      />
    </Card>
  )
}

type ChartTooltipProps = Pick<TooltipContentProps, 'active' | 'payload'> & {
  kind: DailyChartKind
}

/** Dica do gráfico, com as cores do tema (a padrão do Recharts é sempre branca). */
function ChartTooltip({ active, payload, kind }: ChartTooltipProps) {
  // O Recharts entrega o item de dados original em payload[0].payload (tipado como "qualquer coisa").
  const point = payload?.[0]?.payload as ChartPoint | undefined
  if (!active || !point) return null
  const config = KIND[kind]
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md">
      <p className="font-semibold text-fg first-letter:uppercase">{point.fullLabel}</p>
      <p className="text-muted tabular-nums">
        {config.valueLabel}: <span className="font-semibold text-fg">{config.format(point)}</span>
      </p>
    </div>
  )
}

interface ChartDataTableProps {
  caption: string
  pointLabel: string
  valueLabel: string
  rows: { key: string; label: string; value: string }[]
}

/**
 * Os dados do gráfico em tabela, recolhida por padrão (<details>: abre e fecha sem JavaScript, e o
 * teclado já sabe usar). É a alternativa em texto que todo gráfico precisa para ser acessível.
 */
function ChartDataTable({ caption, pointLabel, valueLabel, rows }: ChartDataTableProps) {
  return (
    <details className="group text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 font-semibold text-primary-solid hover:bg-primary-soft">
        Ver os dados em tabela
      </summary>
      <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-line">
        <table className="w-full text-left">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-surface-muted text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">
                {pointLabel}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                {valueLabel}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                <th scope="row" className="px-3 py-2 font-normal text-fg first-letter:uppercase">
                  {row.label}
                </th>
                <td className="px-3 py-2 text-right text-fg tabular-nums">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
