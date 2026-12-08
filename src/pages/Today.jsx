import { useState } from 'react'
import { openTasks } from '../crm'
import { fmtClock, fmtDate, now, ymd } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { Logo, SectionLabel, Select, Toggle, money } from '../components/ui'
import { ListCard, ListPeople, ListRow } from '../components/List'
import { displayName, personById } from '../model'
import { recordPath, updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import Face from '../components/Face'
import { appFor } from '../connect'
import { waitingByTeammate, workItems } from '../context'
import { pipelineInsight } from '../reason'
import { TEAMMATE, jobName, mateOf, teammateFor } from '../teammates'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Icon as RayaIcon } from '../components/icons'
import { Avatar, AvatarFallback } from '../components/ui/avatar'

/* Your day on Home (10 Nov 2026 after Attio's home; rebuilt 11 Nov 2026 after DreamTeam's My Day, both at Mothi's ask).
   Under the ask box, 2 sections: From your team (1 line per teammate, in their voice) and Prioritized for you (today's meetings and
   your open tasks as 1 ranked list, each with its reason, priority, who it is on and who put it there). Other days' meetings are on
   Meetings; every task is on Tasks. Built from design system parts: SectionLabel, ListCard, ListRow, the read chip. No new colour. */
export function YourDay({ overview = false }) {
  if (overview) return <HomeDay />
  return (
    <div className="your-day your-day-home">
      <TeamDay />
      <PriorityDay />
    </div>
  )
}

/* Home overview (8 Dec 2026 designer review, v4). Every cluster has the same header: a tonal icon tile, the title, a count chip, 1 text
   action with a chevron on the right, and 1 muted line under the title that says what the cluster is and how it works. Then short
   rows of the same height: 1 title line, 1 meta line, a tag on the right. No shadows, no rule lines. */
function HomeCluster({ id, part, icon, title, about, count, action, empty, foot, children }) {
  const rows = (Array.isArray(children) ? children : [children]).filter(Boolean)
  return <section className="home-cluster" aria-labelledby={id} aria-describedby={id + '-about'} data-overview-part={part}>
    <header className="home-cluster-head">
      <span className="home-cluster-icon" aria-hidden="true"><RayaIcon name={icon} variant="bulk" size="sm" /></span>
      <span className="home-cluster-name">
        <span className="home-cluster-titleline">
          <h2 id={id} className="home-cluster-title">{title}</h2>
          {count ? <span className="home-cluster-count">{count}</span> : null}
        </span>
        <span id={id + '-about'} className="home-cluster-about">{about}</span>
      </span>
      {action}
    </header>
    {rows.length ? <ul className="home-cluster-list" role="list" aria-label={title}>{rows}</ul>
      : <div className="home-cluster-empty"><b>{empty.title}</b><span>{empty.body}</span></div>}
    {foot}
  </section>
}

/* Twelfth review (8 Dec 2026): a row's priority flag sits beside its title, and the 1 thing you can do sits at the right end as a small
   button (Done for a task, Prep for a meeting). Clicking the row opens it; it never ticks anything by accident. */
function HomeRow({ lead, title, flag, meta, tag, action, onOpen, leaving }) {
  return <li className="home-row" data-leaving={leaving ? '' : undefined}>
    {lead && <span className="home-row-lead">{lead}</span>}
    <button type="button" className="home-row-main" onClick={onOpen}>
      <span className="home-row-titleline"><span className="home-row-title">{title}</span>{flag && <span className="home-row-flag">{flag}</span>}</span>
      {meta && <span className="home-row-meta">{meta}</span>}
    </button>
    {tag && <span className="home-row-tag">{tag}</span>}
    {action && <span className="home-row-action">{action}</span>}
  </li>
}

function HomeDay() {
  const { state, dispatch, go, notify } = useStore()
  const changes = updatesOf(state), inferred = changes.filter(u => !u.quote).length
  const waiting = waitingByTeammate(state)
  const total = waiting.reduce((k, r) => k + r.count, 0) + changes.length
  const items = workItems(state), [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 5)
  const [adding, setAdding] = useState(false), [text, setText] = useState(''), [deal, setDeal] = useState(''), [when, setWhen] = useState(ymd(now()))
  const open = (state.opps || []).filter(o => !o.IsClosed)
  const add = () => { if (!text.trim() || !deal) return; dispatch({ type: 'oppActivity', id: deal, item: { kind: 'task', text: text.trim(), due: when } }); setText(''); setAdding(false); notify('Task added.') }
  const done = t => { const undo = { type: 'oppTask', id: t.deal.Id, task: t.Id }; dispatch(undo); notify('Task done.', { label: 'Undo', onClick: () => dispatch(undo) }) }
  // Done slides the row out to the left and folds it away, then marks the task done (at once when motion is reduced).
  const [leaving, setLeaving] = useState(null)
  const finish = (x, t) => {
    if (leaving) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return done(t)
    setLeaving(x.id); setTimeout(() => { setLeaving(null); done(t) }, 420)
  }
  const agentLead = (name, waiting) => <HomeAgentAvatar name={name} waiting={waiting} />
  const link = (label, onClick) => <button type="button" className="home-cluster-link" onClick={onClick}>{label}<RayaIcon name="right" size="xs" /></button>

  const needs = [
    ...waiting.map(r => {
      const teammate = r.agent ? teammateFor(r.agent) : r.kind === 'run' ? TEAMMATE.sachin : null
      const name = r.agent ? mateOf(state, r.agent).name : r.kind === 'run' ? TEAMMATE.sachin.name : r.title
      const unit = r.kind === 'batch' || r.kind === 'run' ? (r.count === 1 ? 'draft' : 'drafts') : 'to approve'
      return <HomeRow key={r.key} onOpen={r.open || (() => go('/inbox'))} title={name}
        lead={teammate ? agentLead(teammate.name, true) : <span className="home-row-tile"><RayaIcon name="mail" variant="bulk" size="sm" /></span>}
        meta={r.agent ? jobName(r.agent) : r.line} tag={<Badge variant="neutral">{r.count} {unit}</Badge>} />
    }),
    changes.length > 0 && <HomeRow key="changes" onOpen={openApprovals} title="Record changes"
      lead={<span className="home-row-tile"><Logo name={appFor(state, 'crm')} size={18} /></span>}
      meta={`From email and meetings${inferred ? `. ${inferred} without a quote` : ''}`}
      tag={<Badge variant="neutral">{changes.length} to approve</Badge>} />,
  ]

  /* Tenth and eleventh reviews (8 Dec 2026): Your day is 1 scroll of what waits on you: Needs you (approvals) and Today (meetings
     and tasks). The pipeline read moved up to the suggestion cards (Workspace.jsx homeSuggestions), so it is not shown twice. */
  return <section className="home-day" aria-label="Your day">
    <HomeCluster id="yd-wait" part="home-needs" icon="inbox" title="Needs you" count={total}
      about="Drafts and record changes your agents prepared. Nothing goes out until you approve."
      action={link('Open Inbox', () => go('/inbox'))}
      empty={{ title: 'You are all caught up', body: 'Drafts and changes show here when they need a decision.' }}>{needs}</HomeCluster>

    <HomeCluster id="yd-tasks" part="home-today" icon="calendar" title="Today" count={items.length}
      about="Tasks and meetings due today, most urgent first."
      action={link('Open tasks', () => go('/tasks'))}
      foot={!adding && <div className="home-cluster-foot">
        <button type="button" className="home-cluster-cta" data-add-task="" onClick={() => setAdding(true)}><RayaIcon name="plus" size="xs" />Add a task</button>
        {items.length > 5 && <button type="button" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${items.length}`}</button>}
      </div>}
      empty={{ title: 'Nothing due today', body: 'Meetings and open tasks show here, most pressing first.' }}>
      {adding && <li key="add" className="home-row home-row-add">
        <input className="input grow" autoFocus aria-label="Task" placeholder="Send pricing to Acme" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); if (e.key === 'Escape') setAdding(false) }} />
        <Select className="input select" aria-label="Deal" value={deal} onChange={e => setDeal(e.target.value)}><option value="">Pick a deal</option>{open.map(o => <option key={o.Id} value={o.Id}>{o.Name}</option>)}</Select>
        <input className="input" type="date" aria-label="Due date" value={when} onChange={e => setWhen(e.target.value)} />
        <Button size="sm" disabled={!text.trim() || !deal} onClick={add}>Add</Button>
      </li>}
      {shown.map(x => {
        const m = x.meeting, t = x.task
        const at = m ? fmtClock(m.at) : x.at ? fmtDate(x.at) : 'No date'
        const company = (x.why || '').split(' · ')[0]
        return <HomeRow key={x.id} title={x.title} onOpen={() => go(m ? x.open : recordPath('deal', t.deal.Id))} leaving={leaving === x.id}
          lead={<span className={'home-row-tile' + (m ? ' home-row-meet' : '')} title={m ? 'Meeting' : 'Task'}><RayaIcon name={m ? 'meet' : 'task'} variant="bulk" size="sm" /></span>}
          flag={(x.priority === 'urgent' || x.priority === 'high') && <Badge variant={x.priority === 'urgent' ? 'error' : 'warning'}>{x.label}<span className="sr-only"> priority</span></Badge>}
          meta={<>{t ? t.deal.Name : company}<span aria-hidden="true"> · </span><span className={x.late ? 'home-row-late' : undefined}>{x.late ? `${at}, late` : at}</span></>}
          action={t ? <Button variant="tonal" size="sm" data-row-cta="" aria-label={`Mark as done: ${x.title}`} onClick={() => finish(x, t)}><RayaIcon name="check" size="xs" />Mark as done</Button>
            : <Button variant="tonal" size="sm" data-row-cta="ai" aria-label={`Prep for ${x.title}`} onClick={() => go(x.open)}><RayaIcon name="spark" size="xs" />Prep brief</Button>} />
      })}
    </HomeCluster>

  </section>
}


function HomeAgentAvatar({ name, waiting = false }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <Avatar role="img" aria-label={waiting ? `${name}, needs your approval` : name} data-overview-part="agent-avatar">
    <AvatarFallback aria-hidden="true">{initials}</AvatarFallback>
  </Avatar>
}

/* What your team has for you, 1 line per teammate, in their voice: what waits for approval, and the Forecast Analyst's read of the
   pipeline. Every approval row opens Review; the pipeline row opens the review in words (#/pipeline-review). */
function TeamDay({ overview, children }) {
  const { state, go } = useStore()
  // Every change to a record that waits for you, from both sources, as 1 row: what a buyer said in mail or a meeting, and fields Raya
  // can fill. They open in the Approvals drawer. 1 row, so the total matches the chip above.
  const changes = updatesOf(state), inferred = changes.filter(u => !u.quote).length
  const rows = [...waitingByTeammate(state), ...(changes.length ? [{ key: 'changes', kind: 'changes', title: 'Record changes', count: changes.length, open: openApprovals,
    line: `I found ${changes.length} ${changes.length === 1 ? 'change' : 'changes'} for your records in email and meetings. ${inferred ? `${inferred} ${inferred === 1 ? 'has' : 'have'} no quote behind ${inferred === 1 ? 'it' : 'them'}, so read ${inferred === 1 ? 'it' : 'them'} first.` : 'Each has the words it came from.'}` }] : [])]
  const total = rows.reduce((k, r) => k + r.count, 0), pipe = pipelineInsight(state), risky = pipe.groups[0]
  const openInbox = () => go(overview ? '/inbox' : '/review')
  const lead = r => {
    const teammate = r.agent ? teammateFor(r.agent) : r.kind === 'run' ? TEAMMATE.sachin : null
    if (teammate) return overview ? <HomeAgentAvatar name={teammate.name} waiting />
      : <Face teammate={teammate} size={24} state="waiting" words="needs your approval" />
    return r.kind === 'changes' ? <Logo name={appFor(state, 'crm')} size={20} /> : <Icon name="mail" />
  }
  const needs = rows.map(r => <ListRow key={r.key} onOpen={r.open || openInbox}
    sub={overview && r.agent ? <>{jobName(r.agent)}<br />{r.line}</> : r.line}
    lead={overview && !r.agent && r.kind !== 'run' ? <span data-overview-part="tile" aria-hidden="true">{lead(r)}</span> : lead(r)}
    title={r.agent ? overview ? mateOf(state, r.agent).name : `${mateOf(state, r.agent).name}, ${jobName(r.agent)}`
      : r.kind === 'run' ? TEAMMATE.sachin.name : r.title}
    trail={overview ? <Badge variant="neutral">{r.count} {r.kind === 'batch' || r.kind === 'run' ? (r.count === 1 ? 'email' : 'emails') : 'to approve'}</Badge>
      : <span className="list-card-value">{r.count}</span>} />)
  const forecast = pipe.total > 0 && <ListRow title={TEAMMATE.arjun.name} onOpen={() => go('/pipeline-review')}
    lead={overview ? <HomeAgentAvatar name={TEAMMATE.arjun.name} /> : <Face teammate={TEAMMATE.arjun} size={24} />}
    sub={risky.n ? `I flagged ${risky.n} ${risky.n === 1 ? 'deal' : 'deals'} at risk (${money(risky.amount)}). ${pipe.actions.length} ${pipe.actions.length === 1 ? 'action' : 'actions'} queued for this week.` : `No deal is at risk. Open pipeline is ${money(pipe.total)}.`}
    trail={overview ? risky.n > 0 && <Badge variant="warning">{risky.n} at risk</Badge> : <span className="list-card-value">{risky.n || ''}</span>} />
  if (overview) return <>
    <section className="your-day-sec" aria-labelledby="yd-wait" data-overview-part="home-needs">
      <SectionLabel id="yd-wait" title="Needs you" count={total || null} action={total > 0 && <Button variant="ghost" size="sm" onClick={openInbox}>Open Inbox<RayaIcon name="right" size="xs" /></Button>} />
      <ListCard label="Needs you" empty={{ title: 'You are all caught up', body: 'Drafts and changes appear here when they need a decision.' }}>{needs}</ListCard>
    </section>
    {children}
    {forecast && <section className="your-day-sec" aria-labelledby="yd-pipeline" data-overview-part="home-pipeline">
      <SectionLabel id="yd-pipeline" title="Pipeline review" />
      <ListCard label="Pipeline review">{forecast}</ListCard>
    </section>}
  </>
  return (
    <section className="your-day-sec" aria-labelledby="yd-wait">
      <SectionLabel id="yd-wait" title="From your team" count={total || null} action={total > 0 && <button className="btn ghost" onClick={openInbox}>Review all</button>} />
      <ListCard label="From your team">
        {needs}
        {forecast}
      </ListCard>
    </section>
  )
}

/* Prioritized for you: today's meetings and your open tasks as 1 ranked list (context.js workItems). Each row says what it is, why it
   is here, who it is on, when, and who put it there, with its priority. The next meeting opens in place with its people and Record. */
function PriorityDay({ overview }) {
  const { state, dispatch, go, notify } = useStore()
  const items = workItems(state), today = ymd(now()), [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 8), nextMeet = items.find(x => x.kind === 'meeting')
  const [adding, setAdding] = useState(false), [text, setText] = useState(''), [deal, setDeal] = useState(''), [when, setWhen] = useState(today)
  const open = (state.opps || []).filter(o => !o.IsClosed), skip = state.recordSkip || {}
  const add = () => { if (!text.trim() || !deal) return; dispatch({ type: 'oppActivity', id: deal, item: { kind: 'task', text: text.trim(), due: when } }); setText(''); setAdding(false); notify('Task added.') }
  const done = t => { const undo = { type: 'oppTask', id: t.deal.Id, task: t.Id }; dispatch(undo); notify('Task done.', { label: 'Undo', onClick: () => dispatch(undo) }) }
  // Done slides the row out to the left and folds it away, then marks the task done (at once when motion is reduced).
  const [leaving, setLeaving] = useState(null)
  const finish = (x, t) => {
    if (leaving) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return done(t)
    setLeaving(x.id); setTimeout(() => { setLeaving(null); done(t) }, 420)
  }
  return (
    <section className="your-day-sec" aria-labelledby="yd-tasks" data-overview-part={overview ? 'home-today' : undefined}>
      <SectionLabel id="yd-tasks" title={overview ? 'Today' : 'Prioritized for you'} count={items.length || null} action={<span className="your-day-actions">
        <button className="icon-button" aria-label="Add a task" aria-expanded={adding} onClick={() => setAdding(!adding)}><Icon name="plus" /></button>
        <button className="btn ghost" onClick={() => go('/meetings')}>Meetings</button>
        <button className="btn ghost" onClick={() => go('/tasks')}>Tasks</button></span>} />
      {adding && <div className="your-day-addtask">
        <input className="input grow" autoFocus aria-label="Task" placeholder="Send pricing to Acme" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <Select className="input select" aria-label="Deal" value={deal} onChange={e => setDeal(e.target.value)}><option value="">Pick a deal</option>{open.map(o => <option key={o.Id} value={o.Id}>{o.Name}</option>)}</Select>
        <input className="input" type="date" aria-label="Due date" value={when} onChange={e => setWhen(e.target.value)} />
        <button className="btn primary" disabled={!text.trim() || !deal} onClick={add}>Add</button>
      </div>}
      <ListCard ranked label={overview ? 'Today' : 'Prioritized for you'} empty={!adding && { title: 'You are all caught up.', body: 'Today\'s meetings and your open tasks show here, most pressing first.', action: <button className="btn" onClick={() => setAdding(true)}><Icon name="plus" />New task</button> }}>
        {shown.map(x => { const m = x.meeting, t = x.task, on = m && !skip[m.id]
          const people = m && x === nextMeet ? (m.whoIds || []).map(personById).filter(Boolean) : []
          const when = m ? `${fmtClock(m.at)} to ${fmtClock(new Date(Date.parse(m.at) + m.min * 60e3).toISOString())}` : x.at ? fmtDate(x.at) : 'No date'
          return <ListRow key={x.id} title={x.title} onOpen={() => go(m ? x.open : recordPath('deal', t.deal.Id))}
            dot={m && !overview ? (x.tag === 'Meeting now' ? 'live' : 'next') : undefined}
            lead={t ? <input type="checkbox" className="your-day-check" aria-label={`Done: ${x.title}`} onChange={() => done(t)} />
              : overview && <span data-overview-part="tile" aria-hidden="true"><RayaIcon name="meet" variant="bold" size="sm" /></span>}
            sub={<><b>{x.tag}</b> · {x.why}<br />On {x.assignee} · <span className={x.late ? 'list-card-value late' : undefined}>{when}</span> · From {x.by}</>}
            trail={overview ? ((x.priority === 'urgent' || x.priority === 'high') && <Badge variant={x.priority === 'urgent' ? 'error' : 'warning'}>{x.label}<span className="sr-only"> priority</span></Badge>)
              : <span className={'read-chip read-' + x.tone} title={x.label + ' priority'}><span className="read-dot" aria-hidden="true" />{x.label}<span className="sr-only"> priority</span></span>}
            detail={m && x === nextMeet && <>
              {people.length > 0 && <ListPeople label="Participants" people={people.map(p => ({ id: p.Id, name: displayName(p), sub: p.Email || p.Title }))} />}
              {/* Record switch (Clarify). Simulated: nothing joins a call. */}
              <span className="your-day-record"><Toggle on={on} label={`Record ${m.title}`} onChange={() => dispatch({ type: 'set', key: 'recordSkip', value: { ...skip, [m.id]: on } })} />Record</span>
            </>} /> })}
      </ListCard>
      {items.length > 8 && <button className="btn ghost" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${items.length}`}</button>}
    </section>
  )
}

// #/tasks: every open task, grouped by when it is due. Home's Tasks card opens it; Back returns to Home.
export function Tasks() {
  const { state, go, dispatch, notify } = useStore()
  const tasks = openTasks(state)
  const today = ymd(now())
  const groups = [['Overdue', tasks.filter(t => t.ActivityDate && t.ActivityDate < today)], ['Due today', tasks.filter(t => t.ActivityDate === today)], ['Later', tasks.filter(t => t.ActivityDate > today)], ['No due date', tasks.filter(t => !t.ActivityDate)]]
  return (
    <>
      <div className="page-hero row gap8"><h1 className="grow">Tasks</h1><span className="crm-meta">{tasks.length} open</span></div>
      <div className="crm-body up-next">
        {!tasks.length && <div className="empty"><h3>No open tasks</h3><p>Tasks on a deal show here, grouped by due date.</p></div>}
        {groups.map(([title, list]) => list.length > 0 && <section key={title} className="up-next-sec" aria-label={title}>
          <h2 className="up-next-heading"><span>{title}</span><span className="up-next-count">{list.length}</span></h2>
          {list.map(t => <div key={t.Id} className="your-day-row">
            <input type="checkbox" className="your-day-check" aria-label={`Done: ${t.Subject || 'Task'}`} onChange={() => { const undo = { type: 'oppTask', id: t.deal.Id, task: t.Id }; dispatch(undo); notify('Task done.', { label: 'Undo', onClick: () => dispatch(undo) }) }} />
            <button className="your-day-title truncate" onClick={() => go(recordPath('deal', t.deal.Id))}>{t.Subject || 'Task'}</button>
            <span className="your-day-meta truncate">{t.deal.Name}</span>
            <span className={'your-day-due' + (title === 'Overdue' ? ' late' : '')}>{t.ActivityDate ? fmtDate(t.ActivityDate) : ''}</span>
          </div>)}
        </section>)}
      </div>
    </>
  )
}
