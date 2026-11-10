import { useEffect, useMemo, useState } from 'react'
import Icon from '../icons'
import { AUTOPILOT_AFTER, OUTBOUND_RUN, SEND_MODES } from '../data'
import { accountName, agentById, opportunityById, outboundRuns, recipientOf, reviewSource, runById, sequenceById } from '../model'
import { useStore } from '../store'
import { appFor } from '../connect'
import { draftMailbox } from '../components/Sending'
import { isToday, rel } from '../time'
import { CONFIDENCE_RANK, agentBatches, batchDrafts, confidenceOf, inAgentBatch, reviewCounts, sourceLabel, sourcesText, updateLabel } from '../jobs'
import { POST_BEATS, enrollBlockIn, isEnroll, laterSteps, n, namesList, restoreHeld, runBeats, runNumbers } from '../outbound'
import { Empty, Logo, Menu, Tabs, Select, Meter, MeterStack } from '../components/ui'
import { DraftCard, UpdateCard } from '../components/Outputs'
import { ApprovalCard, SendRow, approveNote, batchConnect, cardNeeds, phaseAt, useBeatClock } from '../components/OutboundRun'
import DataTable from '../components/DataTable'
import { PageHead } from '../components/PageHead'
import Face from '../components/Face'
import { TEAMMATE, jobName, jobPath, mateOf, teammateFor, withAlias } from '../teammates'
import { CONTACT_ROLES, STAGES } from '../data'
import { NEEDS_TEXT, adminOf, canApprove, fieldLabel, gate, objectLabel, roleOf, userName } from '../admin'
import { teamCount } from './Admin'
import { journeyById, runById as journeyRunById } from '../journey'

/* Review (Proposed). Batches, drafts and CRM updates wait here until the user approves them. Nothing sends or changes before that.
   1 approval grammar for all outbound email: a run's batch and an outbound agent's first emails are each 1 card with 1 Approve,
   the same ApprovalCard as in chat. CRM updates are the same review items as the morning brief's (P10), so approving in either place is 1 action.
   Approving with no edits earns that agent an autopilot offer (AUTOPILOT_AFTER). */

const byStart = (x, y) => (Date.parse(x.startedAt) || 0) - (Date.parse(y.startedAt) || 0)
// The account a draft row names: the draft's Account, else the recipient's company.
const draftAccount = d => accountName(d.whatId) || recipientOf(d).company || ''
// A batch approved here folds to 1 line this long after it reads Sent.
const FOLD_MS = 600
// An agent batch approved here plays the same post-approval beats as a run: Approved, Sending, Sent, then 1 line.
const AGENT_POST = { approved: POST_BEATS.approved, sending: POST_BEATS.sending, sent: POST_BEATS.sent, fold: POST_BEATS.sent + FOLD_MS }
const NOT_YET = { approved: Infinity, sending: Infinity, sent: Infinity, fold: Infinity }

export function Review({ tab }) {
  const { state, go } = useStore()
  const { total } = reviewCounts(state)
  const saved = state.drafts.filter(d => d.status === 'saved').length, team = teamCount(state)
  const tabs = [
    // Counts as chips, like every other tab bar, not "(4)" (8 Nov 2026, declutter; audit open item 6). 0 shows no chip.
    { id: 'review', label: 'To review', count: total || null },
    // Team (Proposed, Admin console): Salesforce writes that wait for a manager or an admin. Managers and admins only.
    ...(team != null ? [{ id: 'team', label: 'Team', count: team || null }] : []),
    { id: 'saved', label: 'Saved', count: saved || null },
    { id: 'approved', label: 'Approved' },
    { id: 'skipped', label: 'Skipped' },
  ]
  const t = tabs.some(x => x.id === tab) ? tab : 'review'
  return (
    <>
      <PageHead title="Review" hero>
      </PageHead>
      <Tabs tabs={tabs} value={t} onChange={id => go('/review' + (id === 'review' ? '' : '?tab=' + id))} className="page-tabs scroll-tabs" />
      <div className="page-body">
        {t === 'review' && <div className="review-col"><ToReview /></div>}
        {t === 'team' && <div className="review-col"><TeamQueue /></div>}
        {t === 'saved' && <div className="review-col"><Saved /></div>}
        {t === 'approved' && <Decided status="approved" />}
        {t === 'skipped' && <Decided status="skipped" />}
      </div>
    </>
  )
}

/* Order: unlock cards, run batches, agent batches, CRM updates, other drafts (inbound, later steps, job drafts) grouped by agent.
   A batch approved on this visit stays in place through Approved and Sent, then folds to 1 line. It is gone on the next visit. */
function ToReview() {
  const { state } = useStore()
  const [here, setHere] = useState({ runs: [], agents: {} })
  const runs = outboundRuns(state).filter(r => r.status === 'awaiting' || (here.runs.includes(r.id) && ['sent', 'booked'].includes(r.status))).sort(byStart)
  const live = new Map(agentBatches(state).map(b => [b.agent.id, b]))
  const agentCards = state.agents.map(agent => live.get(agent.id) ? { ...live.get(agent.id), at: null }
    : here.agents[agent.id] ? { agent, drafts: state.drafts.filter(d => here.agents[agent.id].ids.includes(d.id)), at: here.agents[agent.id].at } : null).filter(b => b && b.drafts.length)
  // Low confidence first, so the items that most need a human are read first (Proposed, 18 Oct 2026).
  const pendingUpdates = (state.reviewItems || []).filter(u => u.status === 'pending').sort((x, y) => CONFIDENCE_RANK[confidenceOf(x).level] - CONFIDENCE_RANK[confidenceOf(y).level])
  const pending = state.drafts.filter(d => d.status === 'pending' && !d.runId && !inAgentBatch(state, d))
  const ready = state.agents.filter(a => (a.clean || 0) >= AUTOPILOT_AFTER && !a.autopilotDecided)
  // Drafts from a team thread (origin 'team') group under the teammate who drafted them.
  const groupOf = d => d.agentId || ((d.origin === 'team' || d.origin === 'journey') && d.teammateId ? 'team:' + d.teammateId : 'none')
  const groups = [...new Set(pending.map(groupOf))]
  const keepRun = id => setHere(h => ({ ...h, runs: [...h.runs, id] }))
  const keepAgent = (id, ids) => setHere(h => ({ ...h, agents: { ...h.agents, [id]: { ids, at: new Date().toISOString() } } }))
  if (!ready.length && !runs.length && !agentCards.length && !pendingUpdates.length && !pending.length) return <><TodayBars /><Empty icon="inbox" title="All clear" /></>
  return (
    <div className="stack16">
      <TodayBars />
      {ready.map(a => <UnlockCard key={a.id} a={a} />)}
      {runs.map(r => isEnroll(r) ? <EnrollBatch key={r.id} run={r} onApprove={keepRun} /> : <RunBatch key={r.id} run={r} onApprove={keepRun} />)}
      {agentCards.map(b => <AgentBatch key={b.agent.id} agent={b.agent} drafts={b.drafts} at={b.at} onApprove={keepAgent} />)}
      {pendingUpdates.length > 0 && <section className="stack16">
        <div className="review-head row gap8">
          <Logo name={appFor(state, 'crm')} size={20} />
          <b className="grow" title={`Found in ${sourcesText(pendingUpdates.map(u => reviewSource(u).kind))}`}>CRM updates</b>
        </div>
        {pendingUpdates.map(u => <UpdateCard key={u.id} u={u} origin="review" />)}
      </section>}
      {groups.map(id => <DraftGroup key={id} agent={agentById(state, id)} mate={id.startsWith('team:') ? TEAMMATE[id.slice(5)] : null} list={pending.filter(d => groupOf(d) === id)} />)}
    </div>
  )
}

/* Prepared vs approved, today (Proposed, 18 Oct 2026, after Rox's 'Answered' and 'Approved' bars, 82KLSJ1IlEQ @ 2:14).
   Done by a teammate never reads as done. Units: 1 email or 1 CRM update. Prepared: everything waiting now, plus what you approved or
   skipped today. Approved: sent drafts and applied updates decided today. Counts this browser's state only. Hidden when nothing is prepared. */
function todayNumbers(s) {
  const drafts = s.drafts || [], items = s.reviewItems || []
  const waiting = drafts.filter(d => d.status === 'pending').length + items.filter(u => u.status === 'pending').length
  const approved = drafts.filter(d => d.status === 'sent' && isToday(d.sentAt || d.decidedAt)).length + items.filter(u => u.status === 'applied' && isToday(u.decidedAt)).length
  const skipped = drafts.filter(d => d.status === 'skipped' && isToday(d.decidedAt)).length + items.filter(u => u.status === 'skipped' && isToday(u.decidedAt)).length
  return { waiting, approved, skipped, prepared: waiting + approved + skipped }
}
function TodayBars() {
  const { state } = useStore()
  const { prepared, approved, skipped, waiting } = todayNumbers(state)
  if (!prepared) return null
  return (
    <section className="today-bars" aria-label="Today">
      <div className="today-bars-row"><span className="today-bars-label">Prepared by agents</span><Meter value={1} max={1} className="tb-bar" /><b className="today-bars-count">{prepared}/{prepared}</b></div>
      <div className="today-bars-row"><span className="today-bars-label">Approved by you</span><MeterStack className="tb-bar"><Meter value={approved + skipped} max={prepared} tone="faint" /><Meter layer value={approved} max={prepared} tone="success" /></MeterStack><b className="today-bars-count">{approved}/{prepared}</b></div>
      <p className="small muted">{waiting ? `${n(waiting, 'item')} ${waiting === 1 ? 'waits' : 'wait'} for you` : 'Nothing waits for you'}{skipped ? `. ${skipped} skipped` : ''}. Today.</p>
    </section>
  )
}

/* 1 outbound run's batch, the same card as in chat. Approve sends from here and the chat card follows (1 run, 1 state).
   'Open the run' only while its chat exists: a deleted chat leaves the card, and Approve still works.
   While the card shows, the run counts as on screen (store.jsx showRun). Once it folds it does not, so the booking toast lands here. */
function RunBatch({ run, onApprove }) {
  const { state, go, dispatch, openConnect, approveOutbound, removeFromBatch, skipBatch, showRun } = useStore()
  const beats = useMemo(() => { const b = runBeats(run); return { ...b, fold: b.sent + FOLD_MS } }, [run.startedAt, run.approvedAt])
  const { t } = useBeatClock(run.startedAt, beats)
  const drafts = batchDrafts(state, run).filter(d => d.status === 'pending' || d.status === 'sent')
  const k = drafts.filter(d => d.status === 'pending').length, sent = drafts.filter(d => d.status === 'sent').length
  const chat = state.chats.some(c => c.id === run.chatId)
  const openRun = chat && <button className="link-button" onClick={() => go('/chat/' + run.chatId)}>Open the run</button>
  const folded = !!run.approvedAt && t >= beats.fold
  useEffect(() => folded ? undefined : showRun(run.id), [run.id, folded])
  const booked = runNumbers(run, state).booked
  if (folded) return (
    <div className="review-folded row gap8 wrap" role="status"><Icon name="checkCircle" className="ok" />
      <span className="grow min-width-0">Sent {n(sent, 'email')}. {run.status === 'booked' ? `${OUTBOUND_RUN.agent} booked ${n(booked, 'meeting')}.` : 'Replies and bookings land in the run.'}</span>{openRun}</div>
  )
  const via = run.via || appFor(state, 'email'), from = run.from || state.conn?.[via]?.accountEmail || state.user.Email
  return (
    <section className="stack16" aria-label={OUTBOUND_RUN.agent}>
      <div className="review-head row gap8 wrap">
        <Face teammate={TEAMMATE.sachin} size={24} state="waiting" words="needs your approval" />
        <b>{OUTBOUND_RUN.agent}</b><span className="muted small">{OUTBOUND_RUN.job}</span>
        {openRun}
        <span className="grow" />
      </div>
      <ApprovalCard drafts={drafts} from={from} via={via} phase={phaseAt(run, beats, t)} needs={cardNeeds(state)} note={approveNote(state, k)}
        onConnect={need => openConnect(batchConnect(need, k))} onApprove={() => { onApprove(run.id); approveOutbound(run.id, 'review') }}
        onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })} onRemove={id => removeFromBatch(run.id, id)} onSkip={() => skipBatch(run.id)} />
      {run.approvedAt && t >= beats.sending && <SendRow via={via} from={from} count={sent} t={t} beats={beats} />}
    </section>
  )
}

/* 1 enroll batch from People (Proposed): the same record, ApprovalCard and store actions as a run's batch (approveOutbound,
   removeFromBatch, skipBatch). Email only: nothing books, so the card asks for email and nothing else.
   Approve sends the pending drafts, adds them to the sequence's Enrolled count and moves their People rows to step 1. The agent that
   runs the sequence, if any, counts it as 1 approval toward autopilot (its meter shows here). Approved here, the card plays Approved,
   Sending and Sent, then folds to 1 line, like an agent batch.
   A sequence paused after the batch was written, or whose agent is paused, sends nothing: the card says why and keeps Approve
   disabled (outbound.js enrollBlockIn, the rule People's menu and the store read). Each subject is the sequence's step 1, so the note
   says so and names anyone who got the plain subject instead (enrollDraft swap). */
function EnrollBatch({ run, onApprove }) {
  const { state, go, dispatch, openConnect, approveOutbound, removeFromBatch, skipBatch } = useStore()
  const at = run.approvedAt || null, beats = at ? AGENT_POST : NOT_YET
  const { t } = useBeatClock(at, beats)
  const drafts = batchDrafts(state, run).filter(d => d.status === 'pending' || d.status === 'sent')
  const k = drafts.filter(d => d.status === 'pending').length, sent = drafts.filter(d => d.status === 'sent').length
  const q = sequenceById(state, run.sequenceId), name = q?.name || run.sequenceName
  const agent = agentById(state, run.agentId) || state.agents.find(g => g.kind !== 'custom' && g.sequenceId === run.sequenceId)
  // From: the address a sent batch recorded, else the sequence's own mailbox (Sending.jsx draftMailbox, 18 Oct 2026).
  const via = run.via || appFor(state, 'email'), from = run.from || (drafts[0] ? draftMailbox(state, drafts[0]) : state.conn?.[via]?.accountEmail || state.user.Email)
  const needs = cardNeeds(state, ['email'])
  const block = at ? null : enrollBlockIn(state, run.sequenceId)
  const openSeq = q ? () => go('/sequences/' + q.id) : null
  if (at && t >= beats.fold) return (
    <div className="review-folded row gap8 wrap" role="status"><Icon name="checkCircle" className="ok" />
      <span className="grow min-width-0">Sent {n(sent, 'email')}. {sent === 1 ? '1 person is' : `${sent} people are`} at step 1 of {name}.</span>
      {openSeq && <button className="link-button" onClick={openSeq}>Open play</button>}</div>
  )
  const swapped = drafts.filter(d => d.status === 'pending' && d.swap && d.swap.to === d.subject).map(d => recipientOf(d).name)
  const subj = swapped.length ? `${namesList(swapped)} got a plain subject. The sample data does not back step 1's.` : ''
  const note = `Sends from ${needs.length ? 'your address' : from} and adds ${k === 1 ? 'this person' : 'them'} to ${name}. ${subj} ${laterSteps(q)}`.replace(/  +/g, ' ').trim()
  const approve = () => { if (needs.length || block || !k) return; onApprove(run.id); approveOutbound(run.id, 'review') }
  return (
    <section className="stack16" aria-label={name}>
      <div className="review-head row gap8 wrap">
        {agent ? <Face teammate={teammateFor(agent)} size={24} state="waiting" words="needs your approval" /> : <Icon name="send" className="muted" />}
        {openSeq ? <button className="link-button" onClick={openSeq}><b>{name}</b></button> : <b>{name}</b>}
        <span className="grow" />
        {agent && agent.sendMode !== 'all' && <AutopilotProgress clean={agent.clean} />}
      </div>
      <ApprovalCard drafts={drafts} from={from} via={via} name={name} per="person" phase={at ? phaseAt(null, beats, t) : 'awaiting'} needs={needs} block={block} note={note}
        onConnect={need => openConnect(batchConnect(need, k, 'enroll'))} onApprove={approve} onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })}
        onRemove={id => removeFromBatch(run.id, id)} onSkip={() => skipBatch(run.id)} />
      {at && t >= beats.sending && <SendRow via={via} from={from} count={sent} t={t} beats={beats} />}
    </section>
  )
}

/* 1 outbound job's pending step-1 drafts as 1 batch: the seeded NY drafts, or a wizard job's first emails.
   Approve sends all of them and counts as 1 approval toward autopilot. Remove from batch and Skip skip drafts. Email only: no booking. */
function AgentBatch({ agent, drafts, at, onApprove }) {
  const { state, go, dispatch, notify, openConnect } = useStore()
  const beats = at ? AGENT_POST : NOT_YET
  const { t } = useBeatClock(at, beats)
  const pending = drafts.filter(d => d.status === 'pending'), k = pending.length, ids = pending.map(d => d.id)
  const via = appFor(state, 'email'), from = drafts[0] ? draftMailbox(state, drafts[0]) : state.conn?.[via]?.accountEmail || state.user.Email
  const needs = cardNeeds(state, ['email'])
  const approve = () => {
    if (needs.length || !k) return
    onApprove(agent.id, ids)
    dispatch({ type: 'draftBatchApprove', ids, agentId: agent.id, edited: pending.some(d => d.edited), origin: 'review' })
    notify(`${n(k, 'email')} sent. Sending is simulated.`)
  }
  const skipAll = () => { ids.forEach(id => dispatch({ type: 'draftSkip', id })); notify('Skipped. Nothing was sent.') }
  const removed = id => { const d = drafts.find(x => x.id === id); return (d && recipientOf(d).name) || 'That email' }
  return (
    <section className="stack16" aria-label={`${mateOf(state, agent).name}, ${jobName(agent)}`}>
      <div className="review-head row gap8 wrap">
        <Face teammate={teammateFor(agent)} size={24} state="waiting" words="needs your approval" />
        <button className="link-button" onClick={() => go(jobPath(agent))}><b>{mateOf(state, agent).name}</b></button><span className="muted small">{jobName(agent)}</span>
        <span className="grow" />
        {agent.sendMode !== 'all' && <AutopilotProgress clean={agent.clean} />}
      </div>
      {at && t >= beats.fold ? <div className="review-folded row gap8" role="status"><Icon name="checkCircle" className="ok" /><span className="grow min-width-0">Sent {n(drafts.length, 'email')}. Replies come to you.</span></div> : <>
        <ApprovalCard drafts={drafts} from={from} via={via} phase={at ? phaseAt(null, beats, t) : 'awaiting'} needs={needs}
          note={`Sends from ${needs.length ? 'your address' : from}. Replies come to you.`}
          onConnect={need => openConnect(batchConnect(need, k))} onApprove={approve} onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })}
          onRemove={id => { dispatch({ type: 'draftSkip', id }); notify(`${removed(id)} is out of this batch.`) }} onSkip={skipAll} />
        {at && t >= beats.sending && <SendRow via={via} from={from} count={drafts.length} t={t} beats={beats} />}
      </>}
    </section>
  )
}

/* Pending drafts that are not a batch (inbound, later steps, job drafts), 1 card each.
   The meter counts approvals with no edits toward the autopilot offer. It is hidden once the job sends every step on its own. */
function DraftGroup({ agent, mate, list }) {
  const { state, go } = useStore()
  if (!agent && mate) return (
    <section className="stack16">
      <div className="review-head row gap8 wrap">
        <Face teammate={withAlias(state, mate)} size={24} state="waiting" words="needs your approval" />
        {list[0].origin === 'journey' ? <><button className="link-button" onClick={() => go('/journeys/r/' + list[0].journeyRunId)}><b>{withAlias(state, mate).name}</b></button><span className="muted small">From a journey</span></>
          : <><button className="link-button" onClick={() => go('/team-thread/' + list[0].teamThreadId)}><b>{withAlias(state, mate).name}</b></button><span className="muted small">From a team thread</span></>}
      </div>
      {list.map(d => <DraftCard key={d.id} draft={d} mode="review" />)}
    </section>
  )
  return (
    <section className="stack16">
      <div className="review-head row gap8 wrap">
        {agent ? <Face teammate={teammateFor(agent)} size={24} state="waiting" words="needs your approval" /> : <Icon name="mail" className="muted" />}
        {agent ? <><button className="link-button" onClick={() => go(jobPath(agent))}><b>{mateOf(state, agent).name}</b></button><span className="muted small">{jobName(agent)}</span></> : <b>Drafts</b>}
        <span className="grow" />
        {agent && agent.sendMode !== 'all' && <AutopilotProgress clean={agent.clean} />}
      </div>
      {list.map(d => <DraftCard key={d.id} draft={d} mode="review" />)}
    </section>
  )
}

// '3 of 5 approvals with no edits', with 5 segments.
function AutopilotProgress({ clean = 0 }) {
  const k = Math.min(clean || 0, AUTOPILOT_AFTER)
  return (
    <span className="row gap8 small muted" role="img" aria-label={`${k} of ${AUTOPILOT_AFTER} clean approvals`} title={`${k} of ${AUTOPILOT_AFTER} clean approvals to autopilot`}>
      <span className="autopilot-step-dots" aria-hidden="true">{Array.from({ length: AUTOPILOT_AFTER }, (_, i) => <i key={i} className={i < k ? 'on' : ''} />)}</span>
      {k}/{AUTOPILOT_AFTER}
    </span>
  )
}

/* Earned autopilot (Proposed). 3 options with their trade-offs, preselected to the agent's current send mode.
   An outbound agent's approvals are batches (1 Approve each), so its card counts batches. */
function UnlockCard({ a }) {
  const { state, dispatch, notify } = useStore()
  const [mode, setMode] = useState(a.sendMode || 'review')
  useEffect(() => setMode(a.sendMode || 'review'), [a.sendMode])
  const save = () => {
    const m = SEND_MODES.find(x => x.id === mode)
    dispatch({ type: 'agentMode', id: a.id, mode })
    dispatch({ type: 'agentUpdate', id: a.id, patch: { autopilotDecided: true } })
    notify(mode === 'review' ? `Review mode stays on for ${jobName(a)}.` : `${m.label} is on for ${jobName(a)}.`)
  }
  return (
    <section className="card unlock-card">
      <div className="row gap8"><Face teammate={teammateFor(a)} size={32} state="waiting" words="needs your call on autopilot" /><b className="grow">{mateOf(state, a).name} is ready for more on {jobName(a)}. {AUTOPILOT_AFTER} {a.kind === 'outbound' ? 'batches' : 'drafts'} approved with no edits.</b>
        </div>
      <div className="mt8"><AutopilotProgress clean={a.clean} /></div>
      <div className="stack0 mt12" role="radiogroup" aria-label={`Send mode for ${jobName(a)}`}>{SEND_MODES.map(m => (
        <label key={m.id} className={'outbound-mode-option' + (mode === m.id ? ' on' : '')}>
          <input type="radio" name={'mode-' + a.id} checked={mode === m.id} onChange={() => setMode(m.id)} />
          <span className="grow min-width-0"><b>{m.label}</b><small className="muted">{m.desc}</small></span>
        </label>
      ))}</div>
      <div className="row gap8 mt12"><span className="grow" /><button className="btn primary" onClick={save}>Save</button></div>
    </section>
  )
}

/* Review > Team (Proposed, Admin console): every pending Salesforce write that needs a manager's or an admin's approval, across the team.
   Each card: who asked, the teammate, the record and field, old to new. Approve writes it (and logs it). The menu has Edit and Skip.
   Approve is blocked while writes are paused, when the field is no longer writable, or when the rule needs an admin and you are a manager. */
function TeamQueue() {
  const { state } = useStore()
  const list = adminOf(state).queue.filter(q => q.status === 'pending')
  if (!list.length) return <Empty icon="people" title="Nothing waits for the team." body="Salesforce writes that need a manager or admin wait here." />
  return <div className="stack16">{list.map(q => <TeamCard key={q.id} q={q} />)}</div>
}
const valText = v => v == null || v === '' ? 'empty' : String(v)
function TeamCard({ q }) {
  const { state, dispatch, notify } = useStore()
  const [edit, setEdit] = useState(null)
  const g = gate(state, q.object, q.field), can = canApprove(roleOf(state), q.approver)
  const why = g.paused ? g.why : !g.ok ? g.why : !can ? `${NEEDS_TEXT[q.approver]}. You are a ${roleOf(state) === 'manager' ? 'manager' : 'member'}.` : null
  const v = edit ?? q.newValue
  const approve = () => { if (why) return notify(why); dispatch({ type: 'admQueueApprove', id: q.id, value: v }); notify(`Approved. Written to Salesforce${state.admin?.org?.env === 'sandbox' ? ' (sandbox)' : ''}.`) }
  const skip = () => { dispatch({ type: 'admQueueSkip', id: q.id }); notify('Skipped. Nothing was written.') }
  const opts = q.field === 'StageName' ? STAGES : q.field === 'Role' ? CONTACT_ROLES : null
  const tm = q.teammateId && withAlias(state, TEAMMATE[q.teammateId])
  return (
    <section className="card out-card admin-qcard">
      <div className="row gap8 wrap">
        <span className="avatar">{userName(state, q.requestedBy)[0]}</span>
        <span className="grow min-width-0"><b className="truncate">{userName(state, q.requestedBy)}</b><small className="muted truncate">{tm ? `${tm.name} found it · ` : ''}asked {rel(q.createdAt)}</small></span>
        <span className="status paused">{NEEDS_TEXT[q.approver]}</span>
      </div>
      <p className="mt12"><b>{fieldLabel(q.field)}</b> <span className="muted">on {q.recordName} ({objectLabel(q.object)})</span></p>
      <p className="admin-diff mt8"><span className="muted">{q.op === 'create' ? 'New record' : valText(q.oldValue)}</span><Icon name="arrowR" className="faint" /><b>{valText(v)}</b>{(q.edited || edit != null) && <span className="status">Edited</span>}</p>
      {edit != null && <label className="row gap8 wrap mt12 update-edit"><span className="small muted">New value</span>
        {q.field === 'CloseDate' ? <input type="date" className="input date" value={edit} onChange={e => setEdit(e.target.value)} />
          : opts ? <Select className="pill-select" value={edit} onChange={e => setEdit(e.target.value)}>{opts.map(x => <option key={x}>{x}</option>)}</Select>
          : <input className="input" value={edit} onChange={e => setEdit(e.target.value)} />}
        <button className="link-button admin-tap" onClick={() => setEdit(null)}>Cancel edit</button></label>}
      {why && <p className="small mt12 row top gap6 admin-warn"><Icon name={g.paused ? 'pause' : 'info'} />{why}</p>}
      <div className="row gap8 wrap out-actions">
        <span className="grow" />
        <Menu align="right" width={180} items={[{ label: 'Edit', icon: 'edit', onClick: () => setEdit(valText(q.newValue) === 'empty' ? '' : String(q.newValue)) }, { label: 'Skip', icon: 'x', onClick: skip }]}
          trigger={({ toggle, open }) => <button className="icon-button admin-tap" aria-label={`More for ${fieldLabel(q.field)} on ${q.recordName}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dotsH" /></button>} />
        <button className="btn primary" disabled={!!why} title={why || undefined} onClick={approve}><Icon name="check" />Approve</button>
      </div>
    </section>
  )
}

/* Drafts saved from jobs. Send from my inbox asks for email if needed, then confirms in place.
   A draft sent from here stays on the list until the tab is left, so its 'Sent at' line is seen. */
function Saved() {
  const { state } = useStore()
  const [shown] = useState(() => state.drafts.filter(d => d.status === 'saved').map(d => d.id))
  const list = state.drafts.filter(d => d.status === 'saved' || (d.status === 'sent' && shown.includes(d.id)))
  if (!list.length) return <Empty icon="mail" title="No saved drafts." body="Drafts you save from a job wait here." />
  return (
    <div className="stack16">{list.map(d => {
      const k = state.kept.find(x => x.draftId === d.id)
      return <DraftCard key={d.id} draft={d} job={d.jobId} chatId={k?.chatId} msgId={k?.messageId} />
    })}</div>
  )
}

/* Approved: sent drafts, applied CRM updates and 1 row per sent run (the leads it added). Skipped: drafts, updates and skipped runs.
   A skipped run is 1 row with Restore, not its drafts. A draft removed from a batch is its own row: Restore while its run still waits. */
function Decided({ status }) {
  const { state, dispatch, notify, go, restoreBatch } = useStore()
  const approved = status === 'approved'
  const runOf = id => runById(state, id)
  // Who: the teammate, then the job ('Outbound Prospector, NY AI Startup CTOs').
  const agentName = id => { const g = agentById(state, id); return g ? `${mateOf(state, g).name}, ${jobName(g)}` : null }
  // Who wrote the draft: the run agent or the enroll batch's sequence, another agent, a meeting's follow-up (Meetings > Follow-up) or a job in chat.
  const draftFrom = d => d.runId ? (isEnroll(runOf(d.runId)) ? runOf(d.runId).sequenceName : OUTBOUND_RUN.agent) : d.origin === 'agent' ? agentName(d.agentId) || 'An agent' : d.origin === 'step' ? `${sequenceById(state, d.sequenceId)?.name || 'Sequence'}, step ${d.step}` : d.origin === 'meeting' ? 'Meeting follow-up' : d.origin === 'triage' ? 'Inbox triage' : d.origin === 'health' ? 'Customer health' : d.origin === 'journey' ? `${journeyById(state, journeyRunById(state, d.journeyRunId)?.journeyId)?.name || 'A'} journey` : 'Job'
  const openChat = r => state.chats.some(c => c.id === r.chatId) ? () => go('/chat/' + r.chatId) : null
  const drafts = state.drafts.filter(d => d.status === (approved ? 'sent' : 'skipped') && !(d.runId && runOf(d.runId)?.status === 'skipped')).map(d => ({
    key: d.id, kind: 'draft', id: d.id, item: `Email to ${recipientOf(d).names}`, account: draftAccount(d),
    detail: d.subject, from: draftFrom(d), at: d.sentAt || d.decidedAt || d.createdAt,
    restore: !approved && (!d.runId || runOf(d.runId)?.status === 'awaiting') && !restoreHeld(state, d) ? () => { dispatch({ type: 'draftRestore', id: d.id }); notify('Back in To review') } : null,
  }))
  const runs = outboundRuns(state).filter(r => approved ? ['sent', 'booked'].includes(r.status) : r.status === 'skipped').map(r => {
    // An enroll batch from People: 1 row per batch, named by its sequence. It opens the sequence while it exists.
    if (isEnroll(r)) {
      const open = sequenceById(state, r.sequenceId) ? () => go('/sequences/' + r.sequenceId) : null
      const k = batchDrafts(state, r).filter(d => d.status === (approved ? 'sent' : 'skipped')).length
      return approved
        ? { key: r.id, kind: 'run', id: r.id, item: `Enrolled ${n(k, 'person', 'people')} in ${r.sequenceName}`, account: '', detail: `From 1 approval of ${n(k, 'email')}. Sending is simulated.`, from: r.sequenceName, at: r.approvedAt, open }
        : { key: r.id, kind: 'run', id: r.id, item: `${r.sequenceName}: ${n(k, 'email')}`, account: '', detail: 'Skipped. Nothing was sent.', from: r.sequenceName, at: r.decidedAt || r.readyAt, open, restore: () => restoreBatch(r.id) }
    }
    if (!approved) {
      const k = batchDrafts(state, r).filter(d => d.status === 'skipped').length
      return { key: r.id, kind: 'run', id: r.id, item: `${OUTBOUND_RUN.agent}: ${n(k, 'email')}`, account: '', detail: 'Skipped. Nothing was sent.', from: OUTBOUND_RUN.agent, at: r.decidedAt || r.readyAt, open: openChat(r), restore: () => restoreBatch(r.id) }
    }
    // The leads this approval added: 1 per email sent. The ones that don't fit never had an email, so they never leave Raya.
    // Once the replies land, the same row names the meetings they booked.
    const nums = runNumbers(r, state), k = nums.emailed, crm = r.dest && r.dest !== 'Raya', booked = nums.booked ? ` and booked ${n(nums.booked, 'meeting')}` : ''
    // A CRM write is simulated, like the send and the booking, and the row says so.
    return { key: r.id, kind: 'run', id: r.id, item: (crm ? `Added ${n(k, 'lead')} to ${r.dest}` : `Saved ${n(k, 'lead')} in Raya`) + booked, account: '', detail: `From 1 approval of ${n(k, 'email')}.${crm ? ` Writing to ${r.dest} is simulated.` : ''}`, from: OUTBOUND_RUN.agent, at: r.approvedAt, open: openChat(r) }
  })
  const updates = (state.reviewItems || []).filter(u => u.status === (approved ? 'applied' : 'skipped')).map(u => {
    const o = opportunityById(state, u.whatId)
    return { key: u.id, kind: 'update', id: u.id, item: `Update: ${updateLabel(u)}`, account: accountName(o?.AccountId) || o?.Name || '', detail: `Source: ${sourceLabel(u)}`, from: 'Found by Raya', at: u.decidedAt || u.createdAt,
      restore: approved ? null : () => { dispatch({ type: 'updateRestore', id: u.id }); notify('Back in To review') } }
  })
  const rows = [...runs, ...drafts, ...updates]
  if (!rows.length) return <Empty icon={approved ? 'checkCircle' : 'x'} title={approved ? 'Nothing approved yet' : 'Nothing skipped'} />
  return (
    <DataTable id={approved ? 'review-done' : 'review-skipped'} rows={rows} rowKey={r => r.key} first={FIRST} columns={COLS} initialSort={{ k: 'when', dir: -1 }}
      onRow={r => r.open?.()} rowClass={r => r.open ? '' : 'static'}
      exportName={approved ? 'review-approved' : 'review-skipped'} empty={approved ? 'Nothing approved yet.' : 'Nothing skipped.'}
      actions={approved ? undefined : r => r.restore ? <Menu align="right" width={160} items={[{ label: 'Restore', icon: 'refresh', onClick: r.restore }]}
        trigger={({ toggle }) => <button className="icon-button sm" aria-label={'Options for ' + r.item} onClick={toggle}><Icon name="dots" /></button>} /> : null} />
  )
}

const KIND_ICON = { draft: 'mail', run: 'send', update: 'record' }
const FIRST = { k: 'item', label: 'Item', icon: 'inbox', w: 300, sort: r => r.item, cell: r => <span className="row gap8 min-width-0"><Icon name={KIND_ICON[r.kind]} className="faint" /><b className="truncate">{r.item}</b></span> }
const COLS = [
  { k: 'account', label: 'Company', icon: 'building', w: 170, sort: r => r.account, cell: r => <span className="truncate">{r.account}</span> },
  { k: 'detail', label: 'Detail', icon: 'notes', w: 280, sort: r => r.detail, cell: r => <span className="truncate muted">{r.detail}</span> },
  { k: 'from', label: 'From', icon: 'agents', w: 180, sort: r => r.from, cell: r => <span className="truncate">{r.from}</span> },
  { k: 'when', label: 'When', icon: 'clock', w: 130, sort: r => r.at, csv: r => rel(r.at), cell: r => <span className="muted">{rel(r.at)}</span> },
]

