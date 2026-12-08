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
import { ActivityPage } from '../components/ReviewTable'
import { UpdatesList, feedOf, markUpdatesSeen, unreadOf, useSeen } from '../components/Notifications'
import { TEAMMATE, canReadJobWork, jobName, jobPath, jobsVisibleToUser, mateOf, teammateFor, withAlias } from '../teammates'
import { CONTACT_ROLES, STAGES } from '../data'
import { NEEDS_TEXT, adminOf, canApprove, fieldLabel, gate, objectLabel, roleOf, userName } from '../admin'
import { teamCount } from './Admin'
import { journeyById, runById as journeyRunById } from '../journey'
import { flags } from '../app/flags'
import { readRecordScope } from '../app/router/surfaces'
import { peekSummary } from '../layouts/shell/record-summary'
import { OBJECTS, titleOf } from '../crm'
import { recordPath, SuggestionCard, updatesOf } from '../components/Suggestion'
import { PageHeader } from '../components/patterns/page-frames'
import { Button } from '../components/ui/button'
import { SectionDivider } from '../components/patterns/section-divider'
import { WorkspaceCharacter } from '../features/agent-characters/workspace-character'
import { Icon as RayaIcon } from '../components/icons'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/ui/collapsible'
import { SectionToolbar, inRange, matchesQuery } from '../components/patterns/section-toolbar'
import { ProgressiveList } from '../components/patterns/progressive-list'
import { InboxUpdates } from '../features/workspace-overview/inbox-updates'
import { InboxCardSkeleton } from '../components/patterns/page-skeletons'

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

/* `embedded` (the Inbox drawer): the same tabs and cards as the page, without the page masthead; tabs switch in place via onTab. */
export function Inbox({ tab, filter, scope, embedded = false, onTab }) {
  const { state, go } = useStore()
  const seen = useSeen()
  const [seenAtOpen] = useState(seen)
  const active = tab === 'updates' || tab === 'decided' ? tab : 'needs'
  const modernActivity = flags.shell && flags.pages.activity
  const jobId = scope?.startsWith('batch:') ? scope.slice(6) || undefined : undefined
  const { total } = reviewCounts(state)
  const target = readRecordScope(scope)
  // Object scope (drawer audit, 8 Dec 2026): Review on a list page (Deals, Companies) opens the Inbox narrowed to that object, with
  // the same cards as the Inbox page.
  const objectScope = !target && !jobId && scope && Object.hasOwn(OBJECTS, scope) ? scope : null
  const overview = flags.shell && (flags.pages.inbox || Boolean(target) || Boolean(objectScope))
  const scopedRecord = target && peekSummary(state, target)
  const updates = target ? scopedRecord ? updatesOf(state, { object: target.object, recordId: target.id }) : []
    : objectScope ? updatesOf(state).filter(update => update.object === objectScope)
    : overview && !jobId ? updatesOf(state) : []
  const recordUpdates = updates.filter(update => update.kind === 'crm')
  const waiting = target || objectScope ? updates.length : overview ? updates.length + state.drafts.filter(draft => draft.status === 'pending' && canReadJobWork(state, draft)).length : total
  const inboxHref = next => next === 'decided' && modernActivity && flags.pages.inbox
    ? '/inbox/decided' : '/inbox' + (next === 'needs' ? '' : '?tab=' + next)
  useEffect(() => { if (active === 'updates') markUpdatesSeen() }, [active])
  // One filter set per tab; switching tabs starts clean so a stale search never hides a whole tab.
  const [find, setFind] = useState({ tab: active, q: '', seg: 'all', dates: null })
  const filters = find.tab === active ? find : { tab: active, q: '', seg: 'all', dates: null }
  const setFilter = patch => setFind({ ...filters, ...patch })
  const tabs = [
    { id: 'needs', label: 'Needs you', icon: 'hourglass', count: (!overview || !jobId) && waiting || null },
    { id: 'updates', label: 'Updates', icon: 'notification', count: unreadOf(feedOf(state), seen) || null },
    { id: 'decided', label: 'Decided', icon: 'checklist' },
  ]
  if (overview) {
    const job = jobId ? jobsVisibleToUser(state).find(agent => agent.id === jobId) : null
    return <div data-workspace-overview="inbox" data-inbox-embedded={embedded || undefined}>
      {!embedded && <PageHeader title="Inbox" icon="inbox" variant="section" />}
      <nav data-workspace-tabs="" aria-label="Inbox sections">
        {tabs.map(item => <a key={item.id} href={'#' + inboxHref(item.id)} aria-current={item.id === active ? 'page' : undefined}
          onClick={event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
            event.preventDefault()
            if (onTab) onTab(item.id)
            else go(inboxHref(item.id))
          }}><RayaIcon name={item.icon} size="sm" variant={item.id === active ? 'bulk' : 'linear'} /><span>{item.label}</span>{item.count && <span data-overview-part="tab-count">{item.count}</span>}</a>)}
      </nav>
      <div data-overview-part="canvas">
        <div data-overview-part="inbox-content">
          {active === 'needs' && (jobId || target || objectScope) && <div data-overview-part="scope">
            <h2><RayaIcon name="filter" size="sm" />{target ? scopedRecord?.title || 'Record changes' : objectScope ? `${OBJECTS[objectScope].label} changes` : job ? jobName(job) : 'Agent approvals'}</h2>
            <Button variant="ghost" size="sm" onClick={() => go('/inbox')}>Show all</Button>
          </div>}
          {active === 'needs' && (target || objectScope ? updates.length ? <RecordUpdates list={updates} /> : <Empty icon="inbox" title="No pending changes" />
            : <ToReview jobId={jobId} overview recordUpdates={recordUpdates} filter={filters}
              toolbar={counts => <SectionToolbar search={{ label: 'Search requests, people or records', value: filters.q, onChange: q => setFilter({ q }) }}
                segments={{ label: 'Request type', value: filters.seg, onChange: seg => setFilter({ seg }), options: [
                  { value: 'all', label: 'All', count: counts.all },
                  { value: 'emails', label: 'Emails', count: counts.emails, disabled: !counts.emails },
                  { value: 'changes', label: 'Changes', count: counts.changes, disabled: !counts.changes },
                  { value: 'other', label: 'Other', count: counts.other, disabled: !counts.other },
                ] }}
                dates={{ label: 'Created between', value: filters.dates, onChange: dates => setFilter({ dates }) }} />} />)}
          {active === 'updates' && <section aria-label="Update feed" data-overview-part="updates">
            <SectionToolbar search={{ label: 'Search updates', value: filters.q, onChange: q => setFilter({ q }) }}
              segments={{ label: 'Update type', value: filters.seg, onChange: seg => setFilter({ seg }), options: UPDATE_SEGMENTS }}
              dates={{ label: 'Updated between', value: filters.dates, onChange: dates => setFilter({ dates }) }} />
            <InboxUpdates seen={seenAtOpen} filter={update => matchesQuery(filters.q, update.text, update.mate?.name, update.act)
              && inRange(filters.dates, update.at) && UPDATE_KIND[filters.seg](update, seenAtOpen)} />
          </section>}
          {active === 'decided' && <section aria-label="Decisions" data-overview-part="decisions"><ActivityPage filter={filter} embedded modern={modernActivity} /></section>}
        </div>
      </div>
    </div>
  }
  return <>
    <PageHead title="Inbox" hero />
    {jobId && active === 'needs' && <div className="page-body"><div className="review-col"><ToReview jobId={jobId} /></div></div>}
    {!(jobId && active === 'needs') && <>
    <Tabs tabs={tabs} value={active} onChange={next => go(inboxHref(next))} className="page-tabs scroll-tabs" />
    <div className="page-body">
      {active === 'needs' && <div className="review-col"><ToReview /></div>}
      {active === 'updates' && <div className="review-col"><UpdatesList state={state} seen={seenAtOpen} onGo={go} /></div>}
      {active === 'decided' && <ActivityPage filter={filter} embedded modern={modernActivity} />}
    </div></>}
  </>
}

/* Order: unlock cards, run batches, agent batches, CRM updates, other drafts (inbound, later steps, job drafts) grouped by agent.
   A batch approved on this visit stays in place through Approved and Sent, then folds to 1 line. It is gone on the next visit. */
const UPDATE_SEGMENTS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'jobs', label: 'Jobs' },
  { value: 'connectors', label: 'Connectors' },
]
const UPDATE_KIND = {
  all: () => true,
  unread: (update, seen) => !!update.at && new Date(update.at).getTime() > new Date(seen || 0).getTime(),
  jobs: update => /^(run|loop|thr):/.test(update.key || ''),
  connectors: update => /^conn:/.test(update.key || ''),
}
const wordsOf = item => Object.values(item || {}).filter(value => typeof value === 'string')
const whenOf = item => item?.at || item?.createdAt || item?.startedAt || item?.created || null

export function ToReview({ jobId, overview = false, recordUpdates = [], filter = null, toolbar = null } = {}) {
  const { state, go } = useStore()
  const [here, setHere] = useState({ runs: [], agents: {} })
  const visibleAgents = jobsVisibleToUser(state)
  const scopedJob = jobId ? visibleAgents.find(job => job.id === jobId) : null
  const belongsToJob = run => !jobId || !!scopedJob && (run.agentId === jobId
    || !!scopedJob.sequenceId && run.sequenceId === scopedJob.sequenceId
    || batchDrafts(state, run).some(draft => draft.agentId === jobId))
  const runs = outboundRuns(state).filter(r => canReadJobWork(state, r) && belongsToJob(r) && (r.status === 'awaiting'
    || (here.runs.includes(r.id) && ['sent', 'booked'].includes(r.status)))).sort(byStart)
  const live = new Map(agentBatches(state).map(b => [b.agent.id, b]))
  const agents = jobId ? (scopedJob ? [scopedJob] : []) : visibleAgents
  const agentCards = agents.map(agent => live.get(agent.id) ? { ...live.get(agent.id), at: null }
    : here.agents[agent.id] ? { agent, drafts: state.drafts.filter(d => here.agents[agent.id].ids.includes(d.id)), at: here.agents[agent.id].at } : null).filter(b => b && b.drafts.length)
  // Low confidence first, so the items that most need a human are read first (Proposed, 18 Oct 2026).
  const pendingUpdates = (jobId ? [] : state.reviewItems || []).filter(u => u.status === 'pending').sort((x, y) => CONFIDENCE_RANK[confidenceOf(x).level] - CONFIDENCE_RANK[confidenceOf(y).level])
  const pending = state.drafts.filter(d => canReadJobWork(state, d) && (!jobId || scopedJob && d.agentId === jobId) && d.status === 'pending' && !d.runId && !inAgentBatch(state, d))
  const ready = jobId ? [] : visibleAgents.filter(a => (a.clean || 0) >= AUTOPILOT_AFTER && !a.autopilotDecided)
  // Drafts from a team thread (origin 'team') group under the teammate who drafted them.
  const groupOf = d => d.agentId || ((d.origin === 'team' || d.origin === 'journey') && d.teammateId ? 'team:' + d.teammateId : 'none')
  const keepRun = id => setHere(h => ({ ...h, runs: [...h.runs, id] }))
  const keepAgent = (id, ids) => setHere(h => ({ ...h, agents: { ...h.agents, [id]: { ids, at: new Date().toISOString() } } }))
  const batch = (key, title, meta, count, content, action, progress) => overview
    ? <QueueBatch key={key} title={title} meta={meta} count={count} action={action} progress={progress}>{content}</QueueBatch> : content
  if (!ready.length && !runs.length && !agentCards.length && !pendingUpdates.length && !pending.length && !recordUpdates.length) return <>{!jobId && <TodayBars overview={overview} />}<Empty icon="inbox" title="All clear" /></>
  // The Inbox toolbar: counts come from everything waiting; the list shows what matches search, type and dates.
  const counts = { emails: runs.reduce((sum, r) => sum + batchDrafts(state, r).length, 0) + agentCards.reduce((sum, b) => sum + b.drafts.length, 0) + pending.length,
    changes: recordUpdates.length + pendingUpdates.length, other: ready.length }
  counts.all = counts.emails + counts.changes + counts.other
  const seg = filter?.seg || 'all'
  const keep = (kind, item, ...words) => (seg === 'all' || seg === kind) && matchesQuery(filter?.q || '', ...words, ...wordsOf(item))
    && inRange(filter?.dates || null, whenOf(item))
  if (filter) {
    const runWords = r => [r.name, r.sequenceName, OUTBOUND_RUN.agent, OUTBOUND_RUN.job, ...batchDrafts(state, r).flatMap(wordsOf)]
    runs.splice(0, runs.length, ...runs.filter(r => keep('emails', r, ...runWords(r))))
    agentCards.splice(0, agentCards.length, ...agentCards.filter(b => keep('emails', b.agent, mateOf(state, b.agent).name, jobName(b.agent), ...b.drafts.flatMap(wordsOf))))
    pending.splice(0, pending.length, ...pending.filter(d => keep('emails', d)))
    pendingUpdates.splice(0, pendingUpdates.length, ...pendingUpdates.filter(u => keep('changes', u)))
    ready.splice(0, ready.length, ...ready.filter(a => keep('other', a, mateOf(state, a).name)))
  }
  const shownRecords = filter ? recordUpdates.filter(u => keep('changes', u, ...wordsOf(u.record))) : recordUpdates
  counts.shown = runs.reduce((sum, r) => sum + batchDrafts(state, r).length, 0) + agentCards.reduce((sum, b) => sum + b.drafts.length, 0)
    + pending.length + pendingUpdates.length + ready.length + shownRecords.length
  const groupsShown = [...new Set(pending.map(groupOf))]
  const shownEmails = runs.reduce((sum, r) => sum + batchDrafts(state, r).length, 0) + agentCards.reduce((sum, b) => sum + b.drafts.length, 0) + pending.length
  const none = filter && !counts.shown
  return (
    <div className="stack16">
      {toolbar?.(counts)}
      {!jobId && <TodayBars overview={overview} />}
      {none && <Empty icon="search" title="Nothing matches" body="Try other words, another type or a wider date range." />}
      {/* Dec 2026 review: the list reads in clusters by what you decide, each under a dotted divider with its count. Emails to
          send (run batches, agent batches, single drafts), then Record changes (record suggestions and CRM updates), then agent
          requests. Cards inside a cluster sit close; clusters keep clear air between them. */}
      {(runs.length + agentCards.length + groupsShown.length > 0) && <InboxCluster id="inbox-emails" title="Emails to send" icon="mail" count={shownEmails}>
        {runs.map(r => {
          const enroll = isEnroll(r)
          const title = enroll ? sequenceById(state, r.sequenceId)?.name || r.sequenceName : OUTBOUND_RUN.agent
          return batch(r.id, title, enroll ? 'Enrollment' : OUTBOUND_RUN.job, batchDrafts(state, r).length,
            enroll ? <EnrollBatch key={r.id} run={r} onApprove={keepRun} overview={overview} /> : <RunBatch key={r.id} run={r} onApprove={keepRun} overview={overview} />,
            !enroll && state.chats.some(c => c.id === r.chatId) && <Button type="button" variant="tonal" theme="neutral" size="sm" data-batch-open="" onClick={() => go('/chat/' + r.chatId)}>Open the run<RayaIcon name="right" size="sm" /></Button>)
        })}
        {agentCards.map(b => batch(b.agent.id, mateOf(state, b.agent).name, jobName(b.agent), b.drafts.length,
          <AgentBatch key={b.agent.id} agent={b.agent} drafts={b.drafts} at={b.at} onApprove={keepAgent} overview={overview} />,
          <Button type="button" variant="tonal" theme="neutral" size="sm" data-batch-open="" onClick={() => go(jobPath(b.agent))}>Open job<RayaIcon name="right" size="sm" /></Button>,
          b.agent.sendMode !== 'all' && <span data-batch-progress="" className="row gap8 small muted">Clean approvals toward autopilot<AutopilotProgress clean={b.agent.clean} /></span>))}
        {groupsShown.map(id => <DraftGroup key={id} agent={agentById(state, id)} mate={id.startsWith('team:') ? TEAMMATE[id.slice(5)] : null} list={pending.filter(d => groupOf(d) === id)} overview={overview} />)}
      </InboxCluster>}
      {(shownRecords.length + pendingUpdates.length > 0) && <InboxCluster id="inbox-record-changes" title="Record changes" icon="record" count={shownRecords.length + pendingUpdates.length}>
        {!!shownRecords.length && <RecordUpdates list={shownRecords} />}
        {pendingUpdates.length > 0 && <section className="stack16">
          <div className="review-head row gap8">
            <Logo name={appFor(state, 'crm')} size={20} />
            <QueueHeading overview={overview} className="grow" title={`Found in ${sourcesText(pendingUpdates.map(u => reviewSource(u).kind))}`}>CRM updates</QueueHeading>
          </div>
          {pendingUpdates.map(u => <UpdateCard key={u.id} u={u} origin="review" />)}
        </section>}
      </InboxCluster>}
      {ready.length > 0 && <InboxCluster id="inbox-agent-requests" title="Agent requests" icon="agents" count={ready.length}>
        {ready.map(a => <UnlockCard key={a.id} a={a} />)}
      </InboxCluster>}
    </div>
  )
}

function InboxCluster({ id, title, count, icon, children }) {
  return <section data-inbox-cluster="" aria-labelledby={id}>
    <SectionDivider id={id} icon={icon} aside={<span data-section-divider-count="">{count}</span>}>{title}</SectionDivider>
    <div data-inbox-cluster-list=""><ProgressiveList initial={4} step={3} skeleton={<InboxCardSkeleton />}>{children}</ProgressiveList></div>
  </section>
}

/* The batch header carries its link out (Open job, Open the run) at the right, beside the count, so nothing floats above the card. */
function QueueBatch({ title, meta, count, action, progress, children }) {
  /* Dec 2026 review: the header names the batch with its count as a tag beside the title; the chevron is the only thing at the
     right end. Links out (Open job, Open the run) and the autopilot progress live inside, on the first row when it is open. */
  return <Collapsible data-overview-part="batch">
    <h2 data-batch-head="">
      <CollapsibleTrigger asChild>
        <Button type="button" variant="ghost" data-overview-part="batch-toggle">
          <span data-overview-part="tile"><RayaIcon name="mail" variant="bold" size="sm" /></span>
          <span data-overview-part="batch-identity"><span data-batch-titleline=""><strong>{title}</strong><span data-overview-part="batch-count">{n(count, 'email')}</span></span>{meta && <span>{meta}</span>}</span>
          <RayaIcon name="chev" size="sm" />
        </Button>
      </CollapsibleTrigger>
    </h2>
    <CollapsibleContent data-overview-part="batch-content">
      {(action || progress) && <div data-batch-tools="">{progress}<span className="grow" />{action}</div>}
      {children}
    </CollapsibleContent>
  </Collapsible>
}

function QueueHeading({ overview, children, onClick, ...props }) {
  if (onClick) {
    const control = <button className="link-button" onClick={onClick}>{overview ? children : <b>{children}</b>}</button>
    return overview ? <h2 {...props}>{control}</h2> : control
  }
  const Heading = overview ? 'h2' : 'b'
  return <Heading {...props}>{children}</Heading>
}

const RECORD_KIND = { company: 'Company', account: 'Company', person: 'Person', contact: 'Person', deal: 'Deal', opportunity: 'Deal' }
function RecordUpdates({ list }) {
  const { state, go } = useStore()
  const groups = new Map()
  for (const update of list) {
    const key = `${update.object}:${update.recordId}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(update)
  }
  return <section data-overview-part="record-updates" aria-label="Record changes">
    <ProgressiveList initial={3} step={3} skeleton={<><InboxCardSkeleton /><InboxCardSkeleton /></>}>{[...groups].map(([key, group]) => {
      const { object, recordId } = group[0]
      const title = titleOf(state, object, recordId)
      return <section key={key} data-overview-part="record-group" aria-label={title}>
        <header data-overview-part="record-group-heading">
          <span data-overview-part="record-group-tile" data-ai-tile="" title="Suggested by Raya" aria-hidden="true"><WorkspaceCharacter size={20} state="idle" /></span>
          <h3><button type="button" className="link-button" onClick={() => go(recordPath(object, recordId))}>{title}</button><span data-overview-part="tab-count">{group.length}</span></h3>
          <span data-record-kind="">{RECORD_KIND[object] || ''}</span>
        </header>
        {group.map(u => <SuggestionCard key={u.key} u={u} />)}
      </section>
    })}</ProgressiveList>
  </section>
}

/* Prepared vs approved, today (Proposed, 18 Oct 2026, after Rox's 'Answered' and 'Approved' bars, 82KLSJ1IlEQ @ 2:14).
   Done by a teammate never reads as done. Units: 1 email or 1 CRM update. Prepared: everything waiting now, plus what you approved or
   skipped today. Approved: sent drafts and applied updates decided today. Counts this browser's state only. Hidden when nothing is prepared. */
function todayNumbers(s, overview) {
  const drafts = s.drafts || []
  const recordUpdates = overview ? [...updatesOf(s), ...updatesOf(s, { status: 'done' })].filter(update => update.kind === 'crm') : []
  const items = [...(s.reviewItems || []), ...recordUpdates]
  const waiting = drafts.filter(d => d.status === 'pending').length + items.filter(u => u.status === 'pending').length
  const approved = drafts.filter(d => d.status === 'sent' && isToday(d.sentAt || d.decidedAt)).length + items.filter(u => u.status === 'applied' && isToday(u.decidedAt)).length
  const skipped = drafts.filter(d => d.status === 'skipped' && isToday(d.decidedAt)).length + items.filter(u => u.status === 'skipped' && isToday(u.decidedAt)).length
  return { waiting, approved, skipped, prepared: waiting + approved + skipped }
}
function TodayBars({ overview }) {
  const { state } = useStore()
  const { prepared, approved, skipped, waiting } = todayNumbers(state, overview)
  if (!prepared) return null
  /* Inbox (Dec 2026 review: "what is this, make it take very little space"): 1 quiet line. What matters is how much is left to
     decide, so the line leads with that and 1 thin bar shows approved, skipped and still waiting. */
  /* Inbox (Dec 2026 review): no progress strip. The Needs you tab already carries the count, so a second count only repeats it. */
  if (overview) return null
  if (overview) {
    const pct = v => `${(v / prepared) * 100}%`
    return <section data-today-strip="" aria-label="Today's progress">
      <span data-today-lead=""><b>{waiting ? n(waiting, 'item') : 'All decided'}</b>{waiting ? ` ${waiting === 1 ? 'waits' : 'wait'} for you today` : ' for today'}</span>
      <span data-today-bar="" role="img" aria-label={`${approved} approved, ${skipped} skipped, ${waiting} waiting, of ${prepared} prepared`}>
        <i data-part="approved" style={{ inlineSize: pct(approved) }} /><i data-part="skipped" style={{ inlineSize: pct(skipped) }} />
      </span>
      <span data-today-count="">{approved + skipped}/{prepared} decided</span>
    </section>
  }
  return (
    <section className="today-bars" aria-label="Today">
      {overview && <h2>Today</h2>}
      <div className="today-bars-row"><span className="today-bars-label">Prepared by agents</span><Meter value={1} max={1} className="tb-bar" /><b className="today-bars-count">{prepared}/{prepared}</b></div>
      <div className="today-bars-row"><span className="today-bars-label">Approved by you</span><MeterStack className="tb-bar"><Meter value={approved + skipped} max={prepared} tone="faint" /><Meter layer value={approved} max={prepared} tone="success" /></MeterStack><b className="today-bars-count">{approved}/{prepared}</b></div>
      <p className="small muted">{waiting ? `${n(waiting, 'item')} ${waiting === 1 ? 'waits' : 'wait'} for you` : 'Nothing waits for you'}{skipped ? `. ${skipped} skipped` : ''}. Today.</p>
    </section>
  )
}

/* 1 outbound run's batch, the same card as in chat. Approve sends from here and the chat card follows (1 run, 1 state).
   'Open the run' only while its chat exists: a deleted chat leaves the card, and Approve still works.
   While the card shows, the run counts as on screen (store.jsx showRun). Once it folds it does not, so the booking toast lands here. */
function RunBatch({ run, onApprove, overview }) {
  const { state, go, dispatch, openConnect, approveOutbound, removeFromBatch, skipBatch, showRun } = useStore()
  const beats = useMemo(() => { const b = runBeats(run); return { ...b, fold: b.sent + FOLD_MS } }, [run.startedAt, run.approvedAt])
  const { t } = useBeatClock(run.startedAt, beats)
  const drafts = batchDrafts(state, run).filter(d => d.status === 'pending' || d.status === 'sent')
  const k = drafts.filter(d => d.status === 'pending').length, sent = drafts.filter(d => d.status === 'sent').length
  const chat = state.chats.some(c => c.id === run.chatId)
  const openRun = chat && <Button type="button" variant="tonal" theme="neutral" size="sm" data-batch-open="" onClick={() => go('/chat/' + run.chatId)}>Open the run<RayaIcon name="right" size="sm" /></Button>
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
      {overview ? null : <div className="review-head row gap8 wrap">
        <Face teammate={TEAMMATE.sachin} size={24} state="waiting" words="needs your approval" />
        <QueueHeading overview={overview}>{OUTBOUND_RUN.agent}</QueueHeading><span className="muted small">{OUTBOUND_RUN.job}</span>
        {openRun}
        <span className="grow" />
      </div>}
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
function EnrollBatch({ run, onApprove, overview }) {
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
      {overview ? <div className="row gap8 wrap">
        {openSeq && <Button variant="ghost" size="sm" onClick={openSeq}>Open play<RayaIcon name="right" size="xs" /></Button>}
        <span className="grow" />{agent && agent.sendMode !== 'all' && <AutopilotProgress clean={agent.clean} />}
      </div> : <div className="review-head row gap8 wrap">
        {agent ? <Face teammate={teammateFor(agent)} size={24} state="waiting" words="needs your approval" /> : <Icon name="send" className="muted" />}
        <QueueHeading overview={overview} onClick={openSeq}>{name}</QueueHeading>
        <span className="grow" />
        {agent && agent.sendMode !== 'all' && <AutopilotProgress clean={agent.clean} />}
      </div>}
      <ApprovalCard drafts={drafts} from={from} via={via} name={name} per="person" phase={at ? phaseAt(null, beats, t) : 'awaiting'} needs={needs} block={block} note={note}
        onConnect={need => openConnect(batchConnect(need, k, 'enroll'))} onApprove={approve} onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })}
        onRemove={id => removeFromBatch(run.id, id)} onSkip={() => skipBatch(run.id)} />
      {at && t >= beats.sending && <SendRow via={via} from={from} count={sent} t={t} beats={beats} />}
    </section>
  )
}

/* 1 outbound job's pending step-1 drafts as 1 batch: the seeded NY drafts, or a wizard job's first emails.
   Approve sends all of them and counts as 1 approval toward autopilot. Remove from batch and Skip skip drafts. Email only: no booking. */
function AgentBatch({ agent, drafts, at, onApprove, overview }) {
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
      {overview ? null : <div className="review-head row gap8 wrap">
        <Face teammate={teammateFor(agent)} size={24} state="waiting" words="needs your approval" />
        <QueueHeading overview={overview} onClick={() => go(jobPath(agent))}>{mateOf(state, agent).name}</QueueHeading><span className="muted small">{jobName(agent)}</span>
        <span className="grow" />
        {agent.sendMode !== 'all' && <AutopilotProgress clean={agent.clean} />}
      </div>}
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
function DraftGroup({ agent, mate, list, overview }) {
  const { state, go } = useStore()
  if (!agent && mate) return (
    <section className="stack16">
      <div className="review-head row gap8 wrap">
        <Face teammate={withAlias(state, mate)} size={24} state="waiting" words="needs your approval" />
        {list[0].origin === 'journey' ? <><QueueHeading overview={overview} onClick={() => go('/journeys/r/' + list[0].journeyRunId)}>{withAlias(state, mate).name}</QueueHeading><span className="muted small">From a journey</span></>
          : <><QueueHeading overview={overview} onClick={() => go('/team-thread/' + list[0].teamThreadId)}>{withAlias(state, mate).name}</QueueHeading><span className="muted small">From a team thread</span></>}
      </div>
      {list.map(d => <DraftCard key={d.id} draft={d} mode="review" />)}
    </section>
  )
  return (
    <section className="stack16">
      <div className="review-head row gap8 wrap">
        {agent ? <Face teammate={teammateFor(agent)} size={24} state="waiting" words="needs your approval" /> : <Icon name="mail" className="muted" />}
        {agent ? <><QueueHeading overview={overview} onClick={() => go(jobPath(agent))}>{mateOf(state, agent).name}</QueueHeading><span className="muted small">{jobName(agent)}</span></> : <QueueHeading overview={overview}>Drafts</QueueHeading>}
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

