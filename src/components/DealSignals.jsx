import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Avatar, Modal, Select } from './ui'
import { CONTACTS, CONTACT_ROLES } from '../data'
import { accountName, activityKind, displayName, newContactRole, personById, roleOf, withRole } from '../model'
import { appFor, evidenceText, has } from '../connect'
import { editToast, writeBackGate } from '../admin'
import { sourceOf } from '../attribution'
import { now, ymd } from '../time'
import { dealRead } from '../context'
import { dealInsight } from '../reason'
import { Reasoning } from './Reasoning'

/* What Raya knows about a deal, on the deal's own page (moved from the old Opportunities page, 10 Nov 2026, cleanup step 1):
   - StartedBy: what Raya credits the deal to, with its evidence (attribution.js).
   - RayaRead: Raya's read next to the CRM stage. Rule-based from evidence Raya holds, never a model score.
   - DealRoles: the people on the deal (OpportunityContactRole). Stages from Discovery on need at least 1.
   - DealRisks: risk flags with evidence, turned into tasks or resolved, and written back to the CRM through the write gate. */

export function StartedBy({ o }) {
  const { state } = useStore()
  const src = sourceOf(state, o)
  return <p className="deal-started small muted row gap6 wrap"><Icon name="source" className="faint" /><span className="grow min-width-0"><b>Started by</b> {src.kind === 'none' ? src.label : `${src.kindLabel}: ${src.label}`}{src.detail ? `. ${src.detail.replace(/\.$/, '')}` : ''}. <span className="faint">{src.basis}</span></span></p>
}

export function RayaRead({ o }) {
  const { state, go } = useStore()
  if (o.IsClosed) return null
  const r = dealRead(state, o)
  return (
    <div className={'read-line small read-' + r.tone}>
      <div className="row gap8 wrap"><span className="muted">Raya's read</span><span className={'read-chip read-' + r.tone}><span className="read-dot" aria-hidden="true" />{r.label}</span><span className="grow" />{r.tone === 'ahead' && <button className="link-button" onClick={() => go('/review')}>Review the update</button>}</div>
      <p className="mt8">{r.why}</p>
      <Reasoning bare r={dealInsight(state, o)} title="Why" />
    </div>
  )
}

// 'Champion' is Raya-only (raya.role), so roles are read with roleOf and set with withRole.
export function DealRoles({ o, onOpenPerson }) {
  const { state, dispatch, notify } = useStore()
  const list = o.contactRoles || []
  const pool = CONTACTS.filter(p => p.AccountId === o.AccountId && !list.some(r => r.ContactId === p.Id))
  const set = (contactRoles, text) => dispatch({ type: 'oppUpdate', id: o.Id, patch: { contactRoles }, log: text && { text } })
  return (
    <div className="stack16">
      {list.length ? <div className="table">{list.map(r => { const p = personById(r.ContactId), name = displayName(p); return (
        <div key={r.Id || r.ContactId} className="tr">
          <Avatar name={name} /><span className="grow min-width-0">{onOpenPerson
            ? <button className="link-button truncate" type="button" onClick={() => onOpenPerson(r.ContactId)}>{name}</button>
            : <b className="truncate">{name}</b>}<small className="muted">{p?.Title}</small></span>
          <Select className="pill-select" value={roleOf(r) || ''} aria-label={'Role for ' + name} onChange={e => set(list.map(x => x === r ? withRole(x, e.target.value) : x), `${name} set as ${e.target.value}`)}>{CONTACT_ROLES.map(x => <option key={x}>{x}</option>)}</Select>
          <button className={'icon-button sm' + (r.IsPrimary ? ' star' : '')} aria-label="Make primary" title={r.IsPrimary ? 'Primary contact' : 'Make primary'} onClick={() => set(list.map(x => ({ ...x, IsPrimary: x === r })))}><Icon name={r.IsPrimary ? 'verified' : 'user'} /></button>
          <button className="icon-button sm" aria-label={'Remove ' + name} onClick={() => set(list.filter(x => x !== r), `${name} removed`)}><Icon name="x" /></button>
        </div>
      ) })}</div> : <p className="crm-none">No contact roles yet. Stages from Discovery on need at least 1.</p>}
      {pool.length > 0 && <div className="row gap8 wrap"><small className="muted">Add from {accountName(o.AccountId)}:</small>{pool.map(p => <button key={p.Id} className="btn sm" onClick={() => { set([...list, newContactRole(o.Id, p.Id, 'Influencer', !list.length)], `${p.Name} added as Influencer`); notify(editToast(state, p.Name + ' added', 'OpportunityContactRole', 'Role')) }}><Icon name="plus" />{p.Name}</button>)}</div>}
    </div>
  )
}

export function DealRisks({ o }) {
  const { state, getState, dispatch, notify, openConnect, track } = useStore()
  const [asking, setAsking] = useState(false)
  const risks = o.raya?.risks || []
  const crm = appFor(state, 'crm')
  /* Gated like every write (admin.js writeBackGate): Access, write rules, the kill switch and the role. Blocked: nothing is written and
     the toast says why. A Member's write waits in the Team queue. */
  const writeBack = (s = getState()) => {
    const g = writeBackGate(s, crm)
    if (g.mode !== 'blocked') dispatch({ type: 'oppWriteBack', id: o.Id, text: `Raya notes: ${risks.filter(r => !r.resolved).map(r => r.title).join('; ') || 'no open risks'}` })
    notify(g.toast)
  }
  const onWrite = () => !has(state, 'crm') ? openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can write notes and risks back to it.' }) : state.conn[crm].writeBack ? writeBack() : setAsking(true)
  const allow = () => { dispatch({ type: 'writeBack', name: crm, on: true }); track('write_back', { app: crm, on: true }); setAsking(false); const st = getState(); writeBack({ ...st, conn: { ...st.conn, [crm]: { ...st.conn[crm], writeBack: true } } }) }
  const upd = (id, patch, text) => dispatch({ type: 'oppUpdate', id: o.Id, patch: { raya: { risks: risks.map(r => r.id === id ? { ...r, ...patch } : r) } }, log: { text } })
  const touched = (o.activity || []).some(x => { const k = activityKind(x); return ['call', 'email', 'note', 'event'].includes(k) || (k === 'task' && x.IsClosed) })
  if (!risks.length) return <p className="crm-none">No risk flags on this deal.{touched ? '' : ' No activity logged yet.'}</p>
  return (
    <div className="stack16">
      {risks.map(r => (
        <div key={r.id} className={'risk-card' + (r.resolved ? ' resolved' : '')}>
          <b className="row gap6"><Icon name={r.resolved ? 'checkCircle' : 'flag'} />{r.title}</b>
          <p className="small mt8">{r.why}</p>
          <small className="faint block mt8">Evidence</small>{(r.evidence || []).map((e, i) => <div key={e.id || i} className="evidence-line row gap6 small"><Icon name={e.kind} />{evidenceText(state, e)}</div>)}
          {!r.resolved && !o.IsClosed && <div className="row gap8 mt12 wrap">
            <button className="btn sm" onClick={() => { dispatch({ type: 'oppActivity', id: o.Id, item: { kind: 'task', text: 'Act on risk: ' + r.title, due: ymd(now()) } }); notify('Task created') }}><Icon name="task" />Create task</button>
            <button className="btn sm" onClick={() => { upd(r.id, { resolved: true }, 'Risk resolved: ' + r.title); notify('Risk resolved') }}><Icon name="check" />Mark resolved</button>
          </div>}
        </div>
      ))}
      <button className="btn full-width" onClick={onWrite}><Icon name="sync" />Write back to CRM</button>
      {asking && <Modal title={`Allow write-back to ${crm}?`} onClose={() => setAsking(false)} size="small"
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setAsking(false)}>Cancel</button><button className="btn primary" onClick={allow}>Allow write-back</button></span></>}>
        <p>Raya writes notes, tasks and the updates you approve to {crm}. Turn it off any time in Apps.</p>
      </Modal>}
    </div>
  )
}
