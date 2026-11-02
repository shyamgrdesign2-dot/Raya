import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { display, getPath, suggestionFor } from '../crm'
import { useStore } from '../store'
import Icon from '../icons'
import { Menu } from './ui'
import { FieldInput, FieldValue } from './CrmField'
import { AiChip, ProvMark } from './RecordViews'
import { recordPath } from './Suggestion'
import { aiAnswer, provenanceOf } from '../data/crmViews'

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
export default function RecordTable({ object, fields, rows, onOpen, sort: sortIn, onSort, groupBy, selected, onSelect, onEdit, aiCols = [], onAiRemove }) {
  const { state, dispatch, notify, go } = useStore()
  const [own, setOwn] = useState(null)
  const [at, setAt] = useState({ r: 0, c: 0 })
  const [edit, setEdit] = useState(null)
  const [aggs, setAggs] = useState(() => Object.fromEntries(fields.filter(f => f.type === 'currency').map(f => [f.key, 'sum'])))
  const grid = useRef(null), allBox = useRef(null)
  const controlled = !!onSort
  const sorted = useMemo(() => {
    if (controlled || !own) return rows
    const f = fields.find(x => x.key === own.key), val = r => { const v = getPath(r, own.key); return f.type === 'number' || f.type === 'currency' ? Number(v ?? -Infinity) : display(f, v).toLowerCase() }
    return [...rows].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (own.dir === 'asc' ? 1 : -1))
  }, [rows, own, fields, controlled])
  // Groups keep the option order of the field (Stage order for deals), then any value not in it, then Empty.
  const groups = useMemo(() => {
    if (!groupBy) return [{ key: '_all', rows: sorted }]
    const opts = (typeof groupBy.options === 'function' ? groupBy.options() : groupBy.options || []).map(o => o.value)
    const m = new Map(opts.map(v => [v, []]))
    sorted.forEach(r => { const v = getPath(r, groupBy.key) ?? ''; if (!m.has(v)) m.set(v, []); m.get(v).push(r) })
    return [...m.entries()].filter(([, list]) => list.length).sort(([a], [b]) => (a === '') - (b === '')).map(([key, list]) => ({ key, rows: list }))
  }, [sorted, groupBy])
  const flat = groups.flatMap(g => g.rows)
  const sortOf = key => controlled ? (sortIn || []).find(s => s.key === key) : own?.key === key ? own : null
  const sel = !!onSelect, picked = selected || new Set()
  const allOn = flat.length > 0 && flat.every(r => picked.has(r.Id)), someOn = flat.some(r => picked.has(r.Id))
  useEffect(() => { if (allBox.current) allBox.current.indeterminate = someOn && !allOn }, [someOn, allOn])
  const focusCell = (r, c) => { setAt({ r, c }); requestAnimationFrame(() => grid.current?.querySelector(`[data-cell="${r}-${c}"]`)?.focus()) }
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
    else if (e.key === 'Enter' && fields[c].primary) { e.preventDefault(); onOpen(flat[r].Id) }
    else if ((e.key === 'Enter' || e.key === 'F2') && !fields[c].ro) { e.preventDefault(); setEdit({ r, c }) }
    else if (e.key === ' ' && sel) { e.preventDefault(); onSelect([flat[r].Id], !picked.has(flat[r].Id)) }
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
  let r = -1
  return (
    <div className="record-table-wrap">
      <table className={'record-table' + (sel ? ' sel' : '')} role="grid" aria-label={`${object} records`} aria-rowcount={flat.length + 1} ref={grid}>
        <thead>
          <tr>
            {sel && <th className="record-table-check" scope="col"><input ref={allBox} type="checkbox" aria-label="Select all shown" checked={allOn} onChange={() => onSelect(flat.map(x => x.Id), !allOn)} /></th>}
            {fields.map(f => {
              const on = sortOf(f.key)
              return (
                <th key={f.key} scope="col" aria-sort={on ? (on.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={f.primary ? 'record-table-primary' : ''}>
                  <button className="record-table-sort" title={f.def} onClick={() => controlled ? onSort(f.key) : setOwn(on && on.dir === 'desc' ? null : { key: f.key, dir: on ? 'desc' : 'asc' })}>
                    {f.label}{on && <span className="record-table-direction" aria-hidden="true"><Icon name={on.dir === 'asc' ? 'up' : 'down'} /></span>}
                  </button>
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
          </tr>
        </thead>
        <tbody>
          {groups.map(g => (
            <Fragment key={g.key}>
              {groupBy && <tr className="record-table-group"><td colSpan={fields.length + aiCols.length + (sel ? 1 : 0)}>
                <span className="record-table-group-input"><FieldValue f={groupBy} v={g.key || null} /><span className="crm-meta">{g.rows.length}</span>{amount && <span className="crm-meta">{display(amount, sumOf(g.rows, amount))}</span>}</span>
              </td></tr>}
              {g.rows.map(row => { r += 1; const ri = r; return (
                <tr key={row.Id} aria-rowindex={ri + 2} aria-selected={sel ? picked.has(row.Id) : undefined} className={picked.has(row.Id) ? 'picked' : ''}>
                  {sel && <td className="record-table-check"><input type="checkbox" aria-label={`Select ${getPath(row, fields[0].key) || 'record'}`} checked={picked.has(row.Id)} onChange={() => onSelect([row.Id], !picked.has(row.Id))} /></td>}
                  {fields.map((f, c) => {
                    const v = getPath(row, f.key), active = at.r === ri && at.c === c, editing = edit && edit.r === ri && edit.c === c
                    const sug = suggestionFor(state, object, row.Id, f.key)
                    return (
                      <td key={f.key} role="gridcell" data-cell={`${ri}-${c}`} tabIndex={active && !editing ? 0 : -1} aria-selected={active}
                        className={(f.primary ? 'record-table-primary ' : '') + (active ? 'on ' : '') + (editing ? 'editing ' : '') + 'type-' + f.type}
                        onClick={() => setAt({ r: ri, c })} onDoubleClick={() => !f.primary && !f.ro && setEdit({ r: ri, c })} onKeyDown={e => keys(e, ri, c)}>
                        {editing ? <FieldInput f={f} value={v} label={`${f.label} for ${getPath(row, fields[0].key)}`}
                          onCommit={x => { save(row, f, x); focusCell(ri, c) }} onCancel={() => { setEdit(null); focusCell(ri, c) }} />
                          : f.primary ? <span className="record-table-title">
                              <a href={`#/crm/${object === 'company' ? 'companies' : object === 'person' ? 'people' : 'deals'}/${row.Id}`} tabIndex={-1}
                                onClick={e => { e.preventDefault(); onOpen(row.Id) }}>{display(f, v) || 'Untitled'}</a>
                              <button className="record-table-edit" tabIndex={-1} aria-label={`Edit ${f.label}`} onClick={e => { e.stopPropagation(); setAt({ r: ri, c }); setEdit({ r: ri, c }) }}>Edit</button>
                            </span>
                          // ro + render (22 Oct 2026): a computed column, such as days open, worked out per row and never edited.
                          : f.render ? <span className="provenance-cell">{f.render(row)}</span>
                          : <span className="provenance-cell"><FieldValue f={f} v={v} empty="" />{v != null && v !== '' && <ProvMark p={provenanceOf(state, object, row, f.key)} object={object} row={row} label={f.label}
                              onHistory={() => go(recordPath(object, row.Id) + '?hist=' + encodeURIComponent(f.key))} />}</span>}
                        {sug && !editing && <span className="record-table-suggestion" role="img" aria-label={`Raya suggests ${display(f, sug.value)}`} title={`Raya suggests ${display(f, sug.value)}. Waiting in Approvals.`} />}
                      </td>
                    )
                  })}
                  {aiCols.map(c => { const a = aiAnswer(c, object, row); return (
                    <td key={c.id} role="gridcell" className="rt-aic" aria-label={`${c.q}? ${a.value}`}>
                      <span className="provenance-cell"><AiChip a={a} /><ProvMark p={a} kind="answer" object={object} row={row} label={c.q + '?'} /></span>
                    </td>
                  ) })}
                </tr>
              ) })}
            </Fragment>
          ))}
        </tbody>
        <tfoot>
          <tr>
            {sel && <td className="record-table-check" />}
            {fields.map((f, c) => <td key={f.key} className={'type-' + f.type}>{c === 0 ? `${flat.length} ${flat.length === 1 ? 'record' : 'records'}`
              : f.type === 'currency' || f.type === 'number' ? <Menu align="right" width={180} items={[...Object.entries(AGG).map(([k, label]) => ({ label, check: aggs[f.key] === k, onClick: () => setAggs(a => ({ ...a, [f.key]: k })) })), { label: 'None', check: !aggs[f.key], onClick: () => setAggs(a => ({ ...a, [f.key]: null })) }]}
                  trigger={({ open, toggle }) => <button className="record-table-aggregate" aria-haspopup="menu" aria-expanded={open} aria-label={`Calculate ${f.label}`} onClick={toggle}>
                    {aggs[f.key] ? <>{AGG[aggs[f.key]]} <b>{aggText(f)}</b></> : <span className="record-table-aggregate-add">Calculate<Icon name="chev" /></span>}</button>} />
              : null}</td>)}
            {aiCols.map(c => <td key={c.id} className="rt-aic" />)}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
