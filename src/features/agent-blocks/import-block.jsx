/* Import in chat, rebuilt (client, seventh session: "the dropdowns and steps look messed up; handle several files; non-matching
   fields; error cases; maybe a side panel"). One card, three moments:

     1. Source   one drop zone (several files at once, drag or browse), Paste rows with a live "found 3 rows" read-out, other CRMs as
                 app tiles. Files that cannot be used say why, in the file's own row (wrong type, empty, too big, unreadable).
     2. Review   files as removable rows; one summary line (new, duplicates, fixed, skipped); columns as quiet "matched" chips with
                 only the unmatched ones asking for a choice; a missing required column blocks Import with one plain line; the first
                 issues listed with their row; a 3-row preview in Raya's fields. "Review all rows" opens a side panel with every
                 row, its status and why, filterable.
     3. Done     the result, Undo, and the skipped rows as a CSV to fix and bring back.

   Contract (unchanged for the two callers): b = { object, fields:[{ value, label, match? }], existing?:[name], apps?:[app],
   sampleFile?, result?, action }. Run sends { op:'run', file:{ name, columns, rows }, mapping, duplicates } where the file is
   already cleaned: one column per field, skipped rows left out. Nothing leaves the browser. */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { threadShell } from '@/app/flags'
import { closeCanvas, openCanvas, useCanvas, useCanvasSlot } from '@/layouts/thread-shell/canvas'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetNavHeader } from '@/components/ui/sheet'
import { STAGES } from '@/data'

const Act = ({ kind = 'neutral', children, ...rest }) => {
  const look = { primary: ['solid', 'primary'], neutral: ['tonal', 'neutral'], skip: ['tonal', 'warning'] }[kind]
  return <Button type="button" size="sm" variant={look[0]} theme={look[1]} data-action-kind={kind} {...rest}>{children}</Button>
}
const emit = (send, b, context) => send?.({ ...b.action, context: { ...(b.action?.context || {}), ...context } })

const MAX_BYTES = 5 * 1024 * 1024
const MORE_SOURCES = ['Salesforce', 'HubSpot', 'Pipedrive', 'Zoho CRM']
// A spreadsheet is not parsed in the prototype: these rows stand in for it, with the problems real files have (an amount in words,
// a stage that is not one of yours, a row with no name, a deal that already exists, the same deal twice, an extra column).
const SHEET_SAMPLE = {
  columns: ['Account', 'Opportunity', 'Value', 'Stage', 'Owner email', 'Region'],
  rows: [
    ['Northstar Bio', 'Northstar expansion', '$48,000', 'Proposal', 'ben@raya.ai', 'West'],
    ['Limon Industries', 'Limon pilot', '22k', 'Discovery', 'ben@raya.ai', 'East'],
    ['Helix Data', 'Helix renewal', 'sixty thousand', 'Negotiation', 'ben@raya.ai', 'East'],
    ['', '', '15000', 'Discovery', 'ben@raya.ai', 'West'],
    ['Brightline Health', 'Brightline renewal', '39000', 'Verbal yes', 'ben@raya', 'South'],
    ['Quill Labs', 'Quill pilot', '9000', 'Evaluation', 'ben@raya.ai', 'West'],
    ['Quill Labs', 'Quill pilot', '9000', 'Evaluation', 'ben@raya.ai', 'West'],
  ],
}

// CSV or TSV, read in the browser: header row, then up to 2,000 rows. Quoted cells keep commas and quotes.
function parseDelimited(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim())
  if (!lines.length) return null
  const sep = (lines[0].match(/\t/g) || []).length > (lines[0].match(/,/g) || []).length ? '\t' : lines[0].includes(';') && !lines[0].includes(',') ? ';' : ','
  const rows = lines.slice(0, 2001).map(line => {
    const cells = []; let cell = '', quoted = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') { if (quoted && line[i + 1] === '"') { cell += '"'; i++ } else quoted = !quoted }
      else if (ch === sep && !quoted) { cells.push(cell.trim()); cell = '' }
      else cell += ch
    }
    cells.push(cell.trim()); return cells
  })
  const columns = rows[0].map((c, i) => c || `Column ${i + 1}`)
  return { columns, rows: rows.slice(1).map(r => columns.map((_, i) => r[i] ?? '')), truncated: lines.length > 2001 }
}

const guess = (col, fields) => fields.find(f => new RegExp(f.match || f.label.split(' ')[0], 'i').test(col))?.value || ''
const SYNONYMS = { account: 'account|company|organi[sz]ation|customer', name: 'opportunit|deal|name|title', amount: 'value|amount|arr|acv|price|size', stage: 'stage|status|phase', owner: 'owner|rep|assigned' }
const guessField = (col, fields) => {
  // The wider deal words (Opportunity, Account, ARR) only for deals, so a people file's "Job title" never reads as a name.
  const deals = fields.some(f => f.value === 'account')
  const hit = deals && fields.find(f => SYNONYMS[f.value] && new RegExp(SYNONYMS[f.value], 'i').test(col))
  return hit?.value || guess(col, fields)
}
const parseAmount = raw => {
  const t = String(raw).trim().toLowerCase().replace(/[$€£₹,\s]/g, '')
  const m = t.match(/^(\d+(?:\.\d+)?)(k|m)?$/)
  return m ? Math.round(parseFloat(m[1]) * (m[2] === 'm' ? 1e6 : m[2] === 'k' ? 1e3 : 1)) : null
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const stageOf = raw => STAGES.find(s => new RegExp('^' + s.split(/[\s/]/)[0], 'i').test(String(raw).trim()))
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const toCsv = rows => rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\n')
const kb = n => n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

// Every row checked against the mapping: its values in Raya's fields, its status and why.
function analyse(files, mapping, b) {
  const fields = b.fields, deals = b.object === 'deals'
  const required = deals ? ['account', 'name'] : [fields[0].value]
  const existing = new Set((b.existing || []).map(x => String(x).toLowerCase()))
  const seen = new Set(), rows = []
  for (const f of files.filter(x => x.status === 'ready')) {
    f.rows.forEach((cells, i) => {
      const values = {}, notes = []
      f.columns.forEach((c, j) => { const to = mapping[c]; if (to && values[to] === undefined && String(cells[j] ?? '').trim()) values[to] = String(cells[j]).trim() })
      const at = `Row ${i + 2} of ${f.name}`
      if (!required.some(k => values[k])) return rows.push({ at, file: f.name, values, status: 'skipped', why: deals ? 'No deal or company name' : `No ${fields[0].label.toLowerCase()}` })
      if (values.amount !== undefined) { const n = parseAmount(values.amount); if (n === null) { notes.push(`"${values.amount}" is not an amount, left blank`); delete values.amount } else values.amount = String(n) }
      if (deals && values.stage !== undefined) { const s = stageOf(values.stage); if (!s) { notes.push(`Stage "${values.stage}" is not one of yours, set to ${STAGES[0]}`); values.stage = STAGES[0] } else values.stage = s }
      for (const k of ['email', 'owner']) if (values[k] && values[k].includes('@') && !EMAIL.test(values[k])) { notes.push(`"${values[k]}" is not a full email address, left blank`); delete values[k] }
      const key = String(values.name || values.account || values[fields[0].value]).toLowerCase()
      if (seen.has(key)) return rows.push({ at, file: f.name, values, status: 'skipped', why: 'Appears twice in your files, kept the first' })
      seen.add(key)
      const dup = existing.has(key) || (values.account && existing.has(values.account.toLowerCase()))
      rows.push({ at, file: f.name, values, status: dup ? 'duplicate' : notes.length ? 'fixed' : 'new', why: dup ? 'You already have this' + (notes.length ? `. ${notes.join('. ')}` : '') : notes.join('. ') })
    })
  }
  const count = s => rows.filter(r => r.status === s).length
  return { rows, required, counts: { new: count('new'), fixed: count('fixed'), duplicate: count('duplicate'), skipped: count('skipped') } }
}

const STATUS = { new: ['success', 'New'], fixed: ['warning', 'Fixed'], duplicate: ['info', 'Duplicate'], skipped: ['error', 'Skipped'] }

// Amounts read as money in the review table, not raw numbers.
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export function ImportBlock({ b, send }) {
  const [phase, setPhase] = useState(b.result ? 'done' : 'source')
  const [files, setFiles] = useState([])
  const [mapping, setMapping] = useState({})
  const [dupes, setDupes] = useState('merge')
  const [paste, setPaste] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [more, setMore] = useState(false)
  const [drag, setDrag] = useState(false)
  const [panel, setPanel] = useState(false)
  const [filter, setFilter] = useState('all')
  const [editCols, setEditCols] = useState(false)
  const [result, setResult] = useState(null)
  const input = useRef(null)
  const noun = b.object || 'records'
  // Thread shell (seventh session, client: "too extensive in the chat"): the review opens in the canvas beside the thread, which
  // narrows the chat like an artifact. The card in the chat keeps a short summary. Closing the canvas (× or Esc) just hides it.
  const canvasId = useId(), canvas = useCanvas(), slot = useCanvasSlot()
  const docked = threadShell && panel && canvas?.kind === 'slot' && canvas.id === canvasId
  const shownOnce = useRef(false)
  useEffect(() => {
    if (!threadShell || !panel || phase !== 'review') return
    const n = files.filter(f => f.status === 'ready').length
    openCanvas({ kind: 'slot', id: canvasId, title: `Import ${noun}`, meta: `${n} ${n === 1 ? 'file' : 'files'} ready. Nothing is saved until you import.` })
  }, [panel, phase, files.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (docked) shownOnce.current = true; else if (panel && shownOnce.current && threadShell) { shownOnce.current = false; setPanel(false) } }, [docked, canvas])

  const plan = useMemo(() => analyse(files, mapping, b), [files, mapping, b])
  const ready = files.filter(f => f.status === 'ready')
  const columns = [...new Set(ready.flatMap(f => f.columns))]
  const missing = plan.required.every(k => !Object.values(mapping).includes(k))
  const toImport = plan.counts.new + plan.counts.fixed + (dupes === 'merge' ? plan.counts.duplicate : 0)

  // New columns get a guess; ones already decided keep the user's choice.
  const addFile = f => {
    setFiles(list => [...list.filter(x => x.name !== f.name), f])
    if (f.columns) setMapping(m => ({ ...Object.fromEntries(f.columns.map(c => [c, guessField(c, b.fields)])), ...m }))
    setPhase('review'); setPaste(false); setPanel(true)
  }
  const readFiles = list => [...list].forEach(file => {
    const id = file.name + file.size
    const fail = error => addFile({ id, name: file.name, size: file.size, status: 'error', error })
    if (!/\.(csv|tsv|txt|xlsx|xls)$/i.test(file.name)) return fail('Only CSV or Excel files can be imported')
    if (file.size > MAX_BYTES) return fail(`Too large (${kb(file.size)}). Up to 5 MB, or split it into two files`)
    if (!file.size) return fail('The file is empty')
    if (/\.xlsx?$/i.test(file.name)) return addFile({ id, name: file.name, size: file.size, status: 'ready', sample: true, ...(b.sampleFile && b.object !== 'deals' ? b.sampleFile : SHEET_SAMPLE) })
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseDelimited(String(reader.result || ''))
      if (!parsed) return fail('No header row found')
      if (!parsed.rows.length) return fail('Only a header row, no rows under it')
      addFile({ id, name: file.name, size: file.size, status: 'ready', ...parsed })
    }
    reader.onerror = () => fail('Could not read this file. Try again, or paste the rows')
    reader.readAsText(file)
  })
  const pasted = useMemo(() => pasteText.trim() ? parseDelimited(pasteText) : null, [pasteText])
  const fromApp = app => addFile({ id: app, name: `${app} export`, status: 'ready', app, ...(b.sampleFile || SHEET_SAMPLE) })
  const removeFile = id => setFiles(list => { const next = list.filter(f => f.id !== id); if (!next.length) setPhase('source'); return next })

  const run = () => {
    const take = plan.rows.filter(r => r.status === 'new' || r.status === 'fixed' || (r.status === 'duplicate' && dupes === 'merge'))
    const fieldCols = b.fields.map(f => f.value)
    const file = { name: ready.map(f => f.name).join(', '), columns: fieldCols, rows: take.map(r => fieldCols.map(k => r.values[k] || '')) }
    setPhase('importing'); setPanel(false); if (docked) closeCanvas()
    window.setTimeout(() => {
      setResult({ created: plan.counts.new + plan.counts.fixed, merged: dupes === 'merge' ? plan.counts.duplicate : 0, skipped: plan.counts.skipped + (dupes === 'skip' ? plan.counts.duplicate : 0), skippedRows: plan.rows.filter(r => r.status === 'skipped' || (r.status === 'duplicate' && dupes === 'skip')) })
      setPhase('done')
      emit(send, b, { op: 'run', file, mapping: Object.fromEntries(fieldCols.map(k => [k, k])), duplicates: dupes })
    }, 900)
  }
  const download = rows => {
    const blob = new Blob([toCsv([[...b.fields.map(f => f.label), 'Why it was skipped'], ...rows.map(r => [...b.fields.map(f => r.values[f.value] || ''), r.why])])], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `skipped-${noun}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }
  const dropProps = {
    onDragOver: e => { e.preventDefault(); setDrag(true) }, onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false) },
    onDrop: e => { e.preventDefault(); setDrag(false); readFiles(e.dataTransfer.files) },
  }
  const picker = <input ref={input} type="file" multiple accept=".csv,.tsv,.txt,.xlsx,.xls" hidden onChange={e => { readFiles(e.target.files || []); e.target.value = '' }} />

  /* ---------- done ---------- */
  if (phase === 'done') {
    const r = result || b.result || { created: 0, merged: 0, skipped: 0 }
    return <div data-block="import" data-state="done">
      <p data-import-result=""><Icon name="checkCircle" size="sm" variant="bulk" /><span>Imported <b>{plural(r.created, noun.replace(/s$/, ''), noun)}</b>
        {r.merged ? `, merged ${r.merged} into ones you had` : ''}{r.skipped ? `, skipped ${r.skipped}` : ''}.</span></p>
      <div data-block-actions="">
        {r.skippedRows?.length > 0 && <Act kind="neutral" onClick={() => download(r.skippedRows)}><Icon name="download" size="sm" />Skipped rows</Act>}
        <Act kind="neutral" onClick={() => { setResult(null); setPhase(files.length ? 'review' : 'source'); emit(send, b, { op: 'undo' }) }}><Icon name="undo" size="sm" />Undo</Act>
      </div>
    </div>
  }

  /* ---------- source ---------- */
  if (phase === 'source') return <div data-block="import" data-state="source">
    {picker}
    <button type="button" data-import-drop="" data-drag={drag ? '' : undefined} onClick={() => input.current?.click()} {...dropProps}>
      <span data-import-drop-icon="" aria-hidden="true"><Icon name="upload" size="md" /></span>
      <b>Drop files here, or <u>browse</u></b>
      <small>CSV or Excel, several at once, up to 5 MB each</small>
    </button>
    <ul data-import-sources="">
      <li data-import-group="" data-open={paste ? '' : undefined}>
        <button type="button" data-import-source="" aria-expanded={paste} onClick={() => setPaste(v => !v)}><Icon name="copy" size="sm" />
          <span><b>Paste from a spreadsheet</b><small>Copy the cells in Excel or Google Sheets, header row included</small></span>
          <span data-connect-chevron="" data-open={paste ? '' : undefined} aria-hidden="true"><Icon name="chev" size="xs" /></span></button>
        {paste && <div data-import-paste="">
          <textarea aria-label="Pasted rows" rows={5} value={pasteText} onChange={e => setPasteText(e.target.value)}
            placeholder={'Company\tDeal name\tAmount\tStage\nNorthstar Bio\tExpansion\t48000\tProposal'} />
          <div data-import-paste-foot="">
            <small role="status">{!pasteText.trim() ? 'The first row should be your column names.' : pasted?.rows.length
              ? `Found ${plural(pasted.rows.length, 'row')} and ${plural(pasted.columns.length, 'column')}` : 'Add at least one row under the header row'}</small>
            <Act kind="primary" disabled={!pasted?.rows.length} onClick={() => addFile({ id: 'paste' + Date.now(), name: 'Pasted rows', status: 'ready', ...pasted })}>Use these rows</Act>
          </div>
        </div>}
      </li>
      {(b.apps || []).map(app => <li key={app}><button type="button" data-import-source="" onClick={() => fromApp(app)}><Logo name={app} size={18} />
        <span><b>From {app}</b><small>Your {noun} there</small></span></button></li>)}
      <li data-import-group="" data-open={more ? '' : undefined}>
        <button type="button" data-import-source="" aria-expanded={more} onClick={() => setMore(v => !v)}><Icon name="sync" size="sm" />
          <span><b>From another CRM</b><small>Salesforce, HubSpot, Pipedrive or Zoho</small></span>
          <span data-connect-chevron="" data-open={more ? '' : undefined} aria-hidden="true"><Icon name="chev" size="xs" /></span></button>
        {more && <ul data-import-more="">{MORE_SOURCES.filter(app => !(b.apps || []).includes(app)).map(app => <li key={app}>
          <button type="button" onClick={() => fromApp(app)}><Logo name={app} size={28} /><span>{app}</span></button></li>)}</ul>}
      </li>
    </ul>
    <div data-block-actions=""><Act kind="skip" onClick={() => emit(send, b, { op: 'later' })}>Later</Act></div>
  </div>

  /* ---------- review ---------- */
  const unmatched = columns.filter(c => !mapping[c])
  const matched = columns.filter(c => mapping[c])
  // Only within one file: two files each with their own name column is normal, two name columns in one file is not.
  const twice = b.fields.filter(f => ready.some(file => file.columns.filter(c => mapping[c] === f.value).length > 1))
  const issues = plan.rows.filter(r => r.status !== 'new' && r.why)
  const select = c => <select data-import-select="" aria-label={`Field for ${c}`} value={mapping[c] || ''} onChange={e => setMapping(m => ({ ...m, [c]: e.target.value }))}>
    <option value="">Leave out</option>{b.fields.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}</select>
  const summary = <p data-import-summary="">
    {[['new', plan.counts.new + plan.counts.fixed, 'ready'], ['duplicate', plan.counts.duplicate, plan.counts.duplicate === 1 ? 'duplicate' : 'duplicates'], ['fixed', plan.counts.fixed, 'fixed for you'], ['skipped', plan.counts.skipped, 'skipped']]
      .filter(([, n], i) => n || !i).map(([s, n, l]) => <span key={s} data-tone={STATUS[s][0]}><b>{n}</b> {l}</span>)}
  </p>
  const importLabel = phase === 'importing' ? 'Importing' : missing ? 'Pick a name column' : `Import ${plural(toImport, noun.replace(/s$/, ''), noun)}`
  const primary = <Act kind="primary" disabled={missing || !toImport || phase === 'importing'} onClick={run}>{importLabel}</Act>

  // The short version for the chat (thread shell): what came in, the counts, what needs you, and the two actions.
  const bad = files.filter(f => f.status === 'error').length
  const needs = [bad && `${plural(bad, 'file')} could not be read`, unmatched.length && `${plural(unmatched.length, 'column')} not matched`, issues.length && `${plural(issues.length, 'row')} fixed or skipped`].filter(Boolean)
  if (threadShell) return <div data-block="import" data-state="review" data-glance="" data-drag={drag ? '' : undefined} {...dropProps}>
    {picker}
    <div data-import-glance="">
      <span data-import-glance-icon="" aria-hidden="true"><Icon name="file" size="sm" /></span>
      <span><b>{ready.length ? plural(ready.length, 'file') + ' ready' : 'No file could be read'}</b><small>{files.map(f => f.name).join(', ')}</small></span>
    </div>
    {ready.length > 0 && summary}
    {needs.length > 0 && <p data-import-alert="" data-tone={missing ? 'error' : 'warning'}><Icon name="info" size="sm" />{missing ? 'Pick which column is the name. ' : ''}{needs.join(', ')}. Review shows each one.</p>}
    <div data-block-actions="">
      <Act kind="skip" onClick={() => { setFiles([]); setMapping({}); setPhase('source'); if (docked) closeCanvas() }}>Start over</Act>
      <Act kind="neutral" onClick={() => docked ? closeCanvas() : setPanel(true)}>{docked ? 'Hide details' : 'Review details'}</Act>
      {ready.length > 0 && primary}
    </div>
    {/* The side panel (client, round 11: "more minimal and easier to understand"): three plain parts, Files, Check and Rows, and
        one sticky footer with the count and Import. Matched columns fold into one line; only unmatched ones ask for a pick. */}
    {docked && slot && createPortal(<div data-block="import" data-state="review" data-in-canvas="" data-simple="">
      <section data-import-part="" aria-label="Files">
        <header><b>Files</b><button type="button" data-import-link="" onClick={() => input.current?.click()}><Icon name="plus" size="xs" />Add</button></header>
        <ul data-import-files="">
          {files.map(f => <li key={f.id} data-status={f.status}>
            {f.app ? <Logo name={f.app} size={18} /> : <Icon name={f.status === 'error' ? 'warn' : 'file'} size="sm" />}
            <span><b>{f.name}</b><small>{f.status === 'error' ? f.error : `${plural(f.rows.length, 'row')} · ${plural(f.columns.length, 'column')}${f.truncated ? ' · first 2,000 rows' : ''}`}</small></span>
            <button type="button" data-import-remove="" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f.id)}><Icon name="x" size="xs" /></button>
          </li>)}
        </ul>
      </section>

      {ready.length > 0 && <>
        <section data-import-part="" aria-label="Check">
          <header><b>Check</b></header>
          {summary}
          {missing && <p data-import-alert="" data-tone="error"><Icon name="warn" size="sm" />{b.object === 'deals' ? 'None of your columns looks like a deal or company name. Pick which one is.' : `Pick the column with the ${b.fields[0].label.toLowerCase()}.`}</p>}
          {unmatched.length > 0 && <ul data-import-unmatched="">{unmatched.map(c => <li key={c}><span><b>{c}</b><small>Left out unless you pick a field</small></span>{select(c)}</li>)}</ul>}
          {matched.length > 0 && <p data-import-matched-line="">
            <Icon name="check" size="xs" /><span>{plural(matched.length, 'column')} matched</span>
            <button type="button" data-import-link="" aria-expanded={editCols} onClick={() => setEditCols(v => !v)}>{editCols ? 'Done' : 'Edit'}</button>
          </p>}
          {editCols && <ul data-import-matched="">{matched.map(c => <li key={c}><label><span>{c}</span><Icon name="arrowR" size="xs" />{select(c)}</label></li>)}</ul>}
          {twice.length > 0 && <p data-import-alert="" data-tone="warning"><Icon name="info" size="sm" />{twice.map(f => f.label).join(', ')}: two columns go there. I use the first one that has a value.</p>}
          {plan.counts.duplicate > 0 && <div data-import-dupes="">
            <span>{plural(plan.counts.duplicate, noun.replace(/s$/, ''), noun)} you already have</span>
            <span role="radiogroup" aria-label="Duplicates" data-connect-perm="">
              {[['merge', 'Update them'], ['skip', 'Skip them']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={dupes === v} onClick={() => setDupes(v)}>{l}</button>)}
            </span>
          </div>}
        </section>

        <section data-import-part="" data-import-rows="" aria-label="Rows">
          <header><b>Rows</b><small>{plural(plan.rows.length, 'row')}</small>
            {issues.length > 0 && <div data-import-filter="" role="tablist" aria-label="Show">
              {[['all', 'All', plan.rows.length], ['look', 'Needs a look', issues.length]].map(([v, l, n]) =>
                <button key={v} type="button" role="tab" aria-selected={filter === v} onClick={() => setFilter(v)}>{l} <small>{n}</small></button>)}
            </div>}
          </header>
          <div data-import-table="" role="region" aria-label="Rows" tabIndex={0}><table>
            <thead><tr>{b.fields.map(f => <th key={f.value} scope="col">{f.label}</th>)}{issues.length > 0 && <th scope="col">Note</th>}</tr></thead>
            <tbody>{plan.rows.filter(r => filter === 'all' || !issues.length || r.status !== 'new').map((r, i) => <tr key={i} data-status={r.status}>
              {b.fields.map(f => <td key={f.value} data-field={f.value}>{r.values[f.value] ? (f.value === 'amount' && !isNaN(Number(r.values[f.value])) ? USD.format(Number(r.values[f.value])) : r.values[f.value]) : <span data-import-blank="">Blank</span>}</td>)}
              {issues.length > 0 && <td>{r.status !== 'new' && <span data-block-tag={STATUS[r.status][0]}>{STATUS[r.status][1]}</span>}{r.why && <small> {r.why}</small>}</td>}</tr>)}</tbody>
          </table></div>
        </section>
      </>}

      <div data-block-actions="" data-import-canvas-foot="">
        <span data-import-foot-count="">{ready.length ? `${plural(toImport, noun.replace(/s$/, ''), noun)} to import` : 'Add a file to start'}</span>
        {ready.length > 0 && primary}
      </div>
    </div>, slot)}
  </div>

  return <div data-block="import" data-state="review" data-drag={drag ? '' : undefined} {...dropProps}>
    {picker}
    <ul data-import-files="">
      {files.map(f => <li key={f.id} data-status={f.status}>
        {f.app ? <Logo name={f.app} size={18} /> : <Icon name={f.status === 'error' ? 'warn' : 'file'} size="sm" />}
        <span><b>{f.name}</b><small>{f.status === 'error' ? f.error : `${plural(f.rows.length, 'row')} · ${plural(f.columns.length, 'column')}${f.size ? ` · ${kb(f.size)}` : ''}${f.sample ? ' · sample rows in this prototype' : ''}${f.truncated ? ' · first 2,000 rows' : ''}`}</small></span>
        <button type="button" data-import-remove="" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f.id)}><Icon name="x" size="xs" /></button>
      </li>)}
      <li data-import-add=""><button type="button" onClick={() => input.current?.click()}><Icon name="plus" size="sm" />Add another file</button></li>
    </ul>

    {ready.length > 0 && <>
      {summary}
      <section data-import-columns="" aria-label="Columns">
        <header><b>Columns</b><small>{matched.length} of {columns.length} matched</small></header>
        {missing && <p data-import-alert="" data-tone="error"><Icon name="warn" size="sm" />{b.object === 'deals' ? 'None of your columns looks like a deal or company name. Pick which one is.' : `Pick the column with the ${b.fields[0].label.toLowerCase()}.`}</p>}
        {unmatched.length > 0 && <ul data-import-unmatched="">{unmatched.map(c => <li key={c}><span><b>{c}</b><small>Not matched. It is left out unless you pick a field.</small></span>{select(c)}</li>)}</ul>}
        <ul data-import-matched="">{matched.map(c => <li key={c}><label><span>{c}</span><Icon name="arrowR" size="xs" />{select(c)}</label></li>)}</ul>
        {twice.length > 0 && <p data-import-alert="" data-tone="warning"><Icon name="info" size="sm" />{twice.map(f => f.label).join(', ')}: two columns go there. I use the first one that has a value.</p>}
      </section>

      {issues.length > 0 && <section data-import-issues="" aria-label="Rows that need a look">
        <header><b>Needs a look</b><small>{plural(issues.length, 'row')}</small></header>
        <ul>{issues.slice(0, 3).map((r, i) => <li key={i} data-tone={STATUS[r.status][0]}><span data-block-tag={STATUS[r.status][0]}>{STATUS[r.status][1]}</span><span><b>{r.values.name || r.values.account || r.at}</b><small>{r.at}. {r.why}.</small></span></li>)}</ul>
      </section>}

      {plan.counts.duplicate > 0 && <div data-import-dupes="">
        <span>{plural(plan.counts.duplicate, noun.replace(/s$/, ''), noun)} you already have</span>
        <span role="radiogroup" aria-label="Duplicates" data-connect-perm="">
          {[['merge', 'Update them'], ['skip', 'Skip them']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={dupes === v} onClick={() => setDupes(v)}>{l}</button>)}
        </span>
      </div>}
    </>}

    <div data-block-actions="">
      <Act kind="skip" onClick={() => { setFiles([]); setMapping({}); setPhase('source') }}>Start over</Act>
      {ready.length > 0 && <Act kind="neutral" onClick={() => setPanel(true)}>Review all {plan.rows.length} rows</Act>}
      {ready.length > 0 && primary}
    </div>

    {panel && <Sheet open onOpenChange={o => !o && setPanel(false)}>
      <SheetContent data-import-sheet="" showCloseButton={false}>
        <SheetNavHeader onBack={() => setPanel(false)} backLabel="Close" title={`Review ${plural(plan.rows.length, 'row')}`} description={ready.map(f => f.name).join(', ')} />
        <SheetBody>
          {summary}
          <div data-import-filter="" role="tablist" aria-label="Show">
            {[['all', 'All', plan.rows.length], ['look', 'Needs a look', issues.length], ['skipped', 'Skipped', plan.counts.skipped]].map(([v, l, n]) =>
              <button key={v} type="button" role="tab" aria-selected={filter === v} onClick={() => setFilter(v)}>{l} <small>{n}</small></button>)}
          </div>
          <div data-import-table="" role="region" aria-label="Rows" tabIndex={0}><table>
            <thead><tr><th scope="col">Status</th>{b.fields.map(f => <th key={f.value} scope="col">{f.label}</th>)}<th scope="col">Why</th></tr></thead>
            <tbody>{plan.rows.filter(r => filter === 'all' || (filter === 'skipped' ? r.status === 'skipped' : r.status !== 'new')).map((r, i) => <tr key={i} data-status={r.status}>
              <td><span data-block-tag={STATUS[r.status][0]}>{STATUS[r.status][1]}</span></td>
              {b.fields.map(f => <td key={f.value} data-field={f.value}>{r.values[f.value] ? (f.value === 'amount' && !isNaN(Number(r.values[f.value])) ? USD.format(Number(r.values[f.value])) : r.values[f.value]) : <span data-import-blank="">Blank</span>}</td>)}
              <td><small>{r.why || ' '}</small></td></tr>)}</tbody>
          </table></div>
        </SheetBody>
        <SheetFooter data-import-sheet-foot=""><Act kind="neutral" onClick={() => setPanel(false)}>Back to chat</Act>{primary}</SheetFooter>
      </SheetContent>
    </Sheet>}
  </div>
}
