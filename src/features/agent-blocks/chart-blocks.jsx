/* Chart blocks (plan D, 9 Dec 2026; docs/agent-card-spec.md). One measure each, neutral ink, no gradients, tabular numbers, a
   source line under every chart, hover detail on every mark, and a table for screen readers. Marks follow the dataviz rules:
   2px lines, >=8px markers, 4px rounded bar ends, a 2px gap between bars, selective direct labels (the last point, bar ends).

     trend  { type:'trend', label, unit?, points:[{ x, y }], source? }
     bars   { type:'bars', label, unit?, items:[{ label, value }], source? }          (sorted largest first)
     funnel { type:'funnel', label, items:[{ label, value }], source? }              (each step: count and share kept)
     table  { type:'table', label?, columns:[label], rows:[[cell]], more?, source? } (5 rows at most) */
import { useState } from 'react'

const fmt = (n, unit) => {
  if (typeof n !== 'number') return n
  const v = Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k` : `${n}`
  return unit === '$' ? `$${v}` : unit ? `${v} ${unit}` : v
}
const Source = ({ text }) => text ? <p data-chart-source="">{text}</p> : null
const SrTable = ({ caption, head, rows }) => <table data-chart-sr="">
  <caption>{caption}</caption><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
</table>

export function TrendBlock({ b }) {
  const pts = b.points || []
  const [hover, setHover] = useState(null)
  // The line stretches to the card (non-scaling 2px stroke); labels, the dot and the tip are HTML so text stays at text size.
  const W = 100, H = 100
  const ys = pts.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1
  const min = lo - span * 0.15, max = hi + span * 0.15
  const x = i => pts.length < 2 ? 0 : i * W / (pts.length - 1)
  const y = v => H * (1 - (v - min) / (max - min))
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)},${y(p.y).toFixed(2)}`).join(' ')
  const last = pts.length - 1, at = hover ?? last
  const move = e => {
    const r = e.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(last, Math.round((e.clientX - r.left) / r.width * last))))
  }
  return <figure data-block="trend">
    <figcaption data-chart-label="">{b.label}<b data-chart-value="">{fmt(pts[last]?.y, b.unit)}</b></figcaption>
    <div data-chart-plot="" onPointerMove={move} onPointerLeave={() => setHover(null)} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <line x1="0" x2={W} y1={H} y2={H} data-chart-axis="" />
        {hover !== null && <line x1={x(at)} x2={x(at)} y1="0" y2={H} data-chart-cross="" />}
        <path d={path} data-chart-line="" />
      </svg>
      <i data-chart-dot="" style={{ left: `${x(at)}%`, top: `${y(pts[at]?.y ?? 0)}%` }} />
      {hover !== null && <span data-chart-tip="" style={{ left: `${Math.min(88, Math.max(12, x(at)))}%` }}>{pts[at].x}<b>{fmt(pts[at].y, b.unit)}</b></span>}
    </div>
    <div data-chart-ticks="" aria-hidden="true"><span>{pts[0]?.x}</span><span>{pts[last]?.x}</span></div>
    <SrTable caption={b.label} head={['Period', 'Value']} rows={pts.map(p => [p.x, fmt(p.y, b.unit)])} />
    <Source text={b.source} />
  </figure>
}

function BarList({ b, rows, kind }) {
  const max = Math.max(...rows.map(r => r.value), 1)
  return <figure data-block={kind}>
    <figcaption data-chart-label="">{b.label}</figcaption>
    <ul data-chart-bars="" aria-hidden="true">{rows.map((r, i) => <li key={r.label} title={`${r.label}: ${fmt(r.value, b.unit)}${r.kept ? `, ${r.kept}` : ''}`}>
      <span data-chart-bar-label="">{r.label}</span>
      <span data-chart-bar-track=""><i style={{ inlineSize: `${Math.max(2, r.value / max * 100)}%` }} /></span>
      <span data-chart-bar-value="">{fmt(r.value, b.unit)}{r.kept && i > 0 && <small>{r.kept}</small>}</span>
    </li>)}</ul>
    <SrTable caption={b.label} head={kind === 'funnel' ? ['Step', 'Count', 'Kept from step before'] : ['Item', 'Value']}
      rows={rows.map((r, i) => kind === 'funnel' ? [r.label, fmt(r.value, b.unit), i ? r.kept : 'all'] : [r.label, fmt(r.value, b.unit)])} />
    <Source text={b.source} />
  </figure>
}

export const BarsBlock = ({ b }) => <BarList b={b} kind="bars" rows={[...(b.items || [])].sort((p, q) => q.value - p.value)} />

// Funnel keeps stage order (never sorted) and says how much of the step before each step kept.
export const FunnelBlock = ({ b }) => <BarList b={b} kind="funnel" rows={(b.items || []).map((r, i, all) => ({ ...r,
  kept: i ? `${Math.round(r.value / Math.max(1, all[i - 1].value) * 100)}% kept` : null }))} />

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
