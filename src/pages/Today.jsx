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
import '../styles/crm.css'
import '../styles/your-day.css'

/* Your day on Home (10 Nov 2026 after Attio's home; rebuilt 11 Nov 2026 after DreamTeam's My Day, both at Mothi's ask).
   Under the ask box, 2 sections: From your team (1 line per teammate, in their voice) and Prioritized for you (today's meetings and
   your open tasks as 1 ranked list, each with its reason, priority, who it is on and who put it there). Other days' meetings are on
   Meetings; every task is on Tasks. Built from design system parts: SectionLabel, ListCard, ListRow, the read chip. No new colour. */
export function YourDay() {
  return (
    <div className="your-day your-day-home">
      <TeamDay />
      <PriorityDay />
    </div>
  )
}

/* What your team has for you, 1 line per teammate, in their voice: what waits for approval, and the Forecast Analyst's read of the
   pipeline. Every approval row opens Review; the pipeline row opens the review in words (#/pipeline-review). */
function TeamDay() {
  const { state, go } = useStore()
  // Every change to a record that waits for you, from both sources, as 1 row: what a buyer said in mail or a meeting, and fields Raya
  // can fill. They open in the Approvals drawer. 1 row, so the total matches the chip above.
  const changes = updatesOf(state), inferred = changes.filter(u => !u.quote).length
  const rows = [...waitingByTeammate(state), ...(changes.length ? [{ key: 'changes', kind: 'changes', title: 'Record changes', count: changes.length, open: openApprovals,
    line: `I found ${changes.length} ${changes.length === 1 ? 'change' : 'changes'} for your records in email and meetings. ${inferred ? `${inferred} ${inferred === 1 ? 'has' : 'have'} no quote behind ${inferred === 1 ? 'it' : 'them'}, so read ${inferred === 1 ? 'it' : 'them'} first.` : 'Each has the words it came from.'}` }] : [])]
  const total = rows.reduce((k, r) => k + r.count, 0), pipe = pipelineInsight(state), risky = pipe.groups[0]
  const lead = r => r.agent ? <Face teammate={teammateFor(r.agent)} size={24} state="waiting" words="needs your approval" /> : r.kind === 'run' ? <Face teammate={TEAMMATE.sachin} size={24} state="waiting" words="needs your approval" />
    : r.kind === 'changes' ? <Logo name={appFor(state, 'crm')} size={20} /> : <Icon name="mail" />
  return (
    <section className="your-day-sec" aria-labelledby="yd-wait">
      <SectionLabel id="yd-wait" title="From your team" count={total || null} action={total > 0 && <button className="btn ghost" onClick={() => go('/review')}>Review all</button>} />
      <ListCard label="From your team">
        {rows.map(r => <ListRow key={r.key} onOpen={r.open || (() => go('/review'))} sub={r.line} lead={lead(r)}
          title={r.agent ? `${mateOf(state, r.agent).name}, ${jobName(r.agent)}` : r.kind === 'run' ? TEAMMATE.sachin.name : r.title} trail={<span className="list-card-value">{r.count}</span>} />)}
        {pipe.total > 0 && <ListRow title={TEAMMATE.arjun.name} onOpen={() => go('/pipeline-review')} lead={<Face teammate={TEAMMATE.arjun} size={24} />}
          sub={risky.n ? `I flagged ${risky.n} ${risky.n === 1 ? 'deal' : 'deals'} at risk (${money(risky.amount)}). ${pipe.actions.length} ${pipe.actions.length === 1 ? 'action' : 'actions'} queued for this week.` : `No deal is at risk. Open pipeline is ${money(pipe.total)}.`}
          trail={<span className="list-card-value">{risky.n || ''}</span>} />}
      </ListCard>
    </section>
  )
}

/* Prioritized for you: today's meetings and your open tasks as 1 ranked list (context.js workItems). Each row says what it is, why it
   is here, who it is on, when, and who put it there, with its priority. The next meeting opens in place with its people and Record. */
function PriorityDay() {
  const { state, dispatch, go, notify } = useStore()
  const items = workItems(state), today = ymd(now()), [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 8), nextMeet = items.find(x => x.kind === 'meeting')
  const [adding, setAdding] = useState(false), [text, setText] = useState(''), [deal, setDeal] = useState(''), [when, setWhen] = useState(today)
  const open = (state.opps || []).filter(o => !o.IsClosed), skip = state.recordSkip || {}
  const add = () => { if (!text.trim() || !deal) return; dispatch({ type: 'oppActivity', id: deal, item: { kind: 'task', text: text.trim(), due: when } }); setText(''); setAdding(false); notify('Task added.') }
  const done = t => { const undo = { type: 'oppTask', id: t.deal.Id, task: t.Id }; dispatch(undo); notify('Task done.', { label: 'Undo', onClick: () => dispatch(undo) }) }
  return (
    <section className="your-day-sec" aria-labelledby="yd-tasks">
      <SectionLabel id="yd-tasks" title="Prioritized for you" count={items.length || null} action={<span className="your-day-actions">
        <button className="icon-button" aria-label="Add a task" aria-expanded={adding} onClick={() => setAdding(!adding)}><Icon name="plus" /></button>
        <button className="btn ghost" onClick={() => go('/meetings')}>Meetings</button>
        <button className="btn ghost" onClick={() => go('/tasks')}>Tasks</button></span>} />
      {adding && <div className="your-day-addtask">
        <input className="input grow" autoFocus aria-label="Task" placeholder="Send pricing to Acme" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <Select className="input select" aria-label="Deal" value={deal} onChange={e => setDeal(e.target.value)}><option value="">Pick a deal</option>{open.map(o => <option key={o.Id} value={o.Id}>{o.Name}</option>)}</Select>
        <input className="input" type="date" aria-label="Due date" value={when} onChange={e => setWhen(e.target.value)} />
        <button className="btn primary" disabled={!text.trim() || !deal} onClick={add}>Add</button>
      </div>}
      <ListCard ranked label="Prioritized for you" empty={!adding && { title: 'You are all caught up.', body: 'Today\'s meetings and your open tasks show here, most pressing first.', action: <button className="btn" onClick={() => setAdding(true)}><Icon name="plus" />New task</button> }}>
        {shown.map(x => { const m = x.meeting, t = x.task, on = m && !skip[m.id]
          const people = m && x === nextMeet ? (m.whoIds || []).map(personById).filter(Boolean) : []
          const when = m ? `${fmtClock(m.at)} to ${fmtClock(new Date(Date.parse(m.at) + m.min * 60e3).toISOString())}` : x.at ? fmtDate(x.at) : 'No date'
          return <ListRow key={x.id} title={x.title} onOpen={() => go(m ? x.open : recordPath('deal', t.deal.Id))}
            dot={m ? (x.tag === 'Meeting now' ? 'live' : 'next') : undefined}
            lead={t && <input type="checkbox" className="your-day-check" aria-label={`Done: ${x.title}`} onChange={() => done(t)} />}
            sub={<><b>{x.tag}</b> · {x.why}<br />On {x.assignee} · <span className={x.late ? 'list-card-value late' : undefined}>{when}</span> · From {x.by}</>}
            trail={<span className={'read-chip read-' + x.tone} title={x.label + ' priority'}><span className="read-dot" aria-hidden="true" />{x.label}<span className="sr-only"> priority</span></span>}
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
