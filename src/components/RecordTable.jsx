import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/react-virtual'
import { OBJECTS, display, fieldOf, getPath, suggestionFor } from '../crm'
import { useStore } from '../store'
import { useIsMobile } from '../hooks/use-mobile'
import { LOGOS } from '../logos.generated'
import Icon from '../icons'
import { Logo, Menu, TableEmpty, cssVars } from './ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip'
import { Icon as RayaIcon } from './icons'
import { PeopleStack } from './patterns/field-extras'
import { Button } from './ui/button'
import { FieldInput, FieldValue } from './CrmField'
import { AiChip, ProvMark } from './RecordViews'
import { recordPath } from './Suggestion'
import { aiAnswer, provenanceOf } from '../data/crmViews'
import { typeOf } from '../schema'

/* Record table with inline edit (Proposed, 22 Oct 2026; behaviour after Twenty's record table, look after Linear). 1 grid, 1 active cell.
   Click or arrow keys move the active cell. Enter, F2 or a double click starts an edit; Enter or leaving the cell saves, Escape cancels.
   The title cell opens the record (Enter on it, or its link). A cell Raya has a pending suggestion for shows an indigo dot; its tooltip
   says what Raya proposes and that it waits in Approvals. Headers sort.
   22 Oct additions (Lightfield and Twenty parity): row checkboxes for bulk actions (selected, onSelect), group by a select field
   (groupBy: a field; each group shows its count and Amount total), a controlled sort (sort: [{ key, dir }], onSort(key)), and a footer
   aggregate per number or currency column (Sum, Average, Count empty) picked from a small menu. onEdit(row, f, value) replaces the
   default crmEdit, for records that live only in this session. onEdit may return false when it did not write yet (a stage gate
   waits for missing fields), so no "saved" toast shows.
   22 Oct additions (Monaco, Attio, Clarify): each value carries its provenance mark (ProvMark: set by Raya and approved, Pinned by
   you, or Imported) beside the existing pending dot, and aiCols (from the view) add read-only AI question columns after the
   fields. Their answers come from aiAnswer (data/crmViews.js) and never write a field. onAiRemove(id) drops 1. Name stays
   sticky (after the checkbox column) when the table scrolls sideways. */
const AGG = { sum: 'Sum', avg: 'Average', empty: 'Count empty' }
/* Grid (9 Nov 2026, Mothi: "like Airtable, for its flexibility and scalability"). Gridlines on every cell, 32px rows, a type icon before
   each field name, a row number that turns into the checkbox and an expand button on hover, columns you resize by dragging a header
   edge (saved per object in this browser), a + at the end of the header (onAddField: show or add a field) and a + row at the foot
   (onAdd: a new record). Not copied: Airtable's fill handle and multi-cell paste, since every write here is 1 field at a time. */
const MIN_W = 80, MAX_W = 640, NUM_W = 48, AI_W = 220, ADD_W = 48 // NUM_W: the 16px table inset + a 32px slot (system.css)
const isNumeric = field => ['currency', 'number'].includes(field.type === 'formula' ? field.format : field.type)
const widthKey = object => 'raya_rt_w_' + object
const loadW = object => { try { return JSON.parse(localStorage.getItem(widthKey(object))) || {} } catch { return {} } }

function syncScrollEdges(node) {
  node.classList.toggle('scrolled-x', node.scrollLeft > 0)
  node.classList.toggle('scrolled-right', node.scrollLeft + node.clientWidth < node.scrollWidth - 1)
}

function RecordIdentity({ object, id, title }) {
  if (object === 'deal') return null
  const company = object === 'company'
  const hasLogo = company && Object.hasOwn(LOGOS, title)
  return <span data-record-identity="" data-record-company={company ? '' : undefined} aria-hidden="true">
    {/* Sized to the row (8 Dec 2026 review: "the initials can't fit inside"): people rows stack name over title, so 32; others 24. */}
    {hasLogo ? <Logo name={title} size={24} /> : <PeopleStack people={[{ id, name: title }]} size={company ? 24 : 32} />}
  </span>
}

/* Row actions (8 Dec 2026 review: "the open option shown upfront"; sixteenth review: "Open, then a vertical three dots with space
   between, inside the column's padding, never half hidden"). Open is a tonal button with a trailing arrow; the vertical ⋮ beside it
   holds the rest. The column is sized to fit both plus its padding (actionWidth), and never ellipsizes. */
function RecordRowActions({ name, focused, onEdit, onEditTitle, onOpen }) {
  return <span data-record-row-action-set="">
  <Button type="button" variant="tonal" size="sm" theme="neutral" data-record-row-open="" aria-label={`Open ${name}`} tabIndex={focused ? 0 : -1}
    onKeyDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); onOpen() }}>
    Open<RayaIcon name="right" size="sm" />
  </Button>
  <DropdownMenu>
    <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon-sm" data-record-row-actions=""
      aria-label={`More actions for ${name}`} tabIndex={focused ? 0 : -1}
      onKeyDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
      <RayaIcon name="more" variant="bold" size="sm" />
    </Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" collisionPadding={8}>
      <DropdownMenuItem onSelect={() => requestAnimationFrame(onEdit)}><RayaIcon name="edit" size="sm" variant="bulk" />Edit name</DropdownMenuItem>
      {onEditTitle && <DropdownMenuItem onSelect={() => requestAnimationFrame(onEditTitle)}><RayaIcon name="edit" size="sm" variant="bulk" />Edit title</DropdownMenuItem>}
    </DropdownMenuContent>
  </DropdownMenu>
  </span>
}
/* A pending Raya suggestion on a cell (8 Dec 2026, sixteenth review: "a short dot, not accessible or clickable, no reason it's
   here"). In integrated tables it is a small AI chip at the cell end: a spark, a tooltip with the suggested value and where it waits
   in the Inbox, and a click that goes there. Legacy tables keep the dot. */
function RecordSuggestion({ value, label, integrated, onReview }) {
  const text = `Raya suggests ${value} for ${label}. Waiting in the Inbox.`
  if (!integrated) return <span className="record-table-suggestion" role="img" aria-label={text} title={text} />
  return <TooltipProvider><Tooltip>
    <TooltipTrigger asChild><button type="button" data-record-suggestion="" aria-label={`${text} Review it`} tabIndex={-1}
      onClick={event => { event.stopPropagation(); onReview() }} onDoubleClick={event => event.stopPropagation()}>
      <RayaIcon name="spark" size="xs" variant="bulk" />
    </button></TooltipTrigger>
    <TooltipContent>Raya suggests {value}. Click to review in the Inbox.</TooltipContent>
  </Tooltip></TooltipProvider>
}
/* Sticky edges (8 Dec 2026 review: "one strip ... so you won't have that shadow breakage from one cell to another"). The integrated
   table sits in a frame that holds two fixed strips, one on the Name column's right edge and one on the Actions column's left
   edge. Each is a single linear-gradient fade over the full height of the table, shown only while rows sit underneath it. */
function RecordTableFrame({ integrated, leading, actions, children }) {
  if (!integrated) return children
  return <div data-record-table-frame="" ref={cssVars({ '--record-leading-width': leading + 'px', '--record-actions-width': actions + 'px' })}>
    {children}
    <span data-record-sticky-edge="start" aria-hidden="true" />
    <span data-record-sticky-edge="end" aria-hidden="true" />
  </div>
}
export default function RecordTable({ object, fields, rows, onOpen, onOpenFull, sort: sortIn, onSort, groupBy, selected, onSelect, onEdit, aiCols = [], onAiRemove, empty, onAdd, addLabel, onAddField, pilot = false, integrated = false }) {
  const { state, dispatch, notify, go } = useStore()
  const mobile = useIsMobile()
  const [own, setOwn] = useState(null)
  const [at, setAt] = useState({ r: 0, c: 0 })
  const [edit, setEdit] = useState(null)
  const [aggs, setAggs] = useState(() => Object.fromEntries(fields.filter(f => f.type === 'currency').map(f => [f.key, 'sum'])))
  const grid = useRef(null), scrollArea = useRef(null), allBox = useRef(null)
  const [widths, setWidths] = useState(() => loadW(object))
  useEffect(() => { try { localStorage.setItem(widthKey(object), JSON.stringify(widths)) } catch {} }, [widths, object])
  const primaryWidth = integrated ? (mobile ? object === 'deal' ? 134 : 162 : 212) : pilot && mobile ? 164 : 260
  const compactWidths = { AccountId: 146, Company: 146, Email: 182, MailingCity: 114, 'raya.stance': 116, StageName: 116, Status: 114, Website: 150 }
  const numericWidths = useMemo(() => {
    if (!integrated) return {}
    return Object.fromEntries(fields.filter(isNumeric).map(field => {
      let largest = 0
      let total = 0
      for (const row of rows) {
        const value = getPath(row, field.key)
        largest = Math.max(largest, display(field, value).length)
        total += Number(value) || 0
      }
      const numberWidth = Math.max(largest, display(field, total).length) * 8 + 62
      return [field.key, Math.max(typeOf(field).width, numberWidth, field.label.length * 8 + 40)]
    }))
  }, [fields, rows, integrated])
  const wOf = f => Math.max(numericWidths[f.key] || 0, widths[f.key] || (f.primary ? primaryWidth : (integrated && compactWidths[f.key]) || typeOf(f).width))
  const inlineRole = integrated && (object === 'person' || object === 'lead') && !fields.some(f => f.key === 'Title')
  // Drag a header's right edge: the column follows the pointer between MIN_W and MAX_W. Double-click the edge to reset it.
  const resize = (e, key, from) => {
    e.preventDefault(); e.stopPropagation()
    const x0 = e.clientX, move = ev => setWidths(w => ({ ...w, [key]: Math.max(MIN_W, Math.min(MAX_W, Math.round(from + ev.clientX - x0))) }))
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }
  const checkWidth = integrated && mobile ? 40 : NUM_W
  // Open (tonal, ~76px) + ⋯ (28px) + gaps and padding: the column always shows both in full (8 Dec 2026 review).
  const actionWidth = integrated ? 136 : 0
  const showAdd = Boolean(onAdd) && !integrated
  const showSummary = !integrated || fields.some(f => isNumeric(f) && aggs[f.key])
  const showFoot = showAdd || showSummary
  const tableW = checkWidth + fields.reduce((n, f) => n + wOf(f), 0) + aiCols.length * AI_W + (onAddField ? ADD_W : 0) + actionWidth
  const span = fields.length + aiCols.length + 1 + (onAddField ? 1 : 0) + Number(integrated)
  useEffect(() => {
    if (!integrated || !scrollArea.current || !grid.current) return
    const area = scrollArea.current
    /* Dec 2026 review: the table fills the rest of the screen, so its header pins at the top and the totals row stays pinned at
       the bottom while rows scroll ("the sum should always be bottom sticky"). --record-table-top is where the table starts on
       the page, measured from the page scroller's top. */
    const place = () => {
      const scroller = area.closest('#main') || document.scrollingElement
      const top = area.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
      area.style.setProperty('--record-table-top', Math.round(top + scroller.getBoundingClientRect().top) + 'px')
    }
    const observer = new ResizeObserver(() => { syncScrollEdges(area); place() })
    observer.observe(area)
    observer.observe(grid.current)
    if (area.parentElement) observer.observe(area.parentElement)
    syncScrollEdges(area)
    place()
    window.addEventListener('resize', place)
    return () => { observer.disconnect(); window.removeEventListener('resize', place) }
  }, [integrated])
  const controlled = !!onSort
  const sorted = useMemo(() => {
    if (controlled || !own) return rows
    const f = fields.find(x => x.key === own.key), val = r => { const v = getPath(r, own.key); return f.type === 'number' || f.type === 'currency' ? Number(v ?? -Infinity) : display(f, v).toLowerCase() }
    return [...rows].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (own.dir === 'asc' ? 1 : -1))
  }, [rows, own, fields, controlled])
  const tableColumns = useMemo(() => fields.map(f => ({ id: f.key, accessorFn: row => getPath(row, f.key) })), [fields])
  const table = useReactTable({ data: sorted, columns: tableColumns, getRowId: row => row.Id, getCoreRowModel: getCoreRowModel() })
  const tableRows = useMemo(() => pilot ? table.getRowModel().rows.map(row => row.original) : sorted, [pilot, table, sorted, tableColumns])
  // Groups keep the option order of the field (Stage order for deals), then any value not in it, then Empty.
  const groups = useMemo(() => {
    if (!groupBy) return [{ key: '_all', rows: tableRows }]
    const opts = (typeof groupBy.options === 'function' ? groupBy.options() : groupBy.options || []).map(o => o.value)
    const m = new Map(opts.map(v => [v, []]))
    tableRows.forEach(r => { const v = getPath(r, groupBy.key) ?? ''; if (!m.has(v)) m.set(v, []); m.get(v).push(r) })
    return [...m.entries()].filter(([, list]) => list.length).sort(([a], [b]) => (a === '') - (b === '')).map(([key, list]) => ({ key, rows: list }))
  }, [tableRows, groupBy])
  const { flat, entries, entryForRow } = useMemo(() => {
    const flat = [], entries = [], entryForRow = []
    for (const group of groups) {
      if (groupBy) entries.push({ key: `group:${group.key}`, group })
      for (const row of group.rows) {
        entryForRow.push(entries.length)
        entries.push({ key: `record:${row.Id}`, row, ri: flat.length })
        flat.push(row)
      }
    }
    return { flat, entries, entryForRow }
  }, [groups, groupBy])
  const virtualize = pilot && flat.length > 100
  const activeRow = pilot ? Math.min(at.r, Math.max(0, flat.length - 1)) : at.r
  const activeColumn = pilot ? Math.min(at.c, Math.max(0, fields.length - 1)) : at.c
  const retainActiveRow = useCallback(range => {
    const visible = defaultRangeExtractor(range)
    const active = entryForRow[edit?.r ?? activeRow]
    if (active === undefined || visible.includes(active)) return visible
    return [...visible, active].sort((a, b) => a - b)
  }, [entryForRow, edit?.r, activeRow])
  const virtual = useVirtualizer({ count: entries.length, enabled: virtualize,
    getScrollElement: () => scrollArea.current, getItemKey: i => entries[i].key,
    estimateSize: () => integrated ? 48 : 40, overscan: 8, scrollMargin: integrated ? 40 : 36, scrollPaddingStart: integrated ? 40 : 36,
    scrollPaddingEnd: integrated ? onAdd ? 72 : 36 : 0, rangeExtractor: retainActiveRow })
  const sortOf = key => controlled ? (sortIn || []).find(s => s.key === key) : own?.key === key ? own : null
  const sel = !!onSelect, picked = selected || new Set()
  const allOn = flat.length > 0 && flat.every(r => picked.has(r.Id)), someOn = flat.some(r => picked.has(r.Id))
  useEffect(() => { if (allBox.current) allBox.current.indeterminate = someOn && !allOn }, [someOn, allOn])
  const focusCell = (r, c) => {
    setAt({ r, c })
    if (virtualize && entryForRow[r] !== undefined) virtual.scrollToIndex(entryForRow[r], { align: 'auto' })
    function focus(attempt = 0) {
      const cell = grid.current?.querySelector(`[data-cell="${r}-${c}"]`)
      if (cell) {
        cell.focus({ preventScroll: virtualize })
        if (virtualize && integrated && c > 0) cell.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      else if (virtualize && grid.current && attempt < 5) requestAnimationFrame(() => focus(attempt + 1))
    }
    requestAnimationFrame(() => focus())
  }
  const save = (row, f, v) => {
    setEdit(null)
    if (v === (getPath(row, f.key) ?? null) || (v === '' && getPath(row, f.key) == null)) return
    const wrote = onEdit ? onEdit(row, f, v) : dispatch({ type: 'crmEdit', object, id: row.Id, field: f.key, value: v })
    if (wrote !== false) notify(`${f.label} saved.`)
  }
  const keys = (e, r, c) => {
    if (edit) return
    const last = flat.length - 1, lastC = fields.length - 1
    if (e.key === 'ArrowDown') { e.preventDefault(); focusCell(Math.min(last, r + 1), c) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(Math.max(0, r - 1), c) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); focusCell(r, Math.min(lastC, c + 1)) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); focusCell(r, Math.max(0, c - 1)) }
    else if (fields[c].primary && (e.key === 'Enter' || (onOpenFull && ['o', 'O', ' '].includes(e.key)))) {
      e.preventDefault()
      if (onOpenFull && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onOpenFull(flat[r].Id)
      else onOpen(flat[r].Id, e)
    }
    else if ((e.key === 'Enter' || e.key === 'F2') && !fields[c].ro) { e.preventDefault(); setEdit({ r, c }) }
    else if ((onOpenFull ? ['x', 'X'].includes(e.key) : e.key === ' ') && sel) { e.preventDefault(); onSelect([flat[r].Id], !picked.has(flat[r].Id)) }
  }
  const amount = fields.find(f => f.type === 'currency')
  const sumOf = (list, f) => list.reduce((n, r) => n + (Number(getPath(r, f.key)) || 0), 0)
  const aggText = f => {
    const a = aggs[f.key]; if (!a) return null
    const vals = flat.map(r => getPath(r, f.key)), filled = vals.filter(v => v != null && v !== '')
    if (a === 'empty') return String(vals.length - filled.length)
    const s = filled.reduce((n, v) => n + Number(v), 0)
    return display(f, a === 'avg' ? (filled.length ? Math.round(s / filled.length) : 0) : s)
  }
  const virtualItems = virtualize ? virtual.getVirtualItems() : []
  const visibleEntries = virtualize ? virtualItems.map(item => entries[item.index]) : entries
  const spacer = height => height > 0 && <tr className="record-table-spacer" aria-hidden="true"><td colSpan={span} ref={cssVars({ '--rt-spacer-size': `${height}px` })} /></tr>
  let virtualEnd = virtual.options.scrollMargin
  return (
    // scrolled-x (8 Nov 2026): once the table scrolls sideways the pinned Name column gets an edge, so the sliver of the column
    // passing under it (its markers read as stray dots) is clearly behind it. A class, not state: no re-render on scroll.
    <RecordTableFrame integrated={integrated} leading={checkWidth + wOf(fields[0])} actions={actionWidth}>
    <div className="record-table-wrap" data-record-table={pilot ? 'modern' : undefined} data-record-integrated-table={integrated ? '' : undefined} data-virtual-record-table={virtualize || undefined}
      data-record-footer-add={integrated && showAdd ? '' : undefined}
      ref={cssVars({
        '--rt-w': tableW + 'px',
        ...(integrated ? { '--record-check-width': checkWidth + 'px', '--record-leading-width': checkWidth + wOf(fields[0]) + 'px', '--record-actions-width': actionWidth + 'px' } : {}),
      }, scrollArea)} onScroll={e => syncScrollEdges(e.currentTarget)}>
      <table className={'record-table airtable-grid sel'} role="grid" aria-label={`${object} records`} aria-rowcount={virtualize ? entries.length + 1 : flat.length + 1} ref={grid}>
        <colgroup>
          <col className="rt-col" ref={cssVars({ '--w': checkWidth + 'px' })} />
          {fields.map(f => <col key={f.key} className="rt-col" ref={cssVars({ '--w': wOf(f) + 'px' })} />)}
          {aiCols.map(c => <col key={c.id} className="rt-col" ref={cssVars({ '--w': AI_W + 'px' })} />)}
          {onAddField && <col className="rt-col" ref={cssVars({ '--w': ADD_W + 'px' })} />}
          {integrated && <col className="rt-col" ref={cssVars({ '--w': actionWidth + 'px' })} />}
        </colgroup>
        <thead>
          <tr>
            <th className="record-table-check" scope="col">{sel && <input ref={allBox} type="checkbox" aria-label="Select all shown" checked={allOn} onChange={() => onSelect(flat.map(x => x.Id), !allOn)} />}</th>
            {fields.map(f => {
              const on = sortOf(f.key)
              return (
                <th key={f.key} scope="col" aria-sort={on ? (on.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={f.primary ? 'record-table-primary' : ''} data-record-numeric={integrated && isNumeric(f) ? '' : undefined}>
                  <button className="record-table-sort" title={f.def} onClick={() => controlled ? onSort(f.key) : setOwn(on && on.dir === 'desc' ? null : { key: f.key, dir: on ? 'desc' : 'asc' })}>
                    <span className="rt-type" aria-hidden="true"><Icon name={f.primary ? 'fText' : f.type === 'relation' && OBJECTS[f.target] ? OBJECTS[f.target].icon : typeOf(f).icon} /></span><span className="truncate">{f.label}</span>{integrated ? <span data-record-sort-hint="" data-direction={on?.dir} aria-hidden="true">
                      <RayaIcon name={on?.dir === 'asc' ? 'sortUp' : on?.dir === 'desc' ? 'sortDown' : 'sort'} size="sm" />
                    </span> : on && <span className="record-table-direction" aria-hidden="true"><RayaIcon name={on.dir === 'asc' ? 'sortUp' : 'sortDown'} size="sm" /></span>}
                  </button>
                  <span className="rt-resize" role="separator" aria-orientation="vertical" aria-label={`Resize ${f.label}`} onPointerDown={e => resize(e, f.key, wOf(f))} onDoubleClick={() => setWidths(w => { const n = { ...w }; delete n[f.key]; return n })} />
                </th>
              )
            })}
            {aiCols.map(c => (
              <th key={c.id} scope="col" className="record-table-ai">
                <span className="record-table-ai-heading"><Icon name="spark" /><span className="truncate" title={c.q + '?'}>{c.q}</span><span className="record-table-question" aria-hidden="true">?</span>
                  {onAiRemove && <Menu align="right" width={200} items={[{ label: 'Remove column', icon: 'trash', danger: true, onClick: () => onAiRemove(c.id) }]}
                    trigger={({ open, toggle }) => <button className="icon-button record-table-ai-menu" aria-label={`Options for ${c.q}?`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dotsH" /></button>} />}</span>
              </th>
            ))}
            {onAddField && <th scope="col" className="rt-add-field"><button className="icon-button" aria-label="Add or show a field" title="Add or show a field" onClick={onAddField}><Icon name="plus" /></button></th>}
            {integrated && <th scope="col" data-record-actions-column="">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {visibleEntries.map((entry, i) => {
            const item = virtualItems[i]
            const padding = item ? item.start - virtualEnd : 0
            if (item) virtualEnd = item.end
            const offset = item ? { 'data-index': item.index, ref: virtual.measureElement, 'aria-rowindex': item.index + 2 } : {}
            if (entry.group) {
              const g = entry.group
              return <Fragment key={entry.key}>{spacer(padding)}<tr className="record-table-group" {...offset}><td colSpan={span}>
                <span className="record-table-group-input"><FieldValue f={groupBy} v={g.key || null} /><span className="crm-meta">{g.rows.length}</span>{amount && <span className="crm-meta">{display(amount, sumOf(g.rows, amount))}</span>}</span>
              </td></tr></Fragment>
            }
            const { row, ri } = entry
            const recordName = display(fields[0], getPath(row, fields[0].key)) || 'Untitled'
            const role = inlineRole ? String(row.Title || '') : ''
            const editField = key => {
              setAt({ r: ri, c: 0 })
              setEdit({ r: ri, c: 0, key })
            }
            return <Fragment key={entry.key}>{spacer(padding)}
                <tr aria-rowindex={ri + 2} {...offset} aria-selected={sel ? picked.has(row.Id) : undefined} className={picked.has(row.Id) ? 'picked' : ''}>
                  <td className="record-table-check" onClick={sel ? e => { if (e.target.tagName !== 'INPUT') onSelect([row.Id], !picked.has(row.Id)) } : undefined}><span className="rt-num" aria-hidden="true">{ri + 1}</span>
                    {sel && <input type="checkbox" aria-label={`Select ${getPath(row, fields[0].key) || 'record'}`} checked={picked.has(row.Id)} onChange={() => onSelect([row.Id], !picked.has(row.Id))} />}</td>
                  {fields.map((f, c) => {
                    const v = getPath(row, f.key), active = activeRow === ri && activeColumn === c, editing = edit && edit.r === ri && edit.c === c
                    const sug = suggestionFor(state, object, row.Id, f.key)
                    const label = f.primary || pilot ? display(f, v) : ''
                    const name = label || 'Untitled'
                    const inputField = editing && edit.key ? fieldOf(object, edit.key) || f : f
                    return (
                      <td key={f.key} role="gridcell" data-cell={`${ri}-${c}`} tabIndex={active && !editing ? 0 : -1} aria-selected={active} data-record-numeric={integrated && isNumeric(f) ? '' : undefined}
                        className={(f.primary ? 'record-table-primary ' : '') + (active ? 'on ' : '') + (editing ? 'editing ' : '') + 'type-' + f.type}
                        onClick={() => setAt({ r: ri, c })} onDoubleClick={() => !f.primary && !f.ro && setEdit({ r: ri, c })} onKeyDown={e => keys(e, ri, c)}>
                        {editing ? <FieldInput f={inputField} value={getPath(row, inputField.key)} label={`${inputField.label} for ${getPath(row, fields[0].key)}`}
                          onCommit={x => { save(row, inputField, x); focusCell(ri, c) }} onCancel={() => { setEdit(null); focusCell(ri, c) }} />
                          : f.primary ? <span className="record-table-title">
                              {pilot && <RecordIdentity object={object} id={row.Id} title={name} />}
                              <span data-record-name-stack={integrated ? '' : undefined} className={integrated ? undefined : 'record-table-name-contents'}>
                                <a href={'#' + recordPath(object, row.Id)} tabIndex={-1} title={pilot ? name : undefined}
                                  onClick={e => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); onOpen(row.Id, e) } }}>{name}</a>
                                {role && <span data-record-secondary="" title={role}>{role}</span>}
                              </span>
                              {integrated ? null : pilot ? <RecordRowActions name={name} focused={active}
                                onOpen={() => (onOpenFull || onOpen)(row.Id)}
                                onEdit={() => { setAt({ r: ri, c }); setEdit({ r: ri, c }) }} /> : <>
                                <button className="record-table-edit" tabIndex={-1} aria-label={`Edit ${f.label}`} onClick={e => { e.stopPropagation(); setAt({ r: ri, c }); setEdit({ r: ri, c }) }}>Edit</button>
                                <button className="rt-expand" tabIndex={-1} aria-label={`Open ${label || 'record'}`} title="Open record" onClick={e => { e.stopPropagation(); (onOpenFull || onOpen)(row.Id) }}><Icon name="expand" /></button>
                              </>}
                            </span>
                          // ro + render (22 Oct 2026): a computed column, such as days open, worked out per row and never edited.
                          : f.render ? <span className="provenance-cell">{f.render(row)}</span>
                          : <span className="provenance-cell" title={pilot && label ? label : undefined}><FieldValue f={f} v={v} empty="" />{v != null && v !== '' && <ProvMark p={provenanceOf(state, object, row, f.key)} object={object} row={row} label={f.label}
                              onHistory={() => go(recordPath(object, row.Id) + '?hist=' + encodeURIComponent(f.key))} />}</span>}
                        {sug && !editing && <RecordSuggestion value={display(f, sug.value)} label={f.label} integrated={integrated} onReview={() => go('/inbox')} />}
                      </td>
                    )
                  })}
                  {aiCols.map(c => { const a = aiAnswer(c, object, row); return (
                    <td key={c.id} role="gridcell" className="rt-aic" aria-label={`${c.q}? ${a.value}`}>
                      <span className="provenance-cell"><AiChip a={a} /><ProvMark p={a} kind="answer" object={object} row={row} label={c.q + '?'} /></span>
                    </td>
                  ) })}
                  {onAddField && <td className="rt-add-field" />}
                  {integrated && <td data-record-actions-column="">
                    <RecordRowActions name={recordName} focused={activeRow === ri}
                      onOpen={() => (onOpenFull || onOpen)(row.Id)} onEdit={() => editField()}
                      onEditTitle={inlineRole ? () => editField('Title') : undefined} />
                  </td>}
                </tr>
            </Fragment>
          })}
          {virtualize && spacer(virtual.getTotalSize() - virtualEnd + virtual.options.scrollMargin)}
          {!rows.length && empty && <TableEmpty cols={span} {...empty} />}
        </tbody>
        {/* Footer (8 Dec 2026, sixteenth review: "the footer isn't necessary, the top CTA already adds"). An integrated table drops the
            add row and keeps the summary row only while a column is being totalled (Deals' Sum). */}
        {showFoot && <tfoot>
          {showAdd && <tr className="rt-add-row"><td colSpan={span}><button className="rt-add-button" onClick={onAdd}><Icon name="plus" />{addLabel || 'New record'}</button></td></tr>}
          {showSummary && <tr>
            <td className="record-table-check" />
            {fields.map((f, c) => <td key={f.key} className={(integrated && c === 0 ? 'record-table-primary ' : '') + 'type-' + f.type} data-record-numeric={integrated && isNumeric(f) ? '' : undefined}>{c === 0 ? `${flat.length} ${flat.length === 1 ? 'record' : 'records'}`
              : isNumeric(f) ? <Menu align="right" width={180} items={[...Object.entries(AGG).map(([k, label]) => ({ label, check: aggs[f.key] === k, onClick: () => setAggs(a => ({ ...a, [f.key]: k })) })), { label: 'None', check: !aggs[f.key], onClick: () => setAggs(a => ({ ...a, [f.key]: null })) }]}
                  trigger={({ open, toggle }) => <button className="record-table-aggregate" aria-haspopup="menu" aria-expanded={open} aria-label={`Calculate ${f.label}`} onClick={toggle}>
                    {aggs[f.key] ? <><span data-record-summary-label={integrated ? '' : undefined}>{AGG[aggs[f.key]]}</span> <b>{aggText(f)}</b></> : <span className="record-table-aggregate-add">Calculate<Icon name="chev" /></span>}</button>} />
              : null}</td>)}
            {aiCols.map(c => <td key={c.id} className="rt-aic" />)}
            {onAddField && <td className="rt-add-field" />}
            {integrated && <td data-record-actions-column="" />}
          </tr>}
        </tfoot>}
      </table>
    </div>
    </RecordTableFrame>
  )
}
