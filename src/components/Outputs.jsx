import { useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Face from './Face'
import { isHired, jobPath, ownerOfRole } from '../teammates'
import Icon from '../icons'
import { Icon as RayaIcon } from '@/components/icons'
import { WhyBody } from '@/components/patterns/why-body'
import { CONTACT_ROLES, DEFAULT_TOOLS, NEEDS, NEED_LABEL, ROLES, STAGES, TEMPLATES } from '../data'
import { useStore } from '../store'
import { STEP_MS, confidenceOf, crmReq, runStatus, updateLabel } from '../jobs'
import { approvalsOf, namesOf, newRequest, pendingOf, phasesFor } from '../approvals'
import { sendCheck } from '../deliverability'
import { appFor, evidenceLabel, has, missingNeeds } from '../connect'
import { accountById, displayName, fmtCount, isOpenOpp, liveId, openStageOf, personById, recipientOf, reviewSource, reviewValue, roleOf, signalById, signalWhen, whoName } from '../model'
import { fmtClock, fmtDate, fmtDuration, fmtWhen, now, rel } from '../time'
import { Logo, money, Select } from './ui'
import { missing } from '../deals'
import { ToolRow } from './OutboundRun'
import { RunHeadSlot, ShellReply } from './run-head-slot'
import { WorkLog, WorkLogToggle } from '@/features/conversations/work-log'
import ApprovalCard from './ApprovalCard'
import { CardShell } from '@/components/patterns/card-shell'
import { Button } from '@/components/ui/button'
import { CardIconAction, FactGrid, Footnote, PersonLine, RecordTile, SignalCallout } from './OutputCard'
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
  return <Footnote icon="chat">Raya also sent this to {ch}. Reply there to change it; {word === 'send' ? 'sending' : 'approving'} happens here.{inQuietHours(state) ? ` Quiet hours until ${prefsOf(state).quiet.until}.` : ''}</Footnote>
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
/* Thread redesign (8 Dec 2026): in the shell the answer head owns 1 slot, and the run's 'Ran 3 steps' disclosure (and Stop) renders
   there, on the same line as the agent's name. The step rows still open under it, in the answer body. Null outside the shell. */
export { RunHeadSlot } from './run-head-slot'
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

  const slot = useContext(RunHeadSlot), shell = useContext(ShellReply)
  const headIcon = ended ? (rs.state === 'failed' ? 'warn' : 'pause') : 'record'
  // Shell (chat structure review, 8 Dec 2026): the work log, 1 line in the head, the steps on a rail under it. Same shape as the outbound run.
  const logState = rs.state === 'running' ? 'run' : rs.state
  const stepState = i => ended0(i) || (t >= (i + 1) * STEP_MS ? 'done' : t >= i * STEP_MS ? 'run' : 'wait')
  const logLabel = rs.state === 'running' ? (steps[Math.min(rs.done, k - 1)] || head) : head
  const headButton = !k ? null : shell ? <WorkLogToggle state={logState} label={logLabel} open={expanded} onToggle={() => setOpen(!expanded)} />
    : slot ? <button type="button" className="tool-call-head" data-run-disclosure={rs.state} aria-expanded={expanded} onClick={() => setOpen(!expanded)}>
    <RayaIcon name={ended ? headIcon : 'checklist'} size="xs" />{head}<RayaIcon name="chev" size="xs" data-run-chev="" />
  </button> : <button type="button" className="tool-call-head" aria-expanded={expanded} onClick={() => setOpen(!expanded)}>
    <Icon name={headIcon} />{head}<Icon name="chev" className={expanded ? 'flip' : ''} />
  </button>
  const stopButton = rs.state === 'running' ? <button type="button" className="btn sm run-stop" onClick={stop}><Icon name="stop" />Stop</button> : null
  const rows = k > 0 && expanded && shell ? <WorkLog steps={steps.map((st, i) => ({ label: st, state: stepState(i),
    items: ended0(i) === 'failed' && r.fail?.reason ? [<p key="why" data-work-log-note="">{r.fail.reason}</p>] : undefined }))} />
    : k > 0 && expanded ? <div className="tool-call-rows">{steps.map((st, i) => (
    <ToolRow key={i} name={st} t={t} startAt={i * STEP_MS} doneAt={(i + 1) * STEP_MS} wait="Waiting" status={ended0(i)}
      note={ended0(i) === 'failed' ? r.fail.reason : undefined} />
  ))}</div> : null

  return (
    <div className={'run' + (ended ? ' run-' + rs.state : '')}>
      {slot && k ? <>
        {createPortal(<>{headButton}{stopButton}</>, slot)}
        {rows && (shell ? rows : <section className="tool-call tool-call-steps">{rows}</section>)}
      </> : shell && k ? <>{headButton}{stopButton}{rows}</> : <section className="tool-call tool-call-steps" aria-live="polite">
        <div className="row gap8 full-width">
          {headButton || <p className="muted">This job is not in the prototype yet.</p>}
          <span className="grow" />
          {stopButton}
        </div>
        {rows}
      </section>}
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
  const { state, keep, notify, go } = useStore()
  const a = accountById(r.whatId), b = r.brief, sig = signalById(b.signalId), p = b.contact ? personById(b.contact.whoId) : null, c = p ? b.contact : null
  const saved = state.kept.some(k => k.messageId === msgId && k.kind === 'brief')
  const save = () => { keep({ kind: 'brief', action: 'save', jobId: job, whatIds: [a.Id], chatId, messageId: msgId, label: `Company brief, ${a.Name}` }); notify('Company saved') }
  const site = b.website || a.Website
  /* 8 Dec 2026 review: a record card on the card shell. Header: logo or tinted initials, the name, the domain as a muted link, Open record.
     Body: the facts in 2 columns with icons, the signal as the AI callout with its age as a tag, the best contact with their avatar. */
  return (
    <div className="out-record" data-output-card="record">
      <CardShell title={a.Name} lead={<RecordTile name={a.Name} size={32} />}
        facts={[site && { key: 'site', text: <a href={'https://' + String(site).replace(/^https?:\/\//, '')} target="_blank" rel="noreferrer">{String(site).replace(/^https?:\/\//, '')}</a> }].filter(Boolean)}
        headerActions={<Button type="button" size="sm" variant="tonal" theme="neutral" onClick={() => go('/accounts/' + a.Id)}>Open record<RayaIcon name="arrowR" size="sm" /></Button>}
        primaryAction={!c ? <Button type="button" size="sm" variant="solid" theme="primary" disabled={saved} onClick={save}>{saved ? <><RayaIcon name="check" size="sm" />Saved</> : 'Save company'}</Button> : undefined}>
        <FactGrid label="Company facts" facts={[
          { icon: 'building', label: 'Industry', value: b.industry || 'Not known', empty: !b.industry },
          { icon: 'people', label: 'Employees', value: b.employees ? fmtCount(b.employees) : 'Not known', empty: !b.employees },
        ]} />
        <section data-record-section="" aria-label="Signal">
          <h4><RayaIcon name="signal" size="xs" />Signal</h4>
          {sig ? <SignalCallout kind={sig.type} text={sig.text} age={signalWhen(sig)} /> : <SignalCallout empty="No new signals in the sample data." />}
        </section>
        <section data-record-section="" aria-label="Best contact">
          <h4><RayaIcon name="person" size="xs" />Best contact</h4>
          {c ? <PersonLine name={displayName(p)} title={p.Title} why={c.why} /> : <PersonLine empty="No verified contact in the sample data." />}
        </section>
      </CardShell>
    </div>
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
  /* 8 Dec 2026 review: the email reads as an email. To, From and Subject rows, the body on paper, then the pitch and the
     other-channel note as small footnotes. */
  const email = <>
    <dl data-email-head="">
      <dt>To</dt><dd>{to.names} &lt;{to.email}&gt;</dd>
      <dt>From</dt><dd>{from}</dd>
      {!buf && <><dt>Subject</dt><dd data-email-subject="">{d.subject}</dd></>}
    </dl>
    {buf ? <div className="stack16">
      <label className="draft-field"><span className="small muted">Subject</span><input className="input" value={buf.subject} onChange={e => setBuf(b => ({ ...b, subject: e.target.value }))} /></label>
      <label className="draft-field"><span className="small muted">Body</span><SuggestBody d={d} rows={10} value={buf.body} onChange={v => setBuf(b => ({ ...b, body: v }))} /></label>
    </div> : <>
      <div className="email draft-body" data-email-paper=""><PersonalBody d={d} /></div>
      <GroundingBar d={d} />
    </>}
    {status !== 'sent' && pitchOpen && <div className="row gap8 wrap">
      <input className="input grow" aria-label="Pitch line" autoFocus value={pitch} onChange={e => setPitch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') savePitch(); if (e.key === 'Escape') setPitchOpen(false) }} />
      <button className="btn primary" disabled={!pitch.trim()} onClick={savePitch}>Save</button>
      <button className="btn" onClick={() => setPitchOpen(false)}>Cancel</button>
    </div>}
    {status !== 'sent' && <div data-footnotes="">
      {!pitchOpen && <Footnote icon="lightbulb">Pitching: {pitchNow} <button className="link-button" onClick={openPitch}>Change</button></Footnote>}
      <ReplyElsewhere />
    </div>}
  </>
  return (
    <ApprovalCard className="draft-card" lead={<Icon name="mail" />} title={`Email to ${to.name}`} sub={`${to.company} · ${cur.subject}`} meta="Waits for you"
      warn={d.held && status !== 'sent' ? `Held: ${d.held}` : null} detailLabel={buf ? 'Editing the email' : 'Read the email'} detail={email} forceOpen={!!buf}
      decided={status !== 'unsaved'} badge={status === 'sent' ? `Sent ${fmtClock(d.sentAt)}` : status === 'skipped' ? 'Declined' : 'Saved for later'} tone={status === 'sent' ? 'done' : status === 'skipped' ? 'skip' : 'later'}
      decidedLinks={status === 'saved' ? <Button type="button" size="sm" variant="tonal" theme="primary" onClick={sendNow}><RayaIcon name="send" size="sm" />Send now</Button> : status === 'skipped' ? <Button type="button" size="sm" variant="tonal" theme="neutral" onClick={() => dispatch({ type: 'draftRemove', id: d.id })}><RayaIcon name="undo" size="sm" />Undo</Button> : <Footnote>Sending is simulated.</Footnote>}
      detailIcon="mail" detailPreview={buf ? null : cur.subject}
      approveLabel="Approve and send" approveIcon="send" onApprove={sendNow} onLater={save} laterLabel="Save for later" onDecline={decline}
      links={<><CardIconAction icon="edit" label={buf ? 'Done editing' : 'Edit'} pressed={!!buf} onClick={toggleEdit} /><CardIconAction icon="copy" label="Copy" onClick={copy} /></>} />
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
      <dl data-email-head="">
        <dt>To</dt><dd>{[to.name, to.title, to.company].filter(Boolean).join(', ')}</dd>
        <dt>Subject</dt><dd data-email-subject="">{d.subject}</dd>
      </dl>
      <div className="email draft-body" data-email-paper=""><PersonalBody d={d} /></div>
      <GroundingBar d={d} />
      <DraftWhy d={d} />
      <ReplyElsewhere />
    </>
  return (
    <ApprovalCard className="draft-card" lead={<Icon name="mail" />} title={`Email to ${to.name}`} sub={`${[to.company, from].filter(Boolean).join(' · ')}${d.edited ? ' · Edited' : ''}`}
      warn={held ? `Will be held: ${held}` : null} detailLabel={buf ? 'Editing the email' : 'Read the email'} detail={email} forceOpen={!!buf}
      detailIcon="mail" detailPreview={buf ? null : d.subject}
      approveLabel="Approve and send" approveIcon="send" onApprove={ask} onLater={skip}
      links={<CardIconAction icon="edit" label={buf ? 'Done editing' : 'Edit'} pressed={!!buf} onClick={() => buf ? commit() : setBuf({ subject: d.subject, body: d.body })} />} />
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

/* The field row of a CRM update (Dec 2026 review): same anatomy as a record suggestion. Coloured field tile, field name, the old
   value struck, then the new one. The record is the card's header, so the change never crowds it. */
const UPDATE_FIELD = { StageName: ['pipeline', 'warning', 'Stage'], CloseDate: ['calendar', 'info', 'Close date'], Role: ['person', 'teal', 'Role'] }
function UpdateField({ u, d, label }) {
  const [icon, tone, name] = UPDATE_FIELD[u.field] || ['edit', 'teal', d.field]
  const field = u.field === 'Role' ? `${d.field}, role` : name
  return <div className="suggestion-head" data-update-field="" aria-label={label}>
    <span className="suggestion-icon" data-tone={tone} aria-hidden="true"><RayaIcon name={icon} size="sm" /></span>
    <span className="suggestion-field">{field}</span>
    <div className="suggestion-change">
      {d.from && d.from !== d.to && <><span className="suggestion-from">{d.from}</span><Icon name="arrowR" className="suggestion-arrow" /></>}
      <span className="suggestion-to">{d.to}</span>
    </div>
  </div>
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
  /* Dec 2026 review: the open reason never repeats the header (the change, the confidence tag); it shows only the evidence,
     Raya's read and what happens around it. */
  const why = <WhyBody source={{ kind: src.kind, who: src.kind === 'email' ? src.who : null, title: src.kind === 'email' ? null : src.title, at }}
    quote={src.quote} note={!src.quote ? src.note : null} read={conf.why}
    notes={[
      weaker && { tone: 'warning', icon: 'shield', text: `Raya does not replace a known value with a weaker guess. ${d.from} stays unless you approve.` },
      gate.note && !blocked && { tone: 'neutral', icon: gate.mode === 'write' ? 'record' : 'info', text: gate.note },
    ]}>
    {edit != null && <label className="row gap8 wrap update-edit">
      <span className="small muted">{u.field === 'StageName' ? 'Stage' : u.field === 'Role' ? `Role for ${whoName(u.whoId)}` : 'Close date'}</span>
      {u.field === 'CloseDate' ? <input type="date" className="input date" value={edit} onChange={e => setEdit(e.target.value)} />
        : <Select className="pill-select" value={edit} onChange={e => setEdit(e.target.value)}>{(u.field === 'StageName' ? STAGES : CONTACT_ROLES).map(x => <option key={x}>{x}</option>)}</Select>}
    </label>}
  </WhyBody>
  return (
    <ApprovalCard className="update-card" by="Raya" lead={<Logo name={appFor(state, 'crm')} size={20} />}
      title={o ? <button className="link-button" onClick={() => go('/opportunities?o=' + o.Id)}>{o.Name}</button> : 'Deal removed'}
      body={<UpdateField u={u} d={{ ...d, to: shown }} label={label} />}
      chip={<span className={'read-chip read-' + ({ high: 'match', medium: 'gaps', low: 'risk' }[conf.level] || 'gaps')}>{conf.label}</span>}
      meta={rel(at)} warn={blocked ? gate.note : !open ? (o ? 'This deal is closed.' : 'This deal was removed.') : mine ? `You changed this to ${u.field === 'CloseDate' ? fmtDate(mine.to) : mine.to} ${rel(mine.at)}, after Raya read it. Your edit stays unless you approve over it.` : null}
      detailLabel="Why this change" detail={why} forceOpen={edit != null}
      approveLabel={gate.mode === 'team' ? 'Send for approval' : gate.mode === 'waiting' ? 'Waiting' : mine ? 'Approve over my edit' : weaker ? 'Approve anyway' : 'Approve'} approveIcon={mine ? undefined : 'check'}
      onApprove={() => approve(undefined, !!mine)} disabled={!open || blocked} disabledWhy={!open ? (o ? 'This deal is closed.' : 'This deal was removed.') : gate.note}
      onLater={mine ? () => { dispatch({ type: 'updateSkip', id: u.id, origin }); notify('Kept your edit.') } : skip} laterLabel={mine ? 'Keep mine' : 'Not now'} primary={primary && !mine}
      links={<CardIconAction icon="edit" label={edit == null ? 'Edit' : 'Cancel edit'} pressed={edit != null} onClick={() => setEdit(edit == null ? reviewValue(u) : null)} />} />
  )
}

const keptHere = (state, msgId, kind) => state.kept.some(k => k.messageId === msgId && k.kind === kind)
const SavedLabel = () => <><Icon name="check" />Saved</>

/* Lookalike accounts, ranked by size and ICP fit. Save list is a keep. */
function ListCard({ r, chatId, msgId, job }) {
  const { state, keep, notify } = useStore()
  const saved = keptHere(state, msgId, 'list')
  const save = () => { keep({ kind: 'list', action: 'save', jobId: job, whatIds: r.rows.map(x => x.whatId), chatId, messageId: msgId, label: r.title }); notify('List saved') }
  const n = r.rows.length
  return (
    <div className="out-list" data-output-card="list">
      <CardShell title={r.title} lead={<RayaIcon name="search" size="md" />} facts={[{ key: 'n', text: `${n} ${n === 1 ? 'company' : 'companies'}, ranked by fit` }]}
        primaryAction={<Button type="button" size="sm" variant="solid" theme="primary" disabled={saved} onClick={save}>{saved ? <><RayaIcon name="check" size="sm" />Saved</> : 'Save list'}</Button>}>
        {n ? <ol data-output-rows="">{r.rows.map((x, i) => { const a = accountById(x.whatId); return a && (
          <li key={x.whatId} data-output-row="">
            <span data-output-rank="" aria-hidden="true">{i + 1}</span>
            <RecordTile name={a.Name} size={24} />
            <span data-output-row-main=""><span data-output-row-title=""><b>{a.Name}</b><small>{a.Website}</small></span><small>{x.reason}</small></span>
          </li>
        ) })}</ol> : <p data-out-card-empty="">No lookalike companies in the sample data.</p>}
      </CardShell>
    </div>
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
    <div className="out-signals" data-output-card="signals">
      <CardShell title="Buying signals" lead={<RayaIcon name="signal" size="md" />} facts={[{ key: 'n', text: `${r.rows.length} ${r.rows.length === 1 ? 'signal' : 'signals'} across ${accounts.length} ${accounts.length === 1 ? 'company' : 'companies'}` }]}
        primaryAction={accounts.length ? <Button type="button" size="sm" variant="solid" theme="primary" disabled={watching} onClick={watch}>{watching ? <><RayaIcon name="check" size="sm" />Watching</> : 'Watch these companies'}</Button> : undefined}>
        {r.rows.length ? <ul data-output-rows="">{r.rows.map(x => { const a = accountById(x.whatId), sig = signalById(x.signalId); return a && sig && (
          <li key={x.signalId} data-output-row="">
            <RecordTile name={a.Name} size={24} />
            <div data-output-row-main="">
              <p data-output-row-title=""><b>{a.Name}</b><span data-output-tag="">{sig.type}</span><small>{signalWhen(sig)}</small></p>
              <p>{sig.text}</p>
              <small>Next: {sig.nextStep}</small>
              <Button type="button" size="sm" variant="tonal" theme="neutral" onClick={() => runJob('brief_email', { whatId: a.Id })}><RayaIcon name="mail" size="sm" />Draft email</Button>
            </div>
          </li>
        ) })}</ul> : <p data-out-card-empty="">No new signals in the sample data.</p>}
      </CardShell>
    </div>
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
  // Thread redesign (8 Dec 2026): a clean card. Each deal is 1 row group: name and amount, the risk as a danger tag, the why as body
  // text, the evidence as quiet source lines with neutral icons. Deal names read as text and underline only on hover.
  const total = r.rows.reduce((sum, x) => sum + (Number(x.amount) || 0), 0)
  return (
    <div className="out-risks" data-output-card="risks">
      <CardShell title={sample ? 'Deals likely to slip' : `Deals in ${r.crm}`} lead={<RayaIcon name="pipeline" size="md" />} tone={n ? 'warning' : 'neutral'}
        status={sample ? { label: 'Sample', tone: 'info' } : undefined}
        facts={n > 0 ? [{ key: 'n', text: `${n} at risk` }, { key: 'sum', text: money(total) }] : undefined}
        footerMeta={sample ? <Footnote>Sample deals. Not your pipeline.</Footnote> : undefined}
        secondaryAction={sample ? <Button type="button" size="sm" variant="tonal" theme="neutral" disabled={kept} onClick={save}>{kept ? <><RayaIcon name="check" size="sm" />Saved</> : 'Save list'}</Button> : undefined}
        primaryAction={sample ? <Button type="button" size="sm" variant="solid" theme="primary" onClick={onCrm}>Run this on your CRM deals</Button>
          : n > 0 ? <Button type="button" size="sm" variant="solid" theme="primary" disabled={kept} onClick={trackThese}>{kept ? <><RayaIcon name="check" size="sm" />Tracking</> : `Track these ${n}`}</Button> : undefined}>
      {n ? <ul data-risk-list="">{r.rows.map(x => (
        <li key={x.opportunityId} data-risk-deal="">
          <div data-risk-deal-head="">
            {sample ? <span data-risk-deal-name="">{x.name}</span>
              : <button type="button" data-risk-deal-name="" onClick={() => go('/opportunities?o=' + x.opportunityId)}>{x.name}</button>}
            <span data-risk-deal-amount="">{money(x.amount)}</span>
          </div>
          {x.risks.map((k, i) => (
            <div key={k.id || i} data-risk-item="">
              <span data-risk-tag=""><RayaIcon name="flag" size="xs" />{k.title}</span>
              <p data-risk-why="">{k.why}</p>
              {k.evidence.length > 0 && <ul data-risk-evidence="" aria-label="Evidence">{k.evidence.map((e, j) => (
                <li key={j}><RayaIcon name={EV_ICON[e.kind] || 'notes'} size="xs" /><span>{evidenceLabel(e, sample ? SAMPLE_CRM : r.crm)}</span></li>
              ))}</ul>}
            </div>
          ))}
        </li>
      ))}</ul> : <p data-out-card-empty="">No open deals carry a risk flag.</p>}
      </CardShell>
    </div>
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
    <div className="out-template" data-output-card="template">
      <CardShell title={r.title} lead={who ? <Face teammate={who} size={24} dot={false} /> : <RayaIcon name="agents" size="md" />} 
        status={r.output.sample ? { label: 'Sample', tone: 'info' } : undefined}
        footerMeta={r.output.sample ? <Footnote>Sample data. Not your companies.</Footnote> : undefined}
        primaryAction={t ? <Button type="button" size="sm" variant="solid" theme="primary" onClick={() => missing ? connectThen(t) : startTemplate(t)}><RayaIcon name="play" size="sm" />{missing ? `Connect and ${give[0].toLowerCase() + give.slice(1)}` : give}</Button> : undefined}>
        <AgentOutput entry={{ output: { ...r.output, sample: false } }} when={false} />
      </CardShell>
    </div>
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
