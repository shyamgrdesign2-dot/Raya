import { useId, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Area, Cell, ComposedChart, Line, Pie, PieChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Icon } from '@/components/icons'
import type { IconName } from '@/components/icons'
import { ChartContainer, ChartTooltip } from '@/components/ui/chart'
import { CardShell } from './card-shell'

export type MetricSeries = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'neutral'
export type MetricFormatter = (value: number) => string

export interface SparklinePoint {
  label: string
  value: number | null
}

export interface SparklineProps {
  label: string
  data: readonly (SparklinePoint | number | null)[]
  series?: MetricSeries
  width?: number
  height?: number
  area?: boolean
  loading?: boolean
  format?: MetricFormatter
}

const formatNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format
const colorFor = (series: MetricSeries) => series === 'neutral' ? 'var(--foreground-subtle)' : `var(--chart-${series})`

function sparkData(data: SparklineProps['data']) {
  const points = data.map((point, index) => {
    const value = typeof point === 'object' && point !== null ? point.value : point
    const label = typeof point === 'object' && point !== null ? point.label : `Point ${index + 1}`
    return { index, label, value: typeof value === 'number' && Number.isFinite(value) ? value : null, bridge: null as number | null }
  })
  let previous: (typeof points)[number] | undefined
  for (const point of points) {
    if (point.value === null) continue
    if (previous && previous.value !== null && point.index > previous.index + 1) {
      for (let index = previous.index; index <= point.index; index++) {
        const ratio = (index - previous.index) / (point.index - previous.index)
        points[index].bridge = previous.value + (point.value - previous.value) * ratio
      }
    }
    previous = point
  }
  return points
}

export function Sparkline({ label, data, series = 1, width = 120, height = 32, area = true, loading = false, format = formatNumber }: SparklineProps) {
  const [active, setActive] = useState<number>()
  const detailId = useId()
  const points = sparkData(data)
  const available = points.filter(point => point.value !== null)
  const first = available[0]
  const last = available.at(-1)
  const selected = active === undefined ? undefined : points[active]
  const empty = !last
  const flat = available.every(point => point.value === first?.value)
  const state = loading ? 'loading' : empty ? 'empty' : 'ready'
  const summary = loading ? `${label}. Loading data.` : empty ? `${label}. No data yet.` : [
    label,
    `First value ${format(first.value!)}`,
    `Latest value ${format(last.value!)}`,
    ...(available.length < points.length ? ['Some points are missing'] : []),
  ].join('. ') + '.'
  const config = { value: { color: colorFor(series) }, bridge: { color: 'var(--foreground-subtle)' } }
  const margin = { top: 4, bottom: 4, left: 4, right: 4 }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key) || !points.length) return
    event.preventDefault()
    const index = active ?? points.length - 1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1
      : Math.max(0, Math.min(points.length - 1, index + (event.key === 'ArrowLeft' ? -1 : 1)))
    setActive(next)
  }

  return (
    <figure data-metric-spark={state} style={{ inlineSize: width }}>
      <div tabIndex={state === 'ready' ? 0 : undefined} role="img" aria-label={summary}
        aria-describedby={state === 'ready' ? detailId : undefined}
        aria-keyshortcuts={state === 'ready' ? 'ArrowLeft ArrowRight Home End' : undefined}
        onKeyDown={handleKeys} onBlur={() => setActive(undefined)} style={{ blockSize: height }}>
        {state === 'ready' ? (
          <ChartContainer aria-hidden="true" data-metric-chart="" config={config}
            style={{ height, aspectRatio: 'auto' }} initialDimension={{ width, height }}>
            <ComposedChart data={points} margin={margin} accessibilityLayer={false}
              onMouseMove={event => {
                const index = Number(event.activeTooltipIndex)
                if (event.isTooltipActive && Number.isInteger(index)) setActive(index)
              }}
              onMouseLeave={() => setActive(undefined)}>
              <XAxis dataKey="index" hide allowDuplicatedCategory={false} />
              <ChartTooltip cursor={false} content={() => null} isAnimationActive={false} />
              <YAxis hide domain={flat ? [first.value! - 1, first.value! + 1] : ['dataMin', 'dataMax']} />
              {area && !flat && <Area type="linear" dataKey="value" fill="var(--color-value)" fillOpacity={0.12}
                stroke="none" isAnimationActive={false} connectNulls={false} />}
              <Line dataKey="bridge" stroke="var(--color-bridge)" strokeWidth={1} strokeDasharray="2 3"
                dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} />
              <Line dataKey="value" stroke="var(--color-value)" strokeWidth={1}
                dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} />
              {last?.value != null && <ReferenceDot x={last.index} y={last.value} r={2.5}
                fill="var(--color-value)" stroke="var(--card)" strokeWidth={1} />}
              {selected && <ReferenceLine x={selected.index} stroke="var(--border-strong)" strokeWidth={1} />}
              {selected?.value != null && <ReferenceDot x={selected.index} y={selected.value} r={2.5}
                fill="var(--card)" stroke="var(--color-value)" strokeWidth={1} />}
            </ComposedChart>
          </ChartContainer>
        ) : <span data-metric-spark-baseline="" aria-hidden="true" />}
      </div>
      {state === 'ready' ? <>
        <span id={detailId} className="sr-only">Use the arrow keys to inspect points. Home and End move to the first and last points.</span>
        <ul className="sr-only">{points.map(point => <li key={point.index}>{point.label}, {point.value === null ? 'No value' : format(point.value)}</li>)}</ul>
        <output data-metric-spark-point="" aria-live="polite">
          {selected && <><span>{selected.label}</span><strong>{selected.value === null ? 'No value' : format(selected.value)}</strong></>}
        </output>
      </> : <figcaption>{loading ? 'Loading data' : 'No data yet'}</figcaption>}
    </figure>
  )
}

export interface StatCardProps {
  label: string
  value: number | string | null
  format?: MetricFormatter
  icon?: IconName
  delta?: number
  deltaSuffix?: string
  invertDelta?: boolean
  footer?: ReactNode
  spark?: SparklineProps['data']
  series?: MetricSeries
}

export function StatCard({ label, value, format = formatNumber, icon, delta, deltaSuffix = '%', invertDelta = false, footer, spark, series }: StatCardProps) {
  const signed = delta !== undefined && Number.isFinite(delta) ? Math.sign(delta) : 0
  const tone = signed === 0 ? 'neutral' : (signed > 0) !== invertDelta ? 'better' : 'worse'
  const current = typeof value === 'number' ? (Number.isFinite(value) ? format(value) : 'Unavailable') : value ?? 'Unavailable'

  return (
    <CardShell title={label} icon={icon} footerMeta={footer}>
      <div data-metric-stat="">
        <div data-metric-value="">
          <span>{current}</span>
          {delta !== undefined && Number.isFinite(delta) && (
            <span data-metric-delta={tone}>
              <Icon name={signed > 0 ? 'up' : signed < 0 ? 'down' : 'minus'} size="xs" variant="bold" />
              <span className="sr-only">{signed > 0 ? 'Up ' : signed < 0 ? 'Down ' : 'Unchanged '}</span>
              <span>{formatNumber(Math.abs(delta))}{deltaSuffix}</span>
            </span>
          )}
        </div>
        {spark && <Sparkline label={`${label} trend`} data={spark} series={series} format={format} />}
      </div>
    </CardShell>
  )
}

export interface GaugeProps {
  label: string
  value: number | null
  min?: number
  max?: number
  format?: MetricFormatter
  series?: MetricSeries
  detail?: ReactNode
}

export function Gauge({ label, value, min = 0, max = 100, format = formatNumber, series = 1, detail }: GaugeProps) {
  const current = value !== null && Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && max > min
    ? Math.max(min, Math.min(max, value)) : null
  const ratio = current === null ? 0 : (current - min) / (max - min)
  const data = [{ value: ratio }, { value: 1 - ratio }]
  const config = { value: { color: colorFor(series) }, remainder: { color: 'var(--muted)' } }

  return (
    <figure data-metric-gauge={current === null ? 'empty' : 'ready'}>
      <figcaption>{label}</figcaption>
      <div data-metric-gauge-viewport=""
        role={current === null ? undefined : 'meter'} aria-label={current === null ? undefined : label}
        aria-valuemin={current === null ? undefined : min} aria-valuemax={current === null ? undefined : max}
        aria-valuenow={current ?? undefined} aria-valuetext={current === null ? undefined : format(current)}>
        <ChartContainer aria-hidden="true" data-metric-chart="" config={config}
          style={{ height: '100%', aspectRatio: 'auto' }} initialDimension={{ width: 184, height: 110 }}>
          <PieChart accessibilityLayer={false}>
            <Pie data={data} dataKey="value" cx="50%" cy="87%" innerRadius="123%" outerRadius="144%"
              startAngle={180} endAngle={0} stroke="none" isAnimationActive={false}>
              <Cell fill="var(--color-value)" />
              <Cell fill="var(--color-remainder)" />
            </Pie>
          </PieChart>
        </ChartContainer>
        <span data-metric-gauge-value="">{current === null ? 'No data yet' : format(current)}</span>
      </div>
      {detail && <p>{detail}</p>}
    </figure>
  )
}
