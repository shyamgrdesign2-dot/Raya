import { useEffect, useState } from 'react'
import { changedSince, crmOf, display, fieldOf, getPath, recordOf, titleOf, SLUG_OF } from '../crm'
import { opportunityById, reviewSource, roleOf, whoName } from '../model'
import { stageGate } from '../data/crmViews'
import { rel } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { WhyBody } from '@/components/patterns/why-body'
import { Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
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

/* The tile names the kind of field being changed, in neutral ink. AI is said once, by the Raya tag, not by a spark on every field. */
const FIELD_ICON = { date: 'calendar', currency: 'amount', number: 'amount', owner: 'person', relation: 'link', email: 'mail', url: 'globe', yesno: 'check', select: 'pipeline' }
/* Each field kind keeps 1 colour on its tile (Dec 2026 review: colour the icons, like Home's day cards): money green, stages and
   stances amber, dates and next steps blue, people, links and text teal. Violet stays for AI only. */
const FIELD_TONE = { pipeline: 'warning', flow: 'info', calendar: 'info', amount: 'success', check: 'success' }
export const fieldTone = f => /stance/i.test(f?.label || '') ? 'warning' : FIELD_TONE[fieldIcon(f)] || 'teal'
const fieldIcon = f => /stage/i.test(f?.label || '') ? 'pipeline' : /next step/i.test(f?.label || '') ? 'flow' : FIELD_ICON[f?.type] || 'edit'

// 1 suggestion: field, current value struck through, proposed value, the quote it came from, and Approve, Edit, Skip.
export function SuggestionCard({ u, showRecord, compact }) {
  const { state, go } = useStore()
  const { approve, skip, restore, keepMine } = useDecide()
  const [editing, setEditing] = useState(false)
  const [why, setWhy] = useState(false)
  const pending = u.status === 'pending'
  return (
    /* Dec 2026 review: 1 base card, 3 parts. Header on 1 line: field tile, field, the change (old struck, new), Raya tag at the end.
       Body: the evidence in a tonal well, the quote then its source. Footer: Skip far left, Edit and Approve at the right. */
    <article className={'suggestion' + (compact ? ' compact' : '') + (pending ? '' : ' done')} aria-label={`${u.f.label}: ${display(u.f, u.value)}`}>
      <div className="suggestion-head">
        <span className="suggestion-icon" data-tone={fieldTone(u.f)} aria-hidden="true"><RayaIcon name={fieldIcon(u.f)} size="sm" /></span>
        {showRecord && <button className="suggestion-rec link-button" onClick={() => go(recordPath(u.object, u.recordId))}>{updateTitle(state, u)}</button>}
        <span className="suggestion-field">{u.f.label}</span>
        <div className="suggestion-change">
          {u.current != null && u.current !== '' && <span className="suggestion-from"><FieldValue f={u.f} v={u.current} /></span>}
          {u.current != null && u.current !== '' && <Icon name="arrowR" className="suggestion-arrow" />}
          {editing ? <FieldInput f={u.f} value={u.value} label={`New ${u.f.label}`} onCommit={v => { setEditing(false); approve(u, v) }} onCancel={() => setEditing(false)} />
            : <span className="suggestion-to"><FieldValue f={u.f} v={u.appliedValue ?? u.value} /></span>}
        </div>
        {!pending && <span className={'suggestion-state ' + u.status}>{u.status === 'applied' ? 'Approved' : 'Skipped'}</span>}
      </div>
      {editing && <p data-suggestion-edit-hint="" role="note"><kbd>Enter</kbd> saves and approves. <kbd>Esc</kbd> cancels.</p>}
      {pending && u.conflict && <p className="suggestion-conflict" role="note"><Icon name="warn" />You changed this to {display(u.f, u.conflict.value) || 'empty'} {rel(u.conflict.at)}, after Raya read it. Your edit stays unless you approve over it.</p>}
      {/* The reason: the same quiet fold as "Why this email". Folded it names the source; open it shows the quote and Raya's read. */}
      <div data-why-fold="" data-ai-surface="" data-open={why || undefined}>
        <button type="button" data-why-head="" aria-expanded={why} onClick={() => setWhy(!why)}>
          <span data-ai-surface-icon="" aria-hidden="true"><RayaIcon name="spark" size="sm" variant="bulk" /></span>
          <b data-ai-surface-title="">Why this change</b>
          <span data-why-src=""><RayaIcon name={u.source?.kind === 'email' ? 'mail' : 'meet'} size="xs" /><span data-why-src-text="">{sourceLine({ ...u.source, at: null })}</span>
            {u.source?.at && <time data-why-when="" dateTime={u.source.at}>{rel(u.source.at)}</time>}</span>
          <span className="grow" />
          <span className={'read-chip read-' + (u.quote ? 'match' : u.note ? 'gaps' : 'risk')}>{u.quote ? 'Quoted' : u.note ? 'Inferred' : 'No quote'}</span>
          <RayaIcon name="chev" size="sm" />
        </button>
        {why && <WhyBody source={{ kind: u.source?.kind, from: u.source?.from, title: u.source?.title, at: u.source?.at }}
          quote={u.quote} note={!u.quote ? u.note : null} read={u.why} />}
      </div>
      {(pending && !editing || u.status === 'skipped') && <div className="suggestion-foot">
        {pending && !editing && (u.conflict ? <>
          <span className="grow" />
          <Button type="button" size="sm" variant="tonal" theme="neutral" onClick={() => approve(u, undefined, true)}>Approve over my edit</Button>
          <Button type="button" size="sm" variant="solid" theme="primary" onClick={() => keepMine(u)}>Keep mine</Button>
        </> : <>
          <Button type="button" size="sm" variant="ghost" theme="neutral" data-skip-action="" onClick={() => skip(u)}><RayaIcon name="x" size="sm" />Skip</Button>
          <span className="grow" />
          <Button type="button" size="sm" variant="tonal" theme="neutral" onClick={() => setEditing(true)}><RayaIcon name="edit" size="sm" />Edit</Button>
          <Button type="button" size="sm" variant="solid" theme="primary" onClick={() => approve(u)}><RayaIcon name="check" size="sm" />Approve</Button>
        </>)}
        {u.status === 'skipped' && <><span className="grow" /><Button type="button" size="sm" variant="ghost" theme="neutral" onClick={() => restore(u)}>Restore</Button></>}
      </div>}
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
