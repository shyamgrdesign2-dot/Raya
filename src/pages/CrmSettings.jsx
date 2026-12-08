import { SettingsSection, modernSettings } from '@/features/settings-wave/settings-controls'
import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { BlastConfirm, Modal, MoreMenu, Segmented, Select, Tabs, Toggle } from '../components/ui'
import { OBJECTS, display, fieldsAllOf, getPath, isTrashed, localRecords, primaryOf, recordsOf } from '../crm'
import { FORMULA_FORMATS, formulaCheck, withFormulas } from '../schema'
import { FUNCTIONS } from '../formula'
import { untrashIds, useLocal } from '../data/crmViews'
import { rel } from '../time'
import { listPathOf } from '../ia'
import { allowed, channelRequired } from '../channels'
import { openApprovals } from '../components/ReviewTable'
import {
  builtIn, fieldsOf, logLine, putFields,
  AUTO_BAR, CREATE_RULES, EVENTS, EXPIRY, FIELD_TYPES, HISTORY, MCP_TOOLS, MCP_URL, RECORDING, ROLES, RULE_FIELDS, SNIPPETS, TRACK,
  autoGate, fakeKey, getCs, setCs, trackLine, typeLabel, useCs,
} from '../data/crmSettings'

/* CRM settings (Proposed, 22 Oct 2026). 4 pages in Settings > CRM:
   #/settings/data-model (?object=deal opens 1 object), #/settings/capture, #/settings/developers, #/settings/trash.
   Matches Lightfield's data model (field definitions, Off/Suggest/Auto), capture settings (creation rule, backsync, visibility,
   do-not-track) and open platform (REST, SDKs, CLI, MCP), plus Twenty's metadata model, keys with a role, signed webhooks, trash.
   Raya does it better:
   - Auto is earned per field (10 decisions, 90% approved unedited). Below the bar, Auto is disabled and says why.
   - A new field can backfill from 90 days of mail and meetings, with a dry run and a credit estimate first; values arrive as suggestions.
   - System senders Raya skipped are listed with the rule that caught them, and 1 click says "this is a person".
   - Writes through MCP go to Approvals like any AI change. Duplicates merge field by field.
   Same pattern as the rest of Settings: a row with a name and its current value. Changes save at once with an Undo toast.
   All numbers on these pages are demo data (data/crmSettings.js). */

const SLUG = id => '/settings/data-model?object=' + id
const nOf = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`

// Save 1 change at once, with an Undo toast that puts the whole CRM settings state back.
/* Every settings change is saved and traced (9 Nov 2026, Mothi: "everything has to be auditable, traceable"). The toast's words become
   1 line in the change log: who, what, when, which settings page and which object. Undo puts the settings back and logs that too, so
   the log only grows. object: the object the change is about, when the page does not say it (a new or deleted object). */
function useSave() {
  const { notify, route } = useStore()
  return (fn, msg, object) => {
    const area = (route?.path || '').split('/')[2] || 'settings', obj = object || route?.query?.object || null, before = getCs(), line = logLine(msg, area, obj)
    setCs(s => { const n = typeof fn === 'function' ? fn(s) : { ...s, ...fn }; return { ...n, log: [line, ...(s.log || [])] } })
    notify(msg, { label: 'Undo', onClick: () => { setCs(s => ({ ...before, log: [logLine(`Undid: ${msg}`, area, obj), ...(s.log || [])] })); notify('Undone') } })
  }
}
// The change log for 1 object (or the whole data model): newest first, every line kept.
function ChangeLog({ object }) {
  const cs = useCs()
  const list = (cs.log || []).filter(l => object ? l.object === object : l.area === 'data-model')
  return (
    <section className="card set-card crm-settings-log" aria-labelledby="cs-log">
      <h2 id="cs-log" className="sub">Change log</h2>
      {!list.length ? <p className="muted">No changes yet. Every change {object ? 'to this object' : 'to the data model'} shows here: who made it and when.</p>
        : <ol className="crm-settings-log-list">{list.slice(0, 30).map(l => <li key={l.id}><span><b>{l.by}</b> {l.text}</span><time className="muted" dateTime={l.at}>{rel(l.at)}</time></li>)}</ol>}
    </section>
  )
}
function useCopy() {
  const { notify } = useStore()
  return (text, what = 'Copied') => { try { navigator.clipboard?.writeText(text)?.catch?.(() => {}) } catch {} notify(what) }
}
// A segmented radio group. opts: [[value, label, disabledReason?]].
// The shared segmented control (ui.jsx); opts here are [value, label, off].
const Seg = ({ value, opts, onPick, label }) => <Segmented className="crm-settings-segment" label={label} value={value} onChange={onPick} opts={opts.map(([id, l, off]) => ({ id, label: l, off }))} />
const Line = ({ title, sub, children }) => (
  <div className="set-line"><span className="grow min-width-0"><b>{title}</b>{sub && <small className="muted block">{sub}</small>}</span>{children}</div>
)

/* ======================= Data model ======================= */
const metaOf = (cs, id) => (builtIn(id) ? OBJECTS[id] : null) || cs.customs.find(o => o.id === id) || null

export function DataModel({ query = {}, openAdd, onAddClose }) {
  const cs = useCs()
  return query.object && metaOf(cs, query.object) ? <ObjectPage id={query.object} tab={query.tab} /> : <ObjectList openAdd={openAdd} onAddClose={onAddClose} />
}

function ObjectList({ openAdd, onAddClose }) {
  const { state, go } = useStore()
  const cs = useCs()
  const [adding, setAdding] = useState(false)
  const all = [...Object.values(OBJECTS).filter(o => !o.custom), ...cs.customs]
  const count = o => recordsOf(state, o.id).length
  if (modernSettings) return <>
    {openAdd && <NewObject onClose={onAddClose} />}
    <SettingsSection id="set-objects" title="Objects" why="Field definitions tell Raya what to capture. Approval history determines when a field can use Auto.">
      <div data-settings-table="" tabIndex={0} role="region" aria-label="Objects table">
        <table>
          <thead><tr><th scope="col">Name</th><th scope="col">Records</th><th scope="col">Fields</th><th scope="col">On Auto</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
          <tbody>{all.map(o => { const fields = fieldsOf(cs, o.id); return <tr key={o.id}>
            <th scope="row"><a href={'#' + SLUG(o.id)} onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              go(SLUG(o.id))
            }}><Icon name={o.icon} />{o.label}{o.custom && <span className="muted small">Custom</span>}</a></th>
            <td>{count(o)}</td><td>{fields.length}</td><td>{fields.filter(field => field.autonomy === 'auto').length}</td>
            <td><button className="icon-button" aria-label={`Open ${o.label} field settings`} onClick={() => go(SLUG(o.id))}><Icon name="right" /></button></td>
          </tr> })}</tbody>
        </table>
      </div>
    </SettingsSection>
    <ChangeLog />
  </>
  return (
    <>
      {adding && <NewObject onClose={() => setAdding(false)} />}
      <p className="muted crm-settings-lead">Each field has a definition: the instruction Raya follows to fill it. Raya suggests, you approve, until a field earns Auto.</p>
      <section className="card set-card">
        <div className="row gap8 crm-settings-head"><h2 className="sub grow">Objects</h2><button className="btn sm" onClick={() => go('/build')}><Icon name="spark" />Build from a description</button><button className="btn primary sm" onClick={() => setAdding(true)}><Icon name="plus" />New object</button></div>
        {all.map(o => { const f = fieldsOf(cs, o.id), auto = f.filter(x => x.autonomy === 'auto').length; return (
          <button key={o.id} className="set-line crm-settings-row-button" onClick={() => go(SLUG(o.id))}>
            <Icon name={o.icon} />
            <span className="grow min-width-0"><b>{o.label}</b><small className="muted block">{nOf(count(o), 'record')}{o.custom ? ' · custom' : ''}</small></span>
            <span className="crm-settings-value">{nOf(f.length, 'field')}{auto ? ` · ${auto} on Auto` : ''}</span>
            <Icon name="right" className="faint" />
          </button>
        ) })}
      </section>
      <ChangeLog />
    </>
  )
}

// Icons a new object can take: none of the entity icons in src/ontology.js, so an icon never means 2 things (9 Nov 2026).
const OBJECT_ICONS = ['record', 'refresh', 'flag', 'star', 'wallet', 'globe', 'shield', 'pin', 'lightbulb', 'file', 'vault']
/* New object, or Edit object when `edit` is a custom object (9 Nov 2026). Editing renames it, its description, icon and sidebar place.
   Its id, and so its address /crm/<id> and every record and relation that points at it, stays the same. */
function NewObject({ onClose, edit }) {
  const { go } = useStore()
  const save = useSave()
  const [name, setName] = useState(edit?.label || ''), [def, setDef] = useState(edit?.def || ''), [icon, setIcon] = useState(edit?.icon || OBJECT_ICONS[0]), [side, setSide] = useState(edit ? edit.inSidebar !== false : true)
  const plural = name.trim(), id = edit ? edit.id : plural.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const taken = edit ? Object.values(OBJECTS).some(o => o.id !== id && o.label.toLowerCase() === plural.toLowerCase()) : !!metaOf(getCs(), id)
  const create = () => {
    if (edit) { save(cs => ({ ...cs, customs: cs.customs.map(o => o.id !== id ? o : { ...o, label: plural, one: plural.replace(/s$/, ''), icon, inSidebar: side, def: def.trim() }) }), plural !== edit.label ? `${edit.label} renamed to ${plural}` : `${plural} edited`, id); onClose(); return }
    save(cs => ({ ...cs, customs: [...cs.customs, { id, label: plural, one: plural.replace(/s$/, ''), icon, inSidebar: side, custom: true, def: def.trim(),
      fields: [{ key: 'name', label: 'Name', type: 'text', primary: true, def: 'What people call this record.', autonomy: 'off', unknown: false }] }] }), `${plural} created`, id)
    onClose(); go(SLUG(id))
  }
  return (
    <Modal title={edit ? `Edit ${edit.label}` : 'New object'} onClose={onClose} foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!id || !plural || taken} onClick={create}>{edit ? 'Save' : 'Create'}</button></>}>
      <div className="crm-settings-stack">
        <label className="crm-settings-field"><b>Name</b><input className="input" autoFocus value={name} placeholder="Renewals, Partners, Projects" onChange={e => setName(e.target.value)} />{taken && <small className="bad">That name is taken.</small>}</label>
        <label className="crm-settings-field"><b>What is it?</b><textarea className="input" rows={3} value={def} placeholder="A partner who refers customers to us." onChange={e => setDef(e.target.value)} /><small className="muted">Raya reads this to decide what belongs here.</small></label>
        <div className="crm-settings-field"><b id="no-icon">Icon</b>
          <div className="crm-settings-icons" role="radiogroup" aria-labelledby="no-icon">{OBJECT_ICONS.map(i => <button key={i} type="button" role="radio" aria-checked={icon === i} aria-label={i} className={'icon-button' + (icon === i ? ' on' : '')} onClick={() => setIcon(i)}><Icon name={i} /></button>)}</div>
          <small className="muted">Icons that already mean Companies, People, Deals or another object are left out, so each icon means 1 thing.</small></div>
        <label className="row gap12"><Toggle on={side} label="Show in sidebar" onChange={() => setSide(v => !v)} />Show in sidebar</label>
      </div>
    </Modal>
  )
}

/* Delete a custom object (9 Nov 2026). Blocked while another object has a relation field pointing at it, since those values would
   point at nothing. Otherwise it leaves the sidebar, Records, search, Import and Automations; Undo on the toast brings it back with
   its records, which stay in this browser until then. */
const pointersTo = (cs, id) => Object.values(OBJECTS).filter(o => o.id !== id).flatMap(o => fieldsOf(cs, o.id).filter(f => f.type === 'relation' && f.target === id).map(f => `${o.label}: ${f.label}`))
function ObjectPage({ id, tab }) {
  const { state, go } = useStore()
  const cs = useCs()
  const save = useSave()
  const [modal, setModal] = useState(null)
  const meta = metaOf(cs, id)
  const count = meta.custom ? [...localRecords(id), ...recordsOf(state, id)].filter(r => !isTrashed(r.Id)).length : recordsOf(state, id).length, blocked = meta.custom ? pointersTo(cs, id) : []
  const remove = () => { setModal(null); go('/settings/data-model'); save(s => ({ ...s, customs: s.customs.filter(o => o.id !== id) }), `${meta.label} deleted, with ${count} ${count === 1 ? 'record' : 'records'}`, id) }
  const t = id === 'deal' && tab === 'stages' ? 'stages' : 'fields'
  return (
    <>
      <nav className="crm-settings-breadcrumb" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/settings/data-model')}>Data model</button><Icon name="right" className="faint" /><span aria-current="page">{meta.label}</span>{meta.custom && <><span className="grow" /><button className="btn sm" onClick={() => go(listPathOf(id))}><Icon name={meta.icon} />Open {meta.label}</button>
        <MoreMenu label={`More for ${meta.label}`} items={[{ label: 'Edit object', icon: 'edit', onClick: () => setModal('edit') }, '-', { label: 'Delete object', icon: 'trash', danger: true, onClick: () => setModal('delete') }]} /></>}</nav>
      {id === 'deal' && <Tabs variant="pill" value={t} onChange={v => go(SLUG(id) + (v === 'stages' ? '&tab=stages' : ''))} tabs={[{ id: 'fields', label: 'Fields' }, { id: 'stages', label: 'Pipeline stages' }]} />}
      {t === 'stages' ? <Stages /> : <Fields id={id} records={count} />}
      <ChangeLog object={id} />
      {modal === 'edit' && <NewObject edit={meta} onClose={() => setModal(null)} />}
      {modal === 'delete' && (blocked.length
        ? <Modal title={`${meta.label} is in use`} onClose={() => setModal(null)} foot={<><span className="grow" /><button className="btn primary" onClick={() => setModal(null)}>OK</button></>}>
            <p>{blocked.length === 1 ? '1 field points' : `${blocked.length} fields point`} at {meta.label}. Delete {blocked.length === 1 ? 'it' : 'them'} first, so no value points at nothing.</p>
            <ul className="crm-settings-stack">{blocked.map(b => <li key={b}>{b}</li>)}</ul></Modal>
        : <BlastConfirm title={`Delete ${meta.label}`} label="Delete object" danger onClose={() => setModal(null)} onConfirm={remove} lines={[
            { text: `${meta.label} leaves the sidebar, Records, search, Import and Automations` },
            { text: count === 1 ? '1 record goes with it' : `${count} records go with it`, sub: 'Undo on the next message brings the object and its records back.', tone: 'warn' }]} />)}
    </>
  )
}

function Fields({ id, records }) {
  const cs = useCs()
  const save = useSave()
  const [adding, setAdding] = useState(false), [editing, setEditing] = useState(null), [draft, setDraft] = useState('')
  const fields = fieldsOf(cs, id), meta = metaOf(cs, id)
  const setField = (key, patch, msg) => save(s => putFields(s, id, fieldsOf(s, id).map(f => f.key === key ? { ...f, ...patch } : f)), msg)
  const jobs = cs.backfills.filter(b => b.object === id)
  return (
    <>
      {adding && <NewField id={id} records={records} onClose={() => setAdding(false)} />}
      {jobs.map(b => (
        <section key={b.id} className="crm-settings-banner row gap12 wrap" aria-live="polite">
          <Icon name={b.status === 'running' ? 'sync' : 'pause'} />
          <span className="grow min-width-0"><b>{b.status === 'running' ? `Filling ${b.label} from the last 90 days` : `${b.label} backfill paused`}</b>
            <small className="muted block">{nOf(records, 'record')} · about {b.credits} credits · values arrive in Approvals as suggestions</small></span>
          <button className="btn sm" onClick={() => setCs(s => ({ ...s, backfills: s.backfills.map(x => x.id === b.id ? { ...x, status: x.status === 'running' ? 'paused' : 'running' } : x) }))}>
            <Icon name={b.status === 'running' ? 'pause' : 'play'} />{b.status === 'running' ? 'Pause' : 'Resume'}</button>
        </section>
      ))}
      <section className="card set-card">
        <div className="row gap8 crm-settings-head"><h2 className="sub grow">{meta.label} fields</h2><button className="btn primary sm" onClick={() => setAdding(true)}><Icon name="plus" />New field</button></div>
        <p className="muted crm-settings-note">Auto needs {AUTO_BAR.decisions} decisions and {AUTO_BAR.rate}% approved without an edit. Every Auto change can still be undone from the record's history.</p>
        <div className="crm-settings-field-table" role="table" aria-label={`${meta.label} fields`}>
          <div className="crm-settings-field-row crm-settings-field-head" role="row"><span role="columnheader">Field</span><span role="columnheader">Definition</span><span role="columnheader">Autonomy</span></div>
          {fields.map(f => { const tr = TRACK[`${id}.${f.key}`], gate = autoGate(tr), open = editing === f.key; return (
            <div key={f.key} className="crm-settings-field-row" role="row">
              <span role="cell" className="min-width-0"><b className="block truncate">{f.label}</b><small className="muted">{typeLabel(f.type)}{f.primary ? ' · title' : ''}</small></span>
              <span role="cell" className="min-width-0">
                {open ? <span className="stack8">
                  <textarea className="input" rows={3} autoFocus aria-label={`Definition of ${f.label}`} value={draft} onChange={e => setDraft(e.target.value)} />
                  <span className="row gap8"><button className="btn sm" disabled={!draft.trim()} onClick={() => { setField(f.key, { def: draft.trim() }, `${f.label} definition saved`); setEditing(null) }}>Save</button><button className="btn sm" onClick={() => setEditing(null)}>Cancel</button></span>
                </span> : <button className="crm-settings-definition" aria-label={`Edit definition of ${f.label}`} onClick={() => { setEditing(f.key); setDraft(f.def || '') }}>{f.def || <span className="faint">Add a definition</span>}<Icon name="edit" /></button>}
                {f.unknown && !open && <small className="faint block">Can be unknown</small>}
              </span>
              <span role="cell" className="crm-settings-auto">
                <Seg label={`Autonomy for ${f.label}`} value={f.autonomy} onPick={v => setField(f.key, { autonomy: v }, `${f.label}: ${v === 'off' ? 'Raya leaves it alone' : v === 'suggest' ? 'Raya suggests' : 'Raya fills it'}`)}
                  opts={[['off', 'Off'], ['suggest', 'Suggest'], ['auto', 'Auto', gate.ok || f.autonomy === 'auto' ? '' : gate.why]]} />
                <small className={gate.ok ? 'muted' : 'faint'}>{trackLine(tr)}{!gate.ok && tr?.decisions ? `. ${gate.why.replace(/^\d+% approved unedited\. /, '')}` : ''}</small>
              </span>
              {!f.primary && f.added && <MoreMenu label={`More for ${f.label}`} items={[{ label: 'Delete field', icon: 'trash', danger: true, onClick: () => save(s => putFields(s, id, fieldsOf(s, id).filter(x => x.key !== f.key)), `${f.label} deleted`) }]} />}
            </div>
          ) })}
        </div>
      </section>
    </>
  )
}

// Demo dry run lines: what Raya would suggest on 3 records, from mail and meetings. Demo text.
const DRY = [
  ['Brightline Health', 'Found in an email from Ines Duarte, 14 Oct'],
  ['Northstar Bio', 'Found in a meeting with Maya Reeves, 9 Oct'],
  ['Helix Data', 'Unknown. No mention in 90 days.'],
]
function NewField({ id, records, onClose }) {
  const save = useSave()
  const { state } = useStore()
  const [type, setType] = useState(null), [name, setName] = useState(''), [def, setDef] = useState('')
  // Formula (9 Nov 2026): the formula, the format its result shows in, and a live check on 3 real records (schema.js, formula.js).
  const [formula, setFormula] = useState(''), [format, setFormat] = useState('number')
  const isFx = type?.id === 'formula'
  const refFields = builtIn(id) ? fieldsAllOf(id).filter(f => f.type !== 'formula') : []
  const fxField = { key: 'x_' + (name.trim().replace(/[^A-Za-z0-9]+/g, '_') || 'new'), label: name.trim() || 'New formula', type: 'formula', formula, format }
  const check = isFx && formula.trim() ? formulaCheck(fxField, [...refFields, fxField]) : null
  const sample = isFx && check?.ok && builtIn(id) ? withFormulas([...refFields, fxField], recordsOf(state, id).slice(0, 3)) : []
  const [unknown, setUnknown] = useState(true), [autonomy, setAutonomy] = useState('suggest'), [fill, setFill] = useState(false), [dry, setDry] = useState(false)
  const credits = records * 3 // demo rate: 3 credits per record read across 90 days
  const key = name.trim().replace(/[^A-Za-z0-9]+/g, '_')
  const create = () => {
    const label = name.trim()
    save(s => {
      const n = putFields(s, id, [...fieldsOf(s, id), isFx ? { key: 'x_' + key, label, type: 'formula', formula: formula.trim(), format, def: def.trim(), autonomy: 'off', added: true }
        : { key: 'x_' + key, label, type: type.id, def: def.trim(), autonomy, unknown, added: true }])
      return fill ? { ...n, backfills: [...n.backfills, { id: 'b' + Date.now(), object: id, field: 'x_' + key, label, credits, status: 'running' }] } : n
    }, fill ? `${label} added. Backfill started.` : `${label} added`)
    onClose()
  }
  if (!type) return (
    <Modal title="New field" onClose={onClose} size="medium">
      <p className="muted crm-settings-note">Pick a type.</p>
      <div className="crm-settings-types">{FIELD_TYPES.map(t => <button key={t.id} className="crm-settings-type" onClick={() => setType(t)}><Icon name={t.icon} />{t.label}</button>)}</div>
    </Modal>
  )
  return (
    <Modal title={`New ${type.label.toLowerCase()} field`} onClose={onClose} size="medium"
      foot={<><button className="btn ghost" onClick={() => setType(null)}><Icon name="left" />Type</button><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!name.trim() || (isFx ? !check?.ok : !def.trim())} onClick={create}>{fill ? 'Add and fill' : 'Add field'}</button></>}>
      <div className="crm-settings-stack">
        <label className="crm-settings-field"><b>Name</b><input className="input" autoFocus value={name} placeholder="Renewal risk" onChange={e => setName(e.target.value)} /></label>
        {isFx ? <>
          <label className="crm-settings-field"><b>Formula</b>
            <textarea className="input crm-settings-formula" rows={3} value={formula} spellCheck={false} placeholder="{Amount} * {Probability} / 100" aria-invalid={check && !check.ok || undefined} aria-describedby="fx-help" onChange={e => setFormula(e.target.value)} />
            <small id="fx-help" className={check && !check.ok ? 'bad' : 'muted'}>{check && !check.ok ? check.error : 'Put field names in braces. Use + - * / and & to join text.'}</small></label>
          <div className="crm-settings-chips" aria-label="Fields you can use">{refFields.slice(0, 14).map(f => <button key={f.key} type="button" className="chip btnchip" onClick={() => setFormula(x => (x ? x.replace(/\s*$/, ' ') : '') + '{' + f.label + '}')}>{f.label}</button>)}</div>
          <small className="muted">Functions: {FUNCTIONS.join(', ')}.</small>
          <label className="crm-settings-field"><b>Show the result as</b><Select className="input select" aria-label="Show the result as" value={format} onChange={e => setFormat(e.target.value)}>{FORMULA_FORMATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></label>
          {sample.length > 0 && <div className="crm-settings-dry" aria-live="polite"><small className="muted block">On 3 records. A formula is worked out, never written, and Raya never suggests it.</small>
            {sample.map(r => <div key={r.Id} className="row gap8"><Icon name="function" /><b className="truncate">{getPath(r, primaryOf(id).key)}</b><span className="grow min-width-0 truncate">{display(fxField, r[fxField.key]) || 'Empty'}</span></div>)}</div>}
        </> : <>
        <label className="crm-settings-field"><b>Definition</b><textarea className="input" rows={3} value={def} placeholder="Has the buyer named a reason they might not renew? Quote it." onChange={e => setDef(e.target.value)} />
          <small className="muted">Write it as a question. Raya follows it word for word.</small></label>
        <Line title="Allow unknown" sub="Raya leaves it empty when nobody said it, instead of guessing."><Toggle on={unknown} label="Allow unknown" onChange={() => setUnknown(!unknown)} /></Line>
        <Line title="Autonomy" sub="Auto unlocks after 10 decisions at 90% approved unedited.">
          <Seg label="Autonomy" value={autonomy} onPick={setAutonomy} opts={[['off', 'Off'], ['suggest', 'Suggest'], ['auto', 'Auto', 'No decisions yet. Raya needs 10 to earn Auto.']]} />
        </Line>
        <Line title="Fill from the last 90 days of email and meetings" sub={`About ${credits} credits for ${nOf(records, 'record')}. Values arrive as suggestions.`}>
          <Toggle on={fill} label="Fill from the last 90 days" onChange={() => { setFill(!fill); setDry(false) }} />
        </Line>
        {fill && <div className="crm-settings-dry">
          {dry ? <>
            <small className="muted block">Dry run on 3 records. Nothing is written.</small>
            {DRY.map(([r, l]) => <div key={r} className="row gap8"><Icon name={l.startsWith('Unknown') ? 'minus' : 'spark'} /><b>{r}</b><span className="muted grow min-width-0 truncate">{l}</span></div>)}
          </> : <button className="btn sm" disabled={!def.trim()} onClick={() => setDry(true)}><Icon name="play" />Try on 3 records</button>}
        </div>}
        </>}
      </div>
    </Modal>
  )
}

function Stages() {
  const cs = useCs()
  const save = useSave()
  const st = cs.pipeline
  const put = (fn, msg) => save(s => ({ ...s, pipeline: fn(s.pipeline) }), msg)
  const edit = (i, patch, msg) => put(p => p.map((x, j) => j === i ? { ...x, ...patch } : x), msg)
  const move = (i, d) => put(p => { const n = [...p]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n }, `${st[i].name} moved ${d < 0 ? 'up' : 'down'}`)
  const [names, setNames] = useState({})
  return (
    <section className="card set-card">
      <div className="row gap8 crm-settings-head"><h2 className="sub grow">Pipeline stages</h2>
        <button className="btn primary sm" onClick={() => put(p => [...p, { id: 's' + Date.now(), name: 'New stage', prob: 50, rules: [] }], 'Stage added')}><Icon name="plus" />Add stage</button></div>
      <p className="muted crm-settings-note">Entry rules stop a deal moving in until the fields are filled. Raya checks them before it suggests a stage change.</p>
      {st.map((s, i) => (
        <div key={s.id} className="crm-settings-stage">
          <span className="crm-settings-order"><button className="icon-button sm" aria-label={`Move ${s.name} up`} disabled={!i} onClick={() => move(i, -1)}><Icon name="up" /></button><button className="icon-button sm" aria-label={`Move ${s.name} down`} disabled={i === st.length - 1} onClick={() => move(i, 1)}><Icon name="down" /></button></span>
          <span className="grow min-width-0 stack8">
            <span className="row gap8 wrap">
              <input className="input crm-settings-stage-name" aria-label={`Name of stage ${i + 1}`} value={names[s.id] ?? s.name} onChange={e => setNames({ ...names, [s.id]: e.target.value })}
                onBlur={() => { const v = (names[s.id] ?? s.name).trim(); setNames({ ...names, [s.id]: undefined }); if (v && v !== s.name) edit(i, { name: v }, `Renamed to ${v}`) }} />
              <label className="row gap6 crm-settings-probability"><input className="input" type="number" min="0" max="100" aria-label={`Probability for ${s.name}`} value={s.prob}
                onChange={e => edit(i, { prob: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }, `${s.name}: ${Math.max(0, Math.min(100, Number(e.target.value) || 0))}%`)} /><span className="muted">%</span></label>
            </span>
            <span className="row gap6 wrap">
              <small className="muted">{s.rules.length ? `${s.name} needs` : 'No entry rule'}</small>
              {s.rules.map(r => <span key={r} className="chip">{r}<button className="crm-settings-remove" aria-label={`Remove ${r} from ${s.name}`} onClick={() => edit(i, { rules: s.rules.filter(x => x !== r) }, `${s.name} no longer needs ${r}`)}><Icon name="x" /></button></span>)}
              {RULE_FIELDS.some(r => !s.rules.includes(r)) && <Select className="pill-select" aria-label={`Add an entry rule to ${s.name}`} value="" onChange={e => e.target.value && edit(i, { rules: [...s.rules, e.target.value] }, `${s.name} now needs ${e.target.value}`)}>
                <option value="">Add rule</option>{RULE_FIELDS.filter(r => !s.rules.includes(r)).map(r => <option key={r}>{r}</option>)}</Select>}
            </span>
          </span>
          <MoreMenu label={`More for ${s.name}`} items={[{ label: 'Delete stage', icon: 'trash', danger: true, onClick: () => put(p => p.filter(x => x.id !== s.id), `${s.name} deleted`) }]} />
        </div>
      ))}
    </section>
  )
}

/* ======================= Mail and calendar ======================= */
// Demo volumes for the history cost preview: emails and meetings per 30 days, 1 credit per 6 items.
const VOLUME = { gmail: [420, 26], outlook: [180, 9] }
export function Capture() {
  const cs = useCs()
  const save = useSave()
  const [dom, setDom] = useState(''), [confirm, setConfirm] = useState(null)
  const putBox = (id, patch, msg) => save(s => ({ ...s, mailboxes: s.mailboxes.map(m => m.id === id ? { ...m, ...patch } : m) }), msg)
  const okDom = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(dom.trim()) && !cs.noTrack.includes(dom.trim().toLowerCase())
  const addDom = () => { const d = dom.trim().toLowerCase(); save(s => ({ ...s, noTrack: [...s.noTrack, d] }), `Raya stops reading ${d}`); setDom('') }
  return (
    <>
      {confirm && <BlastConfirm title={`Read ${confirm.days} days of ${confirm.box.app}`} label="Start reading" onClose={() => setConfirm(null)}
        onConfirm={() => putBox(confirm.box.id, { history: confirm.days }, `${confirm.box.app}: reading ${confirm.days} days`)}
        lines={(() => { const [e, m] = VOLUME[confirm.box.id], k = (confirm.days - confirm.box.history) / 30; return [
          { text: `About ${Math.round(e * k).toLocaleString('en-US')} emails and ${Math.round(m * k)} meetings more` },
          { text: `About ${Math.round((e + m) * k / 6).toLocaleString('en-US')} credits`, sub: 'Pause it any time from this page.' },
          { text: 'New people and field values arrive as suggestions', sub: 'Nothing is written until you approve.', tone: 'skip' }] })()} />}
      {cs.mailboxes.map(m => (
        <SettingsSection key={m.id} id={'cap-' + m.id} title={m.app} why={`${m.address}. These choices apply to this mailbox only.`}>
          <Line title="Create records" sub="When a new company or person becomes a record.">
            <Select className="input select set-pick" aria-label={`Create records from ${m.app}`} value={m.create} onChange={e => putBox(m.id, { create: e.target.value }, `${m.app}: ${CREATE_RULES.find(r => r[0] === e.target.value)[1].toLowerCase()}`)}>
              {CREATE_RULES.map(([v, l]) => <option key={v} value={v}>{l}{v === 'reach' ? ' (default)' : ''}</option>)}</Select>
          </Line>
          <Line title="History to read" sub="Older mail costs credits once, then stays read.">
            <Select className="input select set-pick" aria-label={`History to read in ${m.app}`} value={String(m.history)} onChange={e => { const d = Number(e.target.value); d > m.history ? setConfirm({ box: m, days: d }) : putBox(m.id, { history: d }, `${m.app}: ${d} days`) }}>
              {HISTORY.map(d => <option key={d} value={String(d)}>{d} days{d === 30 ? ' (default)' : ''}</option>)}</Select>
          </Line>
          <Line title="What Raya stores" sub={m.store === 'details' ? 'No body is stored, so suggestions from this mailbox show the sender and date, not a quote.' : 'Body, sender and date. Suggestions quote the exact words.'}>
            <Seg label={`What Raya stores from ${m.app}`} value={m.store} onPick={v => putBox(m.id, { store: v }, v === 'full' ? `${m.app}: full email` : `${m.app}: details only. Quotes unavailable.`)} opts={[['full', 'Full email'], ['details', 'Details only']]} />
          </Line>
          <Line title="Meeting recording" sub="Raya joins as a notetaker and says so.">
            <Seg label={`Meeting recording for ${m.app}`} value={m.recording} onPick={v => putBox(m.id, { recording: v }, `Recording: ${RECORDING.find(r => r[0] === v)[1].toLowerCase()}`)} opts={RECORDING} />
          </Line>
        </SettingsSection>
      ))}

      <SettingsSection id="cap-do-not-track" title="Do not track" why="Raya never reads mail or meetings with these domains. Use it for personal, legal and HR.">
        <div className="row gap6 wrap crm-settings-chips">{cs.noTrack.map(d => <span key={d} className="chip">{d}<button className="crm-settings-remove" aria-label={`Track ${d} again`} onClick={() => save(s => ({ ...s, noTrack: s.noTrack.filter(x => x !== d) }), `${d} removed`)}><Icon name="x" /></button></span>)}</div>
        <form className="row gap8 mt8" onSubmit={e => { e.preventDefault(); okDom && addDom() }}>
          <input className="input crm-settings-domain" inputMode="url" autoComplete="off" spellCheck={false} aria-label="Domain to stop tracking" placeholder="lawfirm.com" value={dom} onChange={e => setDom(e.target.value)} />
          <button className="btn sm" disabled={!okDom}>Add</button>
        </form>
      </SettingsSection>

      <SettingsSection id="cap-skipped-senders" title="Skipped senders" why="System senders never become people. If Raya got 1 wrong, say so.">
        {cs.skipped.length ? cs.skipped.map(k => (
          <Line key={k.id} title={k.name} sub={`${k.from} · ${k.rule} · ${nOf(k.n, 'email')}`}>
            <button className="btn sm" onClick={() => save(s => ({ ...s, skipped: s.skipped.filter(x => x.id !== k.id) }), `${k.name} will become a person, as a suggestion`)}>This is a person</button>
          </Line>
        )) : <p className="crm-none">Nothing skipped.</p>}
      </SettingsSection>
    </>
  )
}

/* Try the channel rule (23 Oct 2026): an outside agent calls approve_suggestion on the newest waiting change. The store refuses it
   (crmApprove with channel 'mcp'), and the panel shows what the client gets back: 403 CHANNEL_REQUIRED and a link into Raya. */
function McpTry() {
  const { state, dispatch } = useStore()
  const [res, setRes] = useState(null)
  const x = (state.crm?.suggestions || []).find(u => u.status === 'pending')
  const run = () => {
    if (!x) return setRes({ ok: true, status: 200, result: [], note: 'Nothing waits in Approvals.' })
    dispatch({ type: 'crmApprove', id: x.id, channel: 'mcp' })
    setRes({ ...channelRequired('approve', '/for-review'), suggestion_id: x.id })
  }
  return (
    <div className="crm-settings-try">
      <button className="btn sm" onClick={run}><Icon name="play" />Try approve_suggestion from Claude</button>
      {res && <>
        <pre className="crm-settings-monospace crm-settings-result" aria-label="MCP response">{JSON.stringify(res, null, 2)}</pre>
        {res.code === 'CHANNEL_REQUIRED' && <button className="btn sm primary" onClick={openApprovals}>Open in Raya</button>}
      </>}
    </div>
  )
}

/* ======================= API and webhooks ======================= */
export function Developers() {
  const cs = useCs()
  const save = useSave()
  const copy = useCopy()
  const [mk, setMk] = useState(false), [hook, setHook] = useState(false), [lang, setLang] = useState('python'), [show, setShow] = useState({})
  const roleName = r => ROLES.find(x => x[0] === r)?.[1]
  const retry = d => { setCs(s => ({ ...s, deliveries: s.deliveries.map(x => x.id === d.id ? { ...x, status: 200, ms: 164, at: new Date().toISOString(), retried: true } : x) })) }
  return (
    <>
      {mk && <NewKey onClose={() => setMk(false)} />}
      {hook && <NewHook onClose={() => setHook(false)} />}
      <section className="card set-card">
        <div className="row gap8 crm-settings-head"><h2 className="sub grow">API keys</h2><button className="btn primary sm" onClick={() => setMk(true)}><Icon name="key" />Create key</button></div>
        <p className="muted crm-settings-note">Each key acts with a role. Writes from a key are logged in the record's history.</p>
        {cs.keys.length ? cs.keys.map(k => (
          <Line key={k.id} title={k.name} sub={`${k.prefix}… · ${roleName(k.role)} · ${k.lastUsed ? 'used ' + rel(k.lastUsed) : 'never used'}${k.expires ? '' : ' · no expiry'}`}>
            <MoreMenu label={`More for ${k.name}`} items={[{ label: 'Revoke key', icon: 'trash', danger: true, onClick: () => save(s => ({ ...s, keys: s.keys.filter(x => x.id !== k.id) }), `${k.name} revoked`) }]} />
          </Line>
        )) : <p className="crm-none">No keys yet.</p>}
      </section>

      <section className="card set-card">
        <div className="row gap8 crm-settings-head"><h2 className="sub grow">Webhooks</h2><button className="btn sm" onClick={() => setHook(true)}><Icon name="plus" />Add endpoint</button></div>
        <p className="muted crm-settings-note">Every delivery is signed. Check the Raya-Signature header with your signing secret.</p>
        {cs.hooks.map(h => (
          <div key={h.id} className="crm-settings-hook">
            <div className="row gap8"><Icon name="webhook" /><b className="grow min-width-0 truncate crm-settings-url">{h.url}</b><Toggle on={h.on} label={`Send to ${h.url}`} onChange={() => save(s => ({ ...s, hooks: s.hooks.map(x => x.id === h.id ? { ...x, on: !x.on } : x) }), h.on ? 'Endpoint paused' : 'Endpoint on')} /></div>
            <div className="row gap6 wrap">{h.events.map(e => <span key={e} className="chip">{EVENTS.find(x => x[0] === e)?.[1]}</span>)}</div>
            <div className="row gap8 wrap"><small className="muted">Signing secret</small><code className="crm-settings-monospace">{show[h.id] ? h.secret : 'whsec_test_' + '•'.repeat(10)}</code>
              <button className="link-button crm-settings-link" onClick={() => setShow({ ...show, [h.id]: !show[h.id] })}>{show[h.id] ? 'Hide' : 'Show'}</button>
              <button className="icon-button sm" aria-label="Copy signing secret" onClick={() => copy(h.secret, 'Signing secret copied')}><Icon name="copy" /></button></div>
          </div>
        ))}
        <h3 className="crm-settings-h3">Recent deliveries</h3>
        {cs.deliveries.map(d => (
          <div key={d.id} className="set-line crm-settings-delete">
            <span className={'crm-field-pill ' + (d.status < 300 ? 'tone-good' : 'tone-bad')}>{d.status}</span>
            <span className="grow min-width-0"><b className="block truncate">{EVENTS.find(x => x[0] === d.event)?.[1]}</b><small className="muted block truncate">{d.body} · {rel(d.at)} · {d.ms} ms{d.retried ? ' · retried' : ''}</small></span>
            {d.status >= 300 && <button className="btn sm" onClick={() => retry(d)}><Icon name="refresh" />Retry</button>}
          </div>
        ))}
      </section>

      <section className="card set-card">
        <h2 className="sub">MCP server</h2>
        <p className="muted crm-settings-note">Connect Claude, ChatGPT or Cursor to your CRM.</p>
        <div className="row gap8 crm-settings-url-row"><code className="crm-settings-monospace grow min-width-0 truncate">{MCP_URL}</code><button className="btn sm" onClick={() => copy(MCP_URL, 'Server URL copied')}><Icon name="copy" />Copy</button></div>
        <div className="crm-settings-tools">{MCP_TOOLS.map(([n, d, act, ret]) => <div key={n} className="row gap8"><code className="crm-settings-monospace">{n}</code><span className="muted grow min-width-0">{d}<small className="crm-settings-ret"> · returns {ret}</small></span><span className={'crm-field-pill' + (allowed(act, 'mcp') ? act === 'read' ? '' : ' tone-info' : ' tone-warning')}>{allowed(act, 'mcp') ? act[0].toUpperCase() + act.slice(1) : 'In Raya only'}</span></div>)}</div>
        <p className="crm-settings-banner row gap8"><Icon name="shield" /><span>Outside tools can read, suggest and draft. Approving and sending happen in Raya. A suggestion made on old data is refused if someone changed the field since.</span></p>
        <McpTry />
      </section>

      <section className="card set-card">
        <h2 className="sub">SDKs and CLI</h2>
        <Tabs variant="pill" value={lang} onChange={setLang} tabs={[{ id: 'python', label: 'Python' }, { id: 'typescript', label: 'TypeScript' }, { id: 'cli', label: 'CLI' }]} />
        <div className="crm-settings-code"><button className="icon-button sm crm-settings-copy" aria-label="Copy code" onClick={() => copy(SNIPPETS[lang], 'Code copied')}><Icon name="copy" /></button><pre tabIndex={0} aria-label="Code sample"><code>{SNIPPETS[lang]}</code></pre></div>
      </section>
    </>
  )
}

function NewKey({ onClose }) {
  const save = useSave()
  const copy = useCopy()
  const [name, setName] = useState(''), [role, setRole] = useState('member'), [exp, setExp] = useState('90'), [key, setKey] = useState(null)
  const create = () => {
    const k = fakeKey()
    save(s => ({ ...s, keys: [{ id: 'k' + Date.now(), name: name.trim(), role, prefix: k.slice(0, 14), created: new Date().toISOString(), lastUsed: null, expires: exp === 'never' ? null : new Date(Date.now() + Number(exp) * 864e5).toISOString() }, ...s.keys] }), `${name.trim()} created`)
    setKey(k)
  }
  if (key) return (
    <Modal title="Copy your key" onClose={onClose} foot={<><span className="grow" /><button className="btn primary" onClick={onClose}>Done</button></>}>
      <p className="muted crm-settings-note">Raya shows it once. Store it in your secrets manager now.</p>
      <div className="row gap8 crm-settings-url-row"><code className="crm-settings-monospace grow min-width-0 truncate">{key}</code><button className="btn sm" onClick={() => copy(key, 'Key copied')}><Icon name="copy" />Copy</button></div>
      <small className="faint block mt8">A test key for this demo workspace. It works nowhere else.</small>
    </Modal>
  )
  return (
    <Modal title="Create key" onClose={onClose} foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!name.trim()} onClick={create}>Create</button></>}>
      <div className="crm-settings-stack">
        <label className="crm-settings-field"><b>Name</b><input className="input" autoFocus value={name} placeholder="Zapier" onChange={e => setName(e.target.value)} /></label>
        <div className="crm-settings-field"><b>Role</b>{ROLES.map(([v, l, d]) => (
          <button key={v} type="button" role="radio" aria-checked={role === v} className={'set-choice' + (role === v ? ' on' : '')} onClick={() => setRole(v)}><span className="set-radio" aria-hidden="true" /><span className="grow min-width-0"><b>{l}</b><small className="muted">{d}</small></span></button>
        ))}</div>
        <Line title="Expires"><Select className="input select set-pick" aria-label="Key expiry" value={exp} onChange={e => setExp(e.target.value)}>{EXPIRY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Line>
      </div>
    </Modal>
  )
}

function NewHook({ onClose }) {
  const save = useSave()
  const [url, setUrl] = useState(''), [ev, setEv] = useState(['record.created'])
  const ok = /^https:\/\/\S+\.\S+/.test(url.trim()) && ev.length
  const create = () => { save(s => ({ ...s, hooks: [...s.hooks, { id: 'h' + Date.now(), url: url.trim(), events: ev, secret: 'whsec_test_' + Math.random().toString(16).slice(2, 12), on: true }] }), 'Endpoint added'); onClose() }
  return (
    <Modal title="Add endpoint" onClose={onClose} foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!ok} onClick={create}>Add</button></>}>
      <div className="crm-settings-stack">
        <label className="crm-settings-field"><b>Endpoint URL</b><input className="input" type="url" inputMode="url" autoComplete="url" spellCheck={false} autoFocus value={url} placeholder="https://example.com/raya" onChange={e => setUrl(e.target.value)} /><small className="muted">HTTPS only.</small></label>
        <div className="crm-settings-field"><b>Events</b>{EVENTS.map(([v, l]) => <Line key={v} title={l}><Toggle on={ev.includes(v)} label={l} onChange={() => setEv(ev.includes(v) ? ev.filter(x => x !== v) : [...ev, v])} /></Line>)}</div>
      </div>
    </Modal>
  )
}

/* ======================= Trash and duplicates ======================= */
const OBJ_ICON = { lead: 'personAdd', company: 'accounts', person: 'people', deal: 'opps' }
const daysLeft = iso => Math.max(0, 30 - Math.floor((Date.now() - Date.parse(iso)) / 864e5))
export function Trash() {
  const cs = useCs()
  const save = useSave()
  const { state, notify } = useStore()
  // Records you moved to the trash from a list (data/crmViews.js), with the demo's sample entries below them.
  const loc = useLocal()
  const mine = Object.keys(OBJ_ICON).flatMap(object => [...loc.records[object], ...recordsOf(state, object)].filter(r => loc.trash.includes(r.Id))
    .map(r => ({ id: r.Id, object, name: getPath(r, primaryOf(object).key) || 'Untitled', at: loc.trashedAt?.[r.Id] || null })))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const [open, setOpen] = useState(null), [pick, setPick] = useState({})
  const merge = p => {
    const keep = Object.fromEntries(Object.keys(p.a).map(k => [k, (pick[p.id]?.[k] ?? (p.a[k] ? 'a' : 'b')) === 'a' ? p.a[k] : p.b[k]]))
    save(s => ({ ...s, dups: s.dups.filter(x => x.id !== p.id) }), `Merged into ${keep.Name}. The history of both is kept.`)
    setOpen(null)
  }
  return (
    <>
      <section className="card set-card">
        <h2 className="sub">Possible duplicates</h2>
        <p className="muted crm-settings-note">Raya matches people by email and companies by domain. It never merges on its own.</p>
        {cs.dups.length ? cs.dups.map(p => { const on = open === p.id, ch = pick[p.id] || {}; return (
          <div key={p.id} className="crm-settings-duplicate">
            <div className="row gap12 wrap">
              <Icon name={OBJ_ICON[p.object]} />
              <span className="grow min-width-0 crm-settings-duplicate-text"><b>{p.a.Name} and {p.b.Name}</b><small className="muted block">{p.key}</small></span>
              <button className="btn sm" onClick={() => save(s => ({ ...s, dups: s.dups.filter(x => x.id !== p.id) }), 'Marked as not a duplicate')}>Not a duplicate</button>
              <button className="btn sm" aria-expanded={on} onClick={() => setOpen(on ? null : p.id)}>Merge</button>
            </div>
            {on && <div className="crm-settings-merge" role="table" aria-label="Pick the value to keep">
              {Object.keys(p.a).map(k => { const cur = ch[k] ?? (p.a[k] ? 'a' : 'b'); return (
                <div key={k} className="crm-settings-mrow" role="row">
                  <small className="muted" role="cell">{k}</small>
                  {['a', 'b'].map(side => <button key={side} role="radio" aria-checked={cur === side} className={'crm-settings-mval' + (cur === side ? ' on' : '')} disabled={!p[side][k]}
                    onClick={() => setPick({ ...pick, [p.id]: { ...ch, [k]: side } })}><span className="set-radio" aria-hidden="true" />{p[side][k] || <span className="faint">Empty</span>}</button>)}
                </div>
              ) })}
              <div className="row gap8"><span className="grow" /><button className="btn sm" onClick={() => setOpen(null)}>Cancel</button><button className="btn primary sm" onClick={() => merge(p)}>Merge records</button></div>
            </div>}
          </div>
        ) }) : <p className="crm-none">No duplicates found.</p>}
      </section>

      <section className="card set-card">
        <h2 className="sub">Trash</h2>
        <p className="muted crm-settings-note">Deleted records stay here for 30 days, then Raya deletes them for good.</p>
        {mine.map(t => (
          <Line key={t.id} title={<span className="row gap8"><Icon name={OBJ_ICON[t.object]} />{t.name}</span>} sub={`Deleted by you${t.at ? ` · ${rel(t.at)} · ${nOf(daysLeft(t.at), 'day')} left` : ''}`}>
            <button className="btn sm" onClick={() => { untrashIds([t.id]); notify(`${t.name} restored`) }}><Icon name="undo" />Restore</button>
          </Line>
        ))}
        {cs.trash.length ? cs.trash.map(t => (
          <Line key={t.id} title={<span className="row gap8"><Icon name={OBJ_ICON[t.object]} />{t.name}</span>} sub={`Deleted by ${t.by} · ${rel(t.at)} · ${nOf(daysLeft(t.at), 'day')} left`}>
            <button className="btn sm" onClick={() => save(s => ({ ...s, trash: s.trash.filter(x => x.id !== t.id) }), `${t.name} restored`)}><Icon name="undo" />Restore</button>
          </Line>
        )) : !mine.length && <p className="crm-none">Trash is empty.</p>}
      </section>
    </>
  )
}
