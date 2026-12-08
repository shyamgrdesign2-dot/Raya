import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { NEEDS, TRUST } from '../data'
import { FallibleNote } from '../components/ui/fallible-note'
import { agentRunLog, outboundRuns, recipientOf } from '../model'
import { AGENT_REPLY_MS, AGENT_RUN_MS, useStore } from '../store'
import { Choices, Composer, Empty, Menu, Modal, MoreMenu, Toggle, useFootSpace } from '../components/ui'
import Face, { StateDot } from '../components/Face'
import { AgentOutput } from '../components/Outputs'
import { SkillRunCard } from '../components/SkillRun'
import { UserLine } from '../components/Assist'
import { ApprovalCard, approveNote, batchConnect, cardNeeds } from '../components/OutboundRun'
import { draftMailbox } from '../components/Sending'
import { sendCheck } from '../deliverability'
import { PageHead } from '../components/PageHead'
import { canAccessJob, visibleJobs } from '../features/agents-pilot/job-access'
import { flags } from '../app/flags'
import { HeaderStatusTag } from '../components/patterns/card-shell'
import { Icon as RayaIcon } from '../components/icons'
import { Button } from '../components/ui/button'
import { ConversationHeader } from '../features/conversations/conversation'
import { ThisRun } from './Agents'
import { nextWords, settingsPath } from '../agentChat'
import { SOURCE_WORDS, canDo, firstTask, meetOf, nameOptions, readyLine, sourceOf } from '../meet'
import { mentionList } from '../mentions'
import { appFor, has, missingNeeds, needWord } from '../connect'
import { batchDrafts, inAgentBatch, runBatches } from '../jobs'
import { enrollBlockIn, isEnroll, n } from '../outbound'
import { fmtClock, fmtDuration, fmtShortDay, isToday, rel } from '../time'
import { outOfCredits } from '../billing'
import { hiredAll } from '../handoff'
import { TEAM, TEAMMATE, jobName, jobStatus, jobsOf, rolesOf, teamOf, teamPath, teammateIdFor, withAlias, worst, mateOf } from '../teammates'

/* Teammate chat (Proposed), #/team/<id>: 1 thread per teammate, across every job they own (a job is an Agent record). Like a chat
   app's 1 thread per person. Settings per job stay 1 click away (#/agents/a/<id>/settings, from the job pills).
   1 timeline, oldest first: the intro (computed, never stored), each job's earlier seeded runs, run outputs (agentRunLog), the run
   job's last run, each job's own lines (agent.thread) and the teammate-level lines (state.team[id].thread). A teammate with more than
   1 job tags every job line with its job. At the end, live, per job: what waits for approval, a missing need, a run in progress, typing.
   Replies are mocked by keyword rules (agentChat.js per job, teamChat.js across jobs). Approving here uses Review's card and store
   actions, so counts move together. ?job=<id> focuses that job's pill (old #/agents/a/<id> links land here). */

const ms = iso => Date.parse(iso) || 0
/* Above the composer while the teammate has the last word: up to 4 suggestions, or the ones its last reply offered.
   [label, icon, page]. An outbound or inbound job works through its sequence, so it offers Review and a rule, not Run now or a
   schedule. An event job ('When a form is submitted') keeps its trigger, so it offers a rule instead of a schedule. */
const CHIPS = (a, waiting) => {
  const seq = a.kind !== 'custom' && !a.fromRun, clock = a.kind === 'custom' && !/^(When|After|Before) /.test(a.schedule || '')
  return [!seq && ['Run now', 'play'], ['What did you find?', 'search'], seq && waiting && ['Open Review', 'inbox', '/review'],
    clock ? ['Change the schedule', 'clock'] : ['Add a rule', 'notes'], a.status === 'running' ? ['Pause', 'pause'] : ['Resume', 'toggleIc']].filter(Boolean)
}
// A teammate with more than 1 job: the line goes to the teammate, who asks 'Which job?' when it could mean any of them.
const TEAM_CHIPS = (jobs, waiting) => [['What did you find?', 'search'], jobs.some(a => a.kind === 'custom') && ['Run now', 'play'], waiting && ['Open Review', 'inbox', '/review'],
  ['Add a rule', 'notes'], jobs.some(a => a.status === 'running') ? ['Pause', 'pause'] : ['Resume', 'toggleIc']].filter(Boolean)

// Old #/agents/a/<id> links (the per-agent thread) open the job's teammate, focused on that job. replace: Back skips the old link.
const modernConversation = flags.shell && flags.pages.chat
const canOpenJob = (job, userId) => !modernConversation || canAccessJob(job, userId)

export function AgentChat({ id }) {
  const { state } = useStore()
  const a = state.agents.find(x => x.id === id && canOpenJob(x, state.user.Id))
  useEffect(() => { if (a) window.location.replace('#' + teamPath(teammateIdFor(a)) + '?job=' + a.id) }, [a?.id])
  if (!a) return <><PageHead back="/agents" title="Job not found" /><Empty title="This job was removed" body="Its agent keeps their other jobs." /></>
  return null
}

export function TeammateChat({ id, focus }) {
  const { state, go } = useStore()
  const t = withAlias(state, TEAMMATE[id]), jobs = t ? jobsOf(state, id).filter(job => canOpenJob(job, state.user.Id)) : []
  if (!t) return <><PageHead back="/agents" title="Agent not found" /><Empty title="No agent by that name" /></>
  if (!jobs.length) return (
    <>
      {modernConversation ? <ConversationHeader title={t.name} icon="agent" back="/agents" backLabel="All agents" /> : <PageHead back="/agents" title={t.name} />}
      <div className="page-body">
        <div className="empty"><Face teammate={t} size={64} dot={false} /><h3>{t.name} is not on your team yet</h3><p className="muted">{t.persona}</p>
          <div className="row gap8 center mt16">{rolesOf(id).length > 0 ? <button className="btn primary" onClick={() => go('/agents/explore?q=' + t.name)}>See {t.name}'s jobs</button> : <span className="muted">No jobs for {t.name} yet.</span>}</div>
        </div>
      </div>
    </>
  )
  return <Thread t={t} jobs={jobs} focus={focus} />
}

// A job's tag on a line, for a teammate with more than 1 job: its dot and its name.
function JobTag({ state, a, pending }) {
  const st = jobStatus(state, a, pending)
  return <span className="job-tag"><StateDot state={st.state} words={`${jobName(a)}, ${st.words}`} />{jobName(a)}</span>
}

function Thread({ t, jobs, focus }) {
  const { state, route, dispatch, go, notify, agentPending, agentTyping, agentAsk, teammateAsk, teamTyping, pickJob, runAgent, runJob, command, wouldAct } = useStore()
  const [deleting, setDeleting] = useState(null), [looping, setLooping] = useState(false)
  const end = useRef(), foot = useRef(), input = useRef()
  const multi = jobs.length > 1, only = multi ? null : jobs[0]
  /* The first meeting (meet.js): started on the first open of a teammate never met, right after hiring or later. It replaces the
     computed intro lines. Until its offer is answered or dismissed, the suggestions above the composer wait. */
  const meet = meetOf(state, t.id), meeting = !meet || (meet.offer == null)
  useEffect(() => { if (!meet) dispatch({ type: 'teamMeet', id: t.id, patch: { at: new Date().toISOString(), jobId: (jobs.find(a => a.id === focus) || jobs[0]).id, step: 'name' } }) }, [t.id, !!meet])
  const meetJob = jobs.find(a => a.id === meet?.jobId) || jobs[0]
  const statuses = jobs.map(a => jobStatus(state, a, agentPending)), face = worst(statuses.map(x => x.state))
  const typing = !!teamTyping[t.id] || jobs.some(a => agentTyping[a.id])
  const tag = a => multi ? <JobTag state={state} a={a} pending={agentPending} /> : null
  const items = [], live = []
  let waitingAny = false, waitingCount = 0
  for (const a of jobs) {
    const pending = !!agentPending[a.id], seq = a.kind !== 'custom' && !a.fromRun
    const need = missingNeeds(state, a.needs)[0]
    const log = agentRunLog(state, a.id), thread = a.thread || [], earlier = (a.counts?.runs || 0) - log.length, last = thread.at(-1)
    const lastRun = a.lastRunId ? outboundRuns(state).find(r => r.id === a.lastRunId) || null : null
    // What waits for this job's approval: its step-1 batch (an outbound job), single drafts, and the run or enroll batches it sends.
    const mine = state.drafts.filter(d => d.status === 'pending' && !d.runId && d.origin === 'agent' && d.agentId === a.id)
    const batch = mine.filter(d => inAgentBatch(state, d)), singles = mine.filter(d => !inAgentBatch(state, d))
    const runs = runBatches(state).filter(r => isEnroll(r) ? a.kind !== 'custom' && !!a.sequenceId && a.sequenceId === r.sequenceId : !!a.fromRun)
    const waiting = mine.length > 0 || runs.length > 0
    waitingAny = waitingAny || waiting
    waitingCount += mine.length + runs.reduce((k, r) => k + batchDrafts(state, r).filter(d => d.status === 'pending').length, 0)
    items.push(
      ...(earlier > 0 ? [{ at: ms(a.createdAt), job: a, el: <p key={'e' + a.id} className="muted row gap8 wrap">{tag(a)}<span title="Output not recorded">{n(earlier, 'earlier run')}</span></p> }] : []),
      ...log.map((r, i) => ({ at: ms(r.at), job: a, el: <RunMsg key={'r' + (r.id || i + r.at)} r={r} first={i === 0} tag={tag(a)} job={a} /> })),
      ...(lastRun ? [{ at: ms(lastRun.approvedAt || lastRun.startedAt), job: a, el: <div key={'last' + a.id} className="answer run-answer">{tag(a)}<p>Here's my last run.</p><ThisRun run={lastRun} /></div> }] : []),
      ...thread.map(m => ({ at: ms(m.createdAt), job: a, m, el: m.role === 'user' ? <UserLine key={m.id} m={m} /> : <AgentMsg key={m.id} a={a} m={m} tag={tag(a)} /> })),
    )
    // The need is asked for once at the end, unless the job's last reply already asked for it.
    const askNeed = need && !(last?.role === 'agent' && last.need === need) && !(meeting && a.id === meetJob.id)
    if (waiting) live.push(<Waiting key={'w' + a.id} a={a} batch={batch} singles={singles} runs={runs} tag={tag(a)} />)
    if (askNeed) live.push(<div key={'n' + a.id} className="answer">{tag(a)}<p>I need your {needWord(need)} to {seq ? 'send' : 'run'}{multi ? ` ${jobName(a)}` : ''}.</p><NeedAsk a={a} need={need} /></div>)
    if (pending) live.push(<WorkTrace key={'p' + a.id} a={a} ms={AGENT_RUN_MS} run label={multi ? jobName(a) : null} />)
  }
  // Out of credits (Proposed, Demo credits): a job that runs on demand cannot start. The CTA closes the loop on Billing.
  const noCredits = outOfCredits(state) && jobs.some(a => a.kind === 'custom' || a.fromRun)
  if (noCredits) live.push(<div key="credits" className="answer"><p className="pref-warn row gap8 wrap"><Icon name="wallet" /><span className="grow"><b>Out of credits.</b> {t.name} can't start a run until you add credits.</span><button className="btn sm" onClick={() => go('/settings/billing?from=out_of_credits&back=' + encodeURIComponent(teamPath(t.id)))}>Add credits</button></p></div>)
  for (const m of state.team?.[t.id]?.thread || []) items.push({ at: ms(m.createdAt), m, team: true, el: m.role === 'user' ? <UserLine key={m.id} m={m} /> : <TeamMsg key={m.id} t={t} m={m} jobs={jobs} onPick={jobId => pickJob(t.id, m.id, jobId)} /> })
  items.sort((x, y) => x.at - y.at)
  // The suggestions follow the last line: a job's reply offers its own chips for that job, else the teammate's.
  const lastItem = items.filter(x => x.m).at(-1), lastM = lastItem?.m
  const chips = typing || meeting || lastM?.role === 'user' || (lastM?.ask && !lastM.pickedId) || (isQuestion(lastM) && !lastM.pickedId) ? null
    : lastM?.chips?.length && lastItem.job ? lastM.chips.map(c => [c, null, null, lastItem.job])
    : only ? CHIPS(only, waitingAny) : TEAM_CHIPS(jobs, waitingAny)
  // A chip used from the keyboard unmounts, so focus moves to the composer. A tap does not, so a phone keyboard stays down.
  // Ask only (the composer mode): a line that would draft, send or run is declined, not handed to a job.
  const say = m => dispatch(only ? { type: 'agentSay', id: only.id, message: m } : { type: 'teamSay', id: t.id, message: m })
  const decline = text => { say({ role: 'user', text }); say({ role: 'agent', text: 'Ask only is on, so I changed nothing. Switch the mode to Agent and send it again to have me do this.' }) }
  const ask = (text, o) => o?.mode === 'ask' && wouldAct(text) ? decline(text) : only ? agentAsk(only.id, text) : teammateAsk(t.id, text)
  const chip = (e, [c, , to, job]) => { if (to) return go(to); job ? agentAsk(job.id, c) : ask(c); if (!e.detail) foot.current?.querySelector('textarea')?.focus() }
  /* The newest line scrolls into view as it lands. The end marker's scroll-margin (the composer's height plus 16px, styles.css)
     keeps it clear of the composer, which floats over the thread's end. When the composer grows (the chips come back), the thread
     follows only if you were already at the end. */
  const toEnd = () => { if (!route.query.run) end.current?.scrollIntoView({ block: 'end' }) }
  useEffect(toEnd, [items.length, typing, live.length, meet?.step, meet?.offer, meet?.task, meet?.taskDone, !!chips])
  useFootSpace(foot, (old, h) => { const th = end.current?.closest('.thread'); if (th && th.scrollHeight - th.scrollTop - th.clientHeight <= h - old + 48) toEnd() })
  const setStatus = (list, on) => { list.forEach(a => dispatch({ type: 'agentUpdate', id: a.id, patch: { status: on ? 'running' : 'paused' } })); notify(on ? `${t.name} is back on` : `${t.name} is paused`) }
  const anyOn = jobs.some(a => a.status === 'running')
  // Remove agent: every job they do goes, and they leave the team. Drafts already in Review stay there.
  const remove = () => { setDeleting(null); go('/agents'); jobs.forEach(a => dispatch({ type: 'agentDelete', id: a.id })); notify(`${t.name} left your team`) }
  // Run now: 1 job runs it (the run job starts a run in chat; a sequence job never runs on demand). More: a menu of the jobs that can.
  const runnable = jobs.filter(a => a.kind === 'custom' || a.fromRun)
  const blockedWhy = a => outOfCredits(state) && (a.kind === 'custom' || a.fromRun) ? 'Out of credits. Add credits first.' : a.kind !== 'custom' && !a.fromRun ? "I don't run on demand. I work through my journey's rhythm, 1 step at a time." : missingNeeds(state, a.needs)[0] ? `Connect ${NEEDS[missingNeeds(state, a.needs)[0]].label} first` : agentPending[a.id] ? 'Running now' : a.fromRun ? 'Starts a new run in chat' : undefined
  const runOne = a => a.fromRun ? runJob('outbound') : runAgent(a.id)
  const okToRun = a => (a.kind === 'custom' || a.fromRun) && !missingNeeds(state, a.needs).length && !agentPending[a.id] && !outOfCredits(state)
  const anyPending = jobs.some(a => agentPending[a.id])
  /* 1 visible action (Proposed, 15 Oct 2026). Something waits: a quiet text link, '3 waiting', which scrolls to the approval in the
     thread and focuses its Approve, so the card keeps the only blue button and nothing sends unread. Else Run now, only when a job can run on demand and nothing blocks
     it (a missing app is asked for in the thread). Everything else sits in the more menu: Pause, Settings, Add to Home, Remove. */
  const toApproval = () => {
    const b = document.querySelector('.agent-chat-thread .outbound-approval-go:not(:disabled), .agent-chat-thread .agent-chat-drafts .btn.primary:not(:disabled)') || document.querySelector('.agent-chat-thread .outbound-approval, .agent-chat-thread .agent-chat-drafts')
    // Nothing in this thread to scroll to (the waiting drafts came from a run or a sequence): open Review, where they wait.
    if (!b) return go('/review')
    b.scrollIntoView({ block: 'center', behavior: 'smooth' }); b.focus?.({ preventScroll: true })
  }
  useEffect(() => { if (route.query.approve && waitingAny) { const k = setTimeout(toApproval, 120); return () => clearTimeout(k) } }, [route.query.approve, waitingAny])
  // ?run=<id> (Teammates > Runs): scroll to that run's output and mark it for a moment.
  useEffect(() => {
    if (!route.query.run) return
    const k = setTimeout(() => { const el = document.querySelector(`[data-run="${CSS.escape(route.query.run)}"]`); if (!el) return; el.scrollIntoView({ block: 'center' }); el.classList.add('run-flash'); setTimeout(() => el.classList.remove('run-flash'), 1600) }, 200)
    return () => clearTimeout(k)
  }, [route.query.run])
  const runnableNow = runnable.filter(a => !missingNeeds(state, a.needs).length)
  /* 1 blue primary per view: while the thread asks something (the first meeting's rename or first-task offer, 'Which job?', a
     schedule question) or waits for an approval, that card owns the blue. Run now steps down to an outline button. */
  const asking = meeting || waitingAny || items.some(x => x.m?.role === 'agent' && !x.m.pickedId && (x.m.ask || isQuestion(x.m)))
  const runCls = 'btn ' + (asking ? 'secondary' : 'primary')
  const runBtn = waitingAny ? <button className="btn tertiary ac-waiting" onClick={toApproval} title="Go to what waits for your approval">{waitingCount || 1} waiting</button>
    : only ? (runnableNow.length ? <button className={runCls + (agentPending[only.id] ? ' loading' : '')} disabled={!okToRun(only)} title={blockedWhy(only)} onClick={() => runOne(only)}>{agentPending[only.id] ? <><span className="btn-spin" aria-hidden="true" />Running</> : <><Icon name="journey" />Run now</>}</button> : null)
    : runnableNow.length ? <Menu align="right" width={260} items={runnableNow.map(a => ({ label: jobName(a), icon: 'play', sub: okToRun(a) ? a.schedule : blockedWhy(a), onClick: () => okToRun(a) && runOne(a) }))}
        trigger={({ open, toggle }) => <button className={runCls + (anyPending ? ' loading' : '')} onClick={toggle} aria-haspopup="menu" aria-expanded={open}>{anyPending ? <><span className="btn-spin" aria-hidden="true" />Running</> : <><Icon name="journey" />Run now</>}<Icon name="chev" /></button>} /> : null
  const more = [
    // Loop in (Proposed, team threads): a new thread with this teammate and the ones you pick, seeded with where this chat is.
    { label: 'Loop in agents', icon: 'people', sub: 'Start a team thread from here', onClick: () => setLooping(true) },
    { label: anyOn ? (multi ? 'Pause all jobs' : 'Pause') : (multi ? 'Resume all jobs' : 'Resume'), icon: anyOn ? 'pause' : 'toggleIc', onClick: () => setStatus(jobs, !anyOn) },
    ...jobs.map(a => ({ label: multi ? `Settings: ${jobName(a)}` : 'Settings', icon: 'gear', onClick: () => go(settingsPath(a)) })),
    ...jobs.map(a => ({ label: a.onHome ? (multi ? `Hide ${jobName(a)} from Home` : 'Hide from Home') : (multi ? `Show ${jobName(a)} on Home` : 'Show on Home'), icon: 'home', onClick: () => { dispatch({ type: 'agentUpdate', id: a.id, patch: { onHome: !a.onHome } }); notify(a.onHome ? 'Removed from Home' : 'Added to Home') } })),
    '-',
    { label: 'Remove agent', sub: multi ? `${t.name} stops all ${jobs.length} jobs` : jobName(jobs[0]), icon: 'trash', danger: true, onClick: () => setDeleting(true) },
  ]
  const statusLabel = { waiting: 'Needs you', working: 'Working', done: 'Done', active: 'Active', paused: 'Paused' }[face]
  const statusTone = { waiting: 'warning', working: 'ai', done: 'success', active: 'success', paused: 'neutral' }[face]
  const words = face === 'waiting' ? statuses.find(x => x.state === 'waiting').words : multi && face === 'paused' ? 'all jobs paused' : statuses.find(x => x.state === face)?.words
  /* Messenger layout (redesigned 15 Oct 2026, after Mothi's reference): the thread and, on demand, a side panel on the right (what
     the teammate is on, its routines, its settings). The jobs moved from header pills to the panel's Routines list, so the header is
     just the face and the name. No chat list in the page: the sidebar's Team section is the list, and its + opens New message. */
  const [panel, setPanel] = useState(null)
  // A time line before the first line of each sitting: a gap of 45 minutes or more starts a new one.
  const rows = []
  let prev = 0
  for (const x of items) {
    if (x.at && (!prev || x.at - prev >= 45 * 60e3)) rows.push(<p key={'ts' + x.at} className="message-time">{stamp(x.at)}</p>)
    if (x.at) prev = x.at
    rows.push(x.el)
  }
  return (
    <div className={'message' + (panel ? ' with-panel' : '')} data-agent-conversation={modernConversation ? '' : undefined}>
      <div className="message-main">
        {modernConversation ? <header className="topbar agent-chat-top" data-agent-conversation-header="">
          <div data-agent-conversation-identity="">
            {/* Fourteenth review: the same head as a thread. Chevron back, a faded divider, then the agent. */}
            <a href="#/agents" aria-label="All agents" title="All agents" data-conversation-back=""><RayaIcon name="prev" size="md" /></a>
            <span data-conversation-divider="" aria-hidden="true" />
            <Face teammate={t} size={32} state={face} words={words} />
            <div>
              <div data-agent-conversation-title=""><h1>{t.name}</h1><HeaderStatusTag label={statusLabel} tone={statusTone} /></div>
              <p>{t.role}</p>
            </div>
          </div>
          <div data-agent-conversation-actions="">
            {/* Fourteenth review: what waits reads as a warning tag you can click; settings and details are the bar's tonal squares
                (the thread bar's quick actions), bulk when on. */}
            {waitingAny ? <button type="button" data-agent-waiting="" onClick={toApproval} title="Go to what waits for your approval">
              <RayaIcon name="hourglass" size="xs" variant="bulk" />{waitingCount || 1} waiting</button> : runBtn}
            <button type="button" data-conversation-quick="" aria-label="Job settings" title="Job settings"
              onClick={() => go(settingsPath(jobs.find(job => job.id === focus) || jobs[0]))}><RayaIcon name="gear" size="sm" variant="bulk" /></button>
            <button type="button" data-conversation-quick="" aria-label={panel ? 'Close agent details' : 'Open agent details'} title="Agent details"
              aria-pressed={Boolean(panel)} onClick={() => setPanel(value => value ? null : 'overview')}><RayaIcon name="sidebar" size="sm" variant="bulk" /></button>
            <MoreMenu items={more} width={260} size="sm" label={t.name + ': more actions'} />
          </div>
        </header> : <PageHead className="agent-chat-top" back="/agents" title={<span className="row gap8 min-width-0 agent-chat-title"><Face teammate={t} size={28} state={face} words={words} /><b className="truncate agent-chat-name" title={t.role}>{t.name}</b></span>}>
          {/* Settings is 1 click from the chat, on every screen, so a fix never needs the menu (24 Oct 2026). */}
          {jobs.length > 0 && <button className="btn" onClick={() => go(settingsPath(jobs.find(x => x.id === focus) || jobs[0]))}><Icon name="gear" />Settings</button>}
          {runBtn}
          <button className={'icon-button' + (panel ? ' on' : '')} aria-label={panel ? 'Close side panel' : `Show ${t.name}'s jobs and settings`} aria-pressed={!!panel} title="Jobs and settings" onClick={() => setPanel(p => p ? null : 'overview')}><Icon name="screen" /></button>
          <MoreMenu items={more} width={260} label={t.name + ': more actions'} />
        </PageHead>}
        <div className="chat grok">
          <div className="thread">
            <div className="thread-col agent-chat-thread" role="log" aria-live="polite">
              <FirstMeeting t={t} a={meetJob} meet={meet} input={input} />
              {rows}
              {live}
              {typing && <WorkTrace a={jobs.find(a => agentTyping[a.id]) || jobs[0]} ms={AGENT_REPLY_MS} />}
              <div ref={end} />
            </div>
          </div>
          <div className="chat-foot agent-chat-foot" ref={foot}>
            {chips && <div className="starters agent-chat-chips">{chips.map(c => <button key={c[0]} className="starter" onClick={e => chip(e, c)}>{c[1] && <Icon name={c[1]} />}{c[0]}</button>)}</div>}
            <Composer onSend={ask} onCommand={line => command(line, { teammateId: t.id })} placeholder={'Message ' + t.name} disabled={typing} mentions={mentionList(state)} inputRef={input} />
            <FallibleNote className="fallible" />
          </div>
        </div>
      </div>
      {panel && <SidePanel t={t} jobs={jobs} statuses={statuses} words={words} face={face} view={panel} setView={setPanel} focus={focus} />}
      {looping && <LoopIn t={t} jobs={jobs} context={contextOf(items, jobs, state)} onClose={() => setLooping(false)} />}
      {deleting && <Modal title={`Remove ${t.name}?`} size="small" onClose={() => setDeleting(null)}
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setDeleting(null)}>Cancel</button><button className="btn danger fill" onClick={remove}>Remove {t.name}</button></span></>}>
        <p>{t.name} stops {multi ? `all ${jobs.length} jobs (${jobs.map(jobName).join(', ')})` : jobName(jobs[0])} and leaves your team. Drafts in Review stay there.</p>
      </Modal>}
    </div>
  )
}

/* Where this chat is, for Loop in: the teammate's last line, else their latest run's headline, else what they do. */
function contextOf(items, jobs, state) {
  const m = items.filter(x => x.m?.role === 'agent' && x.m.text).at(-1)?.m
  if (m) return { text: m.text.replace(/\s+$/, ''), job: jobName(jobs[0]) }
  const r = jobs.flatMap(a => agentRunLog(state, a.id).slice(0, 1)).sort((x, y) => Date.parse(y.at) - Date.parse(x.at))[0]
  return { text: r?.output?.headline || '', job: jobName(jobs[0]) }
}
/* Loop in: pick 1 or more of your other teammates. A team thread opens with this teammate leading and this chat's context as its
   first line; they hand off from there. Only teammates you have hired are listed. */
function LoopIn({ t, jobs, context, onClose }) {
  const { state, go, loopIn } = useStore()
  const others = hiredAll(state).filter(id => id !== t.id)
  const [picked, setPicked] = useState([])
  const flip = id => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const start = () => { const id = loopIn(t.id, picked, context); onClose(); go('/team-thread/' + id) }
  return (
    <Modal title={`Loop in agents with ${t.name}`} size="medium" onClose={onClose}
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!picked.length} onClick={start}>Start team thread</button></span></>}>
      <p className="muted">{t.name} leads. You only approve what leaves Raya.</p>
      {context.text && <div className="quote mt12"><p className="small muted">{t.name} picks up from</p><p className="mt8">{context.text}</p></div>}
      {others.length ? <div className="loop-list mt12" role="group" aria-label="Agents to loop in">{others.map(id => { const m = withAlias(state, TEAMMATE[id]), on = picked.includes(id); return (
        <button key={id} type="button" role="checkbox" aria-checked={on} className={'loop-row' + (on ? ' on' : '')} onClick={() => flip(id)}>
          <Face teammate={m} size={32} dot={false} /><span className="grow min-width-0"><b>{m.name}</b><small className="muted block truncate">{m.role}</small></span><span className="check-box" aria-hidden="true" />
        </button>) })}</div>
        : <p className="mt12">No one else is on your team yet. <button className="link-button" onClick={() => { onClose(); go('/agents/marketplace') }}>New job</button></p>}
    </Modal>
  )
}

// A schedule question (agentChat.js parseSchedule: 'Which day?', 'What time on weekdays?'): its chips become lettered choices in the line.
const isQuestion = m => !!m && m.role === 'agent' && m.intent === 'schedule' && /\?$/.test(m.text || '') && m.chips?.length > 1

/* The first meeting, in Grok's shape and Raya's voice: hello, an optional rename, 2 lines about me, what is connected, what I can do,
   then a first-task offer you can dismiss. Each answer is saved (meet.js), so a reload shows the same meeting and it never repeats. */
function FirstMeeting({ t, a, meet, input }) {
  const { state, dispatch, openConnect, runAgent, runJob, agentAsk, notify } = useStore()
  const me = state.user.FirstName || (state.user.Name || '').split(' ')[0] || 'there'
  const own = t.ownName || t.name, m = meet || {}, met = m.step === 'met'
  const set = patch => dispatch({ type: 'teamMeet', id: t.id, patch })
  const opts = nameOptions(t)
  const rename = v => { if (v) dispatch({ type: 'teamProfile', id: t.id, patch: { alias: v } }); set({ step: 'met', pick: v, named: v || own }) }
  const source = sourceOf(a, t.id)
  const ready = readyLine(state, a, need => appFor(state, need))
  const offer = v => {
    if (v === 'suggest') set({ offer: v, task: firstTask(state, a, source) })
    else { set({ offer: v }); requestAnimationFrame(() => input.current?.focus()) }
  }
  const runnable = a.kind === 'custom' || a.fromRun
  const doIt = () => {
    const need = missingNeeds(state, a.needs)[0]
    if (need) return openConnect({ need, reason: `${t.name} needs your ${needWord(need)} for ${jobName(a)}.` })
    set({ taskDone: true })
    if (a.fromRun) runJob('outbound')
    else if (runnable) runAgent(a.id)
    else agentAsk(a.id, 'What did you find?')
    notify(`${t.name} is on it.`)
  }
  return (
    <>
      <div className="answer"><p>Hey {me}. Good to meet you.</p></div>
      <div className="answer meet-question">
        <p>Want to call me something else?</p>
        <Choices label={`What to call ${own}`} options={opts} picked={met ? (m.pick ?? '') : null} onSubmit={rename} autoFocus={!met} initial="" />
      </div>
      {met && <>
        <div className="bubble">{m.pick ? m.pick : `Keep ${own}`}</div>
        <div className="answer"><p>{m.named || own} it is.</p></div>
        <div className="answer"><p>A little about me:</p><ul className="checks">
          <li><Icon name="right" />I keep working while you're away.</li>
          <li><Icon name="right" />{TRUST}</li>
        </ul></div>
        <div className="answer"><p>{ready.text}</p>{ready.need && <NeedAsk a={a} need={ready.need} />}</div>
        <div className="answer"><p>I can:</p><ul className="checks">{canDo(a).map(l => <li key={l}><Icon name="right" />{l}</li>)}</ul></div>
        {m.offer !== 'dismissed' && <div className="answer meet-question">
          <Choices question="Want me to find a first task?" note={`I only read your ${SOURCE_WORDS[source]}. Nothing changes.`} label="First task" options={[{ value: 'suggest', label: 'Suggest a first task' }, { value: 'else', label: 'Something else' }]}
            picked={m.offer || null} onSubmit={offer} onDismiss={() => set({ offer: 'dismissed' })} autoFocus={!m.offer} />
        </div>}
        {m.offer === 'suggest' && m.task && <>
          <div className="bubble">Suggest a first task</div>
          <div className="answer">
            <p>Here's a first task.</p>
            <p>{m.task.text}</p>
            {m.task.sample && <small className="faint">From sample data. Connect your {needWord(source === 'deals' ? 'crm' : source)} to use yours.</small>}
            <div className="chat-chips"><button className="btn secondary" disabled={!!m.taskDone} onClick={doIt}>{m.taskDone ? 'Started' : <><Icon name="journey" />Do it</>}</button></div>
          </div>
        </>}
        {m.offer === 'else' && <>
          <div className="bubble">Something else</div>
          <div className="answer"><p>Works for me. Send anything over.</p></div>
        </>}
      </>}
    </>
  )
}

const stamp = at => { const iso = new Date(at).toISOString(); return isToday(iso) ? fmtClock(iso) : `${fmtShortDay(iso)}, ${fmtClock(iso)}` }
/* New message (#/team/new): 'To:' searches your teammates, then everyone you can hire; 'New job' opens the Marketplace. */
export function NewChat() {
  const { state, go, agentPending } = useStore()
  const [q, setQ] = useState('')
  const mine = teamOf(modernConversation ? { ...state, agents: visibleJobs(state) } : state, agentPending).map(x => x.t), ids = new Set(mine.map(t => t.id))
  const all = [...mine, ...TEAM.filter(t => !ids.has(t.id))]
  const hit = t => !q.trim() || (t.name + ' ' + t.role + ' ' + t.job).toLowerCase().includes(q.trim().toLowerCase())
  return (
    <div className="message">
      <div className="message-main">
        <h1 className="sr-only">New message</h1>
        <header className="topbar message-to"><span className="faint">To:</span><input autoFocus value={q} placeholder="Search agents" aria-label="Search or hire an agent" onChange={e => setQ(e.target.value)} /></header>
        <div className="message-pick" role="listbox" aria-label="Agents">
          <button className="message-pick-row" role="option" aria-selected="false" onClick={() => go('/agents/explore' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''))}><span className="message-plus"><Icon name="plus" /></span><span className="grow">New job</span></button>
          {all.filter(hit).map(t => (
            <button key={t.id} className="message-pick-row" role="option" aria-selected="false" onClick={() => go(teamPath(t.id))}>
              <Face teammate={t} size={32} dot={false} /><span className={'grow min-width-0' + (ids.has(t.id) ? '' : ' message-off')}><b>{t.name}</b> <span className="muted">· {t.role}</span></span>{!ids.has(t.id) && <Icon name="personAdd" className="faint" title="Not on your team" />}
            </button>
          ))}
        </div>
        <div className="chat-foot agent-chat-foot message-foot"><Composer onSend={() => {}} placeholder="Pick an agent first" disabled /></div>
      </div>
    </div>
  )
}

/* The side panel: what the teammate is on now and its routines (its jobs, each opening its settings), or its settings.
   Settings: the name stays (it is who they are across Raya); title, description and notifications save as you type or tap. */
function SidePanel({ t, jobs, statuses, words, face, view, setView, focus }) {
  const { state, dispatch, notify, go } = useStore()
  const p = { title: t.role, desc: t.persona, notify: true, ...(state.team?.[t.id]?.profile || {}) }
  const set = (patch, msg) => { dispatch({ type: 'teamProfile', id: t.id, patch }); if (msg) notify(msg) }
  if (view === 'settings') return (
    <aside className="message-panel" aria-label={t.name + ' settings'}>
      <div className="message-panel-head"><button className="icon-button" aria-label="Back" onClick={() => setView('overview')}><Icon name="left" /></button><b className="grow center">Settings</b><button className="icon-button" aria-label="Close side panel" onClick={() => setView(null)}><Icon name="x" /></button></div>
      <div className="message-panel-body">
        <div className="center"><Face teammate={t} size={96} dot={false} /></div>
        <label className="pref-field"><span className="small muted">Name</span><input className="input" value={state.team?.[t.id]?.profile?.alias ?? t.name} maxLength={24} aria-describedby="ms-name-note" onChange={e => set({ alias: e.target.value })} onBlur={e => { if (!e.target.value.trim()) set({ alias: '' }); notify(`You call them ${e.target.value.trim() || t.ownName || t.name}`) }} /><small id="ms-name-note" className="faint">Their face and jobs stay the same.</small></label>
        <label className="pref-field"><span className="small muted">Title</span><input className="input" value={p.title} maxLength={60} onChange={e => set({ title: e.target.value })} onBlur={() => notify('Title saved')} /></label>
        <label className="pref-field"><span className="small muted">Description</span><textarea className="input" rows={3} value={p.desc} maxLength={240} onChange={e => set({ desc: e.target.value })} onBlur={() => notify('Description saved')} /></label>
        <div className="message-notif"><span className="grow min-width-0"><b>Notifications</b><small className="muted">Tell me when {t.name} finishes or needs you.</small></span><Toggle on={p.notify} label={`Notifications from ${t.name}`} onChange={() => set({ notify: !p.notify }, p.notify ? `${t.name}: notifications off` : `${t.name}: notifications on`)} /></div>
      </div>
    </aside>
  )
  return (
    <aside className="message-panel" aria-label={t.name + ' details'}>
      <div className="message-panel-head"><span className="grow" /><button className="icon-button" aria-label={t.name + ' settings'} onClick={() => setView('settings')}><Icon name="gear" /></button><button className="icon-button" aria-label="Close side panel" onClick={() => setView(null)}><Icon name="x" /></button></div>
      <div className="message-panel-body">
        <div className="message-now"><Face teammate={t} size={56} state={face} words={words} /><span className="min-width-0"><b>{t.name}</b><small className="muted">{p.title}</small><small className="muted">Now: {words}</small></span></div>
        <p className="muted small">{p.desc}</p>
        <h4 className="sub mt8">Jobs</h4>
        {jobs.map((a, i) => (
          <button key={a.id} className={'message-routine' + (focus === a.id ? ' on' : '')} onClick={() => go(settingsPath(a))} title={`${jobName(a)}: ${statuses[i].words}. Open settings.`}>
            <Icon name="clock" /><b className="truncate">{jobName(a)}</b><small className="faint truncate grow">{a.schedule || 'On demand'}</small><StateDot state={statuses[i].state} words={statuses[i].words} />
          </button>
        ))}
      </div>
    </aside>
  )
}

// A teammate-level line (teamChat.js). ask: 'Which job?' with 1 chip per job; the picked chip stays dark.
function TeamMsg({ t, m, jobs, onPick }) {
  return (
    <div className="answer">
      <p>{m.text}</p>
      {m.lines && <ul className="checks">{m.lines.map(l => <li key={l}><Icon name="right" />{l}</li>)}</ul>}
      {m.kind === 'skillRun' && <SkillRunCard m={m} />}
      {m.ask && <Choices label={`Which job should ${t.name} do this for?`} options={jobs.map(a => ({ value: a.id, label: jobName(a), sub: a.schedule || 'On demand' }))} picked={m.pickedId || null} onSubmit={onPick} autoFocus={!m.pickedId} />}
    </div>
  )
}

// 1 run log entry (agentRunLog): a lead line and the same output card and Demo label as Home and the Monitor tab.
function RunMsg({ r, first, tag, job }) {
  return (
    <div className="answer run-answer" data-run={r.id || undefined}>
      {tag}
      <div className="row gap8"><span className="grow">{first ? "Here's what I found." : `Run on ${fmtShortDay(r.at)}.`}</span>
        </div>
      <section className="card out-card"><AgentOutput entry={r} /></section>
      {job && <ShowWork a={job} run />}
    </div>
  )
}

// A line from a job's thread (agent.thread). need: the connect button. action 'outbound': the run agent's chat run. link: a page.
// nextAt and runAt are worded now, so they stay true on a later day. note is the saved text of lines from before that.
function AgentMsg({ a, m, tag }) {
  const { go, runJob, dispatch, agentAsk } = useStore()
  const pickTime = v => { dispatch({ type: 'agentMessageUpdate', id: a.id, msgId: m.id, patch: { pickedId: v } }); agentAsk(a.id, v) }
  const note = m.runAt ? `From my run ${rel(m.runAt)}${m.sample ? ', on sample data' : ''}.` : m.note
  return (
    <div className="answer">
      {tag}
      <p>{m.text}{m.nextAt && ` Next run: ${nextWords(m.nextAt)}.`}</p>
      {m.lines && <ul className="checks">{m.lines.map(l => <li key={l}><Icon name="right" />{l}</li>)}</ul>}
      {m.kind === 'skillRun' && <SkillRunCard m={m} />}
      {isQuestion(m) && <Choices label={m.text} options={m.chips.map(c => ({ value: c, label: c }))} picked={m.pickedId || null} onSubmit={pickTime} autoFocus={!m.pickedId} />}
      {note && <small className="faint">{note}</small>}
      <ShowWork a={a} />
      {m.need && <NeedAsk a={a} need={m.need} />}
      {m.action === 'outbound' && <div className="chat-chips"><button className="btn primary" onClick={() => runJob('outbound')}><Icon name="send" />Run it in chat</button></div>}
      {m.link && <button className="btn sm" onClick={() => go(m.link.to)}>{m.link.label}<Icon name="right" /></button>}
    </div>
  )
}

// The connect button the Settings bar opens. Once connected it reads Connected, in green.
function NeedAsk({ a, need }) {
  const { state, openConnect } = useStore()
  if (has(state, need)) return <span className="row gap6 ok small"><Icon name="check" />{NEEDS[need].label} connected</span>
  return <div className="chat-chips"><button className="btn primary" onClick={() => openConnect({ need, reason: `${mateOf(state, a).name} needs your ${needWord(need)} for ${jobName(a)}.` })}>Connect {NEEDS[need].label}</button></div>
}

/* What waits for approval, as 1 agent message at the end of the thread, the live to-do. A batch is Review's ApprovalCard with Review's
   actions: Remove from batch takes 1 email out, Skip skips the batch, 1 Approve sends the rest. Other drafts are approved 1 by 1.
   Once sent, the agent's 'Sent N emails' line keeps the history. Demo tags as Review's for the same batches. */
function Waiting({ a, batch, singles, runs, tag }) {
  const { state } = useStore()
  const k = batch.length + singles.length + runs.reduce((t, r) => t + batchDrafts(state, r).filter(d => d.status === 'pending').length, 0)
  return (
    <div className="answer run-answer">
      {tag}
      <div className="row gap8"><span className="grow">{n(k, 'draft')} {k === 1 ? 'waits' : 'wait'} for your approval.</span>
        </div>
      {runs.map(r => <RunBatch key={r.id} a={a} run={r} />)}
      {batch.length > 0 && <AgentBatch a={a} drafts={batch} />}
      {singles.length > 0 && <Singles a={a} drafts={singles} />}
    </div>
  )
}

// To, subject and 1 line of the body (the greeting left out).
function DraftRow({ d, children }) {
  const lines = (d.body || '').split('\n').map(x => x.trim()).filter(Boolean), body = (/^(hi|hello|hey)\b/i.test(lines[0] || '') ? lines.slice(1) : lines).join(' ')
  const to = recipientOf(d)
  return (
    <div className="agent-chat-draft">
      <div className="grow min-width-0">
        <span className="truncate"><b>{to.name}</b>{to.company && <span className="muted"> · {to.company}</span>}</span>
        <span className="truncate">{(d.step || 1) > 1 ? `Step ${d.step}: ` : ''}{d.subject}</span>
        <span className="truncate muted">{body}</span>
        {!d.toAddress && !to.person?.Email && <small className="bad">No email on file for {to.name}.</small>}
      </div>
      <div className="row gap8 agent-chat-actions">{children}</div>
    </div>
  )
}

// An outbound agent's step-1 drafts: Review's AgentBatch actions (draftBatchApprove, draftSkip), so it counts as 1 approval toward autopilot.
function AgentBatch({ a, drafts }) {
  const { state, dispatch, notify, openConnect } = useStore()
  const sent = useRef(false)
  // From: the mailbox the job's sequence sends from (Sending.jsx draftMailbox, Proposed 18 Oct 2026), so the note matches the card's From.
  const k = drafts.length, via = appFor(state, 'email'), from = drafts[0] ? draftMailbox(state, drafts[0]) : state.conn?.[via]?.accountEmail || state.user.Email, needs = cardNeeds(state, ['email'])
  const approve = () => {
    if (needs.length || !k || sent.current) return
    sent.current = true
    // The send check (deliverability.js) holds some drafts; say what was sent and what was held, never more.
    const held = drafts.filter(d => sendCheck(state, d)), out = k - held.length, why = held.length ? sendCheck(state, held[0]) : ''
    dispatch({ type: 'draftBatchApprove', ids: drafts.map(d => d.id), agentId: a.id, edited: drafts.some(d => d.edited), origin: 'agent_chat' })
    if (!out) { sent.current = false; notify(`Nothing sent. ${n(k, 'email')} held: ${why}`); dispatch({ type: 'agentSay', id: a.id, message: { role: 'agent', text: `Nothing sent. ${n(k, 'email')} held: ${why} Fix it on the card, then approve again.` } }); return }
    notify(`${n(out, 'email')} sent.${held.length ? ` ${held.length} held: ${why}` : ''} Sending is simulated.`)
    dispatch({ type: 'agentSay', id: a.id, message: { role: 'agent', text: `Sent ${n(out, 'email')}.${held.length ? ` ${held.length} held: ${why}` : ''} Replies come to you.` } })
  }
  return <ApprovalCard drafts={drafts} from={from} via={via} needs={needs} note="Replies come to you."
    onConnect={need => openConnect(batchConnect(need, k))} onApprove={approve} onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })}
    onRemove={id => { dispatch({ type: 'draftSkip', id }); notify(`${recipientOf(drafts.find(d => d.id === id)).name || 'That email'} is out of this batch.`) }}
    onSkip={() => { drafts.forEach(d => dispatch({ type: 'draftSkip', id: d.id })); notify('Skipped. Nothing was sent.') }} />
}

// A run's batch (the run agent) or an enroll batch (the agent that runs that sequence): Review's actions, approveOutbound and the rest.
function RunBatch({ a, run }) {
  const { state, dispatch, notify, openConnect, approveOutbound, removeFromBatch, skipBatch } = useStore()
  const sent = useRef(false)
  const drafts = batchDrafts(state, run).filter(d => d.status === 'pending'), k = drafts.length, enroll = isEnroll(run)
  const needs = cardNeeds(state, enroll ? ['email'] : undefined), block = enroll ? enrollBlockIn(state, run.sequenceId) : null
  const via = run.via || appFor(state, 'email'), from = run.from || (drafts[0] ? draftMailbox(state, drafts[0]) : state.conn?.[via]?.accountEmail || state.user.Email)
  const note = enroll ? `Enrolls ${k === 1 ? 'this person' : `all ${k}`} in ${run.sequenceName} at step 1.` : approveNote(state, k)
  if (!k) return null
  const approve = () => {
    if (needs.length || block || sent.current) return
    sent.current = true
    approveOutbound(run.id, 'agent_chat')
    notify(`${n(k, 'email')} sent. Sending is simulated.`)
    dispatch({ type: 'agentSay', id: a.id, message: { role: 'agent', text: `Sent ${n(k, 'email')}. ${enroll ? `${k === 1 ? '1 person is' : `${k} people are`} at step 1 of ${run.sequenceName}.` : 'Replies and bookings land in the run.'}` } })
  }
  return <ApprovalCard drafts={drafts} from={from} via={via} name={enroll ? run.sequenceName : undefined} per={enroll ? 'person' : 'lead'} needs={needs} block={block} note={note}
    onConnect={need => openConnect(batchConnect(need, k, enroll ? 'enroll' : 'outbound'))} onApprove={approve} onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })}
    onRemove={id => removeFromBatch(run.id, id)} onSkip={() => skipBatch(run.id)} />
}

// Drafts that are not a batch (inbound, later steps): Review's ReviewDraft actions, 1 by 1. Approve asks for email first if it is missing.
function Singles({ a, drafts }) {
  const { getState, dispatch, notify, openConnect } = useStore()
  const approve = d => {
    const send = () => {
      if (getState().drafts.find(x => x.id === d.id)?.status !== 'pending') return
      dispatch({ type: 'draftApprove', id: d.id, edited: !!d.edited })
      const to = recipientOf(d).name
      notify(`Sent to ${to}. Sending is simulated.`)
      dispatch({ type: 'agentSay', id: a.id, message: { role: 'agent', text: `Sent to ${to}. Replies come to you.` } })
    }
    if (has(getState(), 'email')) return send()
    openConnect({ need: 'email', reason: 'Connect your email to send the drafts you approve.', doneLabel: 'Back to your drafts', onDone: send })
  }
  return (
    <section className="card agent-chat-drafts">
      {drafts.map((d, i) => <DraftRow key={d.id} d={d}>
        <button className="btn sm" onClick={() => { dispatch({ type: 'draftSkip', id: d.id }); notify('Skipped') }}>Skip</button>
        {/* 1 blue primary per view: the first draft's Approve. A draft with no address cannot be approved, and says so. */}
        <button className={'btn sm ' + (i === 0 ? 'primary' : 'secondary')} disabled={!d.toAddress && !recipientOf(d).person?.Email} title={!d.toAddress && !recipientOf(d).person?.Email ? `No email on file for ${recipientOf(d).name}` : undefined} onClick={() => approve(d)}>Approve and send</button>
      </DraftRow>)}
    </section>
  )
}

/* How a teammate works, made visible (Proposed, 15 Oct 2026): Thinking, Spawning helpers, Scaffolding the plan, Working through it.
   The helpers come from the apps the job uses; the plan from the kind of job. Nothing here is timed for real: the prototype has no
   model, so the live trace paces itself over the reply or run time, and Show work lists the same stages after the fact. */
const HELPER = { crm: 'CRM reader', email: 'Inbox reader', calendar: 'Calendar', calls: 'Call listener', docs: 'Docs reader', data: 'Data reader', web: 'Researcher' }
function workOf(a, run) {
  const helpers = [...new Set([...(a?.needs || []), ...(a?.baseNeeds || [])].map(n => HELPER[n]).filter(Boolean)), 'Writer']
  const steps = a?.kind && a.kind !== 'custom' ? ['Find the people who fit', 'Check each against your ICP', 'Draft the emails', 'Hold them for your approval']
    : run ? ['Gather the latest data', 'Compare it with last time', 'Write up what changed', 'Flag what needs you'] : ['Read your message', 'Look up what it needs', 'Draft the reply', 'Check it against your rules']
  return { helpers, steps }
}
const PHASES = ['Thinking', 'Spawning', 'Scaffolding', 'Working']
function WorkTrace({ a, ms, run, label }) {
  const { helpers, steps } = workOf(a, run)
  const [k, setK] = useState(0)
  // 4 phases, then the steps tick off inside Working. 1 tick every ms / (3 + steps) so the trace ends as the reply lands.
  useEffect(() => { const tick = Math.max(250, ms / (3 + steps.length)); const id = setInterval(() => setK(n => n + 1), tick); return () => clearInterval(id) }, [ms])
  const phase = Math.min(k, 3), done = Math.max(0, k - 3)
  return (
    <div className="work live" role="status" aria-live="polite">
      <p className="work-heading"><span className="pulse" />{PHASES[phase]}{label ? ` · ${label}` : ''}</p>
      <ol className="work-steps">
        <li className={phase > 0 ? 'done' : 'on'}><Icon name={phase > 0 ? 'check' : 'spark'} />Thinking about {run ? 'the run' : 'your message'}</li>
        {phase >= 1 && <li className={phase > 1 ? 'done' : 'on'}><Icon name={phase > 1 ? 'check' : 'agents'} />Spawning {n(helpers.length, "helper")}: {helpers.join(', ')}</li>}
        {phase >= 2 && <li className={phase > 2 ? 'done' : 'on'}><Icon name={phase > 2 ? 'check' : 'checklist'} />Scaffolding {steps.length} steps</li>}
        {phase >= 3 && steps.map((x, i) => <li key={x} className={'sub ' + (i < done ? 'done' : i === done ? 'on' : 'todo')}><Icon name={i < done ? 'check' : i === done ? 'sync' : 'more'} />{x}</li>)}
      </ol>
    </div>
  )
}
/* Elapsed time on finished work (Proposed, 18 Oct 2026, after Rox's 'Thought for 36s', UMiPGZ15ALg @ 0:56). ms: how long the work took.
   The prototype paces every reply and run (AGENT_REPLY_MS, AGENT_RUN_MS), so this is that pace, not a model's time. */
function ShowWork({ a, run, ms = run ? AGENT_RUN_MS : AGENT_REPLY_MS }) {
  const { helpers, steps } = workOf(a, run)
  return (
    <details className="work">
      <summary title={`${n(helpers.length, 'helper')}, ${n(steps.length, 'step')}`}><Icon name="spark" />Worked for {fmtDuration(ms)}<span className="muted"> · Show work</span></summary>
      <ol className="work-steps">
        <li className="done"><Icon name="check" />Thought about {run ? 'the run' : 'your message'}</li>
        <li className="done"><Icon name="check" />Spawned {helpers.join(', ')}</li>
        <li className="done"><Icon name="check" />Scaffolded {steps.length} steps</li>
        {steps.map(x => <li key={x} className="sub done"><Icon name="check" />{x}</li>)}
      </ol>
    </details>
  )
}
