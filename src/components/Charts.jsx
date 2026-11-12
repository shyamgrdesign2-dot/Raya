import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { Select } from './ui'
import { fmtMoneyShort } from '../locale'
import '../styles/chart.css'

/* Charts and dashboards (design system, 10 Nov 2026). Recharts draws; this file decides how a Raya chart looks and behaves, so every
   chart in the app is the same. 5 kinds, picked by the job the data does:
     bars     ranked horizontal bars on 1 baseline (compare amounts; a funnel). kind 'stack' stacks 2 series on the same bar.
     cols     upright columns (a few ordered groups: stages, bands).
     scatter  1 dot per thing on 2 measures (which deals are big and stuck).
     heat     a grid of 2 categories, darker for more (where the deals sit).
     rows     the words that no mark can carry (a risk and why, a promise), as a small table.
   Marks: bars 20px thick, 4px rounded at the data end; dots 10px with a 2px ring in the surface colour; a hairline grid; the value
   at the end of a single-series bar; a legend whenever colour carries a category; a readout on hover and on keyboard focus.
   Colour is Raya's own tokens, with none made for charts (Mothi, 10 Nov 2026: "use raya color tokens for charts", "no custom ones"):
   3 series colours in a fixed order, from 3 of Raya's scales: --primary-solid (green), --info-solid (blue), --warning-solid (amber).
   --border-strong (grey) is the quiet tone: a 4th category, the "lost" half, the rows not picked out. --border-default is the grid.
   Red is left out on purpose: next to amber or green it fails the colour-blind check (deutan difference 3.1 and 5.2; 8 is the target).
   The heat grid is 1 hue, light to dark, from the primary tokens. Colour follows the thing, not its rank. Text wears text tokens.
   Dashboard: 1 row of filters above everything they scope, then stat tiles, then chart cards.
     spec    { tiles: [{ label, value, note }], charts: [Chart] }
     Chart   { id, title, sub?, kind?, fmt, rows, series: [{ key, label, tone }], mark?, legend?: [{ name, tone }], wide? }
             bars, cols: rows [{ name, v, v2?, tone?, tip? }]. mark: 1 row to pick out; the others go quiet.
             scatter: rows [{ name, x, y, tone?, tip? }], x: { label, fmt }, y: { label, fmt }.
             heat: cols [name], rows [{ name, cells: [number] }]. rows kind: head [text], rows [[text]], nums [index].
     filters [{ id, label, options }], value { [id]: option }, onFilter(id, option)
   Mothi, 10 Nov 2026: no Charts or Table switch ("can we remove this too"); every artifact is a dashboard ("extremely high data viz"). */
const TONE = { 0: 'var(--border-strong)', 1: 'var(--primary-solid)', 2: 'var(--info-solid)', 3: 'var(--warning-solid)' }
const FMT = { money: fmtMoneyShort, n: v => String(v), pct: v => v + '%', days: v => v + (v === 1 ? ' day' : ' days') }

// The readout: the value leads, the series name follows, then the row's own note.
function Tip({ active, payload, label, fmt, tones = {}, chart }) {
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  if (chart?.kind === 'scatter') return (
    <div className="chart-tip"><span className="chart-tip-label">{r.name}</span>
      <span className="chart-tip-row"><b>{(FMT[chart.y.fmt] || FMT.n)(r.y)}</b>{chart.y.label}</span><span className="chart-tip-row"><b>{(FMT[chart.x.fmt] || FMT.n)(r.x)}</b>{chart.x.label}</span>
      {r.tip && <span className="chart-tip-note">{r.tip}</span>}</div>)
  return (
    <div className="chart-tip">
      <span className="chart-tip-label">{label}</span>
      {payload.map(x => <span key={x.dataKey} className="chart-tip-row"><i className={'chart-key tone-' + (x.payload.tone ?? tones[x.dataKey] ?? 1)} aria-hidden="true" /><b>{fmt(x.value)}</b>{x.name}</span>)}
      {r.tip && <span className="chart-tip-note">{r.tip}</span>}
    </div>
  )
}
const cells = (chart, single) => chart.mark ? chart.rows.map(r => <Cell key={r.name} fill={TONE[r.name === chart.mark ? 1 : 0]} />) : single && chart.rows.some(r => r.tone != null) ? chart.rows.map(r => <Cell key={r.name} fill={TONE[r.tone ?? 1]} />) : null

function Plot({ chart }) {
  const fmt = FMT[chart.fmt] || FMT.n, single = (chart.series || []).length === 1, rows = chart.rows || []
  const tones = Object.fromEntries((chart.series || []).map(x => [x.key, x.tone]))
  if (chart.kind === 'rows') return (
    <div className="chart-table-wrap" tabIndex={0} role="region" aria-label={chart.title}><table className="chart-table"><thead><tr>{chart.head.map((h, i) => <th key={h} scope="col" className={chart.nums?.includes(i) ? 'num' : undefined}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, i) => <td key={i} className={chart.nums?.includes(i) ? 'num' : undefined}>{c}</td>)}</tr>)}</tbody></table></div>)
  if (chart.kind === 'heat') {
    const max = Math.max(1, ...rows.flatMap(r => r.cells)), step = v => v ? Math.min(4, Math.max(1, Math.ceil(v / max * 4))) : 0
    return (
      <div className="chart-table-wrap" tabIndex={0} role="region" aria-label={chart.title}><table className="chart-heat"><thead><tr><td />{chart.cols.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.name}><th scope="row">{r.name}</th>{r.cells.map((v, i) => <td key={i} className={'heat-' + step(v)} title={`${r.name}, ${chart.cols[i]}: ${fmt(v)}`}>{v ? fmt(v) : ''}</td>)}</tr>)}</tbody></table>
        <p className="chart-heat-key"><span>Less</span>{[1, 2, 3, 4].map(n => <i key={n} className={'heat-' + n} aria-hidden="true" />)}<span>More</span></p></div>)
  }
  if (chart.kind === 'scatter') {
    const groups = (chart.legend || [{ name: '', tone: 1 }]).map(g => ({ ...g, pts: rows.filter(r => (r.tone ?? 1) === g.tone) })).filter(g => g.pts.length)
    return (
      <ResponsiveContainer width="100%" height={260}>
        <ScatterChart margin={{ top: 8, right: 16, bottom: 24, left: 8 }} accessibilityLayer>
          <CartesianGrid stroke="var(--border-default)" />
          <XAxis type="number" dataKey="x" name={chart.x.label} tickLine={false} axisLine={false} tick={{ className: 'chart-tick' }} tickFormatter={FMT[chart.x.fmt] || FMT.n} label={{ value: chart.x.label, position: 'insideBottom', offset: -12, className: 'chart-axis' }} />
          <YAxis type="number" dataKey="y" name={chart.y.label} width={56} tickLine={false} axisLine={false} tick={{ className: 'chart-tick' }} tickFormatter={FMT[chart.y.fmt] || FMT.n} />
          <ZAxis range={[80, 80]} />
          <Tooltip cursor={false} isAnimationActive={false} content={<Tip chart={chart} />} />
          {groups.map(g => <Scatter key={g.tone} name={g.name} data={g.pts} fill={TONE[g.tone]} stroke="var(--bg-surface)" strokeWidth={2} isAnimationActive={false} />)}
        </ScatterChart>
      </ResponsiveContainer>)
  }
  if (chart.kind === 'cols') return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ top: 24, right: 8, bottom: 4, left: 8 }} barCategoryGap={16} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="var(--border-default)" />
        <XAxis type="category" dataKey="name" tickLine={false} axisLine={false} interval={0} height={40} tick={{ className: 'chart-tick', width: 72 }} />
        <YAxis type="number" hide domain={[0, 'dataMax']} />
        <Tooltip cursor={{ fill: 'var(--bg-subtle)' }} isAnimationActive={false} content={<Tip fmt={fmt} tones={tones} />} />
        {chart.series.map(s => <Bar key={s.key} dataKey={s.key} name={s.label} fill={TONE[s.tone]} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>{cells(chart, single)}{single && <LabelList dataKey={s.key} position="top" formatter={fmt} className="chart-value" />}</Bar>)}
      </BarChart>
    </ResponsiveContainer>)
  // The category column is as wide as its longest name needs, up to a limit; long names are wrapped by the chart.
  const nameW = Math.min(220, Math.max(88, ...rows.map(r => String(r.name).length * 7 + 12)))
  return (
    <ResponsiveContainer width="100%" height={rows.length * 36 + 16}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 72, bottom: 4, left: 0 }} barCategoryGap={8} accessibilityLayer>
        <CartesianGrid horizontal={false} stroke="var(--border-default)" />
        <XAxis type="number" hide domain={[0, 'dataMax']} />
        <YAxis type="category" dataKey="name" width={nameW} tickLine={false} axisLine={false} tick={{ className: 'chart-tick' }} />
        <Tooltip cursor={{ fill: 'var(--bg-subtle)' }} isAnimationActive={false} content={<Tip fmt={fmt} tones={tones} />} />
        {chart.series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} stackId={chart.kind === 'stack' ? 'a' : undefined} fill={TONE[s.tone]} stroke="var(--bg-surface)" strokeWidth={chart.kind === 'stack' ? 2 : 0} barSize={20} radius={i === chart.series.length - 1 ? [0, 4, 4, 0] : 0} isAnimationActive={false}>
            {cells(chart, single)}
            {single && <LabelList dataKey={s.key} position="right" formatter={fmt} className="chart-value" />}
          </Bar>))}
      </BarChart>
    </ResponsiveContainer>)
}

function ChartCard({ chart }) {
  const multi = (chart.series || []).length > 1, empty = !(chart.rows || []).length
  const legend = chart.legend || (multi ? chart.series.map(s => ({ name: s.label, tone: s.tone })) : null)
  return (
    <section className={'card chart-card' + (chart.wide ? ' wide' : '')} aria-label={chart.title}>
      <div className="chart-card-head"><h3 className="chart-card-title">{chart.title}</h3>{chart.sub && <p className="chart-card-sub">{chart.sub}</p>}</div>
      {legend && !empty && <div className="chart-legend">{legend.map(x => <span key={x.name} className="chart-legend-item"><i className={'chart-key tone-' + x.tone} aria-hidden="true" />{x.name}</span>)}</div>}
      {empty ? <p className="chart-none">Nothing to show yet.</p> : <div className="chart-plot"><Plot chart={chart} /></div>}
    </section>
  )
}

export function Dashboard({ spec, filters = [], value = {}, onFilter }) {
  return (
    <div className="chart-dash">
      {filters.length > 0 && <div className="row gap8 wrap chart-filters">
        {filters.map(f => <Select key={f.id} className="input select" prefix={f.label} aria-label={f.label} value={value[f.id] || f.options[0]} onChange={e => onFilter(f.id, e.target.value)}>{f.options.map(o => <option key={o}>{o}</option>)}</Select>)}
      </div>}
      <div className="chart-tiles">{spec.tiles.map(t => <div key={t.label} className="chart-tile"><span className="chart-tile-label">{t.label}</span><b className="chart-tile-value">{t.value}</b>{t.note && <span className="chart-tile-note">{t.note}</span>}</div>)}</div>
      <div className="chart-grid">{spec.charts.map(c => <ChartCard key={c.id} chart={c} />)}</div>
    </div>
  )
}
