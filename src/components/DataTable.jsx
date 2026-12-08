import { useEffect, useMemo, useState } from 'react'
import Icon from '../icons'
import { Icon as RayaIcon } from './icons'
import { flags } from '../app/flags'
import { useStore } from '../store'
import { MoreMenu, Select, cssVars } from './ui'
import { LEGACY_KEYS, colsKey, readKey } from '../model'

/* One table for the whole app (Twenty style), first built for Opportunities. Made scalable on 19 Oct 2026, after IBM Carbon's
   data table: the DOM holds 1 page at a time however many rows there are, so 10 or 10,000 rows cost the same to render.
   - Fixed column widths with horizontal scroll, sticky header and first column, sort on any sortable column (sorted once per change).
   - Pagination footer (Carbon): items per page 25, 50, 100 or 250, "1 to 50 of 1,240", previous and next. Saved per table.
   - Row height (Carbon's row size): Compact 36, Default 44, Tall 56, in the ⋯ menu. Saved per table.
   - Batch actions (Carbon): selecting rows turns the bar blue with the count, the bulk actions and Cancel. Select all picks the
     page; then 1 line offers "Select all N" across every page.
   - Fields picker (saved per table), CSV export of the selection or of every matching row (not just the page).
   Fields are saved under model.js colsKey(id). A pick an older build saved under the old key is read once and moved (readKey).

   columns: [{ k, label, icon, w, num, sort(row), cell(row), csv(row), foot(rows) }]  (no sort = not sortable)
   first:   the sticky first column, same shape, label shown in the header
   bulk:    (pickedRows, clear) => buttons, shown in the bar when rows are selected
   picked / onPicked / canPick: optional controlled selection (the prospect review uses it as "keep")
   plain:   a table inside chat or the demo stage. No bar, no select column, no pager: every row shows and the table grows with them.
            Columns follow defaultCols (no saved Fields choice, since there is no Fields picker).
   footText: a footer row on the rows' grid, text in the first cell (in place of the row count when columns have foot values)
   noCount: the bar leaves out "N rows" (9 Nov 2026), for a table under a heading that already counts them (Events' groups) */
const SIZES = [25, 50, 100, 250]
const DENSITY = [['compact', 'Compact'], ['default', 'Default'], ['tall', 'Tall']]
const fmt = n => n.toLocaleString('en-US')
const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }

export default function DataTable({ id, rows, rowKey = r => r.id, first, columns, defaultCols, initialSort, onRow, activeKey, rowClass, bulk, picked: pickedIn, onPicked, canPick = () => true, pickLabel = 'selected', actions, empty = 'Nothing matches these filters.', footRow, exportName, toolbar, plain = false, footText, noCount = false, actionsWidth = 56 }) {
  const { notify } = useStore()
  const store = colsKey(id)
  const [sort, setSort] = useState(initialSort || null)
  const [cols, setCols] = useState(() => { if (!plain) try { const v = JSON.parse(readKey(store, LEGACY_KEYS.cols + id)); if (Array.isArray(v) && v.length) return v } catch {} return defaultCols || columns.map(c => c.k) })
  const [own, setOwn] = useState([])
  const picked = pickedIn ?? own, setPicked = onPicked ?? setOwn
  const [size, setSize] = useState(() => { const v = load(store + ':size', 50); return SIZES.includes(v) ? v : 50 })
  const [density, setDensity] = useState(() => load(store + ':density', 'default'))
  const [page, setPage] = useState(1)
  useEffect(() => { if (!plain) try { localStorage.setItem(store, JSON.stringify(cols)) } catch {} }, [cols])
  useEffect(() => { if (!plain) save(store + ':size', size) }, [size])
  useEffect(() => { if (!plain) save(store + ':density', density) }, [density])
  // New rows (a filter, a search) or a new sort start again on page 1.
  useEffect(() => { setPage(1) }, [rows.length, sort?.k, sort?.dir, size])
  // Columns added at runtime (Accounts > Add column) show up without a trip to Fields.
  const autoKeys = columns.filter(c => c.auto).map(c => c.k).join()
  useEffect(() => { const add = columns.filter(c => c.auto && !cols.includes(c.k)).map(c => c.k); if (add.length) setCols(v => [...v, ...add]) }, [autoKeys])

  const vis = columns.filter(c => cols.includes(c.k))
  const all = [first, ...columns]
  const by = sort && all.find(c => c.k === sort.k && c.sort)
  const list = useMemo(() => by ? [...rows].sort((a, b) => { const x = by.sort(a), y = by.sort(b); return (x > y ? 1 : x < y ? -1 : 0) * sort.dir }) : rows, [rows, by, sort?.dir])
  const pages = plain ? 1 : Math.max(1, Math.ceil(list.length / size)), at = Math.min(page, pages)
  const view = plain ? list : list.slice((at - 1) * size, at * size)
  const pickable = list.filter(canPick), pagePick = view.filter(canPick)
  const pageOn = pagePick.length > 0 && pagePick.every(r => picked.includes(rowKey(r)))
  const everyOn = pickable.length > 0 && pickable.every(r => picked.includes(rowKey(r)))
  const toggle = k => setPicked(picked.includes(k) ? picked.filter(x => x !== k) : [...picked, k])
  const togglePage = () => { const ks = pagePick.map(rowKey); setPicked(pageOn ? picked.filter(k => !ks.includes(k)) : [...new Set([...picked, ...ks])]) }
  // The column template, set once on the table as a variable; every .data-table-row reads it (styles: .data-table-scroll).
  const grid = { '--table-columns': `${plain ? '' : 'calc(var(--ds-table-x, 16px) + 32px) '}${first.w || 280}px ${vis.map(c => c.w + 'px').join(' ')}${actions ? ` ${actionsWidth}px` : ''} minmax(16px, 1fr)` }
  const head = c => c.sort ? (
    <button className={'data-table-header-cell' + (c.num ? ' num' : '') + (sort?.k === c.k ? ' on' : '')} title={c.title} onClick={() => setSort(s => ({ k: c.k, dir: s?.k === c.k ? -s.dir : 1 }))}>
      {c.icon && <Icon name={c.icon} />}<span className="truncate">{c.label}</span><RayaIcon name={sort?.k === c.k ? (sort.dir > 0 ? 'sortUp' : 'sortDown') : 'sort'} size="sm" data-sort-icon={sort?.k === c.k ? 'on' : ''} aria-hidden="true" />
    </button>
  ) : <span className={'data-table-header-cell static' + (c.num ? ' num' : '')} title={c.title}>{c.icon && <Icon name={c.icon} />}<span className="truncate">{c.label}</span></span>
  // aria-sort sits on the columnheader cell, not on its button (WCAG 4.1.2).
  const ariaSort = c => c.sort ? (sort?.k === c.k ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none') : undefined
  const text = (c, r) => String(c.csv ? c.csv(r) : c.sort ? c.sort(r) : '')
  const exportCsv = () => {
    const out = list.filter(r => !picked.length || picked.includes(rowKey(r)))
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    const cs = [first, ...vis]
    const csv = [cs.map(c => q(c.label)).join(','), ...out.map(r => cs.map(c => q(text(c, r))).join(','))].join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = (exportName || id) + '.csv'; a.click(); URL.revokeObjectURL(a.href)
    notify(`Exported ${fmt(out.length)} rows`)
  }
  const sortLabel = by ? by.label.toLowerCase() : null
  const hasFoot = vis.some(c => c.foot)
  const from = list.length ? (at - 1) * size + 1 : 0, to = Math.min(at * size, list.length)
  return (
    <div className={'data-table' + (plain ? ' plain' : '') + (density !== 'default' ? ' density-' + density : '')}>
      {!plain && <div className={'data-table-toolbar row gap8' + (picked.length ? ' batch' : '')}>
        {picked.length ? <>
          <b className="small">{fmt(picked.length)} {pickLabel}</b>
          {bulk?.(list.filter(r => picked.includes(rowKey(r))), () => setPicked([]))}
          <span className="grow" />
          {!pickedIn && <button className="link-button" onClick={() => setPicked([])}>Cancel</button>}
        </> : noCount ? (sortLabel ? <span className="small muted">Sorted by {sortLabel}</span> : null) : <span className="small muted">{fmt(list.length)} {list.length === 1 ? 'row' : 'rows'}{sortLabel ? ' · sorted by ' + sortLabel : ''}</span>}
        {toolbar}
        {!picked.length && <span className="grow" />}
        {/* Export, Row height and Fields sit behind ⋯ (Proposed, 15 Oct 2026): the bar keeps at most 1 visible action. */}
        <MoreMenu size="sm" width={240} label={`${first.label} table: export, row height and fields`} items={[
          { label: picked.length ? `Export ${fmt(picked.length)} selected` : `Export ${fmt(list.length)} rows`, icon: 'file', onClick: exportCsv }, '-',
          { heading: 'Row height' }, ...DENSITY.map(([k, l]) => ({ label: l, check: density === k, onClick: () => setDensity(k) })), '-',
          { heading: 'Fields' },
          ...columns.map(c => ({ label: c.label, check: cols.includes(c.k), onClick: () => setCols(v => v.includes(c.k) ? (v.length > 1 ? v.filter(x => x !== c.k) : v) : columns.filter(x => [...v, c.k].includes(x.k)).map(x => x.k)) })),
          '-', { label: 'Reset fields', icon: 'refresh', onClick: () => setCols(defaultCols || columns.map(c => c.k)) }]} />
      </div>}
      {/* Carbon's select-all across pages: shown once the whole page is picked and more rows match. */}
      {!plain && !pickedIn && pageOn && !everyOn && pages > 1 && <div className="data-table-select-all small" role="status">All {fmt(pagePick.length)} on this page are selected. <button className="link-button" onClick={() => setPicked(pickable.map(rowKey))}>Select all {fmt(pickable.length)}</button></div>}
      {!plain && !pickedIn && everyOn && pages > 1 && <div className="data-table-select-all small" role="status">All {fmt(pickable.length)} are selected. <button className="link-button" onClick={() => setPicked([])}>Clear selection</button></div>}
      <div className="data-table-scroll" ref={cssVars(grid)} role="table" tabIndex={flags.shell ? 0 : undefined} aria-label={first.label} aria-rowcount={list.length + 1}>
        <div className="data-table-row data-table-head" role="row" aria-rowindex={1}>
          {!plain && <span className="data-cell data-table-selection" role="columnheader"><input type="checkbox" aria-label="Select all" checked={pageOn} disabled={!pagePick.length} onChange={togglePage} /></span>}
          <span className="data-cell dname" role="columnheader" aria-sort={ariaSort(first)}>{head(first)}</span>
          {vis.map(c => <span key={c.k} className="data-cell" role="columnheader" aria-sort={ariaSort(c)}>{head(c)}</span>)}{actions && <span className="data-cell" role="columnheader" aria-label="Actions" />}<span aria-hidden="true" />
        </div>
        {view.map((r, i) => { const k = rowKey(r), can = canPick(r), click = !plain && onRow; return (
          <div key={k} role="row" aria-rowindex={from + i + 1} className={'data-table-row' + (activeKey === k ? ' on' : '') + (picked.includes(k) ? ' picked' : '') + (click ? '' : ' static') + (rowClass ? ' ' + rowClass(r) : '')} onClick={click ? () => onRow(r) : undefined}>
            {!plain && <span className="data-cell data-table-selection" role="cell" onClick={e => e.stopPropagation()}>{can && <input type="checkbox" aria-label={'Select ' + text(first, r)} checked={picked.includes(k)} onChange={() => toggle(k)} />}</span>}
            <span className="data-cell dname" role="cell">{first.cell(r)}</span>
            {vis.map(c => <span key={c.k} className={'data-cell' + (c.num ? ' num' : '')} role="cell">{c.cell(r)}</span>)}
            {actions && <span className="data-cell data-table-actions" role="cell" onClick={e => e.stopPropagation()}>{actions(r)}</span>}<span aria-hidden="true" />
          </div>
        ) })}
        {!list.length && <div className="pad16 muted small">{empty}</div>}
        {footRow}
        {(footText != null || (list.length > 0 && hasFoot)) && <div className="data-table-row data-table-foot static" role="row">
          {!plain && <span className="data-cell data-table-selection" role="cell" />}<span className="data-cell dname small muted" role="cell">{footText ?? `${fmt(list.length)} ${list.length === 1 ? 'row' : 'rows'}`}</span>
          {vis.map(c => <span key={c.k} className={'data-cell small muted' + (c.num ? ' num' : '')} role="cell">{c.foot?.(list) || ''}</span>)}{actions && <span className="data-cell" role="cell" />}<span aria-hidden="true" />
        </div>}
      </div>
      {/* Pagination (Carbon): items per page, the range, page n of m, previous and next. Hidden when everything fits on 1 page of 25. */}
      {!plain && list.length > SIZES[0] && <nav className="dpager row gap12 wrap" aria-label={`${first.label} pages`}>
        <label className="row gap6 small muted">Items per page
          <Select className="dpager-size" aria-label="Items per page" align="left up" value={size} onChange={e => setSize(Number(e.target.value))}>{SIZES.map(n => <option key={n} value={n}>{n}</option>)}</Select></label>
        <span className="small">{fmt(from)} to {fmt(to)} of {fmt(list.length)}</span>
        <span className="grow" />
        <span className="small muted">Page {at} of {pages}</span>
        <button className="icon-button" aria-label="Previous page" disabled={at <= 1} onClick={() => setPage(at - 1)}><Icon name="prev" /></button>
        <button className="icon-button" aria-label="Next page" disabled={at >= pages} onClick={() => setPage(at + 1)}><Icon name="right" /></button>
      </nav>}
    </div>
  )
}
