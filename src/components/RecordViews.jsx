import { flags } from '@/app/flags'
import { Icon as RayaIcon } from '@/components/icons'
import { DetailLink } from '@/features/record-details/record-frame'
import { isTrashed, recordsOf } from '@/crm'
import { useUnsavedChanges } from '@/lib/unsaved'
import { CompanyField, DEFAULT_ENTRY_CURRENCY, MoneyField } from '@/features/record-entry/entry-fields'
import { Select as RayaSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useId, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { OBJECTS, display, fieldsAllOf, getPath, historyOf, optionsOf, primaryOf, titleOf } from '../crm'
import { USERS, STAGES } from '../data'
import { fmtDate, fmtClock, rel, ymd } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { Menu, Modal, SectionLabel, Select, Tabs, cssVars, Segmented } from './ui'
import { FieldValue } from './CrmField'
import { recordPath, sourceLine } from './Suggestion'
import { columnsOf, opsOf, newId, createRecord, emailsOf, meetingsOf, notesOf, tasksOf, filesOf, addNote, addTask, toggleDone, addFile, olderValues, useLocal, sourceRef, AI_TYPES, aiCost, aiAnswer, LOSS_REASONS } from '../data/crmViews'

/* Record views and record page parts (Proposed, 22 Oct 2026).
   Lightfield and Twenty parity: saved views as tabs, table or board, filter and sort chips, group by, bulk select (update, assign,
   export, merge, trash), new record, record page tabs (Emails, Meetings, Notes, Tasks, Files), field history and a renewal block.
   Raya does better: a restore is a suggestion that waits in Approvals, a merge shows what will change before it applies, automated senders are
   marked and never become people, and a renewal's health shows the email or meeting behind each reason. Demo data throughout. */

const NOUN = { company: ['company', 'companies'], person: ['person', 'people'], deal: ['deal', 'deals'], lead: ['lead', 'leads'], event: ['event', 'events'] }
export const nounOf = (object, n) => `${n} ${(NOUN[object] || [OBJECTS[object]?.one?.toLowerCase() || 'record', OBJECTS[object]?.label?.toLowerCase() || 'records'])[n === 1 ? 0 : 1]}`

/* A small popover under its trigger. Escape or a click outside closes it. */
function Pop({ label, icon, children, className = '', count }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const off = e => { if (!ref.current?.contains(e.target) && !e.target.closest?.('.menu')) setOpen(false) }
    const k = e => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus() } }
    document.addEventListener('mousedown', off); window.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', off); window.removeEventListener('keydown', k) }
  }, [open])
  return (
    <span className="record-view-popover-wrap" ref={ref}>
      <button className={'btn lg ' + className + (count ? ' record-view-on' : '')} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(o => !o)}>{icon && <Icon name={icon} />}{label}{count ? <span className="record-view-number">{count}</span> : null}</button>
      {open && <div className="record-view-popover" role="dialog" aria-label={label}>{children(() => setOpen(false))}</div>}
    </span>
  )
}

/* 1 value input per field type, for filters, bulk update and new record. */
function ValueInput({ f, value, onChange, label, inSheet = false }) {
  const yesNo = f.type === 'yesno'
  if (yesNo || f.type === 'select' || f.type === 'owner' || f.type === 'relation') {
    const opts = yesNo ? [{ value: true, label: 'Yes' }, { value: false, label: 'No' }] : optionsOf(f)
    const choice = next => opts.find(option => String(option.value) === next)?.value
    if (inSheet) {
      const blank = '__raya_clear_record_field__'
      return <RayaSelect value={value == null ? '' : String(value)} onValueChange={next => {
        onChange(next === blank ? null : choice(next) ?? next)
      }}>
        <SelectTrigger aria-label={label || f.label}><SelectValue placeholder="Choose" /></SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value={blank}>Choose</SelectItem>
          {opts.map(option => <SelectItem key={String(option.value)} value={String(option.value)}>{option.label}</SelectItem>)}
        </SelectContent>
      </RayaSelect>
    }
    return <Select className="input select record-view-input" aria-label={label || f.label}
      value={yesNo ? String(value ?? '') : value ?? ''}
      onChange={e => onChange(yesNo ? choice(e.target.value) ?? null : e.target.value || null)}>
      <option value="">Choose</option>{opts.map(o => <option key={String(o.value)} value={yesNo ? String(o.value) : o.value}>{o.label}</option>)}
    </Select>
  }
  const type = f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : 'text'
  return <input className="input record-view-input" type={type} aria-label={label || f.label} aria-required={inSheet && f.primary ? true : undefined} value={value ?? ''} inputMode={f.type === 'number' || f.type === 'currency' ? 'decimal' : undefined}
    onChange={e => onChange(f.type === 'number' || f.type === 'currency' ? (e.target.value === '' ? null : Number(e.target.value.replace(/[$,\s]/g, '')) || 0) : e.target.value)} />
}

/* ---------- Views bar ---------- */
export function ViewTabs({ views, vid, dirty, onPick, onSave, onSaveAs, onRename, onDelete, onExport, onAddAi, layout, onLayout, pinned, onPin }) {
  const cur = views.find(v => v.id === vid)
  return (
    <div className="record-view-bar row gap8">
      <Tabs variant="pill" className="record-view-tabs" label="Views" value={vid} onChange={onPick} tabs={views.map(v => ({ id: v.id, label: v.name }))} tabClass="record-view-tab" />
      {/* Star pins the view under Favorites in the sidebar (25 Oct 2026, after Clarify's starred lists). */}
      {onPin && <button className="icon-button record-view-inline-button" aria-pressed={!!pinned} aria-label={`${pinned ? 'Unpin' : 'Pin'} ${cur?.name || 'view'} ${pinned ? 'from' : 'to'} the sidebar`} title={pinned ? 'Unpin from sidebar' : 'Pin to sidebar'} onClick={onPin}><Icon name="star" fill={!!pinned} /></button>}
      {dirty && <button className="btn ghost lg" onClick={vid === 'all' ? onSaveAs : onSave}>Save view</button>}
      <Menu align="left" width={220} items={[
        { label: vid === 'all' ? 'Save as new view' : 'Save view', icon: 'check', onClick: vid === 'all' ? onSaveAs : onSave },
        ...(vid !== 'all' ? [{ label: 'Save as new view', icon: 'plus', onClick: onSaveAs }, { label: 'Rename', icon: 'edit', onClick: onRename }] : []),
        ...(onAddAi ? [{ label: 'Add AI column', icon: 'spark', sub: 'Ask a question of every row', onClick: onAddAi }] : []),
        { label: 'Export CSV', icon: 'upload', sub: 'Every row shown', onClick: onExport },
        ...(vid !== 'all' ? ['-', { label: 'Delete view', icon: 'trash', danger: true, onClick: onDelete }] : []),
      ]} trigger={({ open, toggle }) => <button className="icon-button record-view-inline-button" aria-label={`View options for ${cur?.name || 'view'}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dotsH" /></button>} />
    </div>
  )
}
/* Table or Board (8 Nov 2026, declutter; audit open item 7): on the Filter row, not the views row. The views row kept wrapping it onto
   its own line, so the list header grew to 4 rows at about 1024px. */
function LayoutSwitch({ layout, onLayout }) {
  return (
    <Segmented mode="pressed" className="record-view-segment" label="Layout" value={layout} onChange={onLayout} opts={[{ id: 'table', label: 'Table', icon: 'column' }, { id: 'board', label: 'Board', icon: 'pipeline' }, { id: 'form', label: 'Form', icon: 'form' }]} />
  )
}

export function NameModal({ title, initial = '', action, onDone, onClose }) {
  const [name, setName] = useState(initial)
  const ok = name.trim().length > 0
  return (
    <Modal title={title} onClose={onClose} size="small" foot={<><span className="grow" /><button className="btn lg" onClick={onClose}>Back</button><button className="btn primary lg" disabled={!ok} onClick={() => { onDone(name.trim()); onClose() }}>{action}</button></>}>
      <label className="record-view-field"><span>Name</span><input className="input" value={name} autoFocus onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && ok) { onDone(name.trim()); onClose() } }} /></label>
    </Modal>
  )
}

/* ---------- Filter, sort and group ---------- */
const labelOf = (fields, key) => fields.find(f => f.key === key)?.label || key
function FilterForm({ fields, onAdd, close }) {
  const [key, setKey] = useState(fields[1]?.key || fields[0].key)
  const formOps = x => opsOf(x).filter(o => !o.sheet)
  const f = fields.find(x => x.key === key), ops = formOps(f)
  const [op, setOp] = useState(ops[0].id)
  const [value, setValue] = useState(null)
  const cur = ops.find(o => o.id === op) || ops[0]
  const pickField = k => { setKey(k); const nf = fields.find(x => x.key === k); setOp(formOps(nf)[0].id); setValue(null) }
  const ok = !cur.value || (value != null && value !== '')
  return (
    <div className="record-view-form">
      <Select className="input select record-view-input" aria-label="Field" value={key} onChange={e => pickField(e.target.value)}>{fields.map(x => <option key={x.key} value={x.key}>{x.label}</option>)}</Select>
      <Select className="input select record-view-input" aria-label="Condition" value={cur.id} onChange={e => setOp(e.target.value)}>{ops.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
      {cur.value && (cur.unit ? <label className="record-view-unit"><input className="input record-view-input" inputMode="numeric" aria-label="Days" value={value ?? ''} onChange={e => setValue(e.target.value.replace(/\D/g, ''))} />{cur.unit}</label>
        : <ValueInput f={f} value={value} onChange={setValue} label="Value" />)}
      <div className="row gap8"><span className="grow" /><button className="btn primary lg" disabled={!ok} onClick={() => { onAdd({ id: newId('f'), key, op: cur.id, value: cur.unit ? Number(value) : value }); setValue(null); close?.() }}>Add filter</button></div>
    </div>
  )
}
function chipText(fields, c) {
  const f = fields.find(x => x.key === c.key); if (!f) return c.key
  const op = opsOf(f).find(o => o.id === c.op)
  const val = Array.isArray(c.value) ? c.value.map(x => display(f, x) || 'Empty').join(', ') : display(f, c.value)
  return `${f.label} ${op?.label || c.op}${op?.value ? ' ' + (op.unit ? `${c.value} ${op.unit}` : val) : ''}`
}
/* Filter sheet (8 Nov 2026, UX from AutoSend's "Filter by"; Raya's own components and colours). Each pick-1 field with a short list
   (Stage, Health, Owner) is a group of checkboxes under a section label; a deal matches if it has any ticked value. Any other condition
   goes in the last group. Nothing changes until Apply; Cancel or Escape leaves the view as it was. */
const SHEET_MAX = 12
function FilterSheet({ fields, filters, onApply, onClose }) {
  const picks = fields.filter(f => (f.type === 'select' || f.type === 'owner') && optionsOf(f).length <= SHEET_MAX)
  const [ticked, setTicked] = useState(() => Object.fromEntries(picks.map(f => [f.key, new Set(filters.find(c => c.key === f.key && c.op === 'in')?.value || [])])))
  const [others, setOthers] = useState(() => filters.filter(c => !(c.op === 'in' && picks.some(f => f.key === c.key))))
  const flip = (k, v) => setTicked(t => { const n = new Set(t[k]); n.has(v) ? n.delete(v) : n.add(v); return { ...t, [k]: n } })
  const apply = () => { onApply([...others, ...picks.filter(f => ticked[f.key].size).map(f => ({ id: newId('f'), key: f.key, op: 'in', value: [...ticked[f.key]] }))]); onClose() }
  return (
    <Modal title="Filter by" onClose={onClose} size="medium" foot={<div className="filter-sheet-foot"><button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" onClick={apply}>Apply filters</button></div>}>
      {picks.map(f => <section key={f.key} className="filter-sheet-group" aria-labelledby={'fs-' + f.key}>
        <SectionLabel id={'fs-' + f.key} as="h4" title={f.label} count={ticked[f.key].size || null} />
        <div className="filter-sheet-grid">{optionsOf(f).map(o => <label key={o.value} className="filter-sheet-option"><input type="checkbox" checked={ticked[f.key].has(o.value)} onChange={() => flip(f.key, o.value)} /><FieldValue f={f} v={o.value} /></label>)}</div>
      </section>)}
      <section className="filter-sheet-group" aria-labelledby="fs-more">
        <SectionLabel id="fs-more" as="h4" title="Other conditions" count={others.length || null} />
        {others.length > 0 && <div className="record-view-chips">{others.map(c => <span key={c.id} className="record-view-chip"><Icon name="filter" />{chipText(fields, c)}<button className="record-view-remove" aria-label={`Remove filter ${chipText(fields, c)}`} onClick={() => setOthers(o => o.filter(x => x.id !== c.id))}><Icon name="x" /></button></span>)}</div>}
        <FilterForm fields={fields} onAdd={c => setOthers(o => [...o, c])} />
      </section>
    </Modal>
  )
}
/* Columns (8 Nov 2026, Frappe CRM parity): tick to show, arrows to move. The view's columns change at once and Save view keeps them,
   like a filter. The name column is always first. Reset goes back to every column in its default order. */
/** @param {{ fields: {key: string, label: string, primary?: boolean}[], columns?: string[] | null, defaultColumns?: string[] | null, onChange: (columns: string[] | null) => void }} props */
export function ColumnPicker({ fields, columns, defaultColumns = null, onChange }) {
  const rest = fields.filter(f => !f.primary), prim = fields.find(f => f.primary)
  const shown = columnsOf(fields, columns ?? defaultColumns).filter(f => !f.primary).map(f => f.key)
  const hidden = rest.filter(f => !shown.includes(f.key)).map(f => f.key)
  const list = [...shown, ...hidden].map(k => rest.find(f => f.key === k))
  const flip = k => onChange(shown.includes(k) ? shown.filter(x => x !== k) : [...shown, k])
  const move = (k, d) => { const i = shown.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= shown.length) return; const n = [...shown]; [n[i], n[j]] = [n[j], n[i]]; onChange(n) }
  return (
    <div className="column-picker">
      <ul className="column-picker-list" aria-label="Columns">
        {prim && <li className="column-picker-row"><label><input type="checkbox" checked disabled />{prim.label}</label><span className="crm-meta">Always first</span></li>}
        {list.map(f => { const on = shown.includes(f.key), i = shown.indexOf(f.key); return (
          <li key={f.key} className="column-picker-row">
            <label><input type="checkbox" checked={on} onChange={() => flip(f.key)} />{f.label}</label>
            {on && <span className="column-picker-move">
              <button className="icon-button sm" aria-label={`Move ${f.label} earlier`} disabled={i === 0} onClick={() => move(f.key, -1)}><Icon name="up" /></button>
              <button className="icon-button sm" aria-label={`Move ${f.label} later`} disabled={i === shown.length - 1} onClick={() => move(f.key, 1)}><Icon name="down" /></button>
            </span>}
          </li>) })}
      </ul>
      <div className="row gap8"><span className="crm-meta grow">{shown.length + 1} of {rest.length + 1} shown</span><button className="btn lg" disabled={!Array.isArray(columns)} onClick={() => onChange(null)}>Reset</button></div>
    </div>
  )
}
export function ViewControls({ fields, view, setView, layout, groupFields, onLayout, columns, filterControl, layoutControl }) {
  const filters = view.filters || [], sorts = view.sorts || []
  const set = patch => setView({ ...view, ...patch })
  const [sk, setSk] = useState(fields[0].key)
  const [sheet, setSheet] = useState(false)
  return (
    <div className="record-view-control row gap8">
      {filterControl ?? <button className={'btn lg' + (filters.length ? ' record-view-on' : '')} aria-haspopup="dialog" aria-expanded={sheet} onClick={() => setSheet(true)}><Icon name="filter" />Filter{filters.length ? <span className="record-view-number">{filters.length}</span> : null}</button>}
      {sheet && <FilterSheet fields={fields} filters={filters} onApply={f => set({ filters: f })} onClose={() => setSheet(false)} />}
      <Pop label="Sort" icon="up" count={sorts.length}>{close => (
        <div className="record-view-form">
          <Select className="input select record-view-input" aria-label="Sort by" value={sk} onChange={e => setSk(e.target.value)}>{fields.map(x => <option key={x.key} value={x.key}>{x.label}</option>)}</Select>
          <div className="row gap8"><span className="grow" />
            <button className="btn lg" onClick={() => { set({ sorts: [...sorts.filter(s => s.key !== sk), { key: sk, dir: 'desc' }] }); close() }}>Descending</button>
            <button className="btn primary lg" onClick={() => { set({ sorts: [...sorts.filter(s => s.key !== sk), { key: sk, dir: 'asc' }] }); close() }}>Ascending</button></div>
        </div>)}</Pop>
      {layout === 'table' && columns && <Pop label="Columns" icon="column" count={Array.isArray(view.columns) ? columnsOf(columns, view.columns).length : 0}>{() => <ColumnPicker fields={columns} columns={view.columns} onChange={c => set({ columns: c })} />}</Pop>}
      {layout === 'table' && <Select className="record-view-group" prefix="Group" aria-label="Group by" value={view.groupBy || ''} onChange={e => set({ groupBy: e.target.value || null })}>
        <option value="">None</option>{groupFields.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
      </Select>}
      <div className="record-view-chips" role="group" aria-label="Active filters and sorts">
        {filterControl && filters.length > 1 && <button className="record-view-conjunction" onClick={() => set({ conj: view.conj === 'or' ? 'and' : 'or' })}>{view.conj === 'or' ? 'Match any' : 'Match all'}</button>}
        {!filterControl && filters.map((c, i) => (
          <span key={c.id} className="record-view-chip-group">
            {i > 0 && <button className="record-view-conjunction" aria-label={`Match ${view.conj === 'or' ? 'any' : 'all'} filters. Switch`} onClick={() => set({ conj: view.conj === 'or' ? 'and' : 'or' })}>{view.conj === 'or' ? 'or' : 'and'}</button>}
            <span className="record-view-chip"><Icon name="filter" />{chipText(fields, c)}<button className="record-view-remove" aria-label={`Remove filter ${chipText(fields, c)}`} onClick={() => set({ filters: filters.filter(x => x.id !== c.id) })}><Icon name="x" /></button></span>
          </span>))}
        {sorts.map(s => <span key={s.key} className="record-view-chip"><Icon name={s.dir === 'asc' ? 'up' : 'down'} />{labelOf(fields, s.key)}<button className="record-view-remove" aria-label={`Remove sort by ${labelOf(fields, s.key)}`} onClick={() => set({ sorts: sorts.filter(x => x.key !== s.key) })}><Icon name="x" /></button></span>)}
      </div>
      {onLayout && <><span className="grow" />{layoutControl ?? <LayoutSwitch layout={layout} onLayout={onLayout} />}</>}
    </div>
  )
}

/* ---------- Bulk actions ---------- */
export function exportCsv(object, fields, rows) {
  const cell = v => { const t = String(v ?? ''); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t }
  const lines = [fields.map(f => cell(f.label)).join(','), ...rows.map(r => fields.map(f => cell(display(f, getPath(r, f.key)))).join(','))]
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = `${OBJECTS[object].label.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function BulkBar({ object, rows, fields, onClear, onEdit, onTrash, onMerge }) {
  const [upd, setUpd] = useState(false)
  const owner = fields.find(f => f.type === 'owner')
  return (
    <div className="record-view-bulk row gap8" role="region" aria-label="Selected records">
      <b className="record-view-count">{rows.length} selected</b>
      <button className="btn lg" onClick={() => setUpd(true)}><Icon name="edit" />Update field</button>
      {owner && <Menu width={220} items={USERS.map(u => ({ label: u.Name, onClick: () => onEdit(rows, owner, u.Id) }))}
        trigger={({ open, toggle }) => <button className="btn lg" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="user" />Assign owner</button>} />}
      <button className="btn lg" onClick={() => exportCsv(object, fields, rows)}><Icon name="upload" />Export CSV</button>
      <button className="btn lg" disabled={rows.length !== 2} title={rows.length !== 2 ? 'Select 2 records to merge' : undefined} onClick={onMerge}><Icon name="dup" />Merge</button>
      <button className="btn lg record-view-danger" onClick={onTrash}><Icon name="trash" />Move to trash</button>
      <span className="grow" />
      <button className="btn ghost lg" onClick={onClear}>Clear</button>
      {upd && <UpdateModal object={object} rows={rows} fields={fields} onApply={onEdit} onClose={() => setUpd(false)} />}
    </div>
  )
}
function UpdateModal({ object, rows, fields, onApply, onClose }) {
  const editable = fields.filter(f => !f.primary)
  const [key, setKey] = useState(editable[0].key)
  const [value, setValue] = useState(null)
  const f = editable.find(x => x.key === key)
  return (
    <Modal title={`Update ${nounOf(object, rows.length)}`} onClose={onClose} size="small" foot={<><span className="crm-meta grow">Each change is logged in the record's history.</span><button className="btn lg" onClick={onClose}>Back</button>
      <button className="btn primary lg" onClick={() => { onApply(rows, f, value); onClose() }}>Update</button></>}>
      <div className="record-view-form">
        <label className="record-view-field"><span>Field</span><Select className="input select record-view-input" aria-label="Field" value={key} onChange={e => { setKey(e.target.value); setValue(null) }}>{editable.map(x => <option key={x.key} value={x.key}>{x.label}</option>)}</Select></label>
        <label className="record-view-field"><span>New value</span><ValueInput f={f} value={value} onChange={setValue} /></label>
      </div>
    </Modal>
  )
}

/* Merge 2 records: pick each field's value, review what will change, then apply. The other record goes to trash, with Undo. */
export function MergeModal({ object, fields, a, b, onApply, onClose }) {
  const [keep, setKeep] = useState(a.Id)
  const [pick, setPick] = useState(() => Object.fromEntries(fields.map(f => { const va = getPath(a, f.key); return [f.key, va == null || va === '' ? 'b' : 'a'] })))
  const [review, setReview] = useState(false)
  const kept = keep === a.Id ? a : b, other = keep === a.Id ? b : a, title = r => getPath(r, primaryOf(object).key) || 'Untitled'
  const changes = fields.map(f => ({ f, value: getPath(pick[f.key] === 'a' ? a : b, f.key) })).filter(c => (c.value ?? null) !== (getPath(kept, c.f.key) ?? null))
  return (
    <Modal title={review ? 'Review merge' : `Merge 2 ${NOUN[object][1]}`} onClose={onClose} size="large" foot={review
      ? <><span className="grow" /><button className="btn lg" onClick={() => setReview(false)}>Back</button><button className="btn primary lg" onClick={() => { onApply(kept, other, changes); onClose() }}>Merge</button></>
      : <><span className="grow" /><button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" onClick={() => setReview(true)}>Review</button></>}>
      {review ? <ul className="record-view-summary">
        <li><Icon name="check" />Keep <b>{title(kept)}</b>.</li>
        {changes.map(c => <li key={c.f.key}><Icon name="edit" />Set {c.f.label} to <b>{display(c.f, c.value) || 'empty'}</b>{getPath(kept, c.f.key) != null && getPath(kept, c.f.key) !== '' ? <span className="crm-meta"> (now {display(c.f, getPath(kept, c.f.key))})</span> : null}.</li>)}
        {!changes.length && <li><Icon name="check" />No field changes. The kept record already has every value you picked.</li>}
        <li><Icon name="trash" />Move <b>{title(other)}</b> to trash. You can undo this.</li>
      </ul> : <>
        <fieldset className="record-view-keep"><legend>Record to keep</legend>
          {[a, b].map(r => <label key={r.Id}><input type="radio" name="keep" checked={keep === r.Id} onChange={() => setKeep(r.Id)} />{title(r)}</label>)}
        </fieldset>
        <table className="record-view-merge"><thead><tr><th scope="col">Field</th><th scope="col">{title(a)}</th><th scope="col">{title(b)}</th></tr></thead>
          <tbody>{fields.map(f => <tr key={f.key}><th scope="row">{f.label}</th>
            {['a', 'b'].map(k => { const r = k === 'a' ? a : b; return <td key={k}><label className={pick[f.key] === k ? 'on' : ''}><input type="radio" name={'m_' + f.key} checked={pick[f.key] === k} onChange={() => setPick(p => ({ ...p, [f.key]: k }))} /><FieldValue f={f} v={getPath(r, f.key)} /></label></td> })}
          </tr>)}</tbody></table>
      </>}
    </Modal>
  )
}

/* New record: the object's fields. Deals start at the first stage. */
export function NewRecordModal({ object, initialStage, onCreated, onClose, EntrySheet }) {
  const { dispatch } = useStore()
  useLocal() // a company made from the picker shows in its list at once
  const meta = OBJECTS[object]
  const [baseline] = useState(() => object === 'deal' ? { StageName: STAGES.includes(initialStage) ? initialStage : STAGES[0], CurrencyIsoCode: DEFAULT_ENTRY_CURRENCY } : {})
  const [vals, setVals] = useState(baseline)
  const formId = useId()
  const committed = useRef(false)
  const prim = primaryOf(object), ok = String(vals[prim.key] || '').trim().length > 0
  const create = () => {
    if (!ok || committed.current) return false
    committed.current = true
    const row = { Id: newId(object), raya: {}, ...(object === 'deal' ? { IsClosed: false, activity: [], roles: [], risks: [] } : {}) }
    Object.entries(vals).forEach(([k, v]) => { if (v == null || v === '') return; const [h, t] = k.split('.'); if (t) row[h] = { ...(row[h] || {}), [t]: v }; else row[h] = v })
    createRecord(dispatch, object, row); onCreated(row); onClose()
    return true
  }
  const label = `New ${meta.one.toLowerCase()}`
  const dirty = () => !committed.current && Object.entries(vals).some(([key, value]) =>
    String(value ?? '').trim() !== String(baseline[key] ?? '').trim())
  useUnsavedChanges(formId, flags.shell ? {
    label,
    scope: `overlay:${formId}`,
    dirty,
    discard: onClose,
    save: create,
    invalidFields: Number(!ok),
  } : null)
  const put = (key, v) => setVals(x => ({ ...x, [key]: v }))
  // In the sheet (user, 8 Dec 2026): an amount has its currency as a prefix (rupees by default), and a company can be created from the picker.
  const addCompany = (f, name) => {
    const row = { Id: newId('company'), Name: name, raya: {} }
    createRecord(dispatch, 'company', row, `created this company from New ${meta.one.toLowerCase()}`)
    put(f.key, row.Id)
  }
  const entryField = f => {
    if (EntrySheet && f.type === 'currency') return <MoneyField key={f.key} label={f.label} value={vals[f.key]} onChange={v => put(f.key, v)}
      currency={vals.CurrencyIsoCode || DEFAULT_ENTRY_CURRENCY} onCurrency={code => put('CurrencyIsoCode', code)} />
    if (EntrySheet && f.type === 'relation' && f.target === 'company') return <CompanyField key={f.key} label={f.label} value={vals[f.key]}
      options={optionsOf(f).map(o => ({ value: String(o.value), label: o.label }))} onChange={v => put(f.key, v)} onCreate={name => addCompany(f, name)} />
    return <label key={f.key} className="record-view-field">
      <span>{f.label}{f.primary ? ' (required)' : ''}</span><ValueInput f={f} value={vals[f.key]} inSheet={Boolean(EntrySheet)} onChange={v => put(f.key, v)} />
    </label>
  }
  const fields = <div className="record-view-form">{meta.fields.map(entryField)}</div>
  if (EntrySheet) return <EntrySheet title={label} onClose={onClose} onCreate={create}
    createDisabled={!ok} hasChanges={dirty}>{fields}</EntrySheet>
  return <Modal title={label} onClose={onClose} size="medium" foot={<><span className="grow" />
    <button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" disabled={!ok} onClick={create}>Create</button>
  </>}>{fields}</Modal>
}

/* ---------- Form: a view that adds records (9 Nov 2026, after Airtable form views). ----------
   It is a view like Table and Board: its fields are view.formFields (JSON, saved with the view), else every field a person can type.
   Formula and computed fields are never on a form. Submit creates the record the same way New does (createRecord), so it shows in the
   list, the board and search at once. Required: the record's name. onFields(keys) saves the field list on the view. */
export function FormView({ object, view, onFields, onCreated }) {
  const { dispatch } = useStore()
  const meta = OBJECTS[object], prim = primaryOf(object)
  const typable = fieldsAllOf(object).filter(f => f.type !== 'formula' && !f.ro && !f.render)
  const keys = Array.isArray(view.formFields) && view.formFields.length ? view.formFields : typable.map(f => f.key)
  const shown = typable.filter(f => f.primary || keys.includes(f.key))
  const blank = () => object === 'deal' ? { StageName: STAGES[0] } : {}
  const [vals, setVals] = useState(blank), [editing, setEditing] = useState(false)
  const ok = String(vals[prim.key] || '').trim().length > 0
  const submit = e => {
    e.preventDefault(); if (!ok) return
    const row = { Id: newId(object), raya: {}, ...(object === 'deal' ? { IsClosed: false, activity: [], roles: [], risks: [] } : {}) }
    Object.entries(vals).forEach(([k, v]) => { if (v == null || v === '') return; const [h, t] = k.split('.'); if (t) row[h] = { ...(row[h] || {}), [t]: v }; else row[h] = v })
    createRecord(dispatch, object, row); onCreated(row); setVals(blank())
  }
  const toggle = k => onFields(keys.includes(k) ? keys.filter(x => x !== k) : typable.filter(f => [...keys, k].includes(f.key)).map(f => f.key))
  return (
    <div className="form-view">
      <form className="form-view-card" onSubmit={submit} aria-label={`New ${meta.one.toLowerCase()} form`}>
        <div className="form-view-head"><h2>New {meta.one.toLowerCase()}</h2><p className="muted">Each answer adds 1 {meta.one.toLowerCase()} to {meta.label}. Fields marked required must be filled.</p></div>
        {shown.map(f => <label key={f.key} className="record-view-field"><span>{f.label}{f.primary ? ' (required)' : ''}</span>
          <ValueInput f={f} value={vals[f.key]} onChange={v => setVals(x => ({ ...x, [f.key]: v }))} /></label>)}
        <div className="form-view-foot"><button className="btn primary lg" disabled={!ok}>Submit</button></div>
      </form>
      <aside className="form-view-fields" aria-label="Fields on this form">
        <div className="row gap8"><b className="grow">Fields on the form</b><button className="link-button" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit'}</button></div>
        {editing ? <ul className="form-view-list">{typable.map(f => <li key={f.key}><label className="row gap8"><input type="checkbox" checked={f.primary || keys.includes(f.key)} disabled={f.primary} onChange={() => toggle(f.key)} />{f.label}{f.primary && <small className="muted">required</small>}</label></li>)}</ul>
          : <p className="muted small">{shown.length} of {typable.length} fields. Formulas are worked out, so they are never asked.</p>}
      </aside>
    </div>
  )
}

/* ---------- Board: 1 column per value of a select field. Drag a card, or use its Move to menu. ---------- */
export function Board({ object, rows, field, onMove, onOpen, onOpenFull }) {
  const [over, setOver] = useState(null)
  const amount = OBJECTS[object].fields.find(f => f.type === 'currency')
  const cols = [...optionsOf(field).map(o => o.value), ...(rows.some(r => getPath(r, field.key) == null || getPath(r, field.key) === '') ? [''] : [])]
  const sum = list => list.reduce((n, r) => n + (Number(getPath(r, amount?.key || '')) || 0), 0)
  const prim = primaryOf(object)
  const drop = (e, col) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'), r = rows.find(x => x.Id === id); if (r && (getPath(r, field.key) ?? '') !== col) onMove(r, field, col || null) }
  return (
    <div className="record-board" aria-label={`Board grouped by ${field.label}`}>
      {cols.map(col => { const list = rows.filter(r => (getPath(r, field.key) ?? '') === col); return (
        <section key={col || '_empty'} className={'record-board-col' + (over === col ? ' over' : '')} aria-label={`${display(field, col) || 'Empty'}, ${list.length}`}
          onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(col) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null) }} onDrop={e => drop(e, col)}>
          <h2 className="record-board-heading"><FieldValue f={field} v={col || null} /><span className="crm-meta">{list.length}</span>{amount && <span className="crm-meta record-board-summary">{display(amount, sum(list))}</span>}</h2>
          <ul className="record-board-list">
            {list.map(r => <li key={r.Id} className="record-board-card" draggable onDragStart={e => { e.dataTransfer.setData('text/plain', r.Id); e.dataTransfer.effectAllowed = 'move' }}>
              <div className="row gap8">{onOpenFull
                ? <a className="record-board-title grow" href={'#' + recordPath(object, r.Id)}
                  onClick={event => { if (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) { event.preventDefault(); onOpen(r.Id) } }}
                  onKeyDown={event => {
                    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') { event.preventDefault(); onOpenFull(r.Id) }
                    else if ([' ', 'o', 'O'].includes(event.key)) { event.preventDefault(); onOpen(r.Id) }
                    else if (['m', 'M'].includes(event.key)) {
                      const move = event.currentTarget.parentElement?.querySelector('[aria-haspopup="menu"]')
                      if (move) { event.preventDefault(); move.click() }
                    }
                  }}>{getPath(r, prim.key) || 'Untitled'}</a>
                : <button className="record-board-title grow" onClick={() => onOpen(r.Id)}>{getPath(r, prim.key) || 'Untitled'}</button>}
                <Menu align="right" width={220} items={[{ heading: 'Move to' }, ...cols.filter(c => c !== col).map(c => ({ label: display(field, c) || 'Empty', onClick: () => onMove(r, field, c || null) }))]}
                  trigger={({ open, toggle }) => <button className="icon-button record-view-inline-button" aria-label={`Move ${getPath(r, prim.key)}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dotsH" /></button>} /></div>
              {OBJECTS[object].fields.filter(f => !f.primary && f.key !== field.key).slice(0, 3).map(f => getPath(r, f.key) != null && getPath(r, f.key) !== '' ? <div key={f.key} className="record-board-line"><span className="crm-meta">{f.label}</span><FieldValue f={f} v={getPath(r, f.key)} /></div> : null)}
            </li>)}
            {!list.length && <li className="record-board-empty">Drop here</li>}
          </ul>
        </section>
      ) })}
    </div>
  )
}

/* ---------- Record page tabs ---------- */
const RECORD_TABS = [['overview', 'Overview'], ['emails', 'Emails'], ['meetings', 'Meetings'], ['notes', 'Notes'], ['tasks', 'Tasks'], ['files', 'Files']]
// extra: [[id, label, count]] inserted after Overview (the deal page passes Qualification, 22 Oct 2026).
function revealRecordTab(strip, tab) {
  const list = strip.getBoundingClientRect()
  const link = tab.getBoundingClientRect()
  if (link.right > list.right) strip.scrollLeft += link.right - list.right
  if (link.left < list.left) strip.scrollLeft += link.left - list.left
}
export function RecordTabs({ object, row, tab, onTab, extra = [], hrefFor, meetingItems }) {
  const s = useLocal(), { state } = useStore()
  const n = { emails: emailsOf(object, row).length, meetings: (meetingItems ?? meetingsOf(object, row)).length, notes: notesOf(object, row, s).length, tasks: allTasks(state, object, row, s, Boolean(hrefFor)).filter(t => !t.done).length, files: filesOf(object, row, s).length, ...Object.fromEntries(extra.map(([id, , c]) => [id, c])) }
  const tabs = [RECORD_TABS[0], ...extra.map(([id, label]) => [id, label]), ...RECORD_TABS.slice(1)]
  const navigation = useRef(null)
  useEffect(() => {
    const strip = navigation.current
    const active = strip?.querySelector('[aria-current="page"]')
    if (active) revealRecordTab(strip, active)
  }, [tab])
  const icons = { overview: 'record', emails: 'mail', meetings: 'meet', notes: 'notes', tasks: 'task', files: 'file' }
  if (hrefFor) return <nav ref={navigation} data-workspace-tabs="" data-detail-tabs="" aria-label="Record sections"
    onFocusCapture={event => {
      if (event.target instanceof HTMLAnchorElement) revealRecordTab(event.currentTarget, event.target)
    }}>
    {tabs.map(([id, label]) => <DetailLink key={id} path={hrefFor(id)} onOpen={() => onTab(id)} aria-current={id === tab ? 'page' : undefined}>
      <RayaIcon name={icons[id]} size="sm" variant={id === tab ? 'bold' : 'linear'} />{label}
      {n[id] > 0 && <span data-detail-tab-count="">{n[id]}</span>}
    </DetailLink>)}
  </nav>
  return (
    <Tabs variant="line" className="record-page-tabs" label="Record sections" value={tab} onChange={onTab} tabs={tabs.map(([id, label]) => ({ id, label, count: n[id] || 0 }))} />
  )
}
export function EmailsTab({ object, row, open, hrefFor, onOpen }) {
  const list = emailsOf(object, row)
  useEffect(() => { if (open) document.getElementById('em-' + open)?.scrollIntoView({ block: 'center' }) }, [open])
  if (!list.length) return <p className="crm-none">No emails with this {OBJECTS[object].one.toLowerCase()} yet. Raya adds them from your connected inbox.</p>
  if (hrefFor) return <ul className="record-view-mail" data-detail-mail="">
    {list.map(email => <li key={email.id} id={'em-' + email.id} className={open === email.id ? 'highlight' : undefined}>
      <DetailLink path={hrefFor(email.id)} onOpen={event => onOpen(email.id, event.currentTarget)} data-detail-mail-link="">
        <span data-detail-row-tile=""><RayaIcon name="mail" size="sm" variant="bold" /></span>
        <span data-detail-mail-copy=""><strong>{email.subject}</strong><span>{email.from} · {email.snippet}</span>
          {email.system && <span>Automated sender</span>}
        </span>
        <time dateTime={email.at}>{fmtDate(email.at.slice(0, 10))}</time>
        <RayaIcon name="right" size="sm" />
      </DetailLink>
    </li>)}
  </ul>
  return (
    <ul className="record-view-mail">
      {list.map(e => <li key={e.id} id={'em-' + e.id} className={(e.system ? 'sys ' : '') + (open === e.id ? 'highlight' : '')}>
        <div className="row gap8"><b className="truncate">{e.from}</b><span className="crm-meta truncate">{e.email}</span><span className="grow" /><time className="crm-meta" dateTime={e.at}>{fmtDate(e.at.slice(0, 10))}</time></div>
        <div className="record-view-subject">{e.subject}</div>
        <p className="record-view-snip">{e.snippet}</p>
        <div className="crm-meta">To {e.to}</div>
        {e.system && <div className="record-view-skip"><Icon name="shield" />Skipped by Raya: automated sender. Not added as a person.</div>}
      </li>)}
    </ul>
  )
}
export function MeetingsTab({ object, row, onOpen, hrefFor, items }) {
  const { go } = useStore()
  const list = items ?? meetingsOf(object, row)
  if (!list.length) return <p className="crm-none">No meetings yet. Meetings on your calendar with these people show here.</p>
  return <ul className="crm-list">{list.map(m => {
    const content = hrefFor ? <><span data-detail-row-tile=""><RayaIcon name="meet" variant="bold" size="sm" /></span>
      <span className="grow truncate">{m.title}</span><span className="crm-meta">{fmtDate(m.at.slice(0, 10))}, {fmtClock(m.at)}</span><RayaIcon name="right" size="sm" /></>
      : <><Icon name="meet" /><span className="grow truncate">{m.title}</span><span className="crm-meta">{fmtDate(m.at.slice(0, 10))}, {fmtClock(m.at)}</span><Icon name="right" /></>
    return <li key={m.id}>{hrefFor ? <DetailLink className="crm-row" path={hrefFor(m.id)} onOpen={event => onOpen(m.id, event.currentTarget)}>{content}</DetailLink>
      : <button className="crm-row" onClick={() => onOpen ? onOpen(m.id) : go('/meetings/' + m.id)}>{content}</button>}</li>
  })}</ul>
}
export function NotesTab({ object, row, guardDraft, readOnly }) {
  const s = useLocal(), { state, notify } = useStore()
  const [text, setText] = useState('')
  const m = /@(\w*)$/.exec(text), people = m ? USERS.filter(u => u.Name.toLowerCase().startsWith(m[1].toLowerCase())) : []
  const form = useId()
  const save = () => {
    if (!text.trim() || readOnly) return false
    addNote(row.Id, { id: newId('n'), by: 'You', at: new Date().toISOString(), text: text.trim() })
    setText(''); notify('Note added.')
    return true
  }
  useUnsavedChanges(form, guardDraft && !readOnly ? {
    scope: 'page', label: 'the note', dirty: () => Boolean(text.trim()), discard: () => setText(''), save,
  } : null)
  return (
    <div className="record-view-notes">
      {!readOnly && <><label className="sr-only" htmlFor="record-view-note">New note</label>
      <textarea id="record-view-note" className="input record-view-textarea" rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="Write a note. Type @ to mention a teammate." />
      {people.length > 0 && <ul className="record-view-mention" role="listbox" aria-label="Mention a teammate">{people.map(u => <li key={u.Id}><button role="option" aria-selected="false" onClick={() => setText(t => t.replace(/@\w*$/, '@' + u.Name + ' '))}><i className="crm-field-avatar" aria-hidden="true">{u.Name[0]}</i>{u.Name}</button></li>)}</ul>}
      <div className="row gap8"><span className="grow" /><button className="btn primary lg" disabled={!text.trim()} onClick={save}>Add note</button></div></>}
      <ul className="record-view-notelist">{notesOf(object, row, s).map(n => <li key={n.id}><div className="row gap8"><b>{n.by}</b><span className="crm-meta">{rel(n.at)}</span>{n.on && <span className="crm-meta">on {titleOf(state, 'company', n.on)}</span>}</div><p>{n.text}</p></li>)}</ul>
    </div>
  )
}
/* Every task on a record (8 Nov 2026): the CRM's open and closed tasks from its deals' activity (a company: all its deals; a person: their
   company's deals) plus tasks added here. Ticking a CRM task done is kept locally, like a Raya one. */
function allTasks(state, object, row, s, modern) {
  const company = object === 'company' ? row.Id : object === 'person' ? row.AccountId : null
  const deals = object === 'deal' ? [row] : company ? (modern ? recordsOf(state, 'deal').filter(deal => !isTrashed(deal.Id)) : state.opps || []).filter(o => o.AccountId === company) : []
  const crm = deals.flatMap(d => (d.activity || []).filter(x => x.TaskSubtype === 'Task' && x.Subject).map(x => ({ id: x.Id, title: x.Subject, due: x.ActivityDate || null,
    owner: x.OwnerId || d.OwnerId, done: !!x.IsClosed || s.done.includes(x.Id), deal: object === 'deal' ? null : d.Name })))
  const mine = tasksOf(object, row, s)
  return [...crm, ...mine.filter(t => !crm.some(c => c.id === t.id))]
}
/* Tasks (8 Nov 2026, Mothi: "even more simple and scalable"). 1 line to add: type, Enter. Due and owner are 2 chips in that line with
   quick picks, so nobody types a date. Open tasks sort by due date, overdue first; done ones fold under Done. */
const dueIn = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d.toISOString()) }
const DUE_PICKS = [['Today', 0], ['Tomorrow', 1], ['In 3 days', 3], ['Next week', 7], ['In 2 weeks', 14]]
const dueText = (d, today) => !d ? null : d < today ? 'Overdue · ' + fmtDate(d).replace(/ \d{4}$/, '') : d === today ? 'Today' : d === dueIn(1) ? 'Tomorrow' : fmtDate(d).replace(/ \d{4}$/, '')
const userName = id => USERS.find(u => u.Id === id)?.Name || 'Unassigned'
export function TasksTab({ object, row, modern, readOnly }) {
  const s = useLocal(), { state, notify } = useStore()
  const [title, setTitle] = useState(''), [due, setDue] = useState(null), [owner, setOwner] = useState(row.OwnerId || USERS[0].Id)
  const [showDone, setShowDone] = useState(false)
  const today = dueIn(0)
  const all = allTasks(state, object, row, s, modern)
  const open = all.filter(t => !t.done).sort((a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : 1), done = all.filter(t => t.done)
  const add = () => { if (!title.trim()) return; addTask(row.Id, { id: newId('t'), title: title.trim(), due, owner }); setTitle(''); setDue(null); notify('Task added.') }
  const dueChip = <Menu width={200} items={[...DUE_PICKS.map(([l, n]) => ({ label: l, meta: fmtDate(dueIn(n)).replace(/ \d{4}$/, ''), check: due === dueIn(n), onClick: () => setDue(dueIn(n)) })), '-', { label: 'No due date', check: !due, onClick: () => setDue(null) }]}
    trigger={({ open: on, toggle }) => <button className={'task-chip' + (due ? ' set' : '')} aria-haspopup="menu" aria-expanded={on} aria-label={'Due: ' + (dueText(due, today) || 'none')} onClick={toggle}><Icon name="calendar" />{dueText(due, today) || 'Due'}</button>} />
  const ownerChip = <Menu width={200} align="right" items={USERS.map(u => ({ label: u.Name, check: owner === u.Id, onClick: () => setOwner(u.Id) }))}
    trigger={({ open: on, toggle }) => <button className="task-chip set" aria-haspopup="menu" aria-expanded={on} aria-label={'Owner: ' + userName(owner)} onClick={toggle}><i className="task-avatar" aria-hidden="true">{userName(owner)[0]}</i>{userName(owner).split(' ')[0]}</button>} />
  const item = t => <li key={t.id} className={'task-row' + (t.done ? ' done' : '')}>
    <label className="task-title"><input type="checkbox" checked={t.done} disabled={readOnly} onChange={() => toggleDone(t.id)} aria-label={(t.done ? 'Reopen: ' : 'Done: ') + t.title} /><span>{t.title}</span>{t.deal && <small className="task-deal">{t.deal}</small>}</label>
    {t.due && <span className={'task-due' + (!t.done && t.due < today ? ' late' : '')}>{dueText(t.due, today)}</span>}
    <i className="task-avatar" title={userName(t.owner)} aria-label={'Owner: ' + userName(t.owner)}>{userName(t.owner)[0]}</i>
  </li>
  return (
    <div className="record-view-tasks">
      {!readOnly && <div className="task-add">
        <Icon name="plus" />
        <input aria-label="Add a task" placeholder="Add a task, then press Enter" value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add() }} />
        {dueChip}{ownerChip}
      </div>}
      {!all.length ? <p className="crm-none">No tasks yet. Add the next step above.</p> : <>
        {open.length > 0 ? <ul className="task-list" aria-label="Open tasks">{open.map(item)}</ul> : <p className="crm-none">All done.</p>}
        {done.length > 0 && <button className="task-done-toggle" aria-expanded={showDone} onClick={() => setShowDone(v => !v)}><Icon name={showDone ? 'chevUp' : 'chev'} />Done · {done.length}</button>}
        {showDone && done.length > 0 && <ul className="task-list" aria-label="Done tasks">{done.map(item)}</ul>}
      </>}
    </div>
  )
}
const size = b => b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'
export function FilesTab({ object, row, readOnly }) {
  const s = useLocal(), { notify } = useStore(), inp = useRef(null)
  const list = filesOf(object, row, s)
  return (
    <div>
      <div className="row gap8"><span className="crm-meta grow">{list.length} {list.length === 1 ? 'file' : 'files'}</span>
        {!readOnly && <><input ref={inp} type="file" hidden onChange={e => { const f = e.target.files?.[0]; if (f) { addFile(row.Id, { id: newId('fl'), name: f.name, size: f.size, by: 'You', at: new Date().toISOString() }); notify(`${f.name} added.`) } e.target.value = '' }} />
        <button className="btn lg" onClick={() => inp.current?.click()}><Icon name="upload" />Upload</button></>}</div>
      {!list.length ? <p className="crm-none">No files yet.</p> : <ul className="crm-list">{list.map(f => <li key={f.id} className="crm-row static"><Icon name="file" /><span className="grow truncate">{f.name}</span><span className="crm-meta">{size(f.size)}</span><span className="crm-meta">{f.by}, {rel(f.at)}</span></li>)}</ul>}
    </div>
  )
}

/* ---------- Field history: old values with who, when and the source; Restore becomes a suggestion in Approvals ---------- */
export function HistoryButton({ object, row, f, onRestore, autoOpen }) {
  const { state } = useStore()
  const [open, setOpen] = useState(false), [confirm, setConfirm] = useState(null)
  const ref = useRef(null)
  // autoOpen: the History link in a provenance popover lands here with this field's history open (22 Oct 2026).
  useEffect(() => { if (autoOpen) { setOpen(true); ref.current?.scrollIntoView?.({ block: 'center' }) } }, [autoOpen])
  useEffect(() => {
    if (!open) return
    const off = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const k = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', off); window.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', off); window.removeEventListener('keydown', k) }
  }, [open])
  const live = historyOf(state, object, row.Id).filter(h => h.field === f.key && h.from != null && h.from !== '')
    .map(h => ({ id: h.id, value: h.from, by: h.edited ? 'You, editing Raya\'s suggestion' : h.source?.kind === 'undo' ? 'You, undoing Raya\'s change' : h.by === 'raya' ? 'Raya, approved by ' + (h.approvedBy && h.approvedBy !== state.user?.Id ? userName(h.approvedBy) : 'you') : 'You', at: h.at, quote: h.source?.quote, source: h.source ? sourceLine(h.source) : 'Edited in Raya' }))
  const seeded = olderValues(object, row).filter(x => x.field === f.key).map((x, i) => ({ id: 'old' + i, ...x }))
  const list = [...live, ...seeded].filter(x => x.value !== getPath(row, f.key))
  return (
    <span className="record-view-hist" ref={ref}>
      <button className="icon-button record-view-inline-button" aria-label={`History of ${f.label}`} aria-expanded={open} onClick={() => setOpen(o => !o)}><Icon name="history" />{list.length > 0 && <span className="record-view-dot" aria-hidden="true" />}</button>
      {open && <div className="record-view-popover record-view-histpop" role="dialog" aria-label={`${f.label} history`}>
        <div className="record-view-field-heading"><b>{f.label}</b><span className="crm-meta">Now {display(f, getPath(row, f.key)) || 'empty'}</span></div>
        {!list.length ? <p className="crm-none">No older values.</p> : <ol>{list.map(x => <li key={x.id}>
          <div className="row gap8"><span className="grow"><FieldValue f={f} v={x.value} /></span>{onRestore && <button className="btn lg" onClick={() => { setOpen(false); setConfirm(x) }}><Icon name="undo" />Restore</button>}</div>
          <div className="crm-meta">{x.by}, {rel(x.at)}{x.source ? `. ${x.source}` : ''}</div>
          {x.quote && <blockquote className="suggestion-quote">{x.quote}</blockquote>}
        </li>)}</ol>}
      </div>}
      {confirm && <Modal title="Restore old value" onClose={() => setConfirm(null)} size="small" foot={<><span className="grow" /><button className="btn lg" onClick={() => setConfirm(null)}>Back</button><button className="btn primary lg" onClick={() => { onRestore(f, confirm); setConfirm(null) }}>Suggest restore</button></>}>
        <ul className="record-view-summary">
          <li><Icon name="undo" />Set {f.label} back to <b>{display(f, confirm.value)}</b>.</li>
          <li><Icon name="history" />Now {display(f, getPath(row, f.key)) || 'empty'}. I add this to Approvals. Nothing changes until you approve it.</li>
        </ul>
      </Modal>}
    </span>
  )
}

/* ---------- Renewal block: renewal date, contract value, health with 3 reasons that open their source ---------- */
export function RenewalBlock({ object, row, renewal }) {
  const { go } = useStore()
  const amount = OBJECTS.deal.fields.find(f => f.key === 'Amount')
  const days = Math.round((Date.parse(renewal.date + 'T00:00:00') - Date.now()) / 864e5)
  const tone = renewal.score == null ? '' : renewal.score >= 75 ? 'tone-good' : renewal.score >= 50 ? 'tone-warning' : 'tone-bad'
  return (
    <section className="record-page-sec record-view-renew" aria-labelledby="rp-renew">
      <h2 id="rp-renew" className="record-page-heading"><Icon name="sync" />Renewal</h2>
      <dl className="record-view-key-values">
        <div><dt>Renewal date</dt><dd>{fmtDate(renewal.date)} <span className="crm-meta">{days >= 0 ? `in ${days} days` : `${-days} days ago`}</span></dd></div>
        <div><dt>Contract value</dt><dd>{renewal.contractValue != null ? display(amount, renewal.contractValue) : 'Not set'}</dd></div>
        <div><dt>Renewal amount</dt><dd>{display(amount, row.Amount) || 'Not set'}</dd></div>
        <div><dt>Health</dt><dd>{renewal.score != null ? <span className={'record-view-health ' + tone}><b>{renewal.score}</b> / 100</span> : 'Not scored yet'}</dd></div>
      </dl>
      {renewal.reasons.length > 0 ? <ul className="record-view-reasons">{renewal.reasons.map((x, i) => <li key={i}>
        <Icon name={x.tone === 'good' ? 'check' : 'warn'} className={x.tone === 'good' ? 'record-view-good' : 'record-view-warn'} /><span className="grow">{x.text}</span>
        <button className="link-button record-view-src" onClick={() => go(x.link.kind === 'meeting' ? '/meetings/' + x.link.id : recordPath(object, row.Id) + '?tab=emails&thread=' + x.link.id)}><Icon name={x.link.kind === 'meeting' ? 'meet' : 'mail'} />{x.link.label}</button>
      </li>)}</ul> : <p className="crm-none">I score health once I have read emails and meetings for this company.</p>}
    </section>
  )
}

/* ---------- Provenance mark (Proposed 22 Oct 2026; after Monaco's Reasoning and Sources popover and Attio's autofill icon) ----------
   1 small mark next to a value says who set it: a spark for a value Raya set and you approved, a lock for a value you set (Pinned:
   Raya can suggest, never overwrite), an upload arrow for an imported value. AI column answers use the spark too. 1 click opens
   the quote, who said it and when, the reason, the approval, and links to History and the source. The 14px icon sits in a 32px
   button with -6px margins: a 32px hit area that takes 20px of layout, so the mark never moves the row. The popover is fixed on <body>, so a table
   cell's overflow never clips it and it follows its trigger on scroll. Escape or a click outside closes it. */
const MARK = { raya: ['spark', 'Set by Raya'], you: ['lock', 'Pinned'], import: ['upload', 'Imported'], answer: ['spark', 'Raya answer'] }
const TIP = { raya: 'Set by Raya, approved by you. Click for why.', you: 'You set this. Raya can suggest, never overwrite.', import: 'Imported. Click for where from.', answer: 'Raya answer. Click for why.' }
const day = at => at ? fmtDate(String(at).slice(0, 10)) : ''
export function ProvMark({ p, kind = p?.kind, object, row, label, onHistory, onOpenSource }) {
  const { go } = useStore()
  const [pos, setPos] = useState(null)
  const btn = useRef(null), box = useRef(null)
  useEffect(() => {
    if (!pos) return
    const off = e => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) setPos(null) }
    // Scroll or resize: follow the trigger (a scroll into view right after opening must not close it).
    const away = e => { if (!box.current?.contains(e.target) && btn.current) setPos(place()) }
    const k = e => { if (e.key === 'Escape') { setPos(null); btn.current?.focus() } }
    document.addEventListener('mousedown', off); window.addEventListener('keydown', k); window.addEventListener('scroll', away, true); window.addEventListener('resize', away)
    return () => { document.removeEventListener('mousedown', off); window.removeEventListener('keydown', k); window.removeEventListener('scroll', away, true); window.removeEventListener('resize', away) }
  }, [pos])
  if (!p || !MARK[kind]) return null
  function place() {
    const r = btn.current.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16), left = Math.max(8, Math.min(r.left - 8, window.innerWidth - w - 8))
    // Runtime geometry as variables; .provenance-popover places itself from them (styles/crm.css).
    return { '--popover-left': left + 'px', '--popover-width': w + 'px', ...(window.innerHeight - r.bottom > 280 ? { '--popover-top': r.bottom + 6 + 'px' } : { '--popover-bottom': window.innerHeight - r.top + 6 + 'px' }) }
  }
  const toggle = e => { e.stopPropagation(); setPos(pos ? null : place()) }
  const ref = p.source && object && row ? sourceRef(object, row, p.source) : null
  const open = r => {
    setPos(null)
    if (onOpenSource) onOpenSource(r, btn.current)
    else if (r.meeting) go('/meetings/' + r.meeting)
    else go(recordPath(object, row.Id) + '?tab=' + r.tab + (r.thread ? '&thread=' + r.thread : ''))
  }
  const [icon, title] = MARK[kind]
  return (
    <>
      <button ref={btn} type="button" className={'provenance-mark ' + kind} aria-label={`${label ? label + ': ' : ''}${title}. Details`} title={TIP[kind]} aria-expanded={!!pos} aria-haspopup="dialog"
        onClick={toggle} onKeyDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}><Icon name={icon} /></button>
      {pos && createPortal(
        <div ref={cssVars(pos, box)} className="provenance-popover" role="dialog" aria-label={`${title}${label ? ', ' + label : ''}`}>
          {/* 9 Nov 2026: 1 quote block, the source as its caption (it was a 24px meeting chip, so 2 lines spilled out of it). */}
          <div className="provenance-head"><Icon name={icon} /><b className="grow">{title}</b>{label && <span className="provenance-field truncate">{label}</span>}</div>
          {(p.quote || (p.source && kind !== 'import')) && <figure className="provenance-quote">
            {p.quote && <blockquote>{p.quote}</blockquote>}
            {p.source && kind !== 'import' && <figcaption>{p.source.kind === 'note' ? `Note from ${p.source.from}${p.source.at ? ' · ' + rel(p.source.at) : ''}` : sourceLine(p.source)}</figcaption>}
          </figure>}
          {kind === 'you' && <p className="provenance-why">You set this{p.at ? ' on ' + day(p.at) : ''}. Raya can suggest, never overwrite.</p>}
          {kind === 'import' && <p className="provenance-why">Imported from {p.source || 'a file'}{p.at ? ' on ' + day(p.at) : ''}. Raya can suggest changes. You approve each one.</p>}
          {p.why && <p className="provenance-why">{p.why}</p>}
          {kind === 'raya' && <p className="provenance-ok"><Icon name="check" />Approved by you{p.at ? ', ' + day(p.at) : ''}{p.edited ? ', after your edit' : ''}</p>}
          {kind === 'answer' && <p className="provenance-ok"><Icon name="info" />Read only. This column never changes a field.</p>}
          <div className="provenance-links">
            {onHistory && <button type="button" className="btn sm" onClick={() => { setPos(null); onHistory() }}><Icon name="history" />History</button>}
            {ref && <button type="button" className="btn sm" onClick={() => open(ref)}><Icon name="link" />Open source</button>}
          </div>
        </div>, document.body)}
    </>
  )
}

/* An AI column answer as a chip: Yes green, No grey, Unknown neutral, anything else plain. */
export function AiChip({ a }) {
  const tone = a.unknown ? 'unknown-value' : a.value === 'Yes' ? 'yes' : a.value === 'No' ? 'no' : 'val'
  return <span className={'ai-column-chip ' + tone} title={a.quote || a.why}>{a.value}</span>
}

/* ---------- Add AI column (Proposed 22 Oct 2026; after Monaco's "?" columns, Attio's AI attribute, Clarify's cost per row) ----------
   Type a question, pick the answer type, see the cost and a dry run on 3 rows, then Add. The column lives in the view. */
export function AiColumnModal({ object, rows, onAdd, onClose }) {
  const [q, setQ] = useState(''), [type, setType] = useState('yesno'), [opts, setOpts] = useState(''), [dry, setDry] = useState(null)
  const options = opts.split(',').map(x => x.trim()).filter(Boolean)
  const col = { q: q.trim().replace(/\?+$/, ''), type, ...(type === 'pick' ? { options } : {}) }
  const ok = col.q.length > 2 && (type !== 'pick' || options.length >= 2)
  const cost = aiCost(rows.length), prim = primaryOf(object)
  const change = fn => v => { fn(v); setDry(null) }
  return (
    <Modal title="Add AI column" onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn lg" onClick={onClose}>Cancel</button>
      <button className="btn primary lg" disabled={!ok} onClick={() => { onAdd({ id: newId('ai'), ...col }); onClose() }}>Add column</button></>}>
      <div className="record-view-form">
        <label className="record-view-field"><span>Question</span><input className="input" autoFocus value={q} placeholder="Uses Salesforce today?" onChange={e => change(setQ)(e.target.value)} /></label>
        <div className="record-view-field"><span id="ai-type">Answer type</span>
          <Segmented mode="pressed" className="ai-column-segment" labelledBy="ai-type" value={type} onChange={id => change(setType)(id)} opts={AI_TYPES.map(([id, l]) => ({ id, label: l }))} /></div>
        {type === 'pick' && <label className="record-view-field"><span>Options, separated by commas</span><input className="input" value={opts} placeholder="HubSpot, Salesforce, Pipedrive" onChange={e => change(setOpts)(e.target.value)} /></label>}
        <p className="ai-column-cost"><Icon name="wallet" />About {cost.per} credit a row, {cost.rows} {cost.rows === 1 ? 'row' : 'rows'}: {cost.total} {cost.total === 1 ? 'credit' : 'credits'}</p>
        <p className="crm-meta ai-column-note">Raya answers from each record's emails, meetings and notes. No evidence means Unknown. It never changes a field.</p>
        {!dry ? <div className="row gap8"><button className="btn lg" disabled={!ok || !rows.length} onClick={() => setDry(rows.slice(0, 3).map(r => ({ r, a: aiAnswer(col, object, r) })))}><Icon name="play" />Try 3 rows</button><span className="crm-meta">Dry run, no credits used</span></div>
          : <div className="ai-column-dry" aria-label="Dry run on 3 rows"><div className="crm-meta">Dry run on {dry.length} {dry.length === 1 ? 'row' : 'rows'}</div>
            <ul>{dry.map(({ r, a }) => <li key={r.Id}><span className="grow truncate">{getPath(r, prim.key)}</span><AiChip a={a} /><span className="crm-meta ai-column-why truncate" title={a.why}>{a.why}</span></li>)}</ul></div>}
      </div>
    </Modal>
  )
}

/* ---------- Stage gate (Proposed 22 Oct 2026; after Dreamhub's blocked move and Clarify's Loss reason on Lost) ----------
   A move into a stage whose required fields are empty waits here: fill them, then Move completes it. Cancel leaves the stage.
   Closed Lost always asks for a loss reason (Pick 1 plus details; details are required for Other). */
export function StageGateModal({ row, stage, gate, onMove, onClose }) {
  const [vals, setVals] = useState({}), [reason, setReason] = useState(''), [note, setNote] = useState('')
  const filled = f => { const v = vals[f.key]; return v != null && v !== '' && !(f.type === 'currency' && !(Number(v) > 0)) }
  const ok = gate.fields.every(filled) && (!gate.loss || (reason && (reason !== 'Other' || note.trim())))
  const names = gate.fields.map(f => f.label.toLowerCase())
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]
  const go = () => ok && onMove({ fields: gate.fields.map(f => [f, vals[f.key]]), lossReason: reason || null, closeNote: note.trim() || null })
  return (
    <Modal title={`Move to ${stage}`} onClose={onClose} size="small" foot={<><span className="grow" /><button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" disabled={!ok} onClick={go}>Move</button></>}>
      <div className="record-view-form suggestion-gate" onKeyDown={e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); go() } }}>
        <p className="provenance-why">{gate.fields.length ? <>{stage} needs {list} first. {row.Name} has {gate.fields.length === 1 ? 'it' : 'them'} empty.</> : <>Say why {row.Name} was lost. Pick 1 reason.</>}</p>
        {gate.fields.map(f => <label key={f.key} className="record-view-field"><span>{f.label}</span><ValueInput f={f} value={vals[f.key]} onChange={v => setVals(x => ({ ...x, [f.key]: v }))} /></label>)}
        {gate.loss && <>
          <div className="record-view-field"><span>Loss reason</span><Select className="input select record-view-input" aria-label="Loss reason" value={reason} onChange={e => setReason(e.target.value)}>
            <option value="">Choose</option>{LOSS_REASONS.map(x => <option key={x} value={x}>{x}</option>)}</Select></div>
          <label className="record-view-field"><span>Details{reason === 'Other' ? '' : ' (optional)'}</span><input className="input" value={note} placeholder="What the buyer said" onChange={e => setNote(e.target.value)} /></label>
        </>}
      </div>
    </Modal>
  )
}
