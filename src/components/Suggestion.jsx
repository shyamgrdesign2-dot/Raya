import { useEffect, useState } from 'react'
import { changedSince, crmOf, display, fieldOf, getPath, recordOf, titleOf, SLUG_OF } from '../crm'
import { opportunityById, reviewSource, roleOf, whoName } from '../model'
import { stageGate } from '../data/crmViews'
import { rel } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { FieldInput, FieldValue } from './CrmField'
import { StageGateModal } from './RecordViews'

/* Suggested record updates (Proposed, 22 Oct 2026). 2 sources in 1 shape, so Approvals, the record page and Up next show them alike:
   crm suggestions (crm.js, any field on a company, person or deal) and the older Review items (state.reviewItems: deal stage, close
   date and contact role). Update = { key, kind, object, recordId, f, current, value, quote, source: { kind, from, at, title }, why, status, decidedAt, appliedValue }. */
const ROLE = { key: 'Role', label: 'Role on deal', type: 'select', options: ['Economic Buyer', 'Champion', 'Decision Maker', 'Influencer', 'Evaluator', 'Technical Buyer'].map(v => ({ value: v, label: v })), def: 'The person’s role in this deal.' }
export function updatesOf(state, { status = 'pending', object, recordId } = {}) {
  const crm = crmOf(state).suggestions.map(x => {
    const r = recordOf(state, x.object, x.recordId)
    return r && { key: x.id, kind: 'crm', object: x.object, recordId: x.recordId, f: fieldOf(x.object, x.field), current: getPath(r, x.field), value: x.value,
      quote: x.quote, source: x.source, why: x.why, status: x.status, decidedAt: x.decidedAt, appliedValue: x.appliedValue, undoneAt: x.undoneAt, canUndo: 'prevValue' in x,
      conflict: x.status === 'pending' ? x.conflict || conflictOf(changedSince(state, x.object, x.recordId, x.field, x.at || x.source?.at)) : null }
  })
  const review = (state.reviewItems || []).filter(u => u.kind === 'crmUpdate' || !u.kind).map(u => {
    const o = opportunityById(state, u.whatId)
    if (!o) return null
    const src = reviewSource(u), role = u.field === 'Role'
    return { key: u.id, kind: 'review', object: 'deal', recordId: o.Id, f: role ? { ...ROLE, label: `${whoName(u.whoId)}: role on deal` } : fieldOf('deal', u.field),
      current: role ? roleOf((o.contactRoles || []).find(c => c.ContactId === u.whoId)) : o[u.field], value: u.value, quote: u.quote, note: u.note,
      source: { kind: src.kind, from: src.who, title: src.title, at: u.evidenceAt }, status: u.status, decidedAt: u.decidedAt, appliedValue: u.appliedValue,
      conflict: u.status === 'pending' && !role ? conflictOf(changedSince(state, 'deal', o.Id, u.field, u.createdAt || u.evidenceAt)) : null }
  })
  const done = status === 'done'
  // The same change from both sources (same record, field and value) shows once, as the Review item, which the brief also counts.
  const dup = u => u.kind === 'crm' && review.some(r => r && r.recordId === u.recordId && r.f?.key === u.f?.key && r.value === u.value)
  return [...crm.filter(u => u && !dup(u)), ...review].filter(Boolean)
    .filter(u => (done ? u.status === 'applied' || u.status === 'skipped' : u.status === status) && (!object || u.object === object) && (!recordId || u.recordId === recordId))
    .sort((a, b) => done ? (b.decidedAt || '').localeCompare(a.decidedAt || '') : (b.source?.at || '').localeCompare(a.source?.at || ''))
}
// A person's edit made after Raya read the record (crm.js changedSince), as the card shows it. null when there is none.
const conflictOf = h => h && { from: h.from, value: h.to, by: h.by, at: h.at }
// An event's record page is its Events page, where it is planned (9 Nov 2026).
export const recordPath = (object, id) => object === 'event' ? `/events/${id}` : `/crm/${SLUG_OF[object] || 'deals'}/${id}`
const updateTitle = (state, u) => titleOf(state, u.object, u.recordId)

export function useDecide() {
  const { state, dispatch, notify } = useStore()
  return {
    // force: the user chose Approve over my edit on a card that shows the conflict.
    approve: (u, v, force) => {
      // A stage move that needs entry fields or a loss reason opens the same gate form as a drag (P0-2, StageGateHost); the store
      // refuses it without the form, so no path skips the rule.
      const to = v ?? u.value
      if (u.object === 'deal' && u.f?.key === 'StageName' && stageGate(recordOf(state, 'deal', u.recordId) || {}, to)) { window.dispatchEvent(new CustomEvent('raya:stagegate', { detail: { u, v: to, force } })); return }
      dispatch(u.kind === 'crm' ? { type: 'crmApprove', id: u.key, value: v, force } : { type: 'updateApprove', id: u.key, value: v, force, origin: 'for_review' })
      notify(`${u.f.label} updated.`, u.kind === 'crm' ? { label: 'Undo', onClick: () => { dispatch({ type: 'crmUndo', id: u.key }); notify(`${u.f.label} is back to what it was.`) } } : undefined) },
    undo: u => { dispatch({ type: 'crmUndo', id: u.key }); notify(`${u.f.label} is back to what it was.`) },
    keepMine: u => { dispatch(u.kind === 'crm' ? { type: 'crmSkip', id: u.key } : { type: 'updateSkip', id: u.key, origin: 'for_review' }); notify('Kept your edit.') },
    skip: u => { dispatch(u.kind === 'crm' ? { type: 'crmSkip', id: u.key } : { type: 'updateSkip', id: u.key, origin: 'for_review' }); notify('Rejected. The record is unchanged.') },
    restore: u => dispatch(u.kind === 'crm' ? { type: 'crmRestore', id: u.key } : { type: 'updateRestore', id: u.key }),
  }
}

// Source kinds (22 Oct 2026): email and meeting carry a quote; skill, automation, import and restore name what proposed the change.
const KIND = { email: 'Email', meeting: 'Meeting', skill: 'Skill', automation: 'Automation', import: 'Import', restore: 'Field history', draft: 'Saved as a draft' }
export const sourceLine = s => !s ? '' : `${KIND[s.kind] || 'Meeting'}${s.from ? ' from ' + s.from : ''}${s.title ? ', ' + s.title : ''}${s.at ? ' · ' + rel(s.at) : ''}`

// 1 suggestion: field, current value struck through, proposed value, the quote it came from, and Approve, Edit, Skip.
export function SuggestionCard({ u, showRecord, compact }) {
  const { state, go } = useStore()
  const { approve, skip, restore, keepMine } = useDecide()
  const [editing, setEditing] = useState(false)
  const pending = u.status === 'pending'
  return (
    <article className={'suggestion' + (compact ? ' compact' : '') + (pending ? '' : ' done')} aria-label={`${u.f.label}: ${display(u.f, u.value)}`}>
      <div className="suggestion-head">
        <span className="suggestion-icon" aria-hidden="true"><Icon name="spark" /></span>
        {showRecord && <button className="suggestion-rec link-button" onClick={() => go(recordPath(u.object, u.recordId))}>{updateTitle(state, u)}</button>}
        <span className="suggestion-field">{u.f.label}</span>
        {!pending && <span className={'suggestion-state ' + u.status}>{u.status === 'applied' ? 'Approved' : 'Skipped'}</span>}
      </div>
      <div className="suggestion-change">
        {u.current != null && u.current !== '' && <span className="suggestion-from"><FieldValue f={u.f} v={u.current} /></span>}
        {u.current != null && u.current !== '' && <Icon name="arrowR" className="suggestion-arrow" />}
        {editing ? <FieldInput f={u.f} value={u.value} label={`New ${u.f.label}`} onCommit={v => { setEditing(false); approve(u, v) }} onCancel={() => setEditing(false)} />
          : <span className="suggestion-to"><FieldValue f={u.f} v={u.appliedValue ?? u.value} /></span>}
      </div>
      {pending && u.conflict && <p className="suggestion-conflict" role="note"><Icon name="warn" />You changed this to {display(u.f, u.conflict.value) || 'empty'} {rel(u.conflict.at)}, after Raya read it. Your edit stays unless you approve over it.</p>}
      {(u.quote || u.note) && !compact && <blockquote className="suggestion-quote">{u.quote ? `“${u.quote}”` : u.note}</blockquote>}
      <div className="suggestion-foot">
        <span className="suggestion-src">{sourceLine(u.source)}{u.why && !compact ? <> · <span className="suggestion-why">{u.why}</span></> : null}</span>
        <span className="grow" />
        {pending && !editing && (u.conflict ? <>
          <button className="btn sm" onClick={() => approve(u, undefined, true)}>Approve over my edit</button>
          <button className="btn primary sm" onClick={() => keepMine(u)}>Keep mine</button>
        </> : <>
          <button className="btn ghost sm" onClick={() => skip(u)}>Skip</button>
          <button className="btn sm" onClick={() => setEditing(true)}>Edit</button>
          <button className="btn primary sm" onClick={() => approve(u)}>Approve</button>
        </>)}
        {u.status === 'skipped' && <button className="btn ghost sm" onClick={() => restore(u)}>Restore</button>}
      </div>
    </article>
  )
}

/* The stage gate for approvals (10 Nov 2026, UX research P0-2). Mounted once in App. An Approve that moves a deal into a stage with
   empty entry fields, or to Closed Lost, lands here: the same form a drag opens. Move writes the fields and the loss reason, then
   approves through the gate (gated), so the store's check passes. Cancel writes nothing; the suggestion stays waiting. */
export function StageGateHost() {
  const { state, dispatch, notify } = useStore()
  const [g, setG] = useState(null)
  useEffect(() => { const h = e => setG(e.detail); window.addEventListener('raya:stagegate', h); return () => window.removeEventListener('raya:stagegate', h) }, [])
  const row = g && recordOf(state, 'deal', g.u.recordId), need = row && stageGate(row, g.v)
  if (!g || !row || !need) return null
  return <StageGateModal row={row} stage={g.v} gate={need} onClose={() => setG(null)} onMove={x => {
    x.fields.forEach(([f, val]) => dispatch({ type: 'crmEdit', object: 'deal', id: row.Id, field: f.key, value: val }))
    if (need.loss) dispatch({ type: 'oppUpdate', id: row.Id, patch: { raya: { lossReason: x.lossReason, closeNote: x.closeNote || undefined } } })
    dispatch(g.u.kind === 'crm' ? { type: 'crmApprove', id: g.u.key, value: g.v, force: g.force, gated: true } : { type: 'updateApprove', id: g.u.key, value: g.v, force: g.force, gated: true, origin: 'for_review' })
    setG(null)
    notify(`Moved to ${g.v}.${x.lossReason ? ` Loss reason: ${x.lossReason}.` : ''}`)
  }} />
}
