import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { suggestions } from '../suggest'
import { AGENT_GROUPS, BUILD_SUGGESTIONS, DEFAULT_TOOLS, ICP, NEEDS, OUTBOUND_RUN, ROLES, SEND_MODES, TEMPLATES, TOOL_CATALOG, groupOf } from '../data'
import { useStore } from '../store'
import { canAccessJob, visibleJobs } from '../features/agents-pilot/job-access'
import { canAccessThreadChat } from '../features/threads/thread-access'
import { AgentActivity } from '../features/activity/agent-activity'
import { locationWith } from '../app/router/surfaces'
import { SkillsSection } from './Skills'
import { Avatar, BlastConfirm, Empty, Logo, Menu, Modal, MoreMenu, Tabs, Toggle, useDialogFocus, Segmented } from '../components/ui'
import DataTable from '../components/DataTable'
import { OutboundPrompt, PerfChart, StepList, TuningCard } from './Outbound'
import { TUNING_SETTINGS } from '../data'
import { accountName, agentRunLog, outboundRuns, sequenceOf, userName, whoName } from '../model'
import { appFor, has, missingNeeds, needWord } from '../connect'
import { fmtDate, fmtWhen, ymd } from '../time'
import { meetingRows } from '../calendar'
import { templateOutput, tuningSummary } from '../jobs'
import { LOOP_MS, leftOutWhy, n, runNumbers } from '../outbound'
import { AgentOutput } from '../components/Outputs'
import { DemoButton } from '../components/OutboundRun'
import Face, { LogoDot, StateDot } from '../components/Face'
import { LEADS, SPECIALISTS, TEAMMATE, leadsFirst, isHired, jobName, jobPath, jobStatus, nameOf, ownerOfRole, teamOf, teamPath, teammateFor, teammateIdFor, withAlias, mateOf } from '../teammates'
import { RUN_COST } from '../data'
import { rel } from '../time'
import { allHandoffs, threadsOf } from '../handoff'
import { roleOf } from '../admin'
import { specV, specVersions } from '../record'
import { ListCard, ListRow } from '../components/List'
import { PageHead } from '../components/PageHead'
import { Icon as RayaIcon } from '../components/icons'
import { PageHeader } from '../components/patterns/page-frames'
import { Button } from '../components/ui/button'
import { SectionToolbar, SegmentMenu, SegmentedControl } from '../components/patterns/section-toolbar'
import { SearchField } from '../components/patterns/search-field'
import { Tabs as JobTabs, TabsContent as JobTabContent, TabsList as JobTabList, TabsTrigger as JobTab } from '../components/ui/tabs'
import { JobRunHistory, JobRunSheet } from '../features/job-settings/job-settings'
import { jobRunRevertPlan } from '../features/job-settings/run-model'
import { fmtCredits, outOfCredits } from '../billing'


// Hire: give a job to a teammate. Outbound goes to Outbound Prospector, inbound to Inbound Responder, a custom job to whoever fits it (teammates.js).
function NewAgentMenu() {
  const { go } = useStore()
  // 1 New job menu, 3 paths (design step 4, 24 Oct 2026). Outbound and Inbound are job templates in the Marketplace.
  return (
    <Menu align="right" width={280} items={[
      // 10 Nov 2026: a job is an outcome an agent owns. Fixed steps (Describe it, Build step by step) moved to Automations > New automation.
      { label: 'From the library', icon: 'agents', sub: 'Ready-made agents and skills', onClick: () => go('/agents/marketplace') },
      { label: 'Outbound job', icon: 'send', sub: 'Find, qualify and book meetings', onClick: () => go('/agents/new') },
      { label: 'Inbound job', icon: 'mail', sub: 'Answer forms and demo requests', onClick: () => go('/agents/new?kind=inbound') },
    ]} trigger={({ open, toggle }) => <button className="btn primary" onClick={toggle} aria-haspopup="menu" aria-expanded={open}><Icon name="plus" />New job<Icon name="chev" /></button>} />
  )
}

// Team (default): the hired teammates. Explore: the library of jobs. Jobs: every job in 1 table, for power users, with a kind filter
// (VQA 15 Oct 2026: 3 tabs, not 5). Old #/agents/outbound, /inbound and /custom links land on #/agents/jobs?kind=<kind> (App.jsx).
// Runs (16 Oct 2026, after Grok's Automations > Runs): every job run across teammates, newest first.
// The Agents hub (24 Oct 2026): agents, skills and connectors together, then the jobs and runs they do. Templates (Explore) open from Jobs.
/* Plain words (9 Nov 2026, docs/ia-agents-2026-11-09.md): 4 nouns in the whole module. Agent = who does the work. Job = what an agent
   does on its own. 10 Nov 2026 (docs/ia-agents-automations-2026-11-10.md): automations are not jobs; they have their own sidebar row. Skill = what Raya does when asked. App = a tool Raya connects to. The tabs: Agents, Jobs,
   Activity (was Runs), Library (was Marketplace). Route ids stay, so every old link works. */
const TABS = [{ id: 'team', label: 'Agents' }, { id: 'jobs', label: 'Jobs' }, { id: 'runs', label: 'Activity' }, { id: 'marketplace', label: 'Library' }]
/* Marketplace (Mothi, 24 Oct 2026): everything you add from a catalogue, in 1 tab with 4 sections. The old explore, skills and
   connectors routes open their section here, so every link and deep link keeps working. */
// 10 Nov 2026: Job ideas (automation templates) moved to the Automations page; #/agents/marketplace?sec=automations goes there (App.jsx).
const MARKET = [['jobs', 'Agents'], ['skills', 'Skills']] // Apps left for #/connectors (10 Nov 2026)
const SECTION_OF_ROUTE = { explore: 'jobs', skills: 'skills' }
const marketPath = sec => '/agents/marketplace' + (sec && sec !== 'jobs' ? '?sec=' + sec : '')
// 10 Nov 2026: step-built jobs are automations (#/automations, data/automations.js). Jobs lists agent work: outbound, inbound and
// jobs hired from the Library (kind 'custom' with a templateId), which show as Library.
const JOB_KINDS = [['all', 'All'], ['outbound', 'Outbound'], ['inbound', 'Inbound']]
const jobsPath = kind => '/agents/jobs' + (kind && kind !== 'all' ? '?kind=' + kind : '')

/* Demo entry (Proposed) above the Outbound jobs table: the 1-approval chat run first, the 25s demo next to it.
   The step-by-step wizard stays on the PageHead's Hire menu. */
function DemoEntry() {
  const { runJob } = useStore()
  return (
    <div className="card demo-entry">
      <Face teammate={TEAMMATE.sachin} size={32} dot={false} />
      <span className="grow min-width-0">{OUTBOUND_RUN.agent} at work, {LOOP_MS / 1000}s</span>
      <span className="demo-entry-actions">
        <button className="btn secondary" onClick={() => runJob('outbound')}>Run it in chat</button>
        <DemoButton from="agents" />
      </span>
    </div>
  )
}

export function Agents({ tab, embedded = false, renderTemplateSheet, skillEntry, modernActivity = false }) {
  const { state, route, go, runJob } = useStore()
  const [prompting, setPrompting] = useState(null)
  // No tab, or an unknown one, renders Team. Old #/agents/templates links go to Explore first (App.jsx).
  const alias = SECTION_OF_ROUTE[tab]
  const t = tab === 'activity' && modernActivity ? 'runs' : alias ? 'marketplace' : TABS.some(x => x.id === tab) ? tab : 'team'
  const sec = alias || (MARKET.some(([k]) => k === route.query.sec) ? route.query.sec : 'jobs')
  const kind = JOB_KINDS.some(([k]) => k === route.query.kind) ? route.query.kind : 'all'
  const agentJobs = embedded ? visibleJobs(state) : state.agents
  const list = kind === 'all' ? agentJobs : agentJobs.filter(a => a.kind === kind)
  const jobFilters = useJobFilters(kind)
  return (
    <>
      {!embedded && <PageHead title="Agents" hero>
        <NewAgentMenu />
        {/* Team threads (Proposed): several teammates in 1 thread. The rest of the header's actions sit behind ⋯. */}
        <MoreMenu label="Agents: more actions" width={248} items={[
          { label: 'New team thread', icon: 'people', sub: 'Put a few agents on 1 goal', onClick: () => go('/team-thread/new') },
          ...(threadsOf(state).length ? [{ label: 'Threads', icon: 'reply', meta: threadsOf(state).length, onClick: () => go('/chats') }] : []),
        ]} />
      </PageHead>}
      {!embedded && <Tabs tabs={TABS} value={t} onChange={id => go(id === 'team' ? '/agents' : '/agents/' + (id === 'runs' && modernActivity ? 'activity' : id))} className="page-tabs scroll-tabs" />}
      <div className="page-body">
        {t === 'team' ? <Team />
        : t === 'marketplace' ? <div className="stack16">
          {!embedded && <Segmented className="jobs-kind" label="Library section" value={sec} onChange={k => go(marketPath(k))} opts={MARKET.map(([k, l]) => ({ id: k, label: l }))} />}
          {sec === 'jobs' ? <Explore renderTemplateSheet={renderTemplateSheet} scoped={embedded} />
          : <SkillsSection entry={skillEntry} />}
        </div>
        : t === 'runs' ? modernActivity ? <AgentActivity /> : <Runs scoped={embedded} />
        : <div className="stack16">
          {embedded ? <JobsToolbar kind={kind} filters={jobFilters} />
            : <Segmented className="jobs-kind" label="Kind of job" value={kind} onChange={k => go(jobsPath(k))} opts={JOB_KINDS.map(([k, l]) => ({ id: k, label: l }))} />}
        {list.length ? (
          kind === 'outbound' ? <div className="stack16"><DemoEntry /><AgentTable key={kind} list={list} pilot={embedded} filters={embedded ? jobFilters : undefined} /></div>
            : <AgentTable key={kind} list={list} pilot={embedded} filters={embedded ? jobFilters : undefined} />
        ) : kind === 'all' ? (
          <Empty icon="agents" title="No jobs yet">
            <button className="btn secondary" onClick={() => go('/agents/marketplace')}>Open the library</button>
          </Empty>
        ) : kind === 'outbound' ? (
          // The 1-approval chat run is the primary path; the wizard is the secondary 'Set up step by step'. Explore agents is in the header.
          <Empty icon="send" title="No outbound jobs yet">
            <button className="btn secondary" onClick={() => runJob('outbound')}>Run it in chat</button>
            <DemoButton from="outbound_empty" />
            <button className="btn" onClick={() => setPrompting('outbound')}>Set up step by step</button>
          </Empty>
        ) : (
          <Empty icon="mail" title="No inbound jobs yet">
            <button className="btn secondary" onClick={() => setPrompting('inbound')}><Icon name="plus" />New inbound job</button>
          </Empty>
        )}
        </div>}
      </div>
      {prompting && <OutboundPrompt inbound={prompting === 'inbound'} onClose={() => setPrompting(null)} />}
    </>
  )
}

/* Teammates > Team (Proposed, redesigned 15 Oct 2026 for focus): 1 card per hired teammate, needs your approval first, then working,
   then idle (teammates.js teamOf). Card: the 96px face with its dot, name, role, 1 line of the latest result. The whole card opens the
   chat. At most 1 action: Approve when something waits (it opens the chat at the approval), Connect when a job needs an app.
   Pause, Settings and Remove sit in the card's more menu. A new user with none sees who they can hire. */
function Team() {
  const { state, go, agentPending, dispatch, notify, openConnect } = useStore()
  const [removing, setRemoving] = useState(null)
  // Lead teammates first (Chief of Staff, Forecast Analyst), then the rest in state order: needs you, working, idle.
  const team = leadsFirst(teamOf(state, agentPending))
  if (!team.length) return (
    <Empty icon="agents" title="No agents yet">
      <button className="btn secondary" onClick={() => go('/agents/marketplace')}>Open the library</button>
    </Empty>
  )
  const setOn = (jobs, on, t) => { jobs.forEach(a => dispatch({ type: 'agentUpdate', id: a.id, patch: { status: on ? 'running' : 'paused' } })); notify(on ? `${t.name} is back on` : `${t.name} is paused`) }
  const remove = ({ t, jobs }) => { setRemoving(null); jobs.forEach(a => dispatch({ type: 'agentDelete', id: a.id })); notify(`${t.name} left your team`) }
  return (
    <div className="stack16">
      <div className="team-grid">{team.map(x => {
        const { t, jobs, statuses, status } = x
        const last = jobs.flatMap(a => agentRunLog(state, a.id).slice(0, 1).map(r => ({ ...r, a }))).sort((p, q) => Date.parse(q.at) - Date.parse(p.at))[0]
        const appr = jobs.find((a, i) => statuses[i].state === 'waiting' && !statuses[i].need && !statuses[i].credits)
        const needJob = !appr && jobs.find((a, i) => statuses[i].need), need = needJob && missingNeeds(state, needJob.needs)[0]
        const working = jobs.find(a => agentPending[a.id])
        const line = working ? `Running ${jobName(working)} now.` : appr ? `${statuses[jobs.indexOf(appr)].words[0].toUpperCase()}${statuses[jobs.indexOf(appr)].words.slice(1)}.` : last ? last.output?.headline : jobs.map(jobName).join(', ')
        const anyOn = jobs.some(a => a.status === 'running')
        return (
          <div key={t.id} className={'mate-card' + (status.state === 'waiting' ? ' needs' : '')}>
            <Face teammate={t} size={96} state={status.state} words={status.words} title={false} className="mate-face" />
            <span className="min-width-0 mate-id">
              <h3 className="truncate"><button className="mate-open" onClick={() => go(teamPath(t.id))} aria-label={`${t.name}, ${t.role}, ${status.words}. Open chat.`}>{t.name}</button></h3>
              <span className="mate-meta truncate">{TEAMMATE[t.id]?.lead ? <span className="lead-badge">{TEAMMATE[t.id].badge}</span> : t.role}</span>
            </span>
            <p className="clamp2">{line}</p>
            <div className="mate-foot">
              {appr ? <button className="btn secondary sm" onClick={() => go(teamPath(t.id) + '?job=' + appr.id + '&approve=1')}><Icon name="check" />Approve</button>
                : need ? <button className="btn sm" onClick={() => openConnect({ need, reason: `${t.name} needs your ${needWord(need)} for ${jobName(needJob)}.` })}>Connect {NEEDS[need].label}</button> : <span />}
              <span className="grow" />
              <MoreMenu size="sm" label={`${t.name}: more actions`} width={240} items={[
                { label: anyOn ? 'Pause' : 'Resume', icon: anyOn ? 'pause' : 'toggleIc', sub: jobs.length > 1 ? `All ${jobs.length} jobs` : undefined, onClick: () => setOn(jobs, !anyOn, t) },
                ...jobs.map(a => ({ label: jobs.length > 1 ? `Settings: ${jobName(a)}` : 'Settings', icon: 'gear', onClick: () => go(`/agents/a/${a.id}/settings`) })),
                '-',
                { label: 'Remove agent', icon: 'trash', danger: true, onClick: () => setRemoving(x) },
              ]} />
            </div>
          </div>
        )
      })}</div>
      {removing && <Modal title={`Remove ${removing.t.name}?`} size="small" onClose={() => setRemoving(null)}
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setRemoving(null)}>Cancel</button><button className="btn danger fill" onClick={() => remove(removing)}>Remove {removing.t.name}</button></span></>}>
        <p>{removing.t.name} stops {removing.jobs.map(jobName).join(', ')} and leaves your team. Drafts in Review stay there.</p>
      </Modal>}
    </div>
  )
}

/* Teammates > Explore (Proposed): every pre-built agent, in sections by the job it does (AGENT_GROUPS, data.js).
   1 search box and 1 job dropdown, so the filters take 1 row. The job is in the URL (?job=<id>) so a filter is linkable.
   ?a=<id> opens that agent's detail (global search links there); closing it keeps the job. ?q= (global search 'Show all')
   fills the search box once, then the text stays local, as on Accounts. */
const exploreUrl = (job, a) => { const q = new URLSearchParams({ ...(job ? { job } : {}), ...(a ? { a } : {}) }).toString(); return '/agents/explore' + (q ? '?' + q : '') }
// The same fields global search scores (name, group, card line), plus the teammate who does it ('isha'), so both boxes find the same jobs.
const agentMatches = (x, words) => [x.title, groupOf(x)?.label, x.desc, ownerOfRole(x.id)?.name].some(f => (f || '').toLowerCase().includes(words))

/* Explore (Proposed, redesigned 16 Oct 2026). 1 line on top, 'Describe a job, or pick one below':
   it filters as you type and offers 'Build a custom job' when nothing fits. Then From how you work, Recommended for you (up to 4 cards),
   then 1 section per job group (AGENT_GROUPS) with a header and a count. A row: the owner's face, the job, its 1-line benefit, a small
   Add, and ⋯ (Try on sample data, Details). The detail panel's action reads Add to Renewals Manager once Renewals Manager is on your team, else Add. */
const ORDER = new Map(AGENT_GROUPS.map((g, i) => [g.id, i]))
/* Recommended for you leads with 1 job per pillar, in the pitch's order (docs/messaging-and-lifecycle.md section 2): Pipeline, Renewals,
   The CRM. Each pillar offers its jobs in the doc's order and skips one already on your team. The 4th card follows the role and what is
   ready to start, 1 per teammate first. Each card carries its pillar as { t, pillar }. */
const PILLARS = [
  { id: 'pipeline', label: 'Pipeline', jobs: ['outbound', 'lead-scoring', 'closed-lost'] },
  { id: 'renewals', label: 'Renewals', jobs: ['renewals', 'churn-save', 'expansion'] },
  { id: 'crm', label: 'The CRM', jobs: ['crm-hygiene', 'dark-deals', 'salesforce-admin'] },
]
function recommended(state) {
  const role = ROLES.find(r => r.id === state.role), seed = role ? role.picks : BUILD_SUGGESTIONS
  const hiredJob = new Set(state.agents.map(a => a.templateId).filter(Boolean))
  const byId = id => TEMPLATES.find(x => x.id === id)
  const lead = PILLARS.map(p => ({ p, t: p.jobs.filter(id => !hiredJob.has(id)).map(byId).find(Boolean) })).filter(x => x.t).map(({ p, t }) => ({ t, pillar: p.label }))
  const taken = new Set(lead.map(x => x.t.id)), seen = new Set(lead.map(x => ownerOfRole(x.t.id)?.id))
  const ready = TEMPLATES.filter(t => t.needs.length && !missingNeeds(state, t.needs).length)
  const rest = [...new Set([...seed, ...ready.map(t => t.id)])].filter(id => !hiredJob.has(id) && !taken.has(id)).map(byId).filter(Boolean)
  // 1 per teammate first, so the cards show different people, then fill.
  const first = rest.filter(t => { const w = ownerOfRole(t.id)?.id; if (seen.has(w)) return false; seen.add(w); return true })
  return [...lead, ...[...first, ...rest.filter(t => !first.includes(t))].map(t => ({ t, pillar: null }))].slice(0, 4)
}
// What a job hands back, read from its steps: drafts and posts wait for approval, CRM writes wait for approval, else a report.
function outputOf(t, state) {
  const d = t.does.join(' / ').toLowerCase()
  const parts = [/draft\w* (a |the |1 )?(post|reply|response|message|keyword)|posts or sends/.test(d) && 'posts and messages',
    /draft\w* .*(email|outreach|follow-up|first touch|intro|renewal|save play|reconnection|board update)|writes .*email/.test(d) && 'emails',
    /crm updates|fixes each issue|proposes fixes|back to the crm/.test(d) && 'CRM updates'].filter(Boolean)
  if (parts.length) return (parts.length === 1 && parts[0] === 'CRM updates' ? 'CRM updates' : 'Drafts ' + parts.join(' and ')) + ' for your approval'
  if (/slack/.test(d)) return 'A report in Slack'
  return `A report in ${ownerOfRole(t.id) ? nameOf(state, ownerOfRole(t.id)) : 'the agent'}'s chat`
}
// The detail panel's action: Add to Renewals Manager once it is on your team, else Add. Explore rows always read Add.
const hireLabel = (state, t) => { const who = ownerOfRole(t.id); return who && isHired(state, who.id) ? `Add to ${nameOf(state, who)}` : 'Add' }

function Explore({ renderTemplateSheet, scoped }) {
  const { state, route, go, navigation, runJob, startTemplate, connectThen } = useStore()
  const [q, setQ] = useState(route.query.q || '')
  useEffect(() => { if (route.query.q != null) setQ(route.query.q) }, [route.query.q])
  const job = AGENT_GROUPS.find(g => g.id === route.query.job) || null
  const open = TEMPLATES.find(x => x.id === route.query.a)
  const openedHere = useRef(null)
  const openAt = id => {
    if (!renderTemplateSheet || !navigation) return go(exploreUrl(job?.id, id))
    const changes = { a: id, q: q || null }
    const next = locationWith(route.path, route.query, changes)
    if (open) return navigation.replace(next)
    openedHere.current = locationWith(route.path, route.query, { ...changes, a: null })
    return go(next)
  }
  const closeDetail = (leave = false) => {
    if (!renderTemplateSheet || !navigation) return go(exploreUrl(job?.id))
    const base = locationWith(route.path, route.query, { a: null, q: q || null })
    const pushed = openedHere.current === base
    openedHere.current = null
    if (pushed && !leave) return navigation.back(base)
    return navigation.replace(base)
  }
  const words = q.trim().toLowerCase()
  // A described job matches on any of its words of 4 letters or more, so 'find deals that stall' finds Dark Deals and Pipeline Risk.
  const terms = words.split(/\s+/).filter(w => w.length >= 4)
  const hit = x => !words || agentMatches(x, words) || (terms.length > 1 && terms.some(w => agentMatches(x, w)))
  const inGroup = g => TEMPLATES.filter(x => groupOf(x) === g && hit(x))
  const found = TEMPLATES.filter(x => hit(x) && (!job || groupOf(x) === job)).sort((x, y) => (ORDER.get(groupOf(x)?.id) ?? 99) - (ORDER.get(groupOf(y)?.id) ?? 99))
  const jobState = scoped ? { ...state, agents: visibleJobs(state) } : state
  const recs = !words && !job ? recommended(jobState) : []
  const sugs = !words && !job ? suggestions(jobState) : []
  const label = job ? job.label : 'All jobs'
  const custom = () => go('/automations/new?p=' + encodeURIComponent(q.trim()))
  const act = t => t.kind === 'outbound' ? runJob('outbound') : missingNeeds(state, t.needs).length ? connectThen(t) : startTemplate(t)
  const sampleOk = t => templateOutput(t.id, state, { sample: true }).lines.length > 0
  return (
    <>
      {/* 1 search field (8 Nov 2026): describe or search on the left, the job scope inside it on the right. Right-aligned menu: on a
          phone the field ends the row, so a left-aligned menu would run off the screen. */}
      {/* Inside Agents (8 Dec 2026 pass): the shared toolbar look. Describe or search on the left, the job goal on the right. */}
      {scoped ? <div data-section-toolbar="" data-agents-library-toolbar="" role="search" aria-label="Describe a job, or search jobs">
        <SearchField label="Describe a job, or search jobs" placeholder="Describe a job" icon="spark" value={q}
          onChange={value => { setQ(value); if (!value && route.query.q != null) go(exploreUrl(job?.id)) }}
          onKeyDown={e => { if (e.key === 'Enter' && words && !found.length) custom() }} />
        <div data-section-facets="">
          <SegmentMenu label="Job goal" value={job?.id || 'all'} onChange={id => go(exploreUrl(id === 'all' ? undefined : id))}
            options={[{ value: 'all', label: 'All jobs', count: TEMPLATES.filter(hit).length },
              ...AGENT_GROUPS.map(g => ({ value: g.id, label: g.label, count: inGroup(g).length }))]} />
        </div>
      </div> : <div className="explore-top">
        <div className="explore-search" role="search">
          <label className="explore-describe"><Icon name="spark" />
            <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && words && !found.length) custom() }} placeholder="Describe a job" aria-label="Describe a job, or search jobs" />
            {q && <button className="icon-button sm" aria-label="Clear" onClick={() => { setQ(''); if (route.query.q != null) go(exploreUrl(job?.id)) }}><Icon name="x" /></button>}
          </label>
          <Menu align="right" width={232} items={[{ label: 'All jobs', meta: TEMPLATES.filter(hit).length, check: !job, onClick: () => go(exploreUrl()) }, '-',
            ...AGENT_GROUPS.map(g => ({ label: g.label, meta: inGroup(g).length, check: job === g, onClick: () => go(exploreUrl(g.id)) }))]}
            trigger={({ open: on, toggle }) => <button className="explore-scope" onClick={toggle} aria-haspopup="menu" aria-expanded={on} aria-label={'Job: ' + label}>{label}<Icon name="chev" /></button>} />
        </div>
      </div>}
      {!words && !job && <Roster state={jobState} />}
      {sugs.length > 0 && <section className="explore-group" aria-labelledby="explore-suggestion">
        <h2 id="explore-suggestion" className="explore-heading">From how you work</h2>
        <div className="explore-suggestions">{sugs.map(x => (
          <div key={x.id} className="card explore-suggestion"><b>{x.title}</b><small className="muted">{x.why}</small>
            <button className="btn sm" onClick={() => go('/automations/new?p=' + encodeURIComponent(x.prompt))}>Set it up</button></div>
        ))}</div>
      </section>}
      {recs.length > 0 && <section className="explore-group" aria-labelledby="explore-rec">
        <h2 id="explore-rec" className="explore-heading">Recommended for you</h2>
        <div className="explore-recs">{recs.map(({ t, pillar }) => <RecCard key={t.id} t={t} pillar={pillar} current={open?.id === t.id} onOpen={() => openAt(t.id)} />)}</div>
      </section>}
      {words && <p className="explore-heading" role="status">{found.length} {found.length === 1 ? 'job matches' : 'jobs match'}</p>}
      {/* Trimmed 10 Nov 2026 (screen audit: 208 controls here, the median screen has 14). With no search and no goal picked, the page
          showed all 59 jobs in 9 groups, each row with 3 buttons. Now it shows the 9 goals; a goal or a search shows its jobs. The
          scope menu in the search field still lists every goal. */}
      {!words && !job && <section className="explore-group" aria-labelledby="explore-goals">
        <h2 id="explore-goals" className="explore-heading">Browse jobs by goal</h2>
        <div className="row gap8 wrap">{AGENT_GROUPS.filter(g => inGroup(g).length).map(g => <button key={g.id} className="btn" onClick={() => go(exploreUrl(g.id))}>{g.label}<span className="tab-count">{inGroup(g).length}</span></button>)}</div>
      </section>}
      {(words || job) && (job ? [job] : AGENT_GROUPS).map(g => ({ g, list: found.filter(x => groupOf(x) === g) })).filter(x => x.list.length).map(({ g, list }) => (
        <section key={g.id} className="explore-group" aria-labelledby={'xp-' + g.id}>
          <h2 id={'xp-' + g.id} className="explore-heading">{g.label}<span className="explore-count">{list.length}</span></h2>
          <div className="explore-list" role="list">{list.map(t => {
            const who = ownerOfRole(t.id), whoName = who ? nameOf(state, who) : ''
            return (
              <div key={t.id} className="explore-row" role="listitem">
                <button className={'explore-open' + (open?.id === t.id ? ' on' : '')} aria-current={open?.id === t.id ? 'true' : undefined} onClick={() => openAt(t.id)} title={t.desc} aria-label={`${t.title}: ${t.desc} Details.`}>
                  {who ? <Face teammate={who} size={32} dot={false} words={isHired(jobState, who.id) ? `${whoName}, on your team` : `${whoName}, not on your team yet`} /> : <span className="home-setup-icon"><Icon name="spark" /></span>}
                  <span className="min-width-0 explore-text"><b className="truncate">{t.title}</b></span>
                </button>
                <button className="icon-button explore-action explore-add" onClick={() => act(t)} aria-label={`Add ${t.title}`} title="Add"><Icon name="plus" /></button>
                <MoreMenu size="sm" label={`${t.title}: more actions`} width={210} items={[
                  ...(sampleOk(t) ? [{ label: 'Try on sample data', icon: 'play', onClick: () => runJob('template', { templateId: t.id }) }] : []),
                  { label: 'Details', icon: 'info', onClick: () => openAt(t.id) },
                ]} />
              </div>
            )
          })}</div>
        </section>
      ))}
      {words && <div className={'explore-custom' + (found.length ? '' : ' alone')}>
        <span className="home-setup-icon"><Icon name="plus" /></span>
        <span className="grow min-width-0">{found.length ? 'Not quite it?' : `No match for “${q.trim()}”`}</span>
        <button className={'btn sm ' + (found.length ? '' : 'secondary')} onClick={custom}>Build a custom job</button>
      </div>}
      {open && <TemplateModal t={open} jobState={jobState} onClose={closeDetail} renderTemplateSheet={renderTemplateSheet} />}
    </>
  )
}

/* Teammates > Runs (Proposed, 16 Oct 2026, after Grok's Automations > Runs): every job run across teammates, newest first. A row:
   the teammate's face, the job, when, the result's headline and the credits it used. Credits come from the credit ledger (billing.js):
   a run with a 'run' entry for its job within a few seconds used RUN_COST; seeded and sample runs from before credits used none.
   Filter by teammate. A row opens the run in the teammate's chat (?run=<id> scrolls to it). */
function Runs({ scoped }) {
  const { state, route, go } = useStore()
  const who = route.query.who || ''
  const ledger = (state.billing?.ledger || []).filter(e => e.reason === 'run')
  const credits = (a, r) => ledger.some(e => e.agentId === a.id && Math.abs(Date.parse(e.createdAt) - Date.parse(r.at)) < 5000) ? RUN_COST : 0
  // Hand-offs in team threads (Proposed) are runs too: who handed to whom, what, and the credits the teammate who started used.
  const hofs = allHandoffs(state).filter(({ t }) => !scoped || canAccessThreadChat(t, state.user?.Id)).map(({ h, t }) => ({ h, th: t, tid: h.to, by: h.from, r: { at: h.createdAt } }))
  const all = [...(scoped ? visibleJobs(state) : state.agents).flatMap(a => agentRunLog(state, a.id).map(r => ({ r, a, tid: teammateIdFor(a) }))), ...hofs].sort((x, y) => Date.parse(y.r.at) - Date.parse(x.r.at))
  const mates = [...new Set(all.flatMap(x => [x.tid, x.by]).filter(id => TEAMMATE[id]))].map(id => withAlias(state, TEAMMATE[id]))
  const rows = who ? all.filter(x => x.tid === who || x.by === who) : all
  const pick = id => go('/agents/runs' + (id ? '?who=' + id : ''))
  if (!all.length) return (
    <Empty icon="history" title="No runs yet" body="Every job run lands here.">
      <button className="btn" onClick={() => go('/agents/explore')}>Explore jobs</button>
    </Empty>
  )
  const label = who ? mates.find(t => t.id === who)?.name || 'Agent' : 'All agents'
  return (
    <div className="stack16">
      <div className="row gap8 wrap">
        <Menu width={232} items={[{ label: 'All agents', meta: all.length, check: !who, onClick: () => pick('') }, '-', ...mates.map(t => ({ label: t.name, meta: all.filter(x => x.tid === t.id).length, check: who === t.id, onClick: () => pick(t.id) }))]}
          trigger={({ open, toggle }) => <button className="btn" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={'Agent: ' + label}>{label}<Icon name="chev" /></button>} />
        <span className="muted small">{rows.length} {rows.length === 1 ? 'run' : 'runs'}</span>
      </div>
      <div className="explore-list runs-list" role="list">{rows.map(({ r, a, tid, h, th, by }) => {
        const t = withAlias(state, TEAMMATE[tid])
        if (h) { const from = by === 'user' ? 'You' : withAlias(state, TEAMMATE[by])?.name || 'Someone'; return (
          <button key={h.id} role="listitem" className="explore-row run-row" onClick={() => go('/team-thread/' + th.id)} aria-label={`Hand-off: ${from} to ${t.name}, ${h.what}, ${rel(h.createdAt)}. ${h.credits} ${h.credits === 1 ? 'credit' : 'credits'}. Open the team thread.`}>
            <Face teammate={t} size={32} dot={false} words={t.name} />
            <span className="min-width-0 explore-text grow"><span className="row gap8 min-width-0"><b className="truncate">{from}<Icon name="arrowR" className="chain-arrow" />{t.name}</b><small className="faint nowrap">Hand-off · {rel(h.createdAt)}</small></span><small className="muted truncate">{h.what && h.what !== th.title ? `${h.what} · ${th.title}` : th.title}</small></span>
            <small className="run-credits nowrap" title={h.credits ? `${h.credits} credit used when ${t.name} started` : 'No new agent started, so no credits'}>{h.credits} {h.credits === 1 ? 'credit' : 'credits'}</small>
          </button>
        ) }
        const c = credits(a, r)
        return (
          <button key={r.id || a.id + r.at} role="listitem" className="explore-row run-row" onClick={() => go(teamPath(tid) + '?job=' + a.id + (r.id ? '&run=' + r.id : ''))} aria-label={`${t.name}, ${jobName(a)}, ${rel(r.at)}. ${r.output?.headline || ''} Open in chat.`}>
            <Face teammate={t} size={32} dot={false} words={t.name} />
            <span className="min-width-0 explore-text grow"><span className="row gap8 min-width-0"><b className="truncate">{jobName(a)}</b><small className="faint nowrap">{t.name} · {rel(r.at)}</small></span><small className="muted truncate">{r.output?.headline || 'No headline'}{r.sample ? ' (sample data)' : ''}</small></span>
            {c > 0 && <small className="run-credits nowrap" title={`${c} credit used`}>{c} cr</small>}
          </button>
        )
      })}</div>
    </div>
  )
}

// Connector logos for a job's needs. A dot on each: green connected, none when not. The words are in the tooltip.
function NeedLogos({ t }) {
  const { state } = useStore()
  if (!t.needs.length) return <span className="explore-needs faint small">No apps needed</span>
  return <span className="explore-needs" aria-label={'Needs ' + t.needs.map(n => NEEDS[n].label).join(', ')}>{t.needs.map(n => {
    const on = has(state, n), app = appFor(state, n)
    return <LogoDot key={n} name={app} size={20} state={on ? 'connected' : null} words={on ? `${app} connected` : `Needs ${NEEDS[n].label}`} />
  })}</span>
}

// A recommended card: the outcome line, who does it, and what it needs.
/* Lead teammates and specialists (Proposed, 18 Oct 2026). Leads: Chief of Staff routes asks, Forecast Analyst turns the admin's write rules into the rules
   every teammate follows (Settings > Write rules). Specialists: the other 10. A card opens that teammate's chat. */
function Roster({ state }) {
  const { go } = useStore()
  const card = t0 => { const t = withAlias(state, t0), on = isHired(state, t.id); return { t, on } }
  return (
    <section className="explore-group roster" aria-labelledby="xp-leads">
      <h2 id="xp-leads" className="explore-heading">Lead agents</h2>
      <div className="lead-row">{LEADS.map(card).map(({ t, on }) => (
        <div key={t.id} className="card lead-card">
          <Face teammate={t} size={56} state={on ? 'active' : undefined} dot={on} words={on ? `${t.name}, on your team` : t.name} />
          <span className="min-width-0 grow">
            <span className="row gap8 wrap"><button className="mate-open lead-name" onClick={() => go(teamPath(t.id))}>{t.name}</button><span className="lead-badge">{t.badge}</span></span>
            <small className="muted lead-line">{t.lead1}</small>
            {t.id === 'arjun' && <button className="link-button small" onClick={() => go('/settings/rules')}>Write rules</button>}
          </span>
        </div>
      ))}</div>
      <hr className="roster-div" />
      <div className="row gap8 explore-spec-heading"><h2 className="explore-heading grow">Specialists</h2><button className="btn sm" onClick={() => go('/agents/marketplace')}><Icon name="agents" />Find an agent</button></div>
      <div className="spec-grid">{SPECIALISTS.map(card).map(({ t, on }) => (
        <button key={t.id} className="spec-card" onClick={() => go(teamPath(t.id))}>
          <Face teammate={t} size={40} state={on ? 'active' : undefined} dot={on} words={on ? `${t.name}, on your team` : t.name} />
          <span className="min-width-0"><b className="truncate">{t.name}</b><small className="muted truncate">{t.role}</small></span>
        </button>
      ))}</div>
    </section>
  )
}

function RecCard({ t, pillar, onOpen, current }) {
  const { state } = useStore()
  const who = withAlias(state, ownerOfRole(t.id)), miss = missingNeeds(state, t.needs).length, ready = !miss
  return (
    // current: its details are open already, so the card says so (aria-current) instead of reopening them.
    <button className={'explore-rec' + (current ? ' on' : '')} aria-current={current ? 'true' : undefined} onClick={onOpen}>
      <span className="row gap8">{who && <Face teammate={who} size={32} dot={false} words={`${who.name}, ${who.role}`} />}<small className="muted grow min-width-0 truncate">{who ? who.name : groupOf(t)?.label}</small>{pillar && <span className="explore-pillar">{pillar}</span>}</span>
      <b title={t.desc}>{t.title}</b>
      <span className="row gap8 explore-rec-foot"><NeedLogos t={t} /><span className="grow" />{ready ? <Icon name="checkCircle" className="ok" title="Ready to start" aria-label="Ready to start" /> : <small className="faint" title={`Needs ${miss} ${miss === 1 ? 'app' : 'apps'}`}>+{miss}</small>}</span>
    </button>
  )
}

/* 1 row per need (Proposed): the app that serves it, with a dot on its logo (green connected, yellow expired or waiting on admin),
   and the fix in place. The panel stays open. The words are in the dot's tooltip and screen-reader label. */
function NeedRow({ need, reason }) {
  const { state, openConnect } = useStore()
  const apps = NEEDS[need].apps, on = has(state, need)
  const admin = !on && apps.find(x => state.conn[x]?.status === 'admin'), expired = !on && apps.find(x => state.conn[x]?.status === 'expired')
  const app = on ? appFor(state, need) : admin || expired || appFor(state, need)
  return (
    <div className="need-row row gap12">
      <LogoDot name={app} state={on ? 'connected' : admin || expired ? 'attention' : null} words={on ? `${app} connected` : admin ? `${app} is waiting on your admin` : expired ? `${app} needs reconnecting` : undefined} />
      <span className="grow min-width-0"><b>{NEEDS[need].label}:</b> {on ? app : admin ? `${app}, waiting on your admin` : expired ? `${app}, needs reconnecting` : 'Not connected'}</span>
      {on || admin ? null
        : expired ? <button className="btn sm" onClick={() => openConnect({ need, app: expired, mode: 'reconnect', reason })}>Reconnect</button>
        : <button className="btn sm" onClick={() => openConnect({ need, reason })}>Connect</button>}
    </div>
  )
}

/* A job's detail as a side panel (Proposed, 15 Oct 2026): what it does in 4 steps, what it needs with Connect in place, when it runs,
   what it hands back, and 'Nothing sends or writes without your approval'. 1 blue primary: Hire Renewals Manager, Add to Renewals Manager, or Connect and hire when an
   app is missing. Try on sample data is the secondary. Outbound: Run it in chat (the 1-approval run), the 25s demo, Set up step by step. */
function TemplateModal({ t, jobState, onClose, renderTemplateSheet }) {
  const { state, go, connectReq, startTemplate, connectThen, runJob } = useStore()
  const missing = missingNeeds(state, t.needs), ready = !missing.length
  const sampleOk = templateOutput(t.id, state, { sample: true }).lines.length > 0
  const reason = need => `${t.title} needs your ${needWord(need)}.`
  const panel = useRef()
  // Escape and the backdrop close the ConnectSheet on top first, not this panel.
  const close = () => { if (!connectReq) onClose() }
  useDialogFocus(panel, !renderTemplateSheet && !connectReq)
  useEffect(() => { if (renderTemplateSheet) return; if (!panel.current?.contains(document.activeElement)) panel.current?.focus(); const k = e => e.key === 'Escape' && close(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [connectReq, renderTemplateSheet])
  const outbound = () => { onClose(true); go('/agents/new/outbound?p=' + encodeURIComponent(OUTBOUND_RUN.prompt)) }
  const trySample = () => { onClose(true); runJob('template', { templateId: t.id }) }
  const runChat = () => { onClose(true); runJob('outbound') }
  const who = withAlias(state, ownerOfRole(t.id)), hired = who && isHired(jobState, who.id)
  const give = hireLabel(jobState, t)
  const foot = t.kind === 'outbound' ? <><button className="btn" onClick={outbound}>Set up step by step</button><DemoButton from="explore" /><button className="btn primary" onClick={runChat}>Run it in chat</button></>
    : <>{sampleOk && <button className="btn secondary" onClick={trySample}>Try on sample data</button>}
        {ready ? <button className="btn primary" onClick={() => { onClose(true); startTemplate(t) }}><Icon name="play" />{give}</button>
          : <button className="btn primary" onClick={() => connectThen(t)}>Connect and {give[0].toLowerCase() + give.slice(1)}</button>}</>
  const lead = who && <Face teammate={who} size={48} dot={false} words={hired ? `${who.name}, on your team` : `${who.name}, not hired yet`} />
  const subtitle = who ? `${who.name}, ${who.role}` : groupOf(t)?.label
  const body = <div className="explore-panel-body">
          <p className="muted">{t.desc}</p>
          <ol className="explore-steps mt16">{t.does.slice(0, 4).map((d, i) => <li key={d}><span>{i + 1}</span>{d}</li>)}</ol>
          <div className="need-list mt16">{t.needs.length ? t.needs.map(n => <NeedRow key={n} need={n} reason={reason(n)} />) : <p className="muted need-row">Starts right away.</p>}</div>
          {t.optional.length > 0 && <div className="row gap6 wrap mt8"><span className="muted small">Plus</span>{t.optional.map(n => <span key={n} className="chip"><Logo name={appFor(state, n)} size={16} />{NEEDS[n].label}</span>)}</div>}
          <p className="row gap8 mt16" title="When it runs"><Icon name="clock" className="muted" />{t.schedule}</p>
          <p className="row gap8 mt8" title="What you get"><Icon name="inbox" className="muted" />{t.kind === 'outbound' ? 'Emails to new leads, sent as 1 batch' : outputOf(t, state).replace(/ for your approval$/, '')}</p>
          <p className="explore-trust row gap8"><Icon name="lock" />Nothing sends or writes without your approval.</p>
        </div>
  if (renderTemplateSheet) return renderTemplateSheet({ title: t.title, subtitle, lead, body, footer: foot, onClose: close, blocked: Boolean(connectReq) })
  return (
    <div className="explore-scrim" onMouseDown={e => e.target === e.currentTarget && close()}>
      <aside className="explore-panel" role="dialog" aria-modal="true" aria-label={t.title} tabIndex={-1} ref={panel}>
        <div className="explore-panel-head">
          {lead}
          <div className="grow min-width-0"><h3>{t.title}</h3><small className="muted">{subtitle}</small></div>
          <button className="icon-button" aria-label="Close" onClick={close}><Icon name="x" /></button>
        </div>
        {body}
        <div className="explore-panel-foot">{foot}</div>
      </aside>
    </div>
  )
}

/* A job's state, shown, never a text chip: its teammate's face with the job's dot (teammates.js jobStatus). The words are the
   tooltip and the screen-reader label. Used wherever a job shows on its own (Home cards, search, settings). */
function JobFace({ a, size = 24 }) {
  const { state, agentPending } = useStore()
  const st = jobStatus(state, a, agentPending || {})
  return <Face teammate={teammateFor(a)} size={size} state={st.state} words={`${jobName(a)}, ${st.words}`} />
}

// The job, its teammate under it.
// The job's teammate, by the name you gave them.
function MateName({ a }) { const { state } = useStore(); return <small className="muted truncate">{mateOf(state, a).name}</small> }
const AGENT_FIRST = { k: 'name', label: 'Job', icon: 'loop', w: 300, sort: a => a.name, csv: a => a.auto ? a.name : jobName(a), cell: a => a.auto ? <span className="row gap12 min-width-0"><span className="automation-icon" aria-hidden="true"><Icon name={a.icon} /></span><span className="dstack min-width-0"><b className="truncate">{a.name}</b><small className="muted truncate">{a.kindLabel}</small></span></span> : <span className="row gap12 min-width-0"><JobFace a={a} /><span className="dstack min-width-0"><b className="truncate">{jobName(a)}</b><MateName a={a} /></span>{a.onHome && <span className="on-home">On Home</span>}</span> }
// An agent's count (agent.counts may be partial: a custom agent has runs only). The Runs column reads runs, else touches sent.
const cnt = (a, k) => a.counts?.[k] || 0
const runsOf = a => a.counts?.runs ?? a.counts?.sent ?? 0
// The owner by User id: Ben for private agents, Taylor Reed for shared ones (seed).
const ownerOf = a => userName(a.ownerId)
const AGENT_COLS = (state, pilot) => [
  { k: 'kind', label: 'Type', icon: 'spark', w: 110, sort: a => a.kind, cell: a => a.kind === 'custom' ? 'Library' : a.kind[0].toUpperCase() + a.kind.slice(1) },
  { k: 'trigger', label: 'Trigger', icon: 'clock', w: 200, sort: a => a.auto ? a.trigger : a.schedule || '', cell: a => a.auto ? <span className="truncate muted">{a.trigger}</span> : <span className="truncate muted">{a.kind === 'custom' ? a.schedule : `${cnt(a, 'meetings')} ${cnt(a, 'meetings') === 1 ? 'meeting' : 'meetings'} booked`}</span> },
  { k: 'status', label: 'State', icon: 'toggleIc', w: pilot ? 166 : 110, sort: a => a.auto ? a.st : jobStatus(state, a).words, csv: a => a.auto ? a.st : jobStatus(state, a).short, cell: a => {
    const st = a.auto ? { state: a.state, short: a.st } : jobStatus(state, a)
    const dot = <StateDot state={st.state} words={st.short} />
    return pilot ? <span className="row gap6 nowrap" title={a.auto ? a.st : st.words}><span aria-hidden="true">{dot}</span>{st.short}</span> : dot
  } },
  { k: 'owner', label: 'Owner', icon: 'user', w: 150, sort: ownerOf, cell: a => <span className="row gap6"><Avatar name={ownerOf(a)} />{ownerOf(a)}</span> },
  { k: 'runs', label: 'Runs', icon: 'history', w: 90, num: true, sort: runsOf, cell: runsOf, foot: rs => 'Sum ' + rs.reduce((t, a) => t + runsOf(a), 0) },
  { k: 'meetings', label: 'Meetings', icon: 'meet', w: 100, num: true, sort: a => cnt(a, 'meetings'), cell: a => cnt(a, 'meetings'), foot: rs => 'Sum ' + rs.reduce((t, a) => t + cnt(a, 'meetings'), 0) },
  { k: 'created', label: 'Created', icon: 'calendar', w: 130, sort: a => a.createdAt, cell: a => a.createdAt ? fmtDate(ymd(a.createdAt)) : '' },
]

const STATUS = [['needs', 'Needs me'], ['running', 'Running'], ['paused', 'Paused'], ['drafts', 'Drafts'], ['all', 'All']]
// The Jobs filters: search, My jobs or Shared, and status. They reset when the kind changes, as the keyed table did.
// Status filter (design step 2, 24 Oct 2026). Needs me: approval, a missing connection, credits, or an automation draft. A member
// starts on Needs me; managers and admins on All. Drafts: automation drafts, and a custom job that is not live and has never run.
function useJobFilters(resetKey) {
  const { state } = useStore()
  const initial = roleOf(state) === 'member' ? 'needs' : 'all'
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('me')
  const [status, setStatus] = useState(initial)
  const [key, setKey] = useState(resetKey)
  if (key !== resetKey) { setKey(resetKey); setQ(''); setScope('me'); setStatus(initial) }
  return { q, setQ, scope, setScope, status, setStatus }
}

/* Jobs toolbar inside Agents (Dec 2026 pass, the Inbox frame): search on the left; kind, My jobs or Shared, and status on the right.
   1 line, no row count (the tab already shows it). Kind keeps its own URL (?kind=). */
function JobsToolbar({ kind, filters }) {
  const { go } = useStore()
  return <SectionToolbar search={{ label: 'Search jobs', value: filters.q, onChange: filters.setQ }}
    segments={{ label: 'Status', value: filters.status, onChange: filters.setStatus,
      options: STATUS.map(([k, l]) => ({ value: k, label: k === 'all' ? 'All statuses' : l })) }}>
    <SegmentMenu label="Kind of job" value={kind} onChange={k => go(jobsPath(k))}
      options={JOB_KINDS.map(([k, l]) => ({ value: k, label: k === 'all' ? 'All kinds' : l, icon: k === 'outbound' ? 'send' : k === 'inbound' ? 'mail' : undefined }))} />
    <SegmentedControl label="Whose jobs" value={filters.scope} onChange={filters.setScope}
      options={[{ value: 'me', label: 'My jobs' }, { value: 'shared', label: 'Shared' }]} />
  </SectionToolbar>
}

/* Jobs table from the reference Agents > Custom screenshot: search, Filter, Sort, My jobs / Shared / Active, checkboxes, On Home, State. */
function AgentTable({ list, pilot, filters }) {
  const { state, go, dispatch, notify, setInviteOpen, track } = useStore()
  const own = useJobFilters('')
  const { q, setQ, scope, setScope, status, setStatus } = filters || own
  const stOf = a => a.auto ? (a.st === 'Needs you' ? 'needs' : a.st === 'Paused' ? 'paused' : 'running') : jobStatus(state, a).state === 'waiting' ? 'needs' : a.status !== 'running' ? 'paused' : 'running'
  const isDraft = a => a.auto ? !!a.draft : a.kind === 'custom' && a.status !== 'running' && !runsOf(a)
  const statusOk = a => status === 'all' || (status === 'drafts' ? isDraft(a) : stOf(a) === status)
  const [sel, setSel] = useState([])
  const [askDel, setAskDel] = useState(null) // the blast-radius dialog for bulk Delete: { rs, done }
  let rows = [...list].filter(a => a.name.toLowerCase().includes(q.toLowerCase()) && (scope === 'shared' ? a.visibility === 'shared' : a.visibility !== 'shared') && statusOk(a))
  rows = [...rows].sort((x, y) => (y.createdAt || '').localeCompare(x.createdAt || ''))
  return (
    <div className="stack16">
      {!filters && <div className="row gap8 wrap">
        <div className="search row gap6"><Icon name="search" /><input placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} aria-label="Search jobs" /></div>
        <button className={'fchip' + (scope === 'me' ? ' on' : '')} onClick={() => setScope('me')}>My jobs</button>
        <button className={'fchip' + (scope === 'shared' ? ' on' : '')} onClick={() => setScope('shared')}>Shared</button>
        <Segmented className="jobs-kind" label="Status" value={status} onChange={setStatus} opts={STATUS.map(([k, l]) => ({ id: k, label: l }))} />
        <span className="grow" />
      </div>}
      {/* Shared jobs work for the whole team: the natural place to bring the team in (growth loop, Proposed). */}
      {scope === 'shared' && <p className="muted small row gap8 wrap">Shared agents work for your whole team.<button className="link-button" onClick={() => { track('invite_prompt_clicked', { from: 'shared_jobs' }); setInviteOpen(true) }}>Invite a teammate</button></p>}
      {askDel && <BlastConfirm title={`Delete ${n(askDel.rs.length, 'job')}?`} label={`Delete ${n(askDel.rs.length, 'job')}`} danger onClose={() => setAskDel(null)}
        onConfirm={() => { askDel.rs.forEach(a => dispatch({ type: 'agentDelete', id: a.id })); notify('Deleted ' + askDel.rs.length); askDel.done() }}
        lines={[{ text: `Deletes ${n(askDel.rs.length, 'job')}`, sub: askDel.rs.slice(0, 3).map(jobName).join(' · ') + (askDel.rs.length > 3 ? ` and ${askDel.rs.length - 3} more` : '') },
          askDel.rs.some(a => a.status === 'running') && { text: `${askDel.rs.filter(a => a.status === 'running').length} running now stop at once`, tone: 'warn' },
          { text: 'Their schedules stop. Drafts already in Review stay there.', tone: 'skip' }, { text: 'This cannot be undone.', tone: 'warn' }]} />}
      <DataTable id="agents" rows={rows} first={AGENT_FIRST} columns={AGENT_COLS(state, pilot)} defaultCols={pilot ? ['status', 'trigger', 'owner', 'runs', 'created'] : ['kind', 'trigger', 'status', 'owner', 'created']}
        onRow={a => go(a.auto ? '/automations/' + a.id : jobPath(a))} picked={sel} onPicked={setSel} exportName="jobs" empty="No jobs match." noCount={pilot} actionsWidth={pilot ? 112 : undefined}
        bulk={(rs, done) => <>
          <button className="btn sm" onClick={() => { const jobs = rs.filter(a => !a.auto); jobs.forEach(a => dispatch({ type: 'agentUpdate', id: a.id, patch: { status: 'paused' } })); notify('Paused ' + jobs.length); done() }}><Icon name="pause" />Pause</button>
          <button className="btn sm" onClick={() => { const jobs = rs.filter(a => !a.auto); jobs.forEach(a => dispatch({ type: 'agentUpdate', id: a.id, patch: { status: 'running' } })); notify('Resumed ' + jobs.length); done() }}><Icon name="play" />Resume</button>
          <button className="btn sm" onClick={() => setAskDel({ rs: rs.filter(a => !a.auto), done })}><Icon name="trash" />Delete</button>
        </>}
        actions={a => { const menu = a.auto ? null : <Menu align="right" width={190} items={[
          { label: a.status === 'running' ? 'Pause' : 'Resume', icon: a.status === 'running' ? 'pause' : 'play', onClick: () => dispatch({ type: 'agentUpdate', id: a.id, patch: { status: a.status === 'running' ? 'paused' : 'running' } }) },
          { label: a.onHome ? 'Hide from Home' : 'Show on Home', icon: 'home', onClick: () => dispatch({ type: 'agentUpdate', id: a.id, patch: { onHome: !a.onHome } }) },
          { label: 'Delete', icon: 'trash', danger: true, onClick: () => setAskDel({ rs: [a], done: () => {} }) },
        ]} trigger={({ toggle }) => <button className="icon-button sm" aria-label={jobName(a) + ' options'} onClick={toggle}><Icon name="dots" /></button>} />
          // In Agents the row's Open is a tonal button up front (the record-table rule); the rest stays in ⋯.
          return pilot ? <span data-agents-row-actions=""><Button type="button" size="sm" variant="tonal" theme="neutral" aria-label={`Open ${a.auto ? a.name : jobName(a)}`}
            onClick={() => go(a.auto ? '/automations/' + a.id : jobPath(a))}>Open</Button>{menu}</span> : menu }} />
    </div>
  )
}

// The needs a set of tools brings (Send email needs email). An agent needs these on top of its template's needs.
const toolNeeds = tools => [...new Set((tools || []).map(id => TOOL_CATALOG.find(t => t.id === id)?.need).filter(Boolean))]
// New tools for an agent: its base needs (template or seed) stay, tool needs follow the tools.
const withTools = (a, tools) => { const base = a.baseNeeds || (a.needs || []).filter(n => !toolNeeds(a.tools || DEFAULT_TOOLS).includes(n)); return { tools, baseNeeds: base, needs: [...new Set([...base, ...toolNeeds(tools)])] } }

/* Tools list from the screenshot: Add tool menu, icon + name + category path, delete per row.
   A tool whose app is not connected asks for it first, then adds the tool. */
function ToolsCard({ tools, onChange }) {
  const { state, openConnect } = useStore()
  const avail = TOOL_CATALOG.filter(t => !tools.includes(t.id))
  const missing = t => t.need && !has(state, t.need)
  const pathOf = t => t.id === 'email' ? `Apps / ${appFor(state, 'email')}` : t.path
  const add = t => missing(t)
    ? openConnect({ need: t.need, reason: `${t.name} needs your ${needWord(t.need)}.`, doneLabel: 'Add tool', onDone: () => onChange([...tools, t.id]) })
    : onChange([...tools, t.id])
  return (
    <section>
      <div className="row tools-head"><h3 className="tools-title grow">Tools</h3>
        <Menu align="right" width={300} items={avail.length ? avail.map(t => ({ label: t.name, sub: missing(t) ? `Needs ${NEEDS[t.need].label}` : pathOf(t), icon: t.icon, onClick: () => add(t) })) : [{ label: 'All tools added' }]}
          trigger={({ toggle }) => <button className="btn" onClick={toggle}><Icon name="plus" />Add tool<Icon name="chev" /></button>} />
      </div>
      <div className="tools">
        {tools.length === 0 && <p className="muted pad16">No tools. Text replies only.</p>}
        {tools.map(id => TOOL_CATALOG.find(t => t.id === id)).map(t => (
          <div key={t.id} className="tool row top gap12">
            <Icon name={t.icon} />
            <div className="grow min-width-0"><b>{t.name}</b><small className="muted">{pathOf(t)}</small></div>
            {missing(t) && <span className="row gap6 small muted nowrap"><StateDot state="attention" words={`Needs ${NEEDS[t.need].label}`} />Needs {NEEDS[t.need].label}</span>}
            <button className="icon-button" aria-label={'Remove ' + t.name} onClick={() => onChange(tools.filter(x => x !== t.id))}><Icon name="trash" /></button>
          </div>
        ))}
      </div>
    </section>
  )
}

/* The step builder (NewCustom, JobBuilder, 18 Oct 2026) left on 10 Nov 2026 (IA step 2): a job built with steps is an automation, built
   and edited at #/automations. App.jsx sends #/agents/new/custom there. A job hired from the Library has no steps to edit. */

/* Versions of what the agent was told (10 Nov 2026, record.js). Newest first. A run keeps the version it ran under. */
function SpecVersions({ a }) {
  const { state } = useStore()
  const list = [...specVersions(a)].reverse().slice(0, 5), ran = (state.runs || []).filter(r => r.kind === 'job' && r.agentId === a.id)
  return (
    <ListCard label={`Instructions, version ${specV(a)}`}>
      {list.map(x => { const n = ran.filter(r => (r.specV || 1) === x.v).length; return (
        <ListRow key={x.v} title={`Version ${x.v}${x.v === specV(a) ? ', current' : ''}`}
          sub={`${x.changed.length ? 'Changed: ' + x.changed.join(', ') + '.' : 'As it was set up.'} ${x.at ? rel(x.at) + '.' : ''} ${n === 1 ? '1 run' : n + ' runs'} on record. Fingerprint ${x.hash}.`} />) })}
    </ListCard>
  )
}
function Rules({ a }) {
  const { state, dispatch, go, notify } = useStore()
  const list = a.instructions || []
  if (!list.length) return <p className="muted">None yet. Type a rule in the <button className="link-button" onClick={() => go(jobPath(a))}>chat with {mateOf(state, a).name}</button>, like “skip companies under 50 people”.</p>
  return <div className="agent-chat-rules">{list.map((x, i) => (
    <div key={i + x} className="tr"><Icon name="notes" className="muted" /><span className="grow min-width-0">{x}</span>
      <button className="icon-button sm" aria-label={'Remove ' + x} onClick={() => { dispatch({ type: 'agentUpdate', id: a.id, patch: { instructions: list.filter((_, j) => j !== i) } }); notify('Instruction removed') }}><Icon name="x" /></button></div>
  ))}</div>
}

/* 'This run' (Proposed): the counts of the agent's last approved run, from outbound.js runNumbers, the same numbers as the chat run.
   Every drop shows: found to new is the leads left out, new to ICP is the qualify step, emailed to replied is the replies. */
export function ThisRun({ run }) {
  const { state, go } = useStore()
  const k = runNumbers(run, state), chat = state.chats.some(c => c.id === run.chatId)
  const cells = [
    { v: k.found, label: 'found' }, { v: k.skipped, label: 'left out', note: leftOutWhy(k) }, { v: k.fresh, label: 'new' },
    { v: k.qualified, label: 'match your ICP', title: `ICP fit ${ICP.fitMin} or above: ${ICP.line}` },
    { v: k.emailed, label: 'emailed' }, { v: k.replied, label: 'replied' }, { v: k.booked, label: 'booked' },
  ]
  return (
    <div className="card run-card">
      <div className="row gap8 wrap card-head">
        <h4 className="sub flush">This run</h4><span className="muted small grow">{fmtWhen(run.startedAt)}</span>
        {chat && <button className="btn" onClick={() => go('/chat/' + run.chatId)}>Open the run<Icon name="arrowR" /></button>}
      </div>
      <div className="run-numbers mt8">{cells.map(c => (
        <div key={c.label} className="run-number" title={c.title}><b>{c.v}</b><span>{c.label}</span>{c.note && <small>{c.note}</small>}</div>
      ))}</div>
    </div>
  )
}

/* Job settings (#/agents/a/:id/settings): Monitor, Configure or Sequence and Tuning. The job's teammate chat (AgentChat.jsx) is its
   default page, so back goes to the chat, focused on this job. */
// 'Today, 14:05:32': run history rows carry seconds, so 2 runs in 1 minute read apart.
const stamp = iso => fmtWhen(iso) + ':' + String(new Date(iso).getSeconds()).padStart(2, '0')

export function AgentDetail({ id, modern = false }) {
  const { state, getState, route, dispatch, go, navigation, notify, agentPending, runAgent, openConnect } = useStore()
  const runTrigger = useRef(null)
  const runHeading = useRef(null)
  const a = state.agents.find(x => x.id === id && (!modern || canAccessJob(x, state.user?.Id)))
  // ?tab=configure opens the builder (a new custom job lands there after Save).
  // ?tab=configure (old links) and ?tab=steps open the builder; ?tab=runs the runs.
  const requested = ['configure', 'steps'].includes(route.query.tab) && a?.kind !== 'custom' ? 'steps'
    : route.query.tab === 'runs' || (modern && route.query.tab === 'settings') ? route.query.tab : 'overview'
  const [localTab, setLocalTab] = useState(requested)
  const tab = modern ? requested : localTab
  const setTab = next => modern ? go(locationWith(route.path, route.query, { tab: next === 'overview' ? null : next, run: null })) : setLocalTab(next)
  if (!a && modern) return <section data-raya-job=""><PageHeader title="Job not available" icon="agent" />
    <Button asChild variant="outline"><a href="#/agents/jobs"><RayaIcon name="left" size="sm" />Back to jobs</a></Button>
  </section>
  if (!a) return <><PageHead back="/agents" title="Job not found" /><Empty title="This job was removed" /></>
  const who = teammateFor(a), st = jobStatus(state, a, agentPending)
  const isCustom = a.kind === 'custom'
  // design step 3 (24 Oct 2026): 4 tabs. A Library job has no Steps tab since 10 Nov 2026: its steps are the agent's to pick (IA step 2).
  const tabs = isCustom ? ['overview', 'runs', 'settings'] : ['overview', 'steps', 'runs', 'settings']
  const running = a.status === 'running'
  // Blocked is worked out from missing needs, never stored.
  const missing = missingNeeds(state, a.needs), need = missing[0], pending = !!agentPending[a.id]
  const log = agentRunLog(state, a.id), last = log[0], earlier = cnt(a, 'runs') - log.length
  // This agent's own drafts waiting in Review (origin 'agent'). A run's drafts get the agent only once approved.
  const waiting = state.drafts.filter(d => d.status === 'pending' && d.origin === 'agent' && d.agentId === a.id).length
  const booked = meetingRows(state).filter(r => r.agentId === a.id).sort((x, y) => Date.parse(x.at) - Date.parse(y.at))
  // The run agent's last approved run (store.jsx outboundApprove sets lastRunId). A run the store no longer has shows nothing.
  const lastRun = a.lastRunId ? outboundRuns(state).find(r => r.id === a.lastRunId) || null : null
  const blockedWhy = need ? `Connect ${NEEDS[need].label} first` : null
  // Running or paused is not the send mode. Autopilot is earned per agent (Review), so the Monitor tab names both.
  const mode = SEND_MODES.find(m => m.id === a.sendMode)
  const noCredits = outOfCredits(state)
  const runNow = modern ? null : <button className="btn primary" disabled={pending || !!need} title={blockedWhy || undefined} onClick={() => runAgent(a.id)}>{pending ? <><span className="pulse" />Running</> : <><Icon name="play" />Run now</>}</button>
  const toggle = () => {
    dispatch({ type: 'agentUpdate', id: a.id, patch: { status: running ? 'paused' : 'running' } })
    notify(running ? `${jobName(a)} paused` : `${jobName(a)} resumed`)
  }
  const run = modern && tab === 'runs' ? log.find(item => item.id === route.query.run) : null
  const runRecord = run && state.runs.find(item => item.id === run.id)
  const openRun = (runId, trigger) => {
    runTrigger.current = trigger
    go(locationWith(route.path, route.query, { tab: 'runs', run: runId }))
  }
  const closeRun = () => {
    const href = locationWith(route.path, route.query, { run: null })
    if (runTrigger.current?.isConnected) navigation.back(href)
    else navigation.replace(href)
  }
  const revertRun = () => {
    if (!jobRunRevertPlan(getState(), a.id, run.id).length) throw new Error('The pending drafts changed')
    dispatch({ type: 'jobRunRevert', jobId: a.id, id: run.id })
    notify('Run reverted. Pending drafts removed.')
  }
  const body = <>
      {modern && need && <div data-job-connection="">
        <span>{who.name} needs {needWord(need)} for this job.</span>
        <Button variant="outline" type="button" onClick={() => openConnect({ need, reason: `${who.name} needs your ${needWord(need)} for ${jobName(a)}.` })}>Connect {NEEDS[need].label}</Button>
      </div>}
      {modern && isCustom && noCredits && <div data-job-connection="">
        <span>This job needs {fmtCredits(RUN_COST)} credits to run.</span>
        <Button variant="outline" asChild><a href="#/settings/billing">View credits</a></Button>
      </div>}
      <div className={modern ? undefined : 'page-body'} data-job-body={modern ? '' : undefined}>
        {!modern && need && <div className="draft-bar row gap8 wrap mb16"><Icon name="info" /><span className="grow">{who.name} needs {needWord(need)} for {jobName(a)}.</span>
          <button className="btn" onClick={() => openConnect({ need, reason: `${who.name} needs your ${needWord(need)} for ${jobName(a)}.` })}>Connect {NEEDS[need].label}</button></div>}
        {tab === 'overview' && (isCustom ? (
          <div className="stack16">
            <div className="kpis"><div><small>Schedule</small><b>{a.schedule}</b></div><div><small>Runs</small><b>{cnt(a, 'runs')}</b></div><div><small>Last run</small><b>{last || log[0] ? fmtWhen((last || log[0]).at) : cnt(a, 'runs') ? 'Before this log' : 'No runs yet'}</b></div></div>
            <div className="card">
              <div className="row gap8 wrap"><h4 className="sub flush grow">Latest output</h4>{runNow}</div>
              {/* 9 Nov 2026 (happy-flow test): seeded runs have a count but no kept output; say so, not "No runs yet" beside "Runs 5". */}
              <div className="mt12">{last ? <AgentOutput entry={last} /> : pending ? <p className="muted">Running for the first time.</p>
                : earlier > 0 ? <p className="muted">{earlier} earlier {earlier === 1 ? 'run was' : 'runs were'} before Raya kept outputs here. Run now to see the latest.</p> : <p className="muted">No runs yet.</p>}</div>
            </div>
            <div className="card"><h4 className="sub">Prompt</h4><p>{a.prompt}</p></div>
          </div>
        ) : (
          <div className="stack16">
            <div className="kpis"><div><small>Prospects</small><b>{cnt(a, 'prospects')}</b></div><div><small>Touches sent</small><b>{cnt(a, 'sent')}</b></div><div><small>Replies</small><b>{cnt(a, 'replies')}</b></div><div><small>Meetings booked</small><b>{cnt(a, 'meetings')}</b></div></div>
            {/* The 30-day chart is seeded data, so only seeded agents show it. An agent that has sent nothing shows the empty state. */}
            {a.seeded ? <PerfChart /> : !(cnt(a, 'sent') > 0) && <div className="card"><Empty icon="send" title="No sends yet." body={`${waiting} ${waiting === 1 ? 'draft waits' : 'drafts wait'} for your review.`}><button className="btn primary" onClick={() => go('/review')}>Review</button></Empty></div>}
            {/* The meetings this job booked, from the 1 calendar (calendar.js meetingRows): the same rows and times as the week view. */}
            <div className="card row gap12 wrap"><Icon name={running ? 'play' : 'pause'} />
              <div className="grow min-width-0"><b>{running ? 'Job running' : 'Job paused'}</b><small className="muted">Paused: replies still reach you. Nothing new sends.</small>
                {mode && <small className="muted">Send mode: {mode.label}.{a.sendMode === 'review' ? ` ${waiting} ${waiting === 1 ? 'draft waits' : 'drafts wait'} in Review.` : ''}</small>}</div>
              {a.sendMode === 'review' && <button className="btn" onClick={() => go('/review')}>Open Review</button>}
              <Toggle on={running} label="Job running" onChange={() => { dispatch({ type: 'agentUpdate', id: a.id, patch: { status: running ? 'paused' : 'running' } }); notify(running ? `${jobName(a)} paused` : `${jobName(a)} resumed`) }} /></div>
          </div>
        ))}
        {tab === 'steps' && !isCustom && <div className="seq-wrap"><StepList steps={sequenceOf(state, a)?.steps || []} clean={a.clean || 0} sample={state.drafts.find(d => d.agentId === a.id)}
          onChange={steps => dispatch({ type: 'agentSteps', id: a.id, steps })} /></div>}
        {tab === 'runs' && modern && <JobRunHistory runs={log} earlier={Math.max(0, earlier)} active={run?.id} onOpen={openRun} fallbackRef={runHeading} />}
        {tab === 'runs' && (!modern || !isCustom) && (isCustom ? <div className="stack16">
          <div className="card"><h4 className="sub">Run history</h4>
              {log.map((r, i) => <div key={r.id || r.at + i} className="tr"><Icon name="checkCircle" className="ok" /><span className="grow min-width-0 truncate">{r.output?.headline}</span><span className="muted small nowrap">{stamp(r.at)}</span></div>)}
              {earlier > 0 && <div className="tr"><Icon name="history" className="muted" /><span className="grow muted">{earlier} earlier {earlier === 1 ? 'run' : 'runs'}</span></div>}
              {!log.length && earlier <= 0 && <p className="muted">No runs yet.</p>}
            </div>
        </div> : <div className="stack16">
            {lastRun && <ThisRun run={lastRun} />}
            <div className="card"><div className="row"><h4 className="sub grow">Meetings booked</h4></div>
              {booked.length ? booked.map(r => <div key={r.id} className="tr full-width"><Icon name="calendar" /><span className="grow min-width-0 truncate"><b>{whoName(r.whoIds[0])}</b> · {r.company || accountName(r.whatId)}</span><span className="muted small nowrap">{fmtWhen(r.at)}</span></div>)
                : <p className="muted">No meetings yet. Replies come to you.</p>}
            </div>
        </div>)}
        {tab === 'settings' && (isCustom ? <>
          <div className="workflow-settings stack16">
            <section><h3 className="tools-title">Instructions</h3><p className="card mt12">{a.prompt}</p>
              <div className="card mt12"><div className="row gap8"><h4 className="sub grow">From chat</h4></div><Rules a={a} /></div>
              <div className="mt12"><SpecVersions a={a} /></div>
              <label className="row gap12 home-toggle mt12"><Toggle on={!!a.onHome} label="Show on Home" onChange={() => dispatch({ type: 'agentUpdate', id: a.id, patch: { onHome: !a.onHome } })} />Show on Home</label></section>
            <ToolsCard tools={a.tools || DEFAULT_TOOLS} onChange={tools => dispatch({ type: 'agentUpdate', id: a.id, patch: withTools(a, tools) })} />
          </div>
        </> : <div className="stack16">
            <div className="seq-wrap"><TuningCard summary={a.tuning?.summary || tuningSummary({ kind: a.kind, target: a.brief?.target, goal: a.brief?.goal })} settings={a.tuning?.settings || TUNING_SETTINGS} onSave={tuning => { dispatch({ type: 'agentUpdate', id: a.id, patch: { tuning } }); notify('Tuning saved') }} /></div>
            <div className="card"><div className="row gap8"><h4 className="sub grow">Instructions</h4></div><Rules a={a} /></div>
            <SpecVersions a={a} />
        </div>)}
      </div>
  </>
  if (!modern) return <>
    <PageHead className="agent-chat-top" back={jobPath(a)} title={<span className="row gap8 min-width-0">
      <Face teammate={who} size={32} state={st.state} words={`${jobName(a)}, ${st.words}`} />
      <span className="agent-chat-title"><span className="truncate">{jobName(a)}</span><span className="muted nowrap">{who.name} · Settings</span></span>
    </span>}>
      <button className="btn" onClick={toggle}><Icon name={running ? 'pause' : 'toggleIc'} />{running ? 'Pause' : 'Resume'}</button>
    </PageHead>
    <Tabs tabs={tabs.map(t => ({ id: t, label: t[0].toUpperCase() + t.slice(1) }))} value={tab} onChange={setTab} className="page-tabs" />
    {body}
  </>

  const tone = { waiting: 'warning', working: 'ai', active: 'success', done: 'success' }[st.state] || 'neutral'
  const primary = isCustom ? {
    id: 'run', label: pending ? 'Running' : 'Run now', icon: 'play', variant: 'solid', disabled: pending || Boolean(need) || noCredits,
    onSelect: () => runAgent(a.id),
  } : undefined
  return <section data-raya-job="">
    <Button variant="ghost" size="sm" data-job-back="" asChild><a href={`#${jobPath(a)}`}><RayaIcon name="left" size="sm" />Back to agent</a></Button>
    <PageHeader title={jobName(a)} icon="agent" meta={who.name} status={{ label: st.short, tone }}
      primary={primary} actions={[{ id: 'toggle', label: running ? 'Pause' : 'Resume', icon: running ? 'pause' : 'play', onSelect: toggle }]} />
    <JobTabs value={tab} onValueChange={setTab}>
      <JobTabList variant="line" data-workspace-tabs="" data-job-tabs="" aria-label="Job settings">
        {tabs.map(t => <JobTab key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</JobTab>)}
      </JobTabList>
      <JobTabContent value={tab} key={tab}>{body}</JobTabContent>
    </JobTabs>
    {run && <JobRunSheet key={run.id} run={run} record={runRecord} state={state} job={a}
      onClose={closeRun} onRevert={revertRun} returnFocus={runTrigger} fallbackRef={runHeading} />}
  </section>
}
