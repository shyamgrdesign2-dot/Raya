import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { revOf } from '../admin'
import { COMMANDS } from '../revops/commands'
import { ENTITIES } from '../revops/schema'
import { FIELDS, OPS, describeAll, opsFor } from '../revops/conditions'
import { periodLabel, periodsNear } from '../revops/periods'
import { leadSubjects } from '../teamSetup'
import { Modal, MoreMenu, PillPicker, Select, SettingsSection, Toggle, money } from './ui'
import DataTable from './DataTable'
import { now } from '../time'

/* The team model on screen (11 Nov 2026, Mothi: "headless design"). src/revops holds every rule; this file only draws.
   Nothing here knows what a team or a quota is: a field is drawn from its type in the schema (revops/schema.js), and every change
   leaves as a command (revops/commands.js) through 1 hook. So a new field or a new record needs a schema line, not a new form.
     useRevOps()        { model, ctx, plan(cmd), run(cmd) }: the model, and the 1 way to change it (admin.js admTeam, logged).
     show(model, f, v)  a field's value in words, for a card or a row.
     EntityForm         the fields of 1 record as a form. Used by the dialog below and by the chat card's Edit details.
     useEditor(kind)    { edit(draft), remove(record), modal }: New and Edit in a dialog, with Save off while plan() has a problem.
     EntityList         a settings section: the records as a table whose columns are the schema's fields, with New, Edit, Remove.
   Built from design system parts: SettingsSection, DataTable, Modal, Select, PillPicker, Toggle. No new CSS. */
const Cap = k => k[0].toUpperCase() + k.slice(1)
const isEmpty = v => v == null || v === '' || (Array.isArray(v) && !v.length)

export function useRevOps() {
  const { state, dispatch, notify } = useStore()
  const model = revOf(state), ctx = { subjects: leadSubjects() }
  const plan = cmd => COMMANDS[cmd.name].plan(model, cmd.fields, ctx)
  const run = (cmd, quiet) => { const stop = plan(cmd).problems[0]; if (stop) { notify(stop); return false }
    dispatch({ type: 'admTeam', cmd }); if (!quiet) notify(COMMANDS[cmd.name].done + '.'); return true }
  return { model, ctx, plan, run }
}

export const show = (model, f, v) => f.type === 'bool' ? (v ? 'On' : 'Off') : isEmpty(v) ? ''
  : f.type === 'money' ? money(v) : f.type === 'period' ? periodLabel(v) : f.type === 'conditions' ? describeAll(v)
  : f.type === 'refs' ? v.map(x => model.label(x) || x).join(', ') : f.type === 'ref' ? (model.label(v) || String(v)).replace(/^the lead/, 'The lead') : f.type === 'select' ? f.labels?.[v] || v : String(v)

// Conditions as rows: field, how, value. The same control for a territory's rules and a routing rule's "when".
function ConditionsInput({ value, onChange, none }) {
  const list = value || [], set = (i, p) => onChange(list.map((c, k) => k === i ? { ...c, ...p } : c))
  return <div className="stack8">
    {!list.length && <p className="small muted">{none}</p>}
    {list.map((c, i) => <div key={i} className="row gap8 wrap">
      <Select className="input select" aria-label="Field" value={c.field} onChange={e => set(i, { field: e.target.value, op: opsFor(e.target.value)[0], value: FIELDS[e.target.value].type === 'number' ? 0 : [] })}>{Object.entries(FIELDS).map(([k, x]) => <option key={k} value={k}>{x.label}</option>)}</Select>
      {FIELDS[c.field].type === 'number' ? <>
        <Select className="input select" aria-label="How" value={c.op} onChange={e => set(i, { op: e.target.value })}>{opsFor(c.field).map(o => <option key={o} value={o}>{OPS[o].label}</option>)}</Select>
        <input className="input" inputMode="numeric" aria-label={FIELDS[c.field].label} value={c.value || ''} onChange={e => set(i, { value: Number(e.target.value.replace(/[^\d]/g, '')) || 0 })} placeholder="200" /></>
        : <><span className="small muted">is</span><div className="grow min-width-0"><PillPicker values={c.value || []} onChange={v => set(i, { value: v })} placeholder={`Add a ${FIELDS[c.field].label.toLowerCase()}`} /></div></>}
      <button type="button" className="icon-button" aria-label="Remove this condition" onClick={() => onChange(list.filter((_, k) => k !== i))}><Icon name="x" /></button>
    </div>)}
    <div><button type="button" className="btn sm" onClick={() => onChange([...list, { field: 'state', op: 'in', value: [] }])}><Icon name="plus" />Add a condition</button></div>
  </div>
}

function FieldInput({ f, value, onChange, model, disabled }) {
  const names = kinds => kinds.flatMap(k => model.list(k).map(r => [r.id, f.ref.length > 1 ? `${r.name} (${ENTITIES[k].label.toLowerCase()})` : r.name]))
  if (f.type === 'conditions') return <ConditionsInput value={value} onChange={onChange} none={f.none} />
  if (f.type === 'bool') return <Toggle on={!!value} label={f.label} onChange={() => onChange(!value)} />
  if (f.type === 'refs') return <PillPicker values={(value || []).map(x => model.label(x) || x)} onChange={onChange} placeholder={`Add a ${ENTITIES[f.ref[0]].label.toLowerCase()}`} suggest={model.list(f.ref[0]).map(r => r.name)} />
  if (f.type === 'select') return <Select className="input select" aria-label={f.label} value={value || ''} onChange={e => onChange(e.target.value)}>{f.default === undefined && <option value="">Not set</option>}{[...new Set([...f.options, value].filter(Boolean))].map(o => <option key={o} value={o}>{f.labels?.[o] || o}</option>)}</Select>
  if (f.type === 'period') return <Select className="input select" aria-label={f.label} value={value || ''} onChange={e => onChange(e.target.value)}>{[...new Set([...periodsNear(now()), value].filter(Boolean))].map(p => <option key={p} value={p}>{periodLabel(p)}</option>)}</Select>
  // A ref that may name something new (a member's team) is typed, with the known names offered. Any other ref is picked.
  if (f.type === 'ref' && f.create) return <><input className="input" list={'rev-' + f.key} value={model.label(value) || value || ''} onChange={e => onChange(e.target.value)} placeholder={f.none} disabled={disabled} />
    <datalist id={'rev-' + f.key}>{names(f.ref).map(([id, n]) => <option key={id} value={n} />)}</datalist></>
  if (f.type === 'ref') return <Select className="input select" aria-label={f.label} value={value || ''} onChange={e => onChange(e.target.value || null)} disabled={disabled}>
    <option value="">{f.required ? 'Pick one' : f.none || 'None'}</option>{(f.extra || []).map(([id, n]) => <option key={id} value={id}>{n}</option>)}{names(f.ref).map(([id, n]) => <option key={id} value={id}>{n}</option>)}</Select>
  if (f.type === 'money') return <input className="input" inputMode="numeric" value={value || ''} onChange={e => onChange(Number(e.target.value.replace(/[^\d]/g, '')) || null)} placeholder="Not set" />
  return <input className="input" type={f.type === 'email' ? 'email' : 'text'} value={value || ''} onChange={e => onChange(e.target.value)} disabled={disabled} />
}

// only: the field keys to draw (default: all but hidden ones). lock: keys shown but not editable.
export function EntityForm({ kind, value, onChange, model, only, lock = [] }) {
  const fields = ENTITIES[kind].fields.filter(f => f.type !== 'hidden' && (!only || only.includes(f.key)))
  return <div className="stack16">{fields.map(f => { const single = !['conditions', 'refs', 'bool'].includes(f.type), Tag = single ? 'label' : 'div'
    return <Tag key={f.key} className="draft-field">{f.type !== 'bool' && <span className="small muted">{f.label}</span>}
      <FieldInput f={f} value={value[f.key]} model={model} disabled={lock.includes(f.key)} onChange={v => onChange({ ...value, [f.key]: v }, f.key)} /></Tag> })}</div>
}

export function useEditor(kind) {
  const { model, plan, run } = useRevOps(), [draft, setDraft] = useState(null), d = ENTITIES[kind], what = d.label.toLowerCase()
  const cmd = draft && { name: 'save' + Cap(kind), fields: draft }, p = draft ? plan(cmd) : null
  const note = p && (p.problems[0] || p.creates.map(c => `${c.name} is a new ${ENTITIES[c.kind].label.toLowerCase()}. Save creates it.`)[0])
  // A value kept elsewhere (a member's annual quota is a Quota record) is set on its own page once the record exists.
  const only = draft?.id ? d.fields.filter(f => !f.virtual && f.type !== 'hidden').map(f => f.key) : undefined
  const modal = draft && <Modal title={draft.id ? `Edit ${what}` : `New ${what}`} onClose={() => setDraft(null)}
    foot={<><span className="small muted grow" role="status">{note}</span><button className="btn" onClick={() => setDraft(null)}>Cancel</button><button className="btn primary" disabled={p.problems.length > 0} onClick={() => run(cmd) && setDraft(null)}>Save</button></>}>
    <EntityForm kind={kind} value={draft} onChange={setDraft} model={model} only={only} />
  </Modal>
  return { edit: setDraft, remove: r => run({ name: 'remove' + Cap(kind), fields: { id: r.id } }), modal }
}

/* A settings section with 1 table of records. The columns are the record's fields, in schema order, so a new field shows up here
   with no change to this file. cells: { [fieldKey]: record => node } to draw 1 field another way (a rule's On as a switch).
   extra: more columns, in DataTable's shape, for values worked out from the model (who covers a territory).
   menu(record): menu items before Edit and Remove. fresh: the starting values of a new record. */
const WIDTH = { text: 200, email: 220, select: 150, ref: 170, refs: 200, money: 120, period: 110, conditions: 300, bool: 72 }
const cut = v => typeof v === 'string' ? <span className="truncate" title={v}>{v}</span> : v
export function EntityList({ kind, id, title, why, cells = {}, extra = [], menu, fresh = {}, empty }) {
  const { model } = useRevOps(), ed = useEditor(kind), d = ENTITIES[kind], what = d.label.toLowerCase()
  const col = f => ({ k: f.key, label: f.label, w: WIDTH[f.type], num: f.type === 'money', cell: r => cut(cells[f.key]?.(r) ?? (show(model, f, r[f.key]) || <span className="muted truncate">{f.type === 'conditions' ? f.none : ''}</span>)) })
  const [head, ...rest] = d.fields.filter(f => f.type !== 'hidden' && !f.virtual).map(col)
  return <SettingsSection id={id} title={title} why={why} action={<button className="btn sm" onClick={() => ed.edit({ ...fresh })}><Icon name="plus" />New {what}</button>}>
    <DataTable id={'rev-' + kind} plain rows={model.list(kind)} rowKey={r => r.id} first={{ ...head, w: 220 }} columns={[...rest, ...extra.map(c => ({ ...c, cell: r => cut(c.cell(r)) }))]} empty={empty || `No ${what} yet.`}
      actions={r => <MoreMenu label={`Actions for ${model.label(r.id)}`} size="sm" items={[...(menu?.(r) || []), { label: 'Edit', icon: 'edit', onClick: () => ed.edit({ ...r }) }, { label: 'Remove', icon: 'trash', onClick: () => ed.remove(r) }]} />} />
    {ed.modal}
  </SettingsSection>
}
