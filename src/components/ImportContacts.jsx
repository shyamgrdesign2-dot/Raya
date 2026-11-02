/* Import contacts (Proposed, 19 Oct 2026). 3 steps in 1 dialog, nothing added until the last button:
   1. Upload: drop or pick a CSV (read in this browser only), or download the template.
   2. Match columns: Raya guesses each column from its header and shows a sample value. Change any guess.
   3. Review: how many are new, how many are already in Contacts (skipped, by email), how many cannot be imported and why,
      with a CSV of those rows to fix. Import adds the new ones, tagged with the file, so a segment or the Source filter finds them.
   Rules and parsing: contactImport.js. At scale the same steps run on the server as a background job (docs/contacts-at-scale.md). */
import { useMemo, useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal, Select } from './ui'
import { FIELDS, TEMPLATE, errorCsv, guessField, parseCsv, planImport } from '../contactImport'
import { contactRows } from '../segments'

const MAX_BYTES = 10 * 1024 * 1024
const fmt = n => n.toLocaleString('en-US')
const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click(); URL.revokeObjectURL(a.href) }

export default function ImportContacts({ onClose, onDone }) {
  const { state, dispatch, notify } = useStore()
  const [file, setFile] = useState(null), [cells, setCells] = useState(null), [map, setMap] = useState({}), [step, setStep] = useState(1), [err, setErr] = useState(''), [drag, setDrag] = useState(false)
  const input = useRef()
  const read = async f => {
    setErr('')
    if (!f) return
    if (!/\.csv$/i.test(f.name) && f.type !== 'text/csv') return setErr('Upload a .csv file. In Excel or Sheets: File, then Download or Save as CSV.')
    if (f.size > MAX_BYTES) return setErr('That file is over 10 MB. Split it, or ask us to run a bulk import.')
    const rows = parseCsv(await f.text())
    if (rows.length < 2) return setErr('That file has a header but no rows.')
    setFile(f.name); setCells(rows); setMap(Object.fromEntries(rows[0].map((h, i) => [i, guessField(h)]))); setStep(2)
  }
  const known = useMemo(() => new Set(contactRows(state).map(p => (p.email || '').toLowerCase()).filter(Boolean)), [state])
  const plan = useMemo(() => cells && step === 3 ? planImport(cells, map, known, file) : null, [cells, map, step, known, file])
  const mapped = Object.values(map)
  const canMap = mapped.includes('email') || mapped.includes('name') || (mapped.includes('first') && mapped.includes('last'))
  const go = () => {
    dispatch({ type: 'set', key: 'importedContacts', value: [...(state.importedContacts || []), ...plan.add] })
    notify(`Imported ${fmt(plan.add.length)} ${plan.add.length === 1 ? 'contact' : 'contacts'} from ${file}.`)
    onDone?.(plan.add.length); onClose()
  }
  const foot = step === 1 ? <><button className="link-button small" onClick={() => download('raya-contacts-template.csv', TEMPLATE)}><Icon name="down" />Download template</button><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button></>
    : step === 2 ? <><button className="btn" onClick={() => setStep(1)}>Back</button><span className="grow" /><button className="btn primary" disabled={!canMap} onClick={() => setStep(3)}>Review</button></>
    : <><button className="btn" onClick={() => setStep(2)}>Back</button><span className="grow" /><button className="btn primary" disabled={!plan?.add.length} onClick={go}>Import {fmt(plan?.add.length || 0)} {plan?.add.length === 1 ? 'contact' : 'contacts'}</button></>
  return (
    <Modal title="Import contacts" onClose={onClose} size="large" foot={foot}>
      <ol className="contact-import-steps" aria-label="Steps">{['Upload', 'Match columns', 'Review'].map((s, i) => <li key={s} className={step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''} aria-current={step === i + 1 ? 'step' : undefined}><span>{step > i + 1 ? <Icon name="check" /> : i + 1}</span>{s}</li>)}</ol>
      {step === 1 && <div className="stack16">
        <label className={'contact-import-drop' + (drag ? ' on' : '')} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); read(e.dataTransfer.files?.[0]) }}>
          <Icon name="upload" /><b>Drop a CSV here, or choose a file</b><small className="muted">Up to 10 MB. Read in your browser. Nothing is sent anywhere.</small>
          <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={e => { read(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {err && <p className="small turn-on-blocked row gap6" role="alert"><Icon name="info" />{err}</p>}
        <p className="small muted">Each row is 1 person. A row needs a name or an email. People already in Contacts (same email) are skipped, never doubled.</p>
      </div>}
      {step === 2 && cells && <div className="stack16">
        <p className="small"><b>{file}</b> · {fmt(cells.length - 1)} rows. Raya matched the columns it recognised. Change any that are wrong.</p>
        <div className="contact-import-map" role="table" aria-label="Match columns">
          <div className="contact-import-mapping-row contact-import-mapping-head" role="row"><span role="columnheader">Column in your file</span><span role="columnheader">Example</span><span role="columnheader">Raya field</span></div>
          {cells[0].map((h, i) => <div key={i} className="contact-import-mapping-row" role="row">
            <span role="cell" className="truncate"><b>{h || `Column ${i + 1}`}</b></span>
            <span role="cell" className="truncate muted small">{cells.slice(1).find(r => r[i]?.trim())?.[i] || 'empty'}</span>
            <span role="cell"><Select aria-label={`Field for ${h || 'column ' + (i + 1)}`} value={map[i] || ''} onChange={e => setMap(m => ({ ...m, [i]: e.target.value }))}>{FIELDS.map(([k, l]) => <option key={k || 'skip'} value={k}>{l}</option>)}</Select></span>
          </div>)}
        </div>
        {!canMap && <p className="small turn-on-blocked row gap6"><Icon name="info" />Match at least an Email, a Full name, or First and Last name.</p>}
      </div>}
      {step === 3 && plan && <div className="stack16">
        <div className="contact-import-summary">
          <div><b>{fmt(plan.add.length)}</b><small>New contacts</small></div>
          <div><b>{fmt(plan.dupes.length)}</b><small>Already in Contacts, skipped</small></div>
          <div className={plan.bad.length ? 'warn' : ''}><b>{fmt(plan.bad.length)}</b><small>Cannot import</small></div>
        </div>
        {plan.add.length > 0 && <p className="small">{fmt(plan.add.filter(p => p.accountId).length)} matched to an account you have. The rest come in without an account for now.</p>}
        {plan.bad.length > 0 && <p className="small row gap8 wrap"><span className="grow min-width-0">{[...new Set(plan.bad.map(b => b.why))].join('. ')}.</span><button className="btn sm" onClick={() => download(file.replace(/\.csv$/i, '') + '-not-imported.csv', errorCsv(plan.header, plan.bad))}><Icon name="down" />Rows to fix</button></p>}
        <p className="small muted">Imported contacts start with no fit score and an unverified email. Raya checks emails before anything is sent.</p>
      </div>}
    </Modal>
  )
}
