/* Chart blocks (plan D, 9 Dec 2026; colour series added in the fifth session after client feedback: "multiple colour codings,
   stacks, bars, a pie chart"). docs/agent-card-spec.md §2. Follows the dataviz method:
   - Colour by job. Series (identity) take the categorical slots --viz-1..5 in fixed order, never cycled, never by rank:
     blue, orange, aqua, yellow, magenta (validated with dataviz validate_palette.js on our card surfaces, light and dark; violet
     left out on purpose, client rule). A 6th series folds into "Other" (neutral grey).
   - One axis, thin marks: 2px lines, >=8px markers, 4px rounded bar ends, a 2px surface gap between stacked segments.
   - Identity never by colour alone: a legend for 2+ series, direct labels (last value per line, value per slice), a hover tip on
     every mark, and a screen-reader table. Text stays in text inks.

     trend  { type:'trend', label, unit?, points:[{ x, y }] | series:[{ key, label }] + points:[{ x, [key]: n }], source? }
     bars   { type:'bars', label, unit?, items:[{ label, value }] | series:[…] + items:[{ label, [key]: n }], source? }  (stacked)
     donut  { type:'donut', label, unit?, items:[{ label, value }], total?, source? }   (parts of a whole, 5 slices at most)
     funnel { type:'funnel', label, items:[{ label, value }], source? }               (each step: count and share kept)
     table  { type:'table', label?, columns:[label], rows:[[cell]], more?, source? }  (5 rows at most) */
import { useState } from 'react'

const fmt = (n, unit) => {
  if (typeof n !== 'number') return n
  const v = Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k` : `${n}`
  return unit === '$' ? `$${v}` : unit === '%' ? `${v}%` : unit ? `${v} ${unit}` : v
}
const color = i => i < 5 ? `var(--viz-${i + 1})` : 'var(--viz-other)'
const Source = ({ text }) => text ? <p data-chart-source="">{text}</p> : null
const SrTable = ({ caption, head, rows }) => <table data-chart-sr="">
  <caption>{caption}</caption><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
</table>
const Legend = ({ series, values, unit, active, onHover }) => <ul data-chart-legend="">{series.map((s, i) =>
  <li key={s.key} data-dim={active != null && active !== i ? '' : undefined} onPointerEnter={() => onHover?.(i)} onPointerLeave={() => onHover?.(null)}>
    <i style={{ background: color(i) }} />{s.label}{values && <b>{fmt(values[i], unit)}</b>}
  </li>)}</ul>

export function TrendBlock({ b }) {
  const series = b.series || [{ key: 'y', label: b.label }]
  const pts = b.points || []
  const multi = series.length > 1
  const [hover, setHover] = useState(null)
  // The lines stretch to the card (non-scaling 2px stroke); labels, dots and the tip are HTML so text stays at text size.
  const W = 100, H = 100
  const ys = pts.flatMap(p => series.map(s => p[s.key])).filter(v => typeof v === 'number')
  const lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1
  const min = lo - span * 0.15, max = hi + span * 0.15
  const x = i => pts.length < 2 ? 0 : i * W / (pts.length - 1)
  const y = v => H * (1 - (v - min) / (max - min))
  const last = pts.length - 1, at = hover ?? last
  const move = e => {
    const r = e.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(last, Math.round((e.clientX - r.left) / r.width * last))))
  }
  const lastOf = s => pts[last]?.[s.key]
  return <figure data-block="trend" data-multi={multi ? '' : undefined}>
    <figcaption data-chart-label="">{b.label}{!multi && <b data-chart-value="">{fmt(lastOf(series[0]), b.unit)}</b>}</figcaption>
    {multi && <Legend series={series} values={series.map(lastOf)} unit={b.unit} />}
    <div data-chart-plot="" onPointerMove={move} onPointerLeave={() => setHover(null)} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        {[0.25, 0.5, 0.75].map(g => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} data-chart-grid="" />)}
        <line x1="0" x2={W} y1={H} y2={H} data-chart-axis="" />
        {hover !== null && <line x1={x(at)} x2={x(at)} y1="0" y2={H} data-chart-cross="" />}
        {series.map((s, i) => <path key={s.key} d={pts.map((p, j) => `${j ? 'L' : 'M'}${x(j).toFixed(2)},${y(p[s.key]).toFixed(2)}`).join(' ')}
          data-chart-line="" style={{ stroke: multi ? color(i) : undefined }} />)}
      </svg>
      {series.map((s, i) => <i key={s.key} data-chart-dot="" style={{ left: `${x(at)}%`, top: `${y(pts[at]?.[s.key] ?? 0)}%`, background: multi ? color(i) : undefined }} />)}
      {hover !== null && <span data-chart-tip="" style={{ left: `${Math.min(84, Math.max(16, x(at)))}%` }}>{pts[at].x}
        {series.map((s, i) => <b key={s.key}>{multi && <i style={{ background: color(i) }} />}{multi ? `${s.label} ` : ''}{fmt(pts[at][s.key], b.unit)}</b>)}</span>}
    </div>
    <div data-chart-ticks="" aria-hidden="true"><span>{pts[0]?.x}</span><span>{pts[last]?.x}</span></div>
    <SrTable caption={b.label} head={['Period', ...series.map(s => s.label)]} rows={pts.map(p => [p.x, ...series.map(s => fmt(p[s.key], b.unit))])} />
    <Source text={b.source} />
  </figure>
}

function BarList({ b, rows, kind }) {
  const series = b.series
  const total = r => series ? series.reduce((t, s) => t + (r[s.key] || 0), 0) : r.value
  const max = Math.max(...rows.map(total), 1)
  const [active, setActive] = useState(null)
  return <figure data-block={kind} data-stacked={series ? '' : undefined}>
    <figcaption data-chart-label="">{b.label}</figcaption>
    {series && <Legend series={series} active={active} onHover={setActive} />}
    <ul data-chart-bars="" aria-hidden="true">{rows.map((r, i) => <li key={r.label}
      title={series ? `${r.label}: ${series.map(s => `${s.label} ${fmt(r[s.key] || 0, b.unit)}`).join(', ')}` : `${r.label}: ${fmt(r.value, b.unit)}${r.kept ? `, ${r.kept}` : ''}`}>
      <span data-chart-bar-label="">{r.label}</span>
      <span data-chart-bar-track="">
        {series ? <span data-chart-stack="" style={{ inlineSize: `${Math.max(2, total(r) / max * 100)}%` }}>
          {series.map((s, j) => r[s.key] ? <i key={s.key} data-dim={active != null && active !== j ? '' : undefined}
            style={{ flexGrow: r[s.key], background: color(j) }} /> : null)}
        </span> : <i style={{ inlineSize: `${Math.max(2, r.value / max * 100)}%`, background: kind === 'funnel' ? undefined : color(0) }} />}
      </span>
      <span data-chart-bar-value="">{fmt(total(r), b.unit)}{r.kept && i > 0 && <small>{r.kept}</small>}</span>
    </li>)}</ul>
    <SrTable caption={b.label} head={kind === 'funnel' ? ['Step', 'Count', 'Kept from step before'] : ['Item', ...(series ? series.map(s => s.label) : []), 'Total']}
      rows={rows.map((r, i) => kind === 'funnel' ? [r.label, fmt(r.value, b.unit), i ? r.kept : 'all']
        : [r.label, ...(series ? series.map(s => fmt(r[s.key] || 0, b.unit)) : []), fmt(total(r), b.unit)])} />
    <Source text={b.source} />
  </figure>
}

export const BarsBlock = ({ b }) => <BarList b={b} kind="bars" rows={[...(b.items || [])].sort((p, q) =>
  b.series ? b.series.reduce((t, s) => t + (q[s.key] || 0) - (p[s.key] || 0), 0) : q.value - p.value)} />

// Funnel keeps stage order (never sorted) and says how much of the step before each step kept.
export const FunnelBlock = ({ b }) => <BarList b={b} kind="funnel" rows={(b.items || []).map((r, i, all) => ({ ...r,
  kept: i ? `${Math.round(r.value / Math.max(1, all[i - 1].value) * 100)}% kept` : null }))} />

/* Donut: parts of one whole. Largest first, 5 slices at most (the rest fold into Other), a 2px surface gap between slices, the
   total in the middle, and every slice named with its value and share in the legend beside it. */
export function DonutBlock({ b }) {
  const sorted = [...(b.items || [])].sort((p, q) => q.value - p.value)
  const items = sorted.length > 5 ? [...sorted.slice(0, 4), { label: 'Other', value: sorted.slice(4).reduce((t, x) => t + x.value, 0), other: true }] : sorted
  const sum = items.reduce((t, x) => t + x.value, 0) || 1
  const [active, setActive] = useState(null)
  const R = 40, C = 2 * Math.PI * R, gap = items.length > 1 ? 1.2 : 0
  let start = 0
  const arcs = items.map((it, i) => {
    const len = it.value / sum * C, arc = { it, i, dash: `${Math.max(0, len - gap)} ${C}`, offset: -start }
    start += len
    return arc
  })
  const shown = active != null ? items[active] : null
  return <figure data-block="donut">
    <figcaption data-chart-label="">{b.label}</figcaption>
    <div data-chart-donut="">
      <div data-chart-donut-ring="" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={R} data-chart-donut-track="" />
          {arcs.map(a => <circle key={a.it.label} cx="50" cy="50" r={R} transform="rotate(-90 50 50)"
            data-chart-donut-slice="" data-dim={active != null && active !== a.i ? '' : undefined}
            style={{ stroke: a.it.other ? 'var(--viz-other)' : color(a.i), strokeDasharray: a.dash, strokeDashoffset: a.offset }}
            onPointerEnter={() => setActive(a.i)} onPointerLeave={() => setActive(null)} />)}
        </svg>
        <span data-chart-donut-center=""><b>{fmt(shown ? shown.value : (b.total ?? sum), b.unit)}</b><small>{shown ? shown.label : 'Total'}</small></span>
      </div>
      <ul data-chart-legend="" data-chart-legend-list="">{items.map((it, i) => <li key={it.label} data-dim={active != null && active !== i ? '' : undefined}
        onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
        <i style={{ background: it.other ? 'var(--viz-other)' : color(i) }} />{it.label}<b>{fmt(it.value, b.unit)}</b><small>{Math.round(it.value / sum * 100)}%</small>
      </li>)}</ul>
    </div>
    <SrTable caption={b.label} head={['Part', 'Value', 'Share']} rows={items.map(it => [it.label, fmt(it.value, b.unit), `${Math.round(it.value / sum * 100)}%`])} />
    <Source text={b.source} />
  </figure>
}

export function TableBlock({ b }) {
  const rows = (b.rows || []).slice(0, 5)
  return <figure data-block="table">
    {b.label && <figcaption data-chart-label="">{b.label}</figcaption>}
    <div data-chart-table="" role="region" aria-label={b.label || 'Table'} tabIndex={0}>
      <table><thead><tr>{b.columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-num={typeof c === 'number' || /^[$\d]/.test(String(c)) ? '' : undefined}>{c}</td>)}</tr>)}</tbody></table>
    </div>
    {(b.more || b.source) && <p data-chart-source="">{[b.more && `${b.more} more not shown`, b.source].filter(Boolean).join(' · ')}</p>}
  </figure>
}
