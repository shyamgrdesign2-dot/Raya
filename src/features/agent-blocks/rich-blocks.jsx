/* Rich agent blocks (plan C, 9 Dec 2026): connect, import and teammate. Each renders from its JSON alone and sends every decision
   through `send(action, context)`, like the other blocks, so an agent can stream them and the app draws them with its own parts.

     connect  { type:'connect', app, state:'idle'|'connecting'|'connected'|'admin'|'failed', account?, reason?, skipLabel?,
                read, can, never, tools?:[{ id, label, permission:'always'|'ask'|'never' }],
                action:{ name, context? } }        -> send(action, { op:'connect'|'disconnect'|'retry'|'later'|'copy'|'permission', tool?, value? })
     import   { type:'import', object:'deals'|'people'|'companies', state?:'source'|'map'|'done', apps?:[appName], existing?:[name],
                file?:{ name, columns:[name], rows:[[cell]] }, fields:[{ value, label }], duplicates?:n,
                result?:{ created, merged, skipped }, action:{ name, context? } }
                                                   -> send(action, { op:'run', mapping, duplicates, file } | { op:'undo' } | { op:'later' })
     teammate { type:'teammate', state:'draft'|'created', character?, name, job, trigger, tools:[appName], asks:[text],
                action:{ name, context? } }        -> send(action, { op:'create', name, job } | { op:'undo' } | { op:'later' })

   House rules as elsewhere: tonal wells, no inner strokes, one solid primary, actions skip → neutral → primary. */
import { useState } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'

const Act = ({ kind = 'neutral', children, ...rest }) => {
  const look = { primary: ['solid', 'primary'], neutral: ['tonal', 'neutral'], skip: ['tonal', 'warning'], danger: ['tonal', 'error'] }[kind]
  return <Button type="button" size="sm" variant={look[0]} theme={look[1]} data-action-kind={kind} {...rest}>{children}</Button>
}
const emit = (send, b, context) => send?.({ ...b.action, context: { ...(b.action?.context || {}), ...context } })

/* ---------- connect ---------- */
const PERMS = [['always', 'Always allow'], ['ask', 'Needs approval'], ['never', 'Never']]
const CONNECT_TAG = { idle: null, connecting: ['neutral', 'Connecting'], connected: ['success', 'Connected'], admin: ['warning', 'Waiting for admin'], failed: ['error', 'Not connected'] }

export function ConnectBlock({ b, send }) {
  const state = b.state || 'idle'
  const [perms, setPerms] = useState(() => Object.fromEntries((b.tools || []).map(t => [t.id, t.permission || 'ask'])))
  const [open, setOpen] = useState(false)
  const tag = CONNECT_TAG[state]
  const setPerm = (tool, value) => { setPerms(p => ({ ...p, [tool]: value })); emit(send, b, { op: 'permission', tool, value }) }
  return <div data-block="connect" data-state={state}>
    <div data-connect-head="">
      <span data-connect-logo=""><Logo name={b.app} size={28} /></span>
      <span data-connect-name=""><b>{b.app}</b>{state === 'connected' && b.account && <small>Signed in as {b.account}</small>}</span>
      {tag && <span data-block-tag={tag[0]}>{state === 'connecting' && <Icon name="refresh" size="xs" data-connect-spin="" />}{tag[1]}</span>}
    </div>
    {state === 'failed' && <p data-connect-reason="" role="alert">{b.reason || `${b.app} did not respond. Nothing was shared.`}</p>}
    {state === 'admin' && <p data-connect-reason="">Your {b.app} admin needs to approve me. Nothing is shared until they do.</p>}
    <dl data-connect-promise="">
      <div><dt>What I read</dt><dd>{b.read}</dd></div>
      <div><dt>What I can do</dt><dd>{b.can}</dd></div>
      <div><dt>What I never do</dt><dd>{b.never}</dd></div>
    </dl>
    {/* Client (9 Dec 2026): an accordion. The chevron sits on the right and turns; open, the section is its own tonal panel. */}
    {b.tools?.length > 0 && <div data-connect-tools="" data-open={open ? '' : undefined}>
      <button type="button" data-connect-toggle="" aria-expanded={open} onClick={() => setOpen(v => !v)}>
        <span>Tool permissions</span><small>{b.tools.length}</small><span data-connect-chevron="" aria-hidden="true"><Icon name="chev" size="xs" /></span>
      </button>
      {open && <ul>{b.tools.map(t => <li key={t.id}>
        <span>{t.label}</span>
        <span role="radiogroup" aria-label={`${t.label} permission`} data-connect-perm="">
          {PERMS.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={perms[t.id] === v} onClick={() => setPerm(t.id, v)}>{l}</button>)}
        </span>
      </li>)}</ul>}
    </div>}
    <div data-block-actions="">
      {state === 'idle' && <><Act kind="skip" onClick={() => emit(send, b, { op: 'later' })}>{b.skipLabel || 'Not now'}</Act><Act kind="primary" onClick={() => emit(send, b, { op: 'connect' })}>Connect</Act></>}
      {state === 'connecting' && <Act disabled>Waiting for {b.app}</Act>}
      {state === 'connected' && <Act kind="neutral" onClick={() => emit(send, b, { op: 'disconnect' })}>Disconnect</Act>}
      {state === 'admin' && <Act kind="neutral" onClick={() => emit(send, b, { op: 'copy' })}><Icon name="copy" size="sm" />Copy request</Act>}
      {state === 'failed' && <><Act kind="skip" onClick={() => emit(send, b, { op: 'later' })}>{b.skipLabel || 'Not now'}</Act><Act kind="primary" onClick={() => emit(send, b, { op: 'retry' })}>Try again</Act></>}
    </div>
  </div>
}

/* ---------- import ---------- */
// What a sample file looks like when the user picks a source in the prototype (no file leaves the browser).
const SAMPLE_FILE = {
  name: 'q4-pipeline.csv',
  columns: ['Company', 'Deal name', 'Value (USD)', 'Stage', 'Owner email'],
  rows: [
    ['Northstar Bio', 'Northstar expansion', '48000', 'Proposal', 'ben@raya.ai'],
    ['Limon Industries', 'Limon pilot', '22000', 'Discovery', 'ben@raya.ai'],
    ['Helix Data', 'Helix renewal', '61000', 'Negotiation', 'ben@raya.ai'],
    ['Acme Corp', 'Acme new team', '15000', 'Qualification', 'ben@raya.ai'],
    ['Brightline Health', 'Brightline renewal', '39000', 'Proposal', 'ben@raya.ai'],
    ['Quill Labs', 'Quill pilot', '9000', 'Discovery', 'ben@raya.ai'],
  ],
}
// A CSV the user picked, read in the browser (nothing is uploaded): header row, then up to 500 rows. Quoted cells keep commas.
const parseCsv = text => {
  const rows = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const cells = []; let cell = '', quoted = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') { if (quoted && line[i + 1] === '"') { cell += '"'; i++ } else quoted = !quoted }
      else if (ch === ',' && !quoted) { cells.push(cell.trim()); cell = '' }
      else cell += ch
    }
    cells.push(cell.trim()); rows.push(cells)
    if (rows.length > 500) break
  }
  return rows.length > 1 ? { columns: rows[0], rows: rows.slice(1) } : null
}
// Detected mapping: a column name to a field by its words.
const guess = (col, fields) => fields.find(f => new RegExp(f.match || f.label.split(' ')[0], 'i').test(col))?.value || ''

const MORE_SOURCES = ['Salesforce', 'HubSpot', 'Pipedrive', 'Zoho CRM']
export function ImportBlock({ b, send }) {
  const [step, setStep] = useState(b.state || (b.file ? 'map' : 'source'))
  const [file, setFile] = useState(b.file || null)
  const [mapping, setMapping] = useState(() => b.file ? Object.fromEntries(b.file.columns.map(c => [c, guess(c, b.fields)])) : {})
  const [dupes, setDupes] = useState('merge')
  const [paste, setPaste] = useState(false)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const use = f => { setFile(f); setMapping(Object.fromEntries(f.columns.map(c => [c, guess(c, b.fields)]))); setStep('map'); setPaste(false); setError('') }
  // A real CSV is read and mapped; a spreadsheet (XLSX) is not read in the prototype, so its sample stands in, named as the file.
  const upload = file => {
    if (!/\.csv$/i.test(file.name)) return pick('upload', file.name)
    const reader = new FileReader()
    reader.onload = () => { const parsed = parseCsv(String(reader.result || '')); parsed ? use({ name: file.name, source: 'upload', ...parsed }) : setError(`${file.name} has no rows under its header.`) }
    reader.onerror = () => setError(`Could not read ${file.name}. Try again, or paste the rows.`)
    reader.readAsText(file)
  }
  const pasted = text => { const parsed = parseCsv(text.replace(/\t/g, ',')); parsed ? use({ name: 'Pasted rows', source: 'paste', ...parsed }) : setError('Paste a header row and at least one row under it.') }
  const pick = (source, name) => {
    const f = { ...(b.sampleFile || SAMPLE_FILE), source, ...(name ? { name } : {}) }
    setFile(f); setMapping(Object.fromEntries(f.columns.map(c => [c, guess(c, b.fields)]))); setStep('map'); setPaste(false)
  }
  // Duplicates: rows with a cell that matches a name you already have (b.existing, lower case), or a count the agent gives.
  const dupCount = file && b.existing ? file.rows.filter(row => row.some(cell => b.existing.includes(String(cell).trim().toLowerCase()))).length : (b.duplicates ?? 0)
  const mapped = Object.values(mapping).filter(Boolean).length
  if (step === 'done' || b.result) {
    const r = b.result || { created: (file?.rows.length || 0) - dupCount, merged: dupes === 'merge' ? dupCount : 0, skipped: dupes === 'skip' ? dupCount : 0 }
    return <div data-block="import" data-state="done">
      <p data-import-result=""><Icon name="checkCircle" size="sm" variant="bulk" />Imported {r.created} {b.object || 'records'}{r.merged ? `, merged ${r.merged} duplicate${r.merged === 1 ? '' : 's'}` : ''}{r.skipped ? `, skipped ${r.skipped}` : ''}.</p>
      <div data-block-actions=""><Act kind="neutral" onClick={() => { setStep('map'); emit(send, b, { op: 'undo' }) }}><Icon name="undo" size="sm" />Undo</Act></div>
    </div>
  }
  if (step === 'source') return <div data-block="import" data-state="source">
    <ul data-import-sources="">
      <li><label data-import-source=""><Icon name="upload" size="sm" /><span><b>Upload a file</b><small>CSV or XLSX</small></span>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={e => e.target.files?.[0] && upload(e.target.files[0])} /></label></li>
      <li><button type="button" data-import-source="" onClick={() => setPaste(v => !v)}><Icon name="copy" size="sm" /><span><b>Paste rows</b><small>From a spreadsheet, with a header row</small></span></button></li>
      {(b.apps || []).map(app => <li key={app}><button type="button" data-import-source="" onClick={() => pick(app)}><Logo name={app} size={18} /><span><b>From {app}</b><small>Your deals and contacts</small></span></button></li>)}
      {/* From another CRM: the same sources as the Import page (#/import): Salesforce, HubSpot, Pipedrive, Zoho. Read only; the
          demo loads each one's sample. A connected CRM is already listed above. */}
      {/* Client (seventh session): the CRMs open inside this tile as square app tiles, so each reads as something to press. */}
      <li data-import-group="" data-open={more ? '' : undefined}><button type="button" data-import-source="" aria-expanded={more} onClick={() => setMore(v => !v)}><Icon name="sync" size="sm" />
        <span><b>From another CRM</b><small>Salesforce, HubSpot, Pipedrive or Zoho</small></span>
        <span data-connect-chevron="" data-open={more ? '' : undefined} aria-hidden="true"><Icon name="chev" size="xs" /></span></button>
        {more && <ul data-import-more="">{MORE_SOURCES.filter(app => !(b.apps || []).includes(app)).map(app => <li key={app}>
          <button type="button" onClick={() => pick(app)}><Logo name={app} size={28} /><span>{app}</span></button></li>)}</ul>}</li>
    </ul>
    {paste && <form data-import-paste="" onSubmit={e => { e.preventDefault(); const t = new FormData(e.currentTarget).get('rows'); t ? pasted(String(t)) : pick('paste') }}>
      <textarea name="rows" aria-label="Paste rows" rows={4} placeholder="Company, Deal name, Value, Stage" />
      <Button type="submit" size="sm" variant="solid" theme="primary" data-action-kind="primary">Use these rows</Button></form>}
    {error && <p data-connect-reason="" role="alert">{error}</p>}
    <div data-block-actions=""><Act kind="skip" onClick={() => emit(send, b, { op: 'later' })}>Later</Act></div>
  </div>
  return <div data-block="import" data-state="map">
    <p data-import-file=""><Icon name="file" size="sm" />{file.name}<small>{file.rows.length} rows · {mapped} of {file.columns.length} columns mapped</small></p>
    <table data-import-map="">
      <thead><tr><th scope="col">In your file</th><th scope="col">Goes to</th></tr></thead>
      <tbody>{file.columns.map(c => <tr key={c}><td>{c}</td><td>
        <select aria-label={`Field for ${c}`} value={mapping[c]} onChange={e => setMapping(m => ({ ...m, [c]: e.target.value }))}>
          <option value="">Do not import</option>
          {b.fields.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select></td></tr>)}</tbody>
    </table>
    <div data-import-preview="" role="region" aria-label="First 5 rows" tabIndex={0}>
      <table><thead><tr>{file.columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{file.rows.slice(0, 5).map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table>
    </div>
    {dupCount > 0 && <div data-import-dupes="">
      <span>{dupCount} {dupCount === 1 ? 'row matches' : 'rows match'} a record you have</span>
      <span role="radiogroup" aria-label="Duplicates" data-connect-perm="">
        {[['merge', 'Merge'], ['skip', 'Skip']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={dupes === v} onClick={() => setDupes(v)}>{l}</button>)}
      </span>
    </div>}
    <div data-block-actions="">
      <Act kind="skip" onClick={() => { setStep('source'); setFile(null) }}>Pick another file</Act>
      <Act kind="primary" disabled={!mapped} onClick={() => { setStep('done'); emit(send, b, { op: 'run', mapping, duplicates: dupes, file }) }}>Import {file.rows.length} rows</Act>
    </div>
  </div>
}

/* ---------- teammate ---------- */
export function TeammateBlock({ b, send }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(b.name)
  const [job, setJob] = useState(b.job)
  const created = b.state === 'created'
  return <div data-block="teammate" data-state={created ? 'created' : 'draft'}>
    <div data-teammate-head="">
      <WorkspaceCharacter id={b.character || 'raya'} size={36} animated={created} />
      {editing ? <span data-teammate-edit="">
        <input aria-label="Teammate name" value={name} onChange={e => setName(e.target.value)} />
        <input aria-label="Its job" value={job} onChange={e => setJob(e.target.value)} />
      </span> : <span data-teammate-name=""><b>{name}</b><small>{job}</small></span>}
    </div>
    <dl data-connect-promise="">
      <div><dt>{created ? 'Runs' : 'When'}</dt><dd>{b.trigger}</dd></div>
      {b.tools?.length > 0 && <div><dt>Uses</dt><dd data-teammate-tools="">{b.tools.map(t => <span key={t}><Logo name={t} size={14} />{t}</span>)}</dd></div>}
      {b.asks?.length > 0 && <div><dt>Asks before</dt><dd>{b.asks.join(', ')}</dd></div>}
    </dl>
    <div data-block-actions="">
      {created ? <Act kind="neutral" onClick={() => emit(send, b, { op: 'undo' })}><Icon name="undo" size="sm" />Undo</Act> : <>
        <Act kind="skip" onClick={() => emit(send, b, { op: 'later' })}>Later</Act>
        <Act kind="neutral" onClick={() => setEditing(v => !v)}>{editing ? 'Done editing' : 'Edit'}</Act>
        <Act kind="primary" onClick={() => emit(send, b, { op: 'create', name, job })}>Create teammate</Act>
      </>}
    </div>
  </div>
}

/* ---------- upload (fifth session) ----------
   { type:'upload', label?, hint?, accept?, max?, action, saveLabel?, sendLabel?, state?:'sent'|'saved', files? }
   Several files at once: drop them on the card or Browse. Each file shows its type, size and a remove button. Send gives them to Raya
   for this thread; Save keeps them in Knowledge for every thread. Nothing leaves the browser in the prototype. */
const KB = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`
const fileIcon = name => /\.(png|jpe?g|gif|webp|svg)$/i.test(name) ? 'file' : /\.(csv|xlsx?|tsv)$/i.test(name) ? 'sheet' : 'file'
export function UploadBlock({ b, send }) {
  const [files, setFiles] = useState(b.files || [])
  const [over, setOver] = useState(false)
  const max = b.max || 10
  const add = list => setFiles(prev => [...prev, ...[...list].map(f => ({ name: f.name, size: f.size }))]
    .filter((f, i, all) => all.findIndex(x => x.name === f.name) === i).slice(0, max))
  if (b.state === 'sent' || b.state === 'saved') return <div data-block="upload" data-state="done">
    <p data-import-result=""><Icon name="checkCircle" size="sm" variant="bulk" />{b.state === 'sent'
      ? `Sent ${b.count} file${b.count === 1 ? '' : 's'}. I am reading ${b.count === 1 ? 'it' : 'them'} now.`
      : `Saved ${b.count} file${b.count === 1 ? '' : 's'} to Knowledge. Every thread can use ${b.count === 1 ? 'it' : 'them'}.`}</p>
    <div data-block-actions=""><Act kind="neutral" onClick={() => emit(send, b, { op: 'undo' })}><Icon name="undo" size="sm" />Undo</Act></div>
  </div>
  return <div data-block="upload">
    <label data-upload-drop="" data-over={over ? '' : undefined}
      onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
      <span data-upload-drop-icon="" aria-hidden="true"><Icon name="upload" size="md" /></span>
      <b>{over ? 'Drop to add' : 'Drop files here, or browse'}</b>
      <small>{b.hint || `PDF, Word, CSV or images · up to ${max} files`}</small>
      <input type="file" multiple accept={b.accept} onChange={e => { add(e.target.files); e.target.value = '' }} />
    </label>
    {files.length > 0 && <ul data-upload-files="" aria-label="Files to send">{files.map(f => <li key={f.name}>
      <Icon name={fileIcon(f.name)} size="sm" /><span><b>{f.name}</b><small>{KB(f.size)}</small></span>
      <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(list => list.filter(x => x.name !== f.name))}><Icon name="x" size="xs" /></button>
    </li>)}</ul>}
    <div data-block-actions="">
      <Act kind="skip" onClick={() => emit(send, b, { op: 'later' })}>Later</Act>
      <Act kind="neutral" disabled={!files.length} onClick={() => emit(send, b, { op: 'save', count: files.length })}>{b.saveLabel || 'Save to Knowledge'}</Act>
      <Act kind="primary" disabled={!files.length} onClick={() => emit(send, b, { op: 'send', count: files.length })}>{files.length ? `Send ${files.length} file${files.length === 1 ? '' : 's'}` : (b.sendLabel || 'Send')}</Act>
    </div>
  </div>
}
