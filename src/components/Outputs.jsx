import { useEffect, useRef, useState } from 'react'
import Face from './Face'
import { isHired, jobPath, ownerOfRole } from '../teammates'
import Icon from '../icons'
import { CONTACT_ROLES, DEFAULT_TOOLS, NEEDS, NEED_LABEL, ROLES, STAGES, TEMPLATES } from '../data'
import { useStore } from '../store'
import { STEP_MS, confidenceOf, crmReq, runStatus, updateLabel } from '../jobs'
import { approvalsOf, namesOf, newRequest, pendingOf, phasesFor } from '../approvals'
import { sendCheck } from '../deliverability'
import { appFor, evidenceLabel, has, missingNeeds } from '../connect'
import { accountById, displayName, fmtCount, isOpenOpp, liveId, openStageOf, personById, recipientOf, reviewSource, reviewValue, roleOf, signalById, signalWhen, whoName } from '../model'
import { fmtClock, fmtDate, fmtDuration, fmtWhen, now, rel } from '../time'
import '../styles/qualify.css'
import { Logo, money, Select } from './ui'
import { missing } from '../deals'
import { ToolRow } from './OutboundRun'
import ApprovalCard from './ApprovalCard'
import { FileCard, rowsOf } from './ReplyBar'
import { inQuietHours, nudgeChannel, prefsOf } from '../account'
// Salesforce writes follow the admin's Access, Write rules and kill switch (Proposed, admin.js).
import { updateGate } from '../admin'
import { changedSince } from '../crm'
// The pre-meeting upsell brief (Proposed, 18 Oct 2026, lzdEAqML-u8 @ 0:37.1): its own card, a report.
import { UpsellCard } from './UpsellBrief'
// Signal-grounded drafts and the voice profile (Proposed, 18 Oct 2026, after Unify's drafts; signals.js, voice.js).
import { DraftWhy } from './DraftWhy'
import { GroundingBar, PersonalBody, SuggestBody } from './Grounding'
import { withEdit } from '../voice'

/* Where else this approval can happen (Proposed, after the earlier live app: "Drafted. Say send and it goes."). Raya sends the draft to
   the user's first-choice chat; replying send there approves it. Delivery is simulated. Nothing shows with no channel linked. */
function ReplyElsewhere({ word = 'send' }) {
  const { state } = useStore()
  const ch = nudgeChannel(state)
  if (!ch) return null
  // Authority follows the channel (channels.js, 23 Oct 2026): a reply on {ch} can ask or change the draft; the send itself happens here.
  return <p className="small muted reply-else row gap6"><Icon name="chat" />Raya also sent this to {ch}. Reply there to change it; {word === 'send' ? 'sending' : 'approving'} happens here.{inQuietHours(state) ? ` Quiet hours until ${prefsOf(state).quiet.until}.` : ''}</p>
}

/* Job outputs in chat (Proposed). A run reveals its steps from message.startedAt, then shows output cards.
   Keeping an output (Save, Send) is the activation unit: the first keep of a new-user run is its first_win.
   Results carry ids (whatId, whoId, signalId, opportunityId); names and facts are read from the records at render. */

/* A job run, in the tool-card grammar of the outbound run (OutboundRun.jsx ToolRow): 'Running 4 steps' with 1 row per step sentence,
   then 'Ran 4 steps'. A row waits (faint ring), runs (blue dot) for STEP_MS, then is done (green check).
   t = ms since message.startedAt, read at every render, so a reload resumes the run instead of restarting it.
   The rows collapse COLLAPSE_MS after the last step. That is derived from t, never stored, and the header toggles a local override.
   1 setTimeout waits for the next step or the collapse and is re-armed after each fire. No interval. */
const COLLAPSE_MS = 300
const sinceStart = iso => { const s = Date.parse(iso); return Number.isFinite(s) ? Date.now() - s : Infinity }

export function RunCard({ chat, m }) {
  const { dispatch, track, runJob, openConnect } = useStore()
  const r = m.result, steps = r?.steps || []
  const [fired, tick] = useState(0)
  const [open, setOpen] = useState(null) // null follows the derived collapse; true or false once the reader clicks the header
  // Where the run is (jobs.js runStatus): running, done, failed at a step, or stopped by you.
  const rs = runStatus(m), k = rs.k, t = rs.t, collapseAt = rs.endT + COLLAPSE_MS
  const complete = rs.state === 'done', ended = rs.state === 'failed' || rs.state === 'stopped'
  // A run that ended early keeps its steps open, so you see where and why. A finished one folds to 1 line.
  const expanded = open ?? (ended || sinceStart(m.startedAt) < collapseAt)
  const next = rs.state === 'running' ? (rs.done + 1) * STEP_MS : complete && sinceStart(m.startedAt) < collapseAt ? collapseAt : null
  const wasComplete = useRef(complete), shown = useRef(false), out = useRef()

  useEffect(() => {
    if (next == null) return
    const id = setTimeout(() => tick(x => x + 1), Math.max(0, next - sinceStart(m.startedAt)))
    return () => clearTimeout(id)
  }, [next, fired, m.startedAt, m.stoppedAt])

  useEffect(() => {
    if (!complete) return
    if (!m.shown && !shown.current) {
      shown.current = true
      dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { shown: true } })
      track('job_output_shown', { job: m.jobId, account: m.input?.whatId, source: m.input?.source })
    }
    if (!wasComplete.current) out.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [complete])

  // An early end is recorded once, so the rest of the chat (topic chip, status) updates when it happens, not on the next change.
  useEffect(() => { if (ended && m.ended !== rs.state) dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { ended: rs.state } }) }, [ended, rs.state])
  const stop = () => { dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { stoppedAt: new Date().toISOString() } }); track('job_run_stopped', { job: m.jobId, at: rs.done }) }
  const again = say => runJob(m.jobId, m.input, { chatId: chat.id, say })
  const head = rs.state === 'running' ? `Running ${k} ${k === 1 ? 'step' : 'steps'}` : rs.state === 'done' ? `Ran ${k} ${k === 1 ? 'step' : 'steps'}`
    : rs.state === 'failed' ? `Stopped at step ${rs.done + 1} of ${k}` : `Stopped after ${rs.done} of ${k} ${k === 1 ? 'step' : 'steps'}`
  // A row's state once the run ended early: done before the end, failed or stopped at it, not run after it.
  const ended0 = i => !ended ? undefined : i < rs.done ? undefined : i === rs.done ? (rs.state === 'failed' ? 'failed' : 'stopped') : 'skipped'

  return (
    <div className={'run' + (ended ? ' run-' + rs.state : '')}>
      <section className="tool-call tool-call-steps" aria-live="polite">
        <div className="row gap8 full-width">
          {k ? <button type="button" className="tool-call-head" aria-expanded={expanded} onClick={() => setOpen(!expanded)}>
            <Icon name={ended ? (rs.state === 'failed' ? 'warn' : 'pause') : 'record'} />{head}<Icon name="chev" className={expanded ? 'flip' : ''} />
          </button> : <p className="muted">This job is not in the prototype yet.</p>}
          <span className="grow" />
          {rs.state === 'running' && <button type="button" className="btn sm run-stop" onClick={stop}><Icon name="stop" />Stop</button>}
        </div>
        {k > 0 && expanded && <div className="tool-call-rows">{steps.map((st, i) => (
          <ToolRow key={i} name={st} t={t} startAt={i * STEP_MS} doneAt={(i + 1) * STEP_MS} wait="Waiting" status={ended0(i)}
            note={ended0(i) === 'failed' ? r.fail.reason : undefined} />
        ))}</div>}
      </section>
      {rs.state === 'failed' && <div className="run-end" role="alert">
        <p>Fix the sign-in, then try again. Nothing was charged.</p>
        <div className="row gap8 wrap">
          {r.fail.need && <button className="btn primary sm" onClick={() => openConnect({ need: r.fail.need, reason: r.fail.reason, doneLabel: 'Try again', onDone: () => again('Try again') })}>Reconnect {r.fail.app || NEEDS[r.fail.need]?.label}</button>}
          <button className="btn sm" onClick={() => again('Try again')}><Icon name="refresh" />Try again</button>
        </div>
      </div>}
      {rs.state === 'stopped' && <div className="run-end">
        <p>You stopped this run after {rs.done} of {k} {k === 1 ? 'step' : 'steps'}. Nothing was saved.</p>
        <div className="row gap8 wrap"><button className="btn sm" onClick={() => again('Run again')}><Icon name="refresh" />Run again</button></div>
      </div>}
      {complete && r && <div ref={out} className="run-out">
        {r.kind === 'brief_email' && <>
          <BriefCard r={r} chatId={chat.id} msgId={m.id} job={m.jobId} />
          {r.draft && <DraftCard draft={r.draft} chatId={chat.id} msgId={m.id} job={m.jobId} />}
        </>}
        {r.kind === 'list' && <ListCard r={r} chatId={chat.id} msgId={m.id} job={m.jobId} />}
        {r.kind === 'signals' && <SignalsCard r={r} chatId={chat.id} msgId={m.id} job={m.jobId} />}
        {r.kind === 'risks' && <RisksCard r={r} chatId={chat.id} msgId={m.id} job={m.jobId} />}
        {r.kind === 'template' && <TemplateRunCard r={r} />}
        {r.kind === 'upsell' && <UpsellCard r={r} m={m} />}
        {rowsOf(r) && <FileCard name={r.title || chat.title || 'Raya results'} rows={rowsOf(r)} />}
      </div>}
    </div>
  )
}

/* Account research card. A brief with no contact can still be kept as a saved account.
   (The morning brief is a different card.) */
function BriefCard({ r, chatId, msgId, job }) {
  const { state, keep, notify } = useStore()
  const a = accountById(r.whatId), b = r.brief, sig = signalById(b.signalId), p = b.contact ? personById(b.contact.whoId) : null, c = p ? b.contact : null
  const saved = state.kept.some(k => k.messageId === msgId && k.kind === 'brief')
  const save = () => { keep({ kind: 'brief', action: 'save', jobId: job, whatIds: [a.Id], chatId, messageId: msgId, label: `Company brief, ${a.Name}` }); notify('Company saved') }
  return (
    <section className="card out-card">
      <div className="row gap8"><span className="favicon">{a.Name[0]}</span><b className="grow truncate">{a.Name}</b><span className="muted small truncate">{b.website}</span></div>
      <dl className="key-value key-value-out">
        <dt>Industry</dt><dd>{b.industry}</dd>
        <dt>Employees</dt><dd>{fmtCount(b.employees)}</dd>
        <dt>Signal</dt><dd>{sig ? `${sig.type}: ${sig.text} (${signalWhen(sig)})` : 'No new signals in the sample data.'}</dd>
        <dt>Best contact</dt><dd>{c ? `${displayName(p)}, ${p.Title}. ${c.why}.` : 'No verified contact in the sample data.'}</dd>
      </dl>
      {!c && <div className="row gap8 wrap out-actions"><span className="grow" />
        <button className="btn primary" disabled={saved} onClick={save}>{saved ? <><Icon name="check" />Saved</> : 'Save company'}</button>
      </div>}
    </section>
  )
}

/* A first email. Status comes from state.drafts (unsaved until Save draft or Send).
   Sending asks for email only at that moment, then asks for approval in place.
   mode 'review': a pending agent draft in Review, with Skip, Edit and Approve and send. */
export function DraftCard({ draft, chatId, msgId, job, mode }) {
  // A card's mode never changes (Review renders only review cards), so this early return keeps hook order stable.
  if (mode === 'review') return <ReviewDraft draft={draft} />
  const { state, dispatch, keep, notify, track, openConnect } = useStore()
  const saved = state.drafts.find(x => x.id === draft.id)
  const d = saved || draft, status = saved?.status || 'unsaved'
  const to = recipientOf(d)
  const [buf, setBuf] = useState(null) // {subject, body} while editing
  const [pitchOpen, setPitchOpen] = useState(false)
  const [pitch, setPitch] = useState('')
  const cur = buf ? { ...d, ...buf } : d
  const pitchNow = d.pitch || state.pitch
  const from = state.conn[appFor(state, 'email')]?.accountEmail || state.user.Email

  // Edits go to the saved draft once it exists, else to the run message that holds the draft, so a reload keeps them.
  const persist = patch => {
    if (saved) return dispatch({ type: 'draftUpdate', id: d.id, patch })
    const msg = state.chats.find(c => c.id === chatId)?.messages.find(x => x.id === msgId)
    if (msg?.result?.draft) dispatch({ type: 'chatMessageUpdate', chatId, id: msgId, patch: { result: { ...msg.result, draft: { ...msg.result.draft, ...patch } } } })
  }
  const commit = () => { if (buf) { persist(buf); if (buf.body !== d.body) dispatch({ type: 'set', key: 'voice', value: withEdit(state, d, buf.body) }) } setBuf(null); return cur }
  const toggleEdit = () => { if (buf) commit(); else { setBuf({ subject: d.subject, body: d.body }) } }
  const openPitch = () => { commit(); setPitch(pitchNow); setPitchOpen(true) }
  const savePitch = () => {
    const next = pitch.trim()
    if (!next) return
    dispatch({ type: 'set', key: 'pitch', value: next })
    persist({ pitch: next, body: d.body.split(pitchNow).join(next) })
    setPitchOpen(false)
  }

  const copy = () => {
    try { navigator.clipboard?.writeText(`Subject: ${cur.subject}\n\n${cur.body}`)?.catch?.(() => {}) } catch {}
    notify('Copied'); track('output_copied', { job, account: d.whatId })
  }
  // The job sets origin 'job' and jobId on the draft. They are filled in only when missing, never overwritten.
  const whatIds = [d.whatId].filter(Boolean), fromJob = { origin: 'job', jobId: job }
  const save = () => {
    const x = commit()
    dispatch({ type: 'draftCreate', draft: { ...fromJob, ...x, status: 'saved' } })
    keep({ kind: 'draft', action: 'save', jobId: job, whatIds, chatId, messageId: msgId, draftId: x.id, label: `Draft to ${to.name}, ${to.company}` })
    notify('Draft saved')
  }
  const send = () => {
    const at = now()
    if (saved) dispatch({ type: 'draftUpdate', id: d.id, patch: { status: 'sent', sentAt: at } })
    else dispatch({ type: 'draftCreate', draft: { ...fromJob, ...d, status: 'sent', sentAt: at } })
    keep({ kind: 'draft', action: 'send', jobId: job, whatIds, chatId, messageId: msgId, draftId: d.id, label: `Email sent to ${to.name}, ${to.company}` })
    track('draft_sent', { job, account: d.whatId })
  }

  // Decline: a skipped draft is recorded (so the agent learns you said no) and nothing goes out. Undo removes it and asks again.
  const decline = () => {
    const x = commit()
    dispatch({ type: 'draftCreate', draft: { ...fromJob, ...x, status: 'skipped', decidedAt: now() } })
    track('draft_declined', { job, account: d.whatId })
    notify('Declined. Nothing was sent.', { label: 'Undo', onClick: () => dispatch({ type: 'draftRemove', id: x.id }) })
  }
  // Approve is the confirmation (Claude Duet): it sends at once, asking for email first only when none is connected.
  const sendNow = () => { commit(); if (has(state, 'email')) return send()
    openConnect({ need: 'email', title: 'Send from your inbox', reason: 'Connect your email so Raya can send this draft from your address and track the reply.', job, doneLabel: 'Back to your draft', onDone: send }) }
  const email = <>
    <p className="muted">To: {to.names} &lt;{to.email}&gt;, from {from}</p>
    {buf ? <div className="stack16">
      <label className="draft-field"><span className="small muted">Subject</span><input className="input" value={buf.subject} onChange={e => setBuf(b => ({ ...b, subject: e.target.value }))} /></label>
      <label className="draft-field"><span className="small muted">Body</span><SuggestBody d={d} rows={10} value={buf.body} onChange={v => setBuf(b => ({ ...b, body: v }))} /></label>
    </div> : <>
      <p><span className="muted">Subject: </span><b>{d.subject}</b></p>
      <div className="email draft-body"><PersonalBody d={d} /></div>
      <GroundingBar d={d} />
    </>}
    {status !== 'sent' && (pitchOpen
      ? <div className="row gap8 wrap">
          <input className="input grow" aria-label="Pitch line" autoFocus value={pitch} onChange={e => setPitch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') savePitch(); if (e.key === 'Escape') setPitchOpen(false) }} />
          <button className="btn primary" disabled={!pitch.trim()} onClick={savePitch}>Save</button>
          <button className="btn" onClick={() => setPitchOpen(false)}>Cancel</button>
        </div>
      : <p className="small muted">Pitching: {pitchNow} <button className="link-button" onClick={openPitch}>Change</button></p>)}
    {status !== 'sent' && <ReplyElsewhere />}
  </>
  return (
    <ApprovalCard className="draft-card" lead={<Icon name="mail" />} title={`Email to ${to.name}`} sub={`${to.company} · ${cur.subject}`} meta="Waits for you"
      warn={d.held && status !== 'sent' ? `Held: ${d.held}` : null} detailLabel={buf ? 'Editing the email' : 'Read the email'} detail={email} forceOpen={!!buf}
      decided={status !== 'unsaved'} badge={status === 'sent' ? `Sent ${fmtClock(d.sentAt)}` : status === 'skipped' ? 'Declined' : 'Saved for later'} tone={status === 'sent' ? 'done' : status === 'skipped' ? 'skip' : 'later'}
      decidedLinks={status === 'saved' ? <button className="link-button" onClick={sendNow}><Icon name="send" />Send now</button> : status === 'skipped' ? <button className="link-button" onClick={() => dispatch({ type: 'draftRemove', id: d.id })}><Icon name="undo" />Undo</button> : <span className="small muted">Sending is simulated.</span>}
      approveLabel="Approve and send" approveIcon="send" onApprove={sendNow} onLater={save} laterLabel="Save for later" onDecline={decline}
      links={<><button className="link-button" onClick={toggleEdit}><Icon name="edit" />{buf ? 'Done editing' : 'Edit'}</button><button className="link-button" onClick={copy}><Icon name="copy" />Copy</button></>} />
  )
}

/* Review mode (Proposed). Nothing sends until the user approves. Approve asks for email only if it is missing,
   then sends this draft. An edited draft still sends, but it does not count toward autopilot. */
function ReviewDraft({ draft }) {
  const { state, dispatch, getState, notify, openConnect } = useStore()
  const d = state.drafts.find(x => x.id === draft.id) || draft, to = recipientOf(d)
  const [buf, setBuf] = useState(null) // {subject, body} while editing
  const changed = buf && (buf.subject !== d.subject || buf.body !== d.body)
  // Saves the edit and returns whether this draft now differs from what the agent wrote.
  const commit = () => {
    if (changed) { dispatch({ type: 'draftUpdate', id: d.id, patch: { ...buf, edited: true } }); if (buf.body !== d.body) dispatch({ type: 'set', key: 'voice', value: withEdit(state, d, buf.body) }) }
    setBuf(null); return !!(d.edited || changed)
  }
  // Checked at send time (deliverability.js, 18 Oct 2026): the store holds a draft that fails; say so instead of 'Sent'.
  const approve = edited => { const why = sendCheck(getState(), d); dispatch({ type: 'draftApprove', id: d.id, edited }); notify(why ? `Held: ${why}` : `Sent to ${to.name}. Sending is simulated.`) }
  const ask = () => {
    const edited = commit()
    if (has(getState(), 'email')) return approve(edited)
    openConnect({ need: 'email', reason: 'Connect your email so Raya can send the drafts you approve from your address.', doneLabel: 'Back to Review', onDone: () => approve(edited) })
  }
  const skip = () => { setBuf(null); dispatch({ type: 'draftSkip', id: d.id }); notify('Skipped') }
  const from = d.origin === 'triage' ? 'Reply, from inbox triage' : d.origin === 'team' ? 'From a team thread' : d.origin === 'health' ? 'From customer health' : d.origin === 'journey' ? 'From a journey' : `Step ${d.step || 1} email`
  const held = d.held || sendCheck(state, d)
  const email = buf ? <div className="stack16">
      <label className="draft-field"><span className="small muted">Subject</span><input className="input" value={buf.subject} onChange={e => setBuf(b => ({ ...b, subject: e.target.value }))} /></label>
      <label className="draft-field"><span className="small muted">Body</span><SuggestBody d={d} rows={10} value={buf.body} onChange={v => setBuf(b => ({ ...b, body: v }))} /></label>
    </div> : <>
      <p className="muted">To: {[to.name, to.title, to.company].filter(Boolean).join(', ')}</p>
      <p><span className="muted">Subject: </span><b>{d.subject}</b></p>
      <div className="email draft-body"><PersonalBody d={d} /></div>
      <GroundingBar d={d} />
      <DraftWhy d={d} />
      <ReplyElsewhere />
    </>
  return (
    <ApprovalCard className="draft-card" lead={<Icon name="mail" />} title={`Email to ${to.name}`} sub={`${[to.company, from].filter(Boolean).join(' · ')}${d.edited ? ' · Edited' : ''}`}
      warn={held ? `Will be held: ${held}` : null} detailLabel={buf ? 'Editing the email' : 'Read the email'} detail={email} forceOpen={!!buf}
      approveLabel="Approve and send" approveIcon="send" onApprove={ask} onLater={skip}
      links={<button className="link-button" onClick={() => buf ? commit() : setBuf({ subject: d.subject, body: d.body })}><Icon name="edit" />{buf ? 'Done editing' : 'Edit'}</button>} />
  )
}

/* A CRM update found in email or a meeting (Proposed, Demo data). The same card sits in Review and in the morning brief
   (P10, origin 'brief'), on the same state.reviewItems, so approving in either place is 1 action.
   u: a review item ({ field: 'StageName' | 'CloseDate' | 'Role', value, whatId, whoId?, evidenceId }). Its source is model.js reviewSource.
   primary: Approve is the view's 1 filled blue button. Off by default (outline), so a list of cards is never a wall of blue (VQA 15 Oct 2026). */
/* The change as a diff (18 Oct 2026): field, then old (struck) → new. { field, from, to }. */
function updateDiff(state, u) {
  const o = (state.opps || []).find(x => x.Id === u.whatId), v = reviewValue(u)
  if (u.field === 'StageName') return { field: 'Stage', from: o ? openStageOf(o) : null, to: v }
  if (u.field === 'CloseDate') return { field: 'Close date', from: o?.CloseDate ? fmtDate(o.CloseDate) : null, to: fmtDate(v) }
  return { field: whoName(u.whoId) || 'Person', from: roleOf(o?.contactRoles?.find(r => r.ContactId === u.whoId)) || null, to: v }
}
export function Diff({ d, label }) {
  return <span className="diff" aria-label={label}><span className="diff-field">{d.field}</span>{d.from && d.from !== d.to && <><s className="diff-old">{d.from}</s><Icon name="arrowR" className="diff-arrow" /></>}<b className="diff-new">{d.to}</b></span>
}

/* Confidence next to the decision (Proposed, 18 Oct 2026). Level from the evidence (jobs.js confidenceOf), with its reason. */
function Confidence({ c }) {
  return <p className={'confidence confidence-' + c.level + ' row gap6 mt8 small'}><span className="confidence-dot" aria-hidden="true" /><b>{c.label}</b><span className="muted">{c.why}</span></p>
}

export function UpdateCard({ u, origin = 'review', primary = false }) {
  const { state, dispatch, getState, go, notify, openConnect } = useStore()
  const o = state.opps.find(x => x.Id === u.whatId), open = isOpenOpp(o)
  const [edit, setEdit] = useState(null) // the edited value while editing
  const label = updateLabel(u)
  // Decided (Claude Duet): 1 line and a badge; Undo brings a skipped update back.
  if (u.status !== 'pending') return (
    <ApprovalCard className="update-card update-done" lead={<Logo name={appFor(state, 'crm')} size={20} />} title={label} sub={o?.Name}
      decided badge={u.status === 'applied' ? 'Approved' : 'Skipped'} tone={u.status === 'applied' ? 'done' : 'later'}
      onUndo={u.status === 'skipped' ? () => dispatch({ type: 'updateRestore', id: u.id }) : undefined} />
  )
  const cur = u.field === 'StageName' ? openStageOf(o) : u.field === 'CloseDate' ? fmtDate(o?.CloseDate) : roleOf(o?.contactRoles?.find(r => r.ContactId === u.whoId)) || 'no role'
  const src = reviewSource(u), at = src.at
  // Reads the latest state, so it also works as the ConnectSheet onDone after the CRM connects.
  const approve = (value = edit ?? reviewValue(u), force = false) => {
    const s = getState(), x = s.opps.find(y => y.Id === u.whatId)
    if (!has(s, 'crm')) return openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can apply this update.', doneLabel: origin === 'brief' ? 'Back to your brief' : 'Back to Review', onDone: () => approve(value, force) })
    if (!x) return notify('This deal was removed.')
    if (x.IsClosed) return notify('This deal is closed.')
    const miss = u.field === 'StageName' && STAGES.indexOf(value) > STAGES.indexOf(openStageOf(x)) ? missing(x) : []
    if (miss.length) return notify(`Add ${NEED_LABEL[miss[0]].toLowerCase()} first`)
    const crm = appFor(s, 'crm'), g = updateGate(s, u, value)
    if (g.mode === 'paused' || g.mode === 'waiting') return notify(g.note)
    // Approval phases (Proposed, 18 Oct 2026, OMPhKYQD3lw @ 3:18): a stage move whose stage needs approval waits on its approvers.
    if (u.field === 'StageName' && phasesFor(openStageOf(x), value).length && !pendingOf(s, x)) {
      const req = newRequest(s, x, value)
      dispatch({ type: 'set', key: 'stageApprovals', value: [req, ...approvalsOf(s)] })
      dispatch({ type: 'updateRoute', id: u.id, origin })
      return notify(`Sent for approval. ${x.Name} moves to ${value} after ${namesOf(s, req.phases[0]?.approvers || [])} approve.`)
    }
    dispatch({ type: 'updateApprove', id: u.id, value, force, origin })
    setEdit(null)
    notify(g.mode === 'team' ? 'Sent to the Team queue for approval.' : g.mode === 'write' ? `Updated ${x.Name} in ${crm}.` : g.note ? `Updated ${x.Name} in Raya only.` : s.conn[crm]?.writeBack ? `Updated ${x.Name} in ${crm}.` : `Updated ${x.Name} in Raya. Write-back to ${crm} is off.`)
  }
  const skip = () => { dispatch({ type: 'updateSkip', id: u.id, origin }); notify('Skipped') }
  // Precondition (23 Oct 2026, Rox Tether): a person changed this field after Raya read it. Keep mine is the default; approving overrides it.
  const mine = u.field !== 'Role' && o ? changedSince(state, 'deal', o.Id, u.field, u.createdAt || u.evidenceAt) : null
  const gate = updateGate(state, u, edit ?? reviewValue(u)), blocked = gate.mode === 'paused' || gate.mode === 'waiting'
  /* Current vs suggested (21 Oct 2026, docs/agentic-crm-vnext.md 3.7, after Clarify's suggested-update diff): the value in the CRM now beside
     the value Raya suggests, with an edit shown live. Guard, after Clarify's rule "never overwrite a known value with a weaker guess": when
     a value exists and the evidence is not a direct quote, the card says the current value stays, and Approve reads "Approve anyway". */
  const d = updateDiff(state, u), conf = confidenceOf(u), crmName = appFor(state, 'crm')
  const shown = edit == null ? d.to : u.field === 'CloseDate' ? fmtDate(edit) : edit
  const weaker = !!d.from && d.from !== 'no role' && conf.level !== 'high' && d.from !== shown
  const why = <>
    <div className="value-compare" role="group" aria-label={`${label}. Now: ${cur}`}>
      <div className="value-compare-cell"><small className="muted">In {crmName} now</small><p>{d.from || 'Empty'}</p></div>
      <Icon name="arrowR" className="value-compare-arrow" />
      <div className="value-compare-cell value-compare-new"><small className="muted">{edit == null ? 'Raya suggests' : 'Your edit'}</small><p><b>{shown}</b></p></div>
    </div>
    <Confidence c={conf} />
    {weaker && <p className="small row top gap6 value-compare-guard"><Icon name="shield" />Raya does not replace a known value with a weaker guess. {d.from} stays unless you approve.</p>}
    <div className="quote">
      <p className="row gap6 small muted"><Icon name={src.kind === 'email' ? 'mail' : 'meet'} title={src.kind === 'email' ? 'Email' : 'Meeting'} />{src.kind === 'email' ? `${src.who} · ${rel(at)}` : `${src.title || 'Meeting'} · ${rel(at)}`}</p>
      {src.quote ? <p className="mt8">“{src.quote}”</p> : src.note && <p className="mt8">{src.note}</p>}
    </div>
    {edit != null && <label className="row gap8 wrap update-edit">
      <span className="small muted">{u.field === 'StageName' ? 'Stage' : u.field === 'Role' ? `Role for ${whoName(u.whoId)}` : 'Close date'}</span>
      {u.field === 'CloseDate' ? <input type="date" className="input date" value={edit} onChange={e => setEdit(e.target.value)} />
        : <Select className="pill-select" value={edit} onChange={e => setEdit(e.target.value)}>{(u.field === 'StageName' ? STAGES : CONTACT_ROLES).map(x => <option key={x}>{x}</option>)}</Select>}
    </label>}
    {gate.note && !blocked && <p className="small row top gap6 muted"><Icon name={gate.mode === 'write' ? 'record' : 'info'} />{gate.note}</p>}
  </>
  return (
    <ApprovalCard className="update-card" lead={<Logo name={appFor(state, 'crm')} size={20} />}
      title={<Diff d={{ ...d, to: shown }} label={label} />}
      sub={<>{o ? <button className="link-button" onClick={() => go('/opportunities?o=' + o.Id)}>{o.Name}</button> : 'Deal removed'} · {conf.label}</>}
      meta={rel(at)} warn={blocked ? gate.note : !open ? (o ? 'This deal is closed.' : 'This deal was removed.') : mine ? `You changed this to ${u.field === 'CloseDate' ? fmtDate(mine.to) : mine.to} ${rel(mine.at)}, after Raya read it. Your edit stays unless you approve over it.` : null}
      detailLabel="Why Raya suggests this" detail={why} forceOpen={edit != null}
      approveLabel={gate.mode === 'team' ? 'Send for approval' : gate.mode === 'waiting' ? 'Waiting' : mine ? 'Approve over my edit' : weaker ? 'Approve anyway' : 'Approve'} approveIcon={mine ? undefined : 'check'}
      onApprove={() => approve(undefined, !!mine)} disabled={!open || blocked} disabledWhy={!open ? (o ? 'This deal is closed.' : 'This deal was removed.') : gate.note}
      onLater={mine ? () => { dispatch({ type: 'updateSkip', id: u.id, origin }); notify('Kept your edit.') } : skip} laterLabel={mine ? 'Keep mine' : 'Not now'} primary={primary && !mine}
      links={<button className="link-button" onClick={() => setEdit(edit == null ? reviewValue(u) : null)}><Icon name="edit" />{edit == null ? 'Edit the value' : 'Cancel edit'}</button>} />
  )
}

const keptHere = (state, msgId, kind) => state.kept.some(k => k.messageId === msgId && k.kind === kind)
const SavedLabel = () => <><Icon name="check" />Saved</>

/* Lookalike accounts, ranked by size and ICP fit. Save list is a keep. */
function ListCard({ r, chatId, msgId, job }) {
  const { state, keep, notify } = useStore()
  const saved = keptHere(state, msgId, 'list')
  const save = () => { keep({ kind: 'list', action: 'save', jobId: job, whatIds: r.rows.map(x => x.whatId), chatId, messageId: msgId, label: r.title }); notify('List saved') }
  return (
    <section className="card out-card">
      <div className="row gap8"><Icon name="search" /><b className="grow">{r.title}</b></div>
      <ol className="out-rows">{r.rows.map((x, i) => { const a = accountById(x.whatId); return a && (
        <li key={x.whatId} className="action row top gap12">
          <span className="rank" aria-hidden="true">{i + 1}</span>
          <span className="grow min-width-0"><span className="row gap8 wrap"><b>{a.Name}</b><small className="faint">{a.Website}</small></span><small className="muted">{x.reason}</small></span>
        </li>
      ) })}</ol>
      <div className="row gap8 wrap out-actions"><span className="grow" />
        <button className="btn primary" disabled={saved} onClick={save}>{saved ? <SavedLabel /> : 'Save list'}</button>
      </div>
    </section>
  )
}

/* Buying signals with a next step each. Draft email runs the research job on that account. Watch is a keep.
   Rows are { signalId, whatId }: type, text, next step and when are read from the signal (model.js signalById, signalWhen). */
function SignalsCard({ r, chatId, msgId, job }) {
  const { state, keep, notify, runJob } = useStore()
  const accounts = [...new Set(r.rows.map(x => x.whatId))]
  const watching = keptHere(state, msgId, 'watch')
  const watch = () => { keep({ kind: 'watch', action: 'watch', jobId: job, whatIds: accounts, chatId, messageId: msgId, label: `Watching ${accounts.length} companies` }); notify(`Watching ${accounts.length} companies`) }
  return (
    <section className="card out-card">
      <div className="row gap8"><Icon name="signal" /><b className="grow">Buying signals</b></div>
      <div className="out-rows">{r.rows.map(x => { const a = accountById(x.whatId), sig = signalById(x.signalId); return a && sig && (
        <div key={x.signalId} className="action row top gap12">
          <span className="favicon">{a.Name[0]}</span>
          <div className="grow min-width-0">
            <div className="row gap8 wrap"><b>{a.Name}</b><span className="chip">{sig.type}</span><small className="faint">{signalWhen(sig)}</small></div>
            <p className="mt8">{sig.text}</p>
            <small className="muted">Next: {sig.nextStep}</small>
            <button className="btn mt8" onClick={() => runJob('brief_email', { whatId: a.Id })}><Icon name="mail" />Draft email</button>
          </div>
        </div>
      ) })}</div>
      <div className="row gap8 wrap out-actions"><span className="grow" />
        <button className="btn primary" disabled={watching} onClick={watch}>{watching ? <><Icon name="check" />Watching</> : 'Watch these companies'}</button>
      </div>
    </section>
  )
}

const EV_ICON = { mail: 'mail', meet: 'meet', record: 'record' }
// The sample deals' CRM evidence reads as from the first CRM (Salesforce), the way the seed text always read.
const SAMPLE_CRM = NEEDS.crm.apps[0]

/* Deals likely to slip, with the evidence behind each flag. Sample deals are labelled and never count as a first win:
   Save list logs sample_kept. The CTA asks for the CRM, then runs the same job on the imported deals.
   Rows are { opportunityId, whatId, name, amount, risks }. Evidence is labelled with connect.js evidenceLabel. */
function RisksCard({ r, chatId, msgId, job }) {
  const { state, keep, notify, go, runJob, openConnect } = useStore()
  const sample = r.source !== 'crm', n = r.rows.length
  const kept = keptHere(state, msgId, 'risks')
  const save = () => { keep({ kind: 'risks', action: 'save', sample: true, jobId: job, chatId, messageId: msgId, label: 'Sample deals likely to slip' }); notify('Saved') }
  const trackThese = () => { keep({ kind: 'risks', action: 'track', jobId: job, whatIds: [...new Set(r.rows.map(x => x.whatId))], chatId, messageId: msgId, label: `Deals likely to slip in ${r.crm}` }); notify(`Tracking ${n} ${n === 1 ? 'deal' : 'deals'}`) }
  const onCrm = () => has(state, 'crm') ? runJob('pipeline_risk', { source: 'crm' }) : openConnect(crmReq(runJob))
  return (
    <section className="card out-card">
      {sample
        ? <div className="draft-bar info row gap8"><Icon name="info" /><b className="grow">Sample deals. Not your pipeline.</b></div>
        : <div className="row gap8"><Icon name="flag" /><b className="grow">Deals in {r.crm}</b></div>}
      {n ? <div className="out-rows">{r.rows.map(x => (
        <div key={x.opportunityId} className="action">
          <div className="row gap8">
            {sample ? <b className="grow min-width-0">{x.name}</b> : <span className="grow min-width-0"><button className="link-button" onClick={() => go('/opportunities?o=' + x.opportunityId)}>{x.name}</button></span>}
            <b className="nowrap">{money(x.amount)}</b>
          </div>
          {x.risks.map((k, i) => (
            <div key={k.id || i} className="mt8">
              <p className="row top gap6 bad"><Icon name="flag" fill />{k.title}</p>
              <p className="muted mt8">{k.why}</p>
              {k.evidence.map((e, j) => <div key={j} className="evidence-line row top gap6 small"><Icon name={EV_ICON[e.kind] || 'notes'} />{evidenceLabel(e, sample ? SAMPLE_CRM : r.crm)}</div>)}
            </div>
          ))}
        </div>
      ))}</div> : <p className="muted mt12">No open deals carry a risk flag.</p>}
      <div className="row gap8 wrap out-actions">
        {sample ? <>
          <button className="btn" disabled={kept} onClick={save}>{kept ? <SavedLabel /> : 'Save list'}</button>
          <span className="grow" />
          <button className="btn primary" onClick={onCrm}>Run this on your CRM deals</button>
        </> : <>
          <span className="grow" />
          {n > 0 && <button className="btn primary" disabled={kept} onClick={trackThese}>{kept ? <><Icon name="check" />Tracking</> : `Track these ${n}`}</button>}
        </>}
      </div>
    </section>
  )
}

/* 1 agent run's output: headline and lines. Sample runs carry the sample banner. Used by AgentDetail and Home. */
export function AgentOutput({ entry, when = true }) {
  const o = entry.output || {}
  return (
    <div className="agent-out">
      {entry.sample && <div className="draft-bar info row gap8"><Icon name="info" /><b className="grow">Sample data. Not your companies.</b></div>}
      <p><b>{o.headline}</b></p>
      {o.lines?.length > 0 && <ul className="checks">{o.lines.map((l, i) => <li key={i}><Icon name="right" />{l}</li>)}</ul>}
      {when && <small className="faint">{fmtWhen(entry.at)}</small>}
    </div>
  )
}

/* A library job tried on sample data from Teammates > Explore (Proposed). The CTA connects what it needs, then gives it to its teammate. */
function TemplateRunCard({ r }) {
  const { state, startTemplate, connectThen } = useStore()
  const t = TEMPLATES.find(x => x.id === r.templateId)
  const missing = t ? missingNeeds(state, t.needs).length > 0 : false
  const who = t ? ownerOfRole(t.id) : null, hired = who && isHired(state, who.id)
  const give = who ? (hired ? `Give this job to ${who.name}` : `Hire ${who.name}`) : 'Start this job'
  return (
    <section className="card out-card">
      {r.output.sample && <div className="draft-bar info row gap8"><Icon name="info" /><b className="grow">Sample data. Not your companies.</b></div>}
      <div className="row gap8">{who ? <Face teammate={who} size={24} dot={false} /> : <Icon name="agents" />}<b className="grow">{r.title}</b></div>
      <AgentOutput entry={{ output: { ...r.output, sample: false } }} when={false} />
      {t && <div className="row gap8 wrap out-actions"><span className="grow" />
        <button className="btn primary" onClick={() => missing ? connectThen(t) : startTemplate(t)}><Icon name="play" />{missing ? `Connect and ${give[0].toLowerCase() + give.slice(1)}` : give}</button>
      </div>}
    </section>
  )
}

/* Under the output that earned the first win. Shows the measured time only: no target, no benchmark. */
export function SuccessStrip({ ev }) {
  const { state, dispatch, go, notify, track, newId } = useStore()
  const [changing, setChanging] = useState(false)
  const ref = useRef()
  const role = ROLES.find(r => r.id === state.role)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [])
  const pick = id => { dispatch({ type: 'set', key: 'role', value: id }); track('role_set', { role: id }); notify('Role saved'); setChanging(false) }
  // A research win can repeat every Monday. The job goes to Deal Manager (teammates.js ROLE_OWNER briefs), with this run as its first output.
  // ev is an analytics entry: one logged before the migration keeps old ids, so they are read through liveId.
  const m = state.chats.find(c => c.id === liveId(state, 'chat', ev.chatId))?.messages.find(x => x.id === liveId(state, 'message', ev.msgId))
  const brief = m?.result?.kind === 'brief_email' ? m.result : null
  const monday = state.agents.find(a => a.templateId === 'briefs')
  const every = () => {
    const a = accountById(brief.whatId), c = brief.brief.contact && personById(brief.brief.contact.whoId), id = newId('agt')
    dispatch({ type: 'agentCreate', id, agent: { kind: 'custom', name: 'Monday company briefs', status: 'running', schedule: 'Every Monday at 8:00', templateId: 'briefs', needs: [], tools: DEFAULT_TOOLS, onHome: true, prompt: 'Every Monday, research new target companies and draft a first email for each.', counts: { runs: 0 } } })
    track('agent_created', { agent: id, template: 'briefs' })
    dispatch({ type: 'agentRun', id, output: { headline: `Brief and first email for ${a.Name}.`, lines: c ? [`Best contact: ${displayName(c)}, ${c.Title}.`, `Subject: ${brief.draft.subject}`] : [] } })
    notify('Deal Manager took on Monday company briefs. First output attached.')
  }
  return (
    <section ref={ref} className="success-strip" role="status">
      <div className="row gap8"><Icon name="checkCircle" /><b className="grow">First result kept. {fmtDuration(ev.ttfs_ms)} from start.</b></div>
      <div className="row gap8 wrap mt12">
        <span>Next:</span>
        <button className="chip btnchip" onClick={() => go('/home')}><Icon name="search" />Research another company</button>
        {brief && (monday
          ? <button className="chip btnchip" onClick={() => go(jobPath(monday))}><Icon name="agents" />Open Monday company briefs</button>
          : <button className="chip btnchip" onClick={every}><Icon name="history" />Do this every Monday for new companies</button>)}
      </div>
      <div className="strip-role mt12">
        {role && !changing
          ? <p className="row gap6 wrap">Role: {role.label}. <button className="link-button" onClick={() => setChanging(true)}>Change</button></p>
          : <><p>Your role helps Raya pick your next jobs.</p>
            <div className="row gap6 wrap mt8" role="radiogroup" aria-label="Your role">{ROLES.map(r => (
              <button key={r.id} role="radio" aria-checked={state.role === r.id} className={'chip btnchip' + (state.role === r.id ? ' sel' : '')} onClick={() => pick(r.id)}>{r.label}</button>
            ))}</div></>}
      </div>
    </section>
  )
}
