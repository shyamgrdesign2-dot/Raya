/* Journeys (was Journeys; journeys refactor 19 Oct 2026; docs/adr-journeys.md, rules in journey.js). Routes: #/journeys (list, ?tab=open|won|lost),
   #/journeys/<id> (1 journey: Board, Rhythm, Writing, People, Settings), #/journeys/r/<runId> (1 run: next action and the activity record).
   Old #/journeys and #/sequences links redirect here (App.jsx).
   Every run is simulated on seed data. Nothing is sent. */
import { useId, useRef, useState } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { RayaThemeScope } from '../app/providers/raya-theme-provider'
import { Icon as RayaIcon } from '../components/icons'
import { PageHeader } from '../components/patterns/page-frames'
import { CardShell, HeaderStatusTag } from '../components/patterns/card-shell'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { useUnsavedChanges } from '../lib/unsaved'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog'
import { filterVisible } from '../access'
import { rel } from '../time'
import Icon from '../icons'
import { useStore } from '../store'
import { ACCOUNTS, CUSTOMERS } from '../data'
import { accountById, accountName, displayName, enrollmentLabel, opportunityById, personById } from '../model'
import { days1, winLoss } from '../journey'
import { LIMITS, TEMPLATES, hasRhythm } from '../journey'
import { STATUS, OUTCOME, bucketOf, isOpen, journeyById, journeysOf, nextLine, openRun, runById, runsFor, runsOf, stageIndex, stageOf, whenOf } from '../journey'
import { TEAMMATE, nameOf } from '../teammates'
import Face from '../components/Face'
import { ClockBar } from '../components/Cadence'
import { Menu, Modal, Tabs, cssVars, Segmented } from '../components/ui'
import { planOf } from '../billing'
import DataTable from '../components/DataTable'
import { PageHead } from '../components/PageHead'
import { money } from '../components/ui'
// Sequencing inside a journey, and New journey (19 Oct 2026).
import { JourneySequence, NewJourney, RunPeople } from '../components/JourneySequence'
import { BlockedNote, TurnOnConfirm, startBlocker } from '../components/TurnOn'
import { contactsAt } from '../journey'
import { peopleByIds, planEnroll } from '../outbound'
// Rhythm, Writing, People and Settings reuse the sequence sections (Sequences.jsx) and Cadence.jsx (journeys refactor, 19 Oct 2026).
import { RunConfirm as SeqRunConfirm, SeqSettings, Tuning as SeqTuning } from './Sequences'
import SeqTrigger from '../components/SeqTrigger'
import CallScreen from '../components/CallScreen'
import { DueNow, Replies } from '../components/Cadence'
import { repliesOf } from '../cadence'

function JourneyBack({ href, children }) {
  return <a href={href} data-focus-back=""><RayaIcon name="left" size="xs" />{children}</a>
}

function JourneyFrame({ modern, view, children }) {
  return modern ? <RayaThemeScope data-journey-flow={view}>{children}</RayaThemeScope> : <>{children}</>
}

const statusTone = run => run.status === 'waiting' ? 'warning' : ['lost', 'churned', 'unsubscribed'].includes(run.outcome?.kind)
  ? 'error' : run.status === 'done' ? 'success' : run.status === 'active' ? 'info' : 'neutral'

const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`
const TONE = { active: 'active', waiting: 'paused', parked: '', done: 'running', ended: '' }
const Status = ({ r }) => <span className={'status ' + (TONE[r.status] || '') + (r.outcome?.kind === 'lost' || r.outcome?.kind === 'churned' ? ' journey-lost' : '')}>{r.outcome ? OUTCOME[r.outcome.kind] : STATUS[r.status]}</span>
const Mate = ({ id, size = 24 }) => { const { state } = useStore(); const t = TEAMMATE[id]; return t ? <Face teammate={{ ...t, name: nameOf(state, t) }} size={size} dot={false} /> : <span className="journey-rule" aria-hidden="true"><Icon name={id === 'you' ? 'user' : 'gear'} /></span> }
const byName = (state, id) => id === 'you' ? 'You' : id === 'rule' ? 'Rule' : TEAMMATE[id] ? nameOf(state, TEAMMATE[id]) : id

// Where an account is, in a seller's words (19 Oct 2026, agentic): the board and the journey cards say this, not the stage ids.
const STAGE_PLAIN = { reach: 'Reaching out', engage: 'In conversation', meet: 'Meeting', commit: 'Closing', health: 'Health check', recap: 'Value recap', commercials: 'Quote', signed: 'Signing' }
// A journey card's stages (19 Oct 2026): 1 row of equal columns, the open-run count big and the stage name small under it.
// It never wraps, whatever the stage names or how many. Stages with no open run fade. Owners live on the journey page.
function Stages({ j, counts }) {
  return (
    <ol className="journey-funnel" aria-label="Open runs by stage" ref={cssVars({ '--stage-count': j.stages.length })}>{j.stages.map(st => {
      const n = counts?.[st.id] || 0
      return <li key={st.id} className={'journey-funnel-step' + (n ? '' : ' zero')} title={`${STAGE_PLAIN[st.id] || st.name}: ${n} open`}>
        <b>{n}</b><small>{STAGE_PLAIN[st.id] || st.name}</small>
      </li>
    })}</ol>
  )
}

function RunTable({ rows }) {
  const { state, go } = useStore()
  if (!rows.length) return <p className="muted small">No runs here.</p>
  return (
    <div className="journey-table" role="table" aria-label="Runs">
      <div className="journey-row journey-header-cell" role="row"><span role="columnheader">Company</span><span role="columnheader">Journey</span><span role="columnheader">Where</span><span role="columnheader">Status</span><span role="columnheader">Next</span></div>
      {rows.map(r => { const j = journeyById(state, r.journeyId), st = stageOf(j, r.stageId), deal = r.dealId && opportunityById(state, r.dealId)
        return <button key={r.id} className="journey-row" role="row" onClick={() => go('/journeys/r/' + r.id)}>
          <span role="cell" className="min-width-0"><b className="truncate">{accountName(r.accountId)}</b>{deal && <small className="muted truncate">{deal.StageName}{deal.Amount ? ' · ' + money(deal.Amount) : ''}</small>}</span>
          <span role="cell" className="small">{j?.name}</span>
          <span role="cell" className="row gap6 small"><Mate id={st?.teammateId} size={20} />{STAGE_PLAIN[st?.id] || st?.name}</span>
          <span role="cell"><Status r={r} /></span>
          <span role="cell" className="small muted journey-next-cell" title={nextLine(r, state)}>{nextLine(r, state)}</span>
        </button> })}
    </div>
  )
}

export function JourneyList({ tab: t }) {
  const { state, go, route } = useStore()
  const all = runsOf(state), js = journeysOf(state)
  const tab = ['open', 'won', 'lost', 'winloss'].includes(t) ? t : 'open'
  const count = b => all.filter(r => bucketOf(r) === b).length
  const rows = all.filter(r => bucketOf(r) === tab).sort((a, b) => (a.status === 'waiting' ? -1 : 0) - (b.status === 'waiting' ? -1 : 0))
  const [making, setMaking] = useState(false)
  return (
    <>
      {(making || route.query.new) && <NewJourney onClose={() => { setMaking(false); if (route.query.new) go('/journeys') }} />}
      <PageHead title="Journeys" hero>
        <button className="btn primary" onClick={() => setMaking(true)}><Icon name="plus" />New journey</button>
      </PageHead>
      <div className="page-body">
        <div className="stack16">
          <div className="kpis tight"><div><small>Open</small><b>{count('open')}</b></div><div><small>Need you</small><b>{all.filter(r => r.status === 'waiting').length}</b></div><div><small>Won or renewed</small><b>{count('won')}</b></div><div><small>Lost or ended</small><b>{count('lost')}</b></div></div>
          <div className="journey-cards">{js.map(j => { const mine = runsFor(state, j.id), open = mine.filter(isOpen)
            const counts = Object.fromEntries(j.stages.map(st => [st.id, open.filter(r => r.stageId === st.id).length]))
            return <button key={j.id} className="card journey-card" onClick={() => go('/journeys/' + j.id)}>
              <span className="row gap8"><b className="grow">{j.name}</b><span className={'status' + (j.status === 'live' ? ' running' : ' paused')}>{j.status === 'live' ? 'Live' : 'Paused'}</span></span>
              <span className="small muted">{j.goal.text}</span>
              <Stages j={j} counts={counts} />
              <span className="small muted">{open.length === 1 ? '1 company in progress' : `${open.length} companies in progress`} · {plural(mine.filter(r => bucketOf(r) === 'won').length, j.template === 'renewal' ? 'renewal' : 'win')}</span>
            </button> })}</div>
          {/* Shared plays (Growth plan, id team): a leader hands a research play to reps. Kept as their own pages under #/plays/<id>. */}
          {planOf(state).id === 'team' && (state.plays || []).length > 0 && <section className="card"><div className="row gap8"><h4 className="sub grow">Shared with reps</h4><button className="btn sm" onClick={() => go('/plays/new')}><Icon name="plus" />Share a play</button></div>
            <ul className="platform-list">{state.plays.map(x => <li key={x.id}><button className="link-button" onClick={() => go('/journeys/' + x.id)}>{x.name}</button></li>)}</ul></section>}
          <Tabs tabs={[{ id: 'open', label: `Open (${count('open')})` }, { id: 'won', label: `Won or replied (${count('won')})` }, { id: 'lost', label: `Lost (${count('lost')})` }, { id: 'winloss', label: 'What worked' }]} value={tab} onChange={x => go('/journeys' + (x === 'open' ? '' : '?tab=' + x))} />
          {tab === 'winloss' ? js.map(j => <WinLoss key={j.id} journeyId={j.id} titled />) : <><p className="small muted">Open a company to see whose move it is and what happened.</p><RunTable rows={rows} /></>}
          <p className="small faint">Sample data. Where a date was never recorded, the company shows Day N.</p>
        </div>
      </div>
    </>
  )
}

function StartModal({ j, onClose }) {
  const { state, dispatch, notify } = useStore()
  const pool = j.template === 'renewal' ? CUSTOMERS.map(accountById).filter(Boolean) : ACCOUNTS
  const free = pool.filter(a => !openRun(state, j.id, a.Id))
  const [pick, setPick] = useState([]), [confirm, setConfirm] = useState(false)
  const flip = id => setPick(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  // Guarded start (components/TurnOn.jsx): who gets what, from the journey's real rhythm, before anything starts.
  const q = j.sequenceId && (state.sequences || []).find(x => x.id === j.sequenceId), rhythm = hasRhythm(j) && !!q
  const people = rhythm ? pick.flatMap(id => planEnroll(state, peopleByIds(state, contactsAt(id).map(x => x.Id))).add.map(x => ({ name: x.name, accountId: id }))) : []
  // An account with nobody ready still starts: its run waits with a task to add a contact (journey.js startRuns). So only an empty pick blocks.
  const blocked = startBlocker({ accounts: pick.length })
  const go = () => { dispatch({ type: 'journeyStart', journeyId: j.id, accountIds: pick, from: 'Added by you' }); notify(j.template === 'renewal' ? `${plural(pick.length, 'run')} started. Renewals Manager checks health first.` : `${plural(pick.length, 'run')} started. Step 1 drafts wait in Review.`); onClose() }
  const mate = TEAMMATE[j.stages[0]?.teammateId]
  if (confirm) return <TurnOnConfirm name={j.name} mate={mate && { name: nameOf(state, mate) }} autoOn={q ? (q.autoOn ?? !!q.active) : false} outreach={hasRhythm(j)} people={people} accountIds={pick} onCancel={() => setConfirm(false)} onConfirm={go} />
  return (
    <Modal title={`Add companies to ${j.name}`} onClose={onClose} foot={<><BlockedNote id="start-why" text={blocked} /><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!!blocked} aria-describedby={blocked ? 'start-why' : undefined} onClick={() => setConfirm(true)}>Review and start</button></>}>
      {free.length ? <ul className="journey-pick">{free.map(a => <li key={a.Id}><label className="row gap8"><input type="checkbox" checked={pick.includes(a.Id)} onChange={() => flip(a.Id)} /><span className="grow">{a.Name}</span><span className="small muted">{a.Industry || (a.Type === 'Customer' ? 'Customer' : '')}</span></label></li>)}</ul>
        : <p className="muted">Every company here already has an open run.</p>}
      <p className="small muted mt8">Companies with an open run in this journey are not listed: 1 open run per company.</p>
    </Modal>
  )
}

/* A journey (19 Oct 2026, journeys refactor). The section name is Journeys; code keeps 'journey'. 5 tabs:
   - Board: open accounts by stage, the closed ones under the board, and the runs table.
   - Rhythm: the steps (edited in place), what is due now, replies, and the switch that lets automatic steps send.
   - Writing: how Raya writes the steps (the sequence's Tuning).
   - People: everyone the rhythm reached, 1 row each.
   - Settings: goal, limits, what starts it, and the mailbox it sends from.
   A renewal play has no rhythm: its emails come from its stages, so it shows Board and Settings only. */
/* 3 tabs since 19 Oct 2026 (agentic, docs/adr-agentic-journeys.md): Accounts (where each account is and whose move it is), Contacts (who it
   reached) and Instructions (goal, how the teammate works and writes, sending, limits; the starting outreach plan sits under Advanced).
   Old ?tab=rhythm and ?tab=writing links open Instructions. */
const PLAY_TABS = [['board', 'Companies'], ['people', 'People'], ['settings', 'Instructions']]
const TAB_ALIAS = { rhythm: 'settings', writing: 'settings' }
export function PlayPage({ id, tab: t, modern = false }) {
  const { state, dispatch, go, notify, route } = useStore()
  const contentId = useId()
  const j = journeyById(state, id)
  const [starting, setStarting] = useState(false), [calling, setCalling] = useState(null), [running, setRunning] = useState(false), [resuming, setResuming] = useState(false)
  // Board or List (19 Oct 2026): the board for a glance at the funnel, the list (sortable, scales to many accounts) for working it.
  const [view, setView] = useState(() => { try { return localStorage.getItem('raya_journey_view') || 'board' } catch { return 'board' } })
  if (!j) return modern ? <JourneyFrame modern view="record"><PageHeader title="Journey not found" facts={[{ key: 'back', text: <JourneyBack href="#/agents/jobs">Jobs</JourneyBack> }]} /></JourneyFrame> : <PageHead back="/journeys" title="Journey not found" />
  const q = j.sequenceId && (state.sequences || []).find(x => x.id === j.sequenceId)
  const tabs = PLAY_TABS
  const tab = tabs.some(([k]) => k === (TAB_ALIAS[t] || t)) ? (TAB_ALIAS[t] || t) : 'board'
  const mine = runsFor(state, j.id).filter(run => !modern || canSeeRun(state, run))
  const activeView = modern && ['board', 'list'].includes(route.query.view) ? route.query.view : view
  const people = journeyPeople(state, j, mine)
  const callQueue = people.map(x => ({ whoId: x.whoId || x.id, name: x.name }))
  const autoLive = q && q.steps.some(s => s.mode === 'auto' && (q.autoOn ?? !!q.active) && q.stepOn?.[s.id] !== false)
  const pickTab = value => {
    if (!modern) return go('/journeys/' + j.id + (value === 'board' ? '' : '?tab=' + value))
    const params = new URLSearchParams(route.query)
    if (value === 'board') params.delete('tab')
    else params.set('tab', value)
    go('/journeys/' + j.id + (params.size ? '?' + params : ''))
  }
  const pickView = value => {
    setView(value)
    if (modern) go('/journeys/' + j.id + '?' + new URLSearchParams({ ...route.query, view: value }))
    else try { localStorage.setItem('raya_journey_view', value) } catch {}
  }
  const toggle = () => {
    if (j.status !== 'live') { setResuming(true); return }
    dispatch({ type: 'journeyToggle', id: j.id })
    notify(`${j.name} paused. Runs stop moving and automatic steps are off.`, { label: 'Undo', onClick: () => dispatch({ type: 'journeyToggle', id: j.id }) })
  }
  const label = j.status === 'live' ? 'Pause' : 'Resume'
  const glyph = j.status === 'live' ? 'pause' : 'play'
  return (
    <JourneyFrame modern={modern} view="record">
      {modern ? <PageHeader title={j.name} icon="journey" status={{ label: j.status === 'live' ? 'Live' : 'Paused', tone: j.status === 'live' ? 'success' : 'neutral' }}
        facts={[{ key: 'back', text: <JourneyBack href="#/agents/jobs">Jobs</JourneyBack> }]}
        actions={[{ id: 'toggle', label, icon: glyph, onSelect: toggle }]}
        primary={{ id: 'add', label: 'Add companies', icon: 'plus', variant: 'solid', onSelect: () => setStarting(true) }} />
        : <PageHead back="/journeys" title={j.name}>
          <button className="btn" onClick={toggle}><Icon name={glyph} />{label}</button>
          <button className="btn primary" onClick={() => setStarting(true)}><Icon name="plus" />Add companies</button>
        </PageHead>}
      {modern ? <TabsPrimitive.Root value={tab} onValueChange={pickTab} activationMode="manual">
        <TabsPrimitive.List className="page-tabs" data-workspace-tabs="" data-journey-tabs="" aria-label="Journey sections">
          {tabs.map(([id, label]) => <TabsPrimitive.Trigger key={id} value={id} className={tab === id ? 'tab on' : 'tab'} aria-controls={contentId}>
            <RayaIcon name={id === 'board' ? 'building' : id === 'people' ? 'people' : 'gear'} size="sm" active={tab === id} />
            {label}{id === 'people' && <span data-journey-tab-count="">{people.length}</span>}
          </TabsPrimitive.Trigger>)}
        </TabsPrimitive.List>
      </TabsPrimitive.Root> : <Tabs tabs={tabs.map(([id, label]) => ({ id, label: id === 'people' ? `People (${people.length})` : label }))} value={tab} onChange={pickTab} className="page-tabs" />}
      <div id={modern ? contentId : undefined} role={modern ? 'tabpanel' : undefined} aria-label={modern ? tabs.find(([key]) => key === tab)?.[1] : undefined} tabIndex={modern ? 0 : undefined} className={'page-body' + (tab === 'board' ? '' : ' narrow')}>
        {tab === 'board' && <div className="stack16">
          {q && <DueNow q={q} />}
          {q && repliesOf(state, q.id).length > 0 && <Replies q={q} />}
          <BoardHead j={j} runs={mine} view={activeView} setView={pickView} modern={modern} />
          {activeView === 'list' ? <RunList j={j} runs={mine} modern={modern} /> : <Board j={j} runs={mine} onList={() => pickView('list')} modern={modern} />}
          {mine.some(r => !isOpen(r)) && <details className="journey-board-watch-list"><summary className="small">What won and lost runs had in common</summary><WinLoss journeyId={j.id} /></details>}
        </div>}
        {tab === 'people' && <PeopleList j={j} rows={people} onCall={whoId => q && setCalling({ queue: callQueue, start: Math.max(0, callQueue.findIndex(x => x.whoId === whoId)) })} />}
        {tab === 'settings' && <div className="stack16">
          <PlayGoal j={j} modern={modern} />
          <section className="card"><h4 className="sub">How it works</h4>
            <p className="small muted">You set the goal and the limits. The agents decide each next move per company, and say why.</p>
            {/* Who owns which part, as people with jobs, not stages to configure. Wording comes from the current template. */}
            <ol className="journey-stage-list">{j.stages.map(st0 => { const st = TEMPLATES[j.template]?.stages.find(x => x.id === st0.id) || st0; return <li key={st.id} className="row top gap12">
              <Mate id={st.teammateId} size={32} />
              <div className="grow min-width-0"><b>{byName(state, st.teammateId)}</b> <span className="small muted">· {MILESTONE_JOB[st.id] || st.name}</span>
                <p className="small mt4">{st.actions.join(' · ')}</p></div>
            </li> })}</ol></section>
          {q && <section className="stack16" aria-label="Sending"><h4 className="sub journey-sec-heading">Sending</h4>
            <div className="card row gap8 wrap"><span className="small grow">{autoLive ? 'Follow-ups send without you. The first email to each person waits in Review.' : 'Nothing sends without you. Every email waits in Review.'}</span>
              {autoLive ? <button className="btn sm" onClick={() => { dispatch({ type: 'seqUpdate', id: q.id, patch: { autoOn: false } }); notify('Every email now waits in Review.') }}><Icon name="pause" />Make every email wait</button>
                : <button className="btn sm" onClick={() => setRunning(true)}><Icon name="journey" />Let follow-ups send</button>}</div>
            <SeqSettings q={q} /></section>}
          {/* Less on screen at once (19 Oct 2026): writing style and start triggers are set once, so they fold until opened. */}
          {q && <details className="card journey-advance"><summary className="small"><b>How {byName(state, j.stages[0]?.teammateId)} writes</b> <span className="muted">· tone, length, what to mention</span></summary><div className="mt12"><SeqTuning q={q} /></div></details>}
          {q && <details className="card journey-advance"><summary className="small"><b>Starts when</b> <span className="muted">· what adds a company on its own</span></summary><div className="mt12"><SeqTrigger q={q} /></div></details>}
          <section className="card"><h4 className="sub">Limits nobody can change</h4><ul className="journey-limits">{LIMITS.map(x => <li key={x} className="row gap8 small"><Icon name="lock" className="faint" />{x}</li>)}</ul></section>
          {q && <details className="card journey-advance"><summary className="small"><b>Advanced: the outreach Raya starts from</b> <span className="muted">· replies change what happens next for each person</span></summary>
            <div className="mt12"><JourneySequence j={j} /></div></details>}
          <ClockBar />
        </div>}
      </div>
      {starting && <StartModal j={j} onClose={() => setStarting(false)} />}
      {resuming && <TurnOnConfirm verb="Resume" resume name={j.name} mate={TEAMMATE[j.stages[0]?.teammateId] && { name: nameOf(state, TEAMMATE[j.stages[0].teammateId]) }} autoOn={j.autoBefore ?? (q ? (q.autoOn ?? !!q.active) : false)} outreach={hasRhythm(j)}
        accountIds={mine.filter(isOpen).map(r => r.accountId)} onCancel={() => setResuming(false)}
        onConfirm={() => { dispatch({ type: 'journeyToggle', id: j.id }); notify(`${j.name} is live again.`); setResuming(false) }} />}
      {running && q && <SeqRunConfirm q={q} autos={q.steps.filter(s => s.mode === 'auto').length} onClose={() => setRunning(false)} />}
      {calling && q && <CallScreen queue={calling.queue} start={calling.start} sequenceId={q.id} onClose={() => setCalling(null)} />}
    </JourneyFrame>
  )
}

// Above the board: the goal in 1 line, 4 counts, and the Board or List switch.
function BoardHead({ j, runs, view, setView, modern }) {
  const open = runs.filter(isOpen), need = open.filter(r => r.status === 'waiting').length, won = runs.filter(r => bucketOf(r) === 'won').length, lost = runs.filter(r => bucketOf(r) === 'lost').length
  if (modern) return <section data-journey-summary="" aria-label="Journey overview">
    <div><h2>Goal</h2><p>{j.goal.text}</p></div>
    <dl>
      {[[open.length, 'Open'], [need, 'Need you'], [won, j.template === 'renewal' ? 'Renewed' : j.template === 'outreach' ? 'Replied' : 'Won'], [lost, 'Ended']].map(([count, label]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
    </dl>
    <Segmented label="Company view" mode="pressed" value={view} onChange={setView} opts={[{ id: 'board', label: 'Board' }, { id: 'list', label: 'List' }]} />
  </section>
  return (
    <div className="journey-board-head row gap12 wrap">
      <p className="small grow min-width-0"><span className="muted">Goal:</span> {j.goal.text}</p>
      <span className="journey-board-stats small" aria-label="Counts"><b>{open.length}</b> open · <b className={need ? 'warn-text' : ''}>{need}</b> need you · <b>{won}</b> {j.template === 'renewal' ? 'renewed' : j.template === 'outreach' ? 'replied' : 'won'} · <b>{lost}</b> ended</span>
      <Segmented label="View" value={view} onChange={setView} opts={[{ id: 'board', label: 'Board' }, { id: 'list', label: 'List' }]} />
    </div>
  )
}

// The board: 1 column per open stage, cards that need you first. Closed accounts are 1 line under it, so the funnel fits the screen.
function Board({ j, runs, onList, modern }) {
  const { state, go } = useStore()
  const open = runs.filter(isOpen), closed = runs.filter(r => !isOpen(r))
  const first = (a, b) => (a.status === 'waiting' ? 0 : 1) - (b.status === 'waiting' ? 0 : 1)
  const cols = j.stages.map(st => ({ id: st.id, name: STAGE_PLAIN[st.id] || st.name, teammateId: st.teammateId, rows: open.filter(r => r.stageId === st.id).sort(first) }))
  const byOutcome = closed.reduce((m, r) => { const k = (r.outcome ? OUTCOME[r.outcome.kind] : STATUS[r.status]).replace(/^Closed /, ''); m[k] = (m[k] || 0) + 1; return m }, {})
  return (<>
    <div className="journey-board-board" role="list" aria-label="Board" tabIndex={0} ref={cssVars({ '--board-column-count': cols.length })}>{cols.map(c => <section key={c.id} className="journey-board-col" role="listitem" aria-label={`${c.name}, ${c.rows.length}`}>
      <header className="row gap6">{c.teammateId && <Mate id={c.teammateId} size={20} />}<b className="small grow truncate">{c.name}</b><span className="small muted">{c.rows.length}</span></header>
      {c.rows.length ? c.rows.map(r => modern ? <a key={r.id} className="journey-board-card" href={`#/journeys/r/${r.id}`} data-journey-board-card={statusTone(r)}>
        <span><b className="small journey-board-name">{accountName(r.accountId)}</b><HeaderStatusTag label={STATUS[r.status]} tone={statusTone(r)} /></span>
        <small className="muted journey-board-next">{nextLine(r, state)}</small>
      </a> : <button key={r.id} className={'journey-board-card' + (r.status === 'waiting' ? ' you' : '')} onClick={() => go('/journeys/r/' + r.id)}>
        <b className="small journey-board-name">{accountName(r.accountId)}</b>
        <small className="muted journey-board-next">{nextLine(r, state)}</small>
        {r.status === 'waiting' && <small className="journey-board-you">Needs you</small>}</button>) : <p className="small journey-board-empty">No companies</p>}
    </section>)}</div>
    {closed.length > 0 && <p className="small muted">Closed: {Object.entries(byOutcome).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(' · ')}. <button className="link-button" onClick={onList}>See them in List</button></p>}
  </>)
}

// The list: every run in 1 sortable table (DataTable), for working through many accounts.
function RunList({ j, runs, modern }) {
  const { state, go } = useStore()
  return <DataTable id="journey-runs" rows={runs} rowKey={r => r.id} onRow={r => go('/journeys/r/' + r.id)} exportName={j.name + ' runs'}
    first={{ k: 'acct', label: 'Company', icon: 'building', w: 220, sort: r => accountName(r.accountId), cell: r => <b className="truncate">{accountName(r.accountId)}</b> }}
    columns={[
      { k: 'stage', label: 'Stage', icon: 'flag', w: 140, sort: r => stageIndex(j, r.stageId), cell: r => <span className="row gap6 min-width-0"><Mate id={stageOf(j, r.stageId)?.teammateId} size={20} />{stageOf(j, r.stageId)?.name}</span> },
      { k: 'status', label: 'Status', icon: 'checkCircle', w: 140, sort: r => r.status, cell: r => modern ? <HeaderStatusTag label={r.outcome ? OUTCOME[r.outcome.kind] : STATUS[r.status]} tone={statusTone(r)} /> : <Status r={r} /> },
      { k: 'next', label: 'Next', icon: 'right', w: 320, sort: r => nextLine(r, state), cell: r => <span className="truncate muted">{nextLine(r, state)}</span> },
    ]} defaultCols={['stage', 'status', 'next']} empty="No companies in this journey yet." />
}

/* People: everyone in the journey's runs, 1 row each: their account, the account's stage, and where they are (their rhythm step, the
   reply Raya read, or the run's status). A row opens the account's timeline. */
function journeyPeople(state, j, runs) {
  const out = []
  for (const r of runs) for (const whoId of r.whoIds || []) {
    const p = personById(whoId), e = (state.enrollments || []).find(x => (r.enrollmentIds || []).includes(x.id) && x.whoId === whoId)
    out.push({ id: r.id + ':' + whoId, whoId, name: displayName(p) || 'Someone', title: p?.Title || '', run: r, account: accountName(r.accountId), stage: stageOf(j, r.stageId)?.name || '',
      where: e ? enrollmentLabel(state, e) : isOpen(r) ? STATUS[r.status] : (r.outcome ? OUTCOME[r.outcome.kind] : STATUS[r.status]) })
  }
  return out
}
function PeopleList({ j, rows, onCall }) {
  const { go } = useStore()
  return <DataTable id="journey-people" rows={rows} rowKey={x => x.id} onRow={x => go('/journeys/r/' + x.run.id)} exportName={j.name + ' people'}
    first={{ k: 'name', label: 'Person', icon: 'people', w: 200, sort: x => x.name, cell: x => <b className="truncate">{x.name}</b> }}
    columns={[
      { k: 'account', label: 'Company', icon: 'building', w: 170, sort: x => x.account, cell: x => <span className="truncate">{x.account}</span> },
      { k: 'stage', label: 'Stage', icon: 'flag', w: 120, sort: x => stageIndex(j, x.run.stageId), cell: x => x.stage },
      { k: 'where', label: 'Where they are', icon: 'checkCircle', w: 200, sort: x => x.where, cell: x => <span className="truncate">{x.where}</span> },
      { k: 'title', label: 'Title', icon: 'role', w: 180, sort: x => x.title, cell: x => <span className="truncate muted">{x.title}</span> },
    ]} defaultCols={['account', 'stage', 'where', 'title']} empty="Nobody yet. Add companies and Raya picks the verified people at each one."
    actions={hasRhythm(j) ? x => <button className="icon-button sm" aria-label={`Call ${x.name}`} title={`Call ${x.name}`} onClick={() => onCall(x.whoId)}><Icon name="call" /></button> : undefined} />
}

// Goal: edit the words. Done when and the end rules come from the template.
function PlayGoal({ j, modern }) {
  const { dispatch, notify } = useStore()
  const [text, setText] = useState(j.goal.text), [name, setName] = useState(j.name)
  const dirty = text.trim() !== j.goal.text || name.trim() !== j.name
  const complete = Boolean(text.trim() && name.trim())
  const save = () => {
    if (!complete) return false
    dispatch({ type: 'journeySet', id: j.id, patch: { name: name.trim(), goal: { ...j.goal, text: text.trim() } } })
    notify('Journey saved.')
    return true
  }
  useUnsavedChanges(`journey-goal:${j.id}`, modern ? {
    label: 'journey instructions', scope: 'page', dirty: () => dirty, save,
    discard: () => { setName(j.name); setText(j.goal.text) },
  } : null)
  if (modern) return <section className="card" data-journey-section="" aria-labelledby="journey-goal">
    <h2 id="journey-goal">Goal</h2>
    <form data-journey-goal="" onSubmit={event => { event.preventDefault(); save() }}>
      <label>Name<Input value={name} aria-label="Journey name" required onChange={event => setName(event.target.value)} /></label>
      <label>Goal<Textarea value={text} aria-label="Journey goal" rows={2} required onChange={event => setText(event.target.value)} /></label>
      <p className="small muted">Done when: {j.goal.done} Ends on: {j.goal.ends.join(', ')}.</p>
      <div><Button type="submit" variant="solid" theme="primary" disabled={!dirty || !complete}>Save</Button></div>
    </form>
  </section>
  return (
    <section className="card stack8"><h4 className="sub">Goal</h4>
      <label className="stack8"><b className="small">Name</b><input className="input" value={name} aria-label="Journey name" onChange={e => setName(e.target.value)} /></label>
      <label className="stack8"><b className="small">Goal</b><input className="input" value={text} aria-label="Journey goal" onChange={e => setText(e.target.value)} /></label>
      <p className="small muted">Done when: {j.goal.done} Ends on: {j.goal.ends.join(', ')}.</p>
      <div className="row"><span className="grow" /><button className="btn sm" disabled={!dirty || !text.trim() || !name.trim()} onClick={() => { dispatch({ type: 'journeySet', id: j.id, patch: { name: name.trim(), goal: { ...j.goal, text: text.trim() } } }); notify('Journey saved') }}>Save</button></div>
    </section>
  )
}

/* 1 run (redesigned 19 Oct 2026: "make it dead simple"). The page answers 3 questions, top to bottom, and nothing else:
   1. Whose move is it? A hero card: Your move (the 1 task, why it exists, 1 primary button), Raya's on it, or the outcome.
   2. Where is it? A stepper: done, now, next, with the date each stage was reached and who owns it.
   3. What happened? The story, newest first: the last 4 moments, the rest behind Show all. Rules sit behind each line as a quiet "Why".
   End run moves to the ⋯ menu: it is rare and should not compete with the task. */
function canSeeRun(state, run) {
  const deal = run.dealId && state.opps.find(item => item.Id === run.dealId)
  const account = accountById(run.accountId)
  return (deal ? filterVisible(state, [deal]).length > 0 : true) && (account ? filterVisible(state, [account]).length > 0 : true)
}

export function RunPage({ id, modern = false }) {
  const { state, go, dispatch, notify, getState, newId } = useStore()
  const [ending, setEnding] = useState(null)
  const frame = useRef(null)
  const r = runById(state, id)
  if (!r || (modern && !canSeeRun(state, r))) return modern ? <JourneyFrame modern view="run"><PageHeader title="Run not found" facts={[{ key: 'back', text: <JourneyBack href="#/agents/jobs">Jobs</JourneyBack> }]} /></JourneyFrame> : <PageHead back="/journeys" title="Run not found" />
  const j = journeyById(state, r.journeyId), deal = r.dealId && opportunityById(state, r.dealId)
  const ends = j?.template === 'renewal' ? [['renewed', 'Mark renewed'], ['churned', 'Mark churned']] : [['won', 'Mark won'], ['lost', 'Mark lost']]
  const sub = [j?.name, deal?.Name?.replace(accountName(r.accountId) + ', ', ''), deal?.Amount && money(deal.Amount)].filter(Boolean).join(' · ')
  const closeRun = () => {
    const previous = runById(getState(), r.id)
    if (!previous || !isOpen(previous)) return
    dispatch({ type: 'journeyEnd', id: r.id, kind: ending })
    const outcome = ending
    notify(`${accountName(r.accountId)}: ${OUTCOME[outcome]}.`, { label: 'Undo', onClick: () => {
      const current = getState()
      const finished = runById(current, r.id)
      const last = finished?.log?.at(-1)
      if (finished?.outcome?.kind !== outcome || last?.rule !== 'Marked by you' || finished.log.length !== previous.log.length + 1 ||
          current.user?.Id !== state.user?.Id || runsFor(current, r.journeyId).some(other => other.id !== r.id && other.accountId === r.accountId && isOpen(other))) {
        notify('This run has changed. Its outcome was kept.')
        return
      }
      const restored = { ...previous, log: [...finished.log, { id: newId('jlg'), at: new Date().toISOString(), stageId: previous.stageId, by: 'you', kind: 'action', text: 'Undid the outcome and reopened this run.' }] }
      dispatch({ type: 'set', key: 'journeyRuns', value: current.journeyRuns.map(item => item.id === r.id ? restored : item) })
      notify('Run reopened.')
    } })
    setEnding(null)
  }
  const title = accountName(r.accountId)
  return (
    <JourneyFrame modern={modern} view="run">
      {modern ? <PageHeader title={title} titleId="journey-run-title" icon="journey" status={{ label: r.outcome ? OUTCOME[r.outcome.kind] : STATUS[r.status], tone: statusTone(r) }}
        facts={[
          { key: 'journey', text: <JourneyBack href={`#/journeys/${r.journeyId}`}>{j?.name || 'Journey'}</JourneyBack> },
          ...(deal?.Amount ? [{ key: 'amount', text: money(deal.Amount) }] : []),
        ]}
        actions={[{ id: 'company', label: 'Open company', icon: 'arrowR', href: `#/accounts/${r.accountId}`, variant: 'outline' }]}
        moreLabel="Run actions" more={isOpen(r) ? ends.map(([kind, title]) => ({ id: kind, label: title, icon: 'flag', onSelect: () => setEnding(kind) })) : undefined} />
      : <PageHead back={'/journeys/' + r.journeyId} title={title}>
        <span className="muted small journey-run-subtitle">{sub}</span>
        <button className="btn" onClick={() => go('/accounts/' + r.accountId)}>Open company</button>
        {isOpen(r) && <Menu align="right" items={ends.map(([k, l]) => ({ label: l, onClick: () => { dispatch({ type: 'journeyEnd', id: r.id, kind: k }); notify(`${accountName(r.accountId)}: ${OUTCOME[k]}.`) } }))}
          trigger={({ toggle }) => <button className="icon-button" aria-label="End run" title="End run" onClick={toggle}><Icon name="dotsH" /></button>} />}
      </PageHead>}
      <div className="page-body narrow" data-journey-run-body={modern ? '' : undefined} ref={frame} tabIndex={modern ? -1 : undefined}>
        <div className="stack16">
          <RunHero r={r} j={j} deal={deal} modern={modern} />
          {j && (modern ? <section data-journey-section="" aria-label="Milestones"><h2>Milestones</h2><RunSteps j={j} r={r} modern /></section> : <RunSteps j={j} r={r} />)}
          <RunPeople r={r} />
          <RunStory r={r} j={j} modern={modern} />
          {!modern && <ClockBar />}
        </div>
      </div>
      {modern && <AlertDialog open={Boolean(ending)} onOpenChange={open => !open && setEnding(null)}>
        <AlertDialogContent size="sm" onCloseAutoFocus={event => {
          event.preventDefault()
          const actions = frame.current?.previousElementSibling?.querySelector('button[aria-label="Run actions"]')
          const target = actions || frame.current
          target?.focus({ preventScroll: true })
        }}>
          <AlertDialogHeader><AlertDialogTitle>{ends.find(([kind]) => kind === ending)?.[1] || 'End this run'}?</AlertDialogTitle>
            <AlertDialogDescription>Close this journey run for {title} and record the outcome in its history.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={closeRun}>Save outcome</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>}
    </JourneyFrame>
  )
}

// The moment that explains the current task: the last thing a person said or did before it (a quoted reply or a held meeting).
const whyOf = r => [...(r.log || [])].reverse().find(x => x.kind === 'signal')
const daysBetween = (a, b) => a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 86400000)) : null

function RunHero({ r, j, deal, modern }) {
  const { state, go, dispatch, notify } = useStore()
  const st = stageOf(j, r.stageId), mate = TEAMMATE[st?.teammateId], who = mate ? nameOf(state, mate) : 'Raya'
  const task = r.due?.kind === 'task', draft = r.due?.kind === 'draft', why = whyOf(r)
  const w = winLoss(state, r.journeyId), mine = w?.open.find(x => x.r.id === r.id)
  const onTask = skip => {
    dispatch({ type: 'journeyTask', id: r.id, skip })
    notify(skip ? `Skipped. ${who} picks the next step.` : `Done. ${who} takes the next step.`)
  }
  if (modern && !isOpen(r)) {
    const elapsed = daysBetween(r.startedAt, r.endedAt)
    return <CardShell titleElement="h2" title="Run outcome" icon="flag" tone={statusTone(r)}
      facts={elapsed != null ? [{ key: 'elapsed', text: `${plural(elapsed, 'day')} from first touch to outcome` }] : undefined}>
      <p>{r.outcome?.line || OUTCOME[r.outcome?.kind] || 'This run has ended.'}</p>
    </CardShell>
  }
  if (modern) {
    const waiting = task || draft
    const title = waiting ? r.due.text : nextLine(r, state)
    const facts = waiting
      ? [{ key: 'lead', text: 'Your move' }, { key: 'owner', text: `${who} continues after this` }, ...(r.due?.since ? [{ key: 'since', text: `Waiting ${rel(r.due.since)}` }] : [])]
      : [{ key: 'lead', text: `${who} is on it` }]
    return <CardShell titleElement="h2" title={title} icon={waiting ? 'checklist' : 'ai-mark'} tone={waiting ? 'warning' : 'ai'} facts={facts}
      secondaryAction={task ? <Button variant="outline" onClick={() => onTask(true)}>Skip</Button> : undefined}
      primaryAction={task ? <Button variant="solid" theme="primary" onClick={() => onTask(false)}><RayaIcon name="check" size="sm" />Mark done</Button>
        : draft ? <Button asChild variant="solid" theme="primary"><a href="#/inbox">Review the draft<RayaIcon name="right" size="sm" /></a></Button> : undefined}>
      {waiting && why && <p className="journey-run-why">{why.text} <span className="muted">{whenOf(why)}</span></p>}
      {!waiting && <p className="small muted">You’ll be notified if this run needs your input.</p>}
      <Plan st={st} who={who} />
    </CardShell>
  }
  if (!isOpen(r)) {
    const lost = ['lost', 'churned', 'no_reply', 'unsubscribed'].includes(r.outcome?.kind), d = daysBetween(r.startedAt, r.endedAt)
    return (
      <section className={'card journey-run-hero ' + (lost ? 'journey-run-lost' : 'journey-run-won')} aria-label="Outcome">
        <small className="journey-run-eyebrow"><Icon name={lost ? 'x' : 'check'} />{OUTCOME[r.outcome?.kind] || 'Ended'}</small>
        <h2 className="journey-run-big">{lost ? `${accountName(r.accountId)} did not close.` : `${accountName(r.accountId)} closed${deal?.Amount ? ' for ' + money(deal.Amount) : ''}.`}</h2>
        <p className="muted">{d != null ? `${d} days from first touch to ${lost ? 'the end' : 'signed'}.` : 'Dates not recorded in the sample data.'}</p>
        {lost && <div className="row gap8 mt12"><button className="btn" onClick={() => go('/journeys/' + r.journeyId + '?tab=board')}>See what won runs did</button></div>}
      </section>
    )
  }
  if (task || draft) return (
    <section className="card journey-run-hero journey-run-you" aria-label="Your move">
      <small className="journey-run-eyebrow"><Icon name="user" />Your move{r.due?.since ? ' · waiting ' + rel(r.due.since).replace(' ago', '') : ''}</small>
      <h2 className="journey-run-big">{r.due.text}</h2>
      {why && <p className="journey-run-why"><span className="muted">Why:</span> {why.text} <span className="faint">{whenOf(why)}</span></p>}
      <div className="row gap8 wrap mt12">
        {task && <button className="btn primary" onClick={() => { dispatch({ type: 'journeyTask', id: r.id }); notify(`Done. ${who} takes the next step.`) }}><Icon name="check" />Mark done</button>}
        {draft && <button className="btn primary" onClick={() => go('/review')}><Icon name="checklist" />Review the draft</button>}
        {task && <button className="btn tertiary" onClick={() => { dispatch({ type: 'journeyTask', id: r.id, skip: true }); notify(`Skipped. ${who} picks the next step.`) }}>Skip</button>}
        <span className="grow" />
        <span className="row gap6 small muted"><Mate id={st?.teammateId} size={20} />{who} continues after this</span>
      </div>
      <Plan st={st} who={who} />
    </section>
  )
  return (
    <section className="card journey-run-hero" aria-label="Raya is on it">
      <small className="journey-run-eyebrow"><Mate id={st?.teammateId} size={18} />{who} is on it</small>
      <h2 className="journey-run-big">{nextLine(r, state)}</h2>
      <p className="muted">Nothing waits on you. You get a ping when it does.</p>
      {mine?.has?.[0] && <p className="journey-run-hint"><Icon name="check" />{mine.has[0]}: seen only in won runs.</p>}
      <Plan st={st} who={who} />
    </section>
  )
}

/* The teammate's plan for this account (19 Oct 2026, agentic): what it means to do next, as a short list it can change after any reply
   or meeting. Proposed: in the prototype the lines come from the stage's actions in journey.js TEMPLATES, not from a model. */
function Plan({ st, who }) {
  if (!st?.actions?.length) return null
  return (
    <div className="journey-run-plan">
      <small className="muted">{who}'s plan from here <span className="faint">· changes with each reply</span></small>
      <ul>{st.actions.slice(0, 3).map(a => <li key={a}>{a.replace(/\s*\(approval\)$/, ', after your approval')}</li>)}</ul>
    </div>
  )
}

// Each teammate's part, as a job (Instructions tab).
const MILESTONE_JOB = { reach: 'Reaches out', engage: 'Answers replies', meet: 'Books and preps meetings', commit: 'Follows up to close', health: 'Checks company health', recap: 'Shares the value', commercials: 'Prepares the quote', signed: 'Gets it signed' }
/* Milestones, not stages (19 Oct 2026, docs/adr-agentic-journeys.md): each stage reads as the outcome reached ("Replied", "Meeting held"),
   with its date and the teammate who owns that part. Nothing here is a step to configure. The hover title says what moved it. */
const MILESTONE = { reach: 'First contact', engage: 'Replied', meet: 'Meeting held', commit: 'Deal decided', health: 'Health checked', recap: 'Value shared', commercials: 'Quote sent', signed: 'Signed' }
function RunSteps({ j, r, modern }) {
  const { state } = useStore()
  const at = stageIndex(j, r.stageId), closed = !isOpen(r)
  const reached = id => r.log.find(x => x.stageId === id)
  return (
    <ol className="journey-run-steps" aria-label="Milestones">{j.stages.map((st, i) => {
      const k = (!modern && closed) || i < at || (modern && closed && i === at) ? 'done' : i === at ? 'now' : 'next', hit = k !== 'next' && reached(st.id)
      return <li key={st.id} className={'journey-run-step ' + k} aria-current={k === 'now' ? 'step' : undefined} title={hit?.rule || undefined}>
        <span className="journey-run-dot">{k === 'done' ? <Icon name="check" /> : i + 1}</span>
        <b>{MILESTONE[st.id] || st.name}</b>
        <small className="muted">{k === 'next' ? 'Not yet' : k === 'now' ? 'Working on it' : modern && closed && i === at ? 'Ended here' : hit ? whenOf(hit).replace(/, \d\d:\d\d$/, '') : 'Done'}</small>
        <span className="row gap4 small muted"><Mate id={st.teammateId} size={16} />{TEAMMATE[st.teammateId] ? nameOf(state, TEAMMATE[st.teammateId]) : 'Rules'}</span>
      </li>
    })}</ol>
  )
}

// The story. Stage changes show as a divider ("Moved to Commit"), not a log line. Rule names are the quiet "Why" on each line.
function RunStory({ r, j, modern }) {
  const { state } = useStore()
  const [all, setAll] = useState(false)
  // The line that set today's task repeats the hero, so it is left out while the task is open.
  const due = isOpen(r) && r.due?.text?.toLowerCase()
  const log = [...r.log].reverse().filter(x => !due || !x.text.toLowerCase().includes(due)), shown = all ? log : log.slice(0, 4)
  return (
    <section className="card" data-journey-section={modern ? '' : undefined} aria-label="What happened">
      {modern ? <h2>What happened</h2> : <h4 className="sub">What happened</h4>}
      <ol className="journey-run-story">{shown.map((x, i) => {
        const next = shown[i + 1], moved = next && next.stageId !== x.stageId && !/^Moved to/.test(x.text)
        return <li key={x.id}>
          <div className="row top gap8">
            <Mate id={x.by} size={22} />
            <div className="grow min-width-0"><p className="small">{x.text}</p>
              <small className="faint">{whenOf(x)} · {byName(state, x.by)}{x.rule ? <span className="journey-run-rule" title={'Rule: ' + x.rule}> · Why: {x.rule}</span> : null}</small></div>
          </div>
          {moved && <div className="journey-run-moved"><span>Moved to {stageOf(j, x.stageId)?.name}</span></div>}
        </li>
      })}</ol>
      {!log.length && modern && <p className="small muted">No activity recorded yet.</p>}
      {log.length > 4 && <button className="btn tertiary sm mt8" onClick={() => setAll(x => !x)}>{all ? 'Show less' : `Show all ${log.length}`}</button>}
    </section>
  )
}

/* Win/loss (Proposed, 19 Oct 2026; journey.js winLoss). What closed runs had in common, side by side: days in each stage, then each
   factor (a rule that fired, a tag, or a fact read from the record) with how many won and lost runs showed it. Then the open runs
   that drift from the won pattern. Counts only, so a small sample says so. */
function WinLoss({ journeyId, titled }) {
  const { state, go } = useStore()
  const w = winLoss(state, journeyId)
  if (!w) return null
  const closed = w.won.length + w.lost.length, wonWord = w.j.template === 'renewal' ? 'Renewed' : 'Won', lostWord = w.j.template === 'renewal' ? 'Churned' : 'Lost'
  const risky = w.open.filter(x => x.flags.length)
  return (
    <section className="card jy-wl" aria-label={`Win/loss, ${w.j.name}`}>
      <h4 className="sub">{titled ? `${w.j.name}: win/loss` : 'Win/loss'} <span className="muted">{w.won.length} {wonWord.toLowerCase()}, {w.lost.length} {lostWord.toLowerCase()}</span></h4>
      {!closed ? <p className="small muted">No closed runs yet. This fills in as runs end.</p> : <>
        <p className="mt4"><b>{w.headline}</b></p>
        {w.small && <p className="small muted mt4">{closed} closed {closed === 1 ? 'run' : 'runs'}. Too few to call a pattern. Treat each line as something to check.</p>}
        <h5 className="journey-h5">Days in each stage</h5>
        <div className="journey-watch-list-grid" role="table" aria-label="Days in each stage"><span role="columnheader" /><span role="columnheader">{wonWord}</span><span role="columnheader">{lostWord}</span>
          {w.stages.map(st => <Row key={st.id} label={st.name} a={st.nWon ? days1(st.won) : 'None'} b={st.nLost ? days1(st.lost) : 'None'} />)}</div>
        <h5 className="journey-h5">What each side had</h5>
        <div className="journey-watch-list-grid" role="table" aria-label="Factors"><span role="columnheader" /><span role="columnheader">{wonWord} ({w.won.length})</span><span role="columnheader">{lostWord} ({w.lost.length})</span>
          {w.factors.map(f => <Row key={f.label} label={<>{f.label}{f.side !== 'both' && <span className={'status sm ' + (f.side === 'won' ? 'running' : 'journey-lost')}>{f.side === 'won' ? `Only ${wonWord.toLowerCase()}` : `Only ${lostWord.toLowerCase()}`}</span>}</>} a={f.w} b={f.l} />)}</div>
      </>}
      {closed > 0 && <><h5 className="journey-h5">Open runs off the {wonWord.toLowerCase()} pattern</h5>
        {risky.length ? <ul className="journey-limits">{risky.map(x => <li key={x.r.id}><button className="link-button" onClick={() => go('/journeys/r/' + x.r.id)}><b>{accountName(x.r.accountId)}</b></button><span className="small muted"> · {x.flags.join(' ')}</span></li>)}</ul>
          : <p className="small muted">None. Every open run is inside the {wonWord.toLowerCase()} range so far.</p>}</>}
    </section>
  )
}
const Row = ({ label, a, b }) => <><span role="cell" className="small row gap6 wrap">{label}</span><span role="cell" className="small">{a}</span><span role="cell" className="small">{b}</span></>
