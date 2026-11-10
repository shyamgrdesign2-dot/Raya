import { useState } from 'react'
import { atRisk, display, fieldOf, openTasks } from '../crm'
import { meetingRows } from '../calendar'
import { holdsNeed, onRecord } from '../connect'
import { priorities } from '../brief'
import { fmtClock, fmtDate, isToday, now, ymd } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { Select, Toggle } from '../components/ui'
import { recordPath, updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import '../styles/crm.css'
import '../styles/your-day.css'

/* Your day (25 Oct 2026, after Clarify's Home), on Home since 9 Nov 2026 (docs/ia-home-2026-11-09.md): 1 summary line, approvals
   waiting, priorities from the morning brief, Meetings with a Record switch each, Tasks with Add, then Closing in 30 days.
   #/tasks keeps every open task grouped by due date. Recording is simulated: the switch is kept in state.recordSkip. */
/* Your day, on Home (9 Nov 2026, docs/ia-home-2026-11-09.md). Home is the 1 daily page: the ask box, then this. 1 summary line, approvals
   waiting, the top 3 priorities with their next step, meetings, tasks and deals closing soon. Today and its tab are gone: #/today goes
   to Home and #/today?tab=tasks to #/tasks (App.jsx). The morning brief stays the document you read, send and export (#/brief). */
export function YourDay() {
  const { state } = useStore()
  const tasks = openTasks(state)
  // Only meetings Raya can know about (9 Nov 2026, same rule as the sidebar card): a calendar on record, or one an agent booked.
  const cal = holdsNeed(state, 'calendar')
  const meetings = meetingRows(state).filter(m => isToday(m.at) && (cal || m.kind === 'booking')).sort((a, b) => a.at.localeCompare(b.at))
  const waiting = updatesOf(state).length + (state.drafts || []).filter(d => d.status === 'pending').length
  const today = ymd(now())
  const late = tasks.filter(t => t.ActivityDate && t.ActivityDate < today), due = tasks.filter(t => t.ActivityDate === today)
  const shown = [...late, ...due, ...tasks.filter(t => !late.includes(t) && !due.includes(t))].slice(0, 5)
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`
  // The day in 1 line, without zeros (7 Nov 2026): "No meetings or tasks due today." reads better than "0 meetings and 0 tasks".
  const todayLine = meetings.length || due.length
    ? `You have ${[meetings.length && n(meetings.length, 'meeting'), due.length && n(due.length, 'task')].filter(Boolean).join(' and ')} due today.`
    : 'No meetings or tasks due today.'
  return (
    <div className="your-day your-day-home">
      <p className="your-day-hello">{todayLine}{late.length ? ` ${late.length} overdue.` : ''}{waiting ? ` ${waiting} ${waiting === 1 ? 'waits' : 'wait'} for your approval.` : ''}</p>
      {waiting > 0 && <section className="up-next-sec your-day-card" aria-label="Waiting for your approval">
        <button className="crm-row your-day-approve" onClick={openApprovals}><Icon name="spark" /><span className="grow">{waiting} {waiting === 1 ? 'change or draft waits' : 'changes and drafts wait'} for your approval</span><span className="btn sm">Review</span></button>
      </section>}
      <Priorities />
      <Card id="Meetings today" icon="meet" tone="meet" title="Meetings" to="/accounts?tab=meetings">
        {!meetings.length ? <p className="your-day-empty">No meetings today.</p> : meetings.map(m => <MeetingRow key={m.id} m={m} />)}
      </Card>
      <TasksCard shown={shown} late={late.length} total={tasks.length} />
      <Closing />
    </div>
  )
}

// The 3 open deals with the most revenue at stake, from the morning brief (brief.js), each with its next step. Opens the full brief.
function Priorities() {
  const { state, go } = useStore()
  const list = onRecord(state, 'crm') ? priorities(state) : []
  if (!list.length) return null
  return (
    <Card id="Priorities" icon="flag" tone="deal" title="Priorities" to="/brief" add={<button className="link-button" onClick={() => go('/brief')}>Full brief</button>}>
      {list.map(({ o, stake, reason, action }, i) => (
        <div key={o.Id} className="your-day-row your-day-priority">
          <span className="your-day-rank" aria-hidden="true">{i + 1}</span>
          <span className="grow min-width-0"><button className="your-day-title truncate" onClick={() => go(recordPath('deal', o.Id))}>{o.Name}</button>
            <span className="your-day-meta block truncate" title={reason}>{action}</span></span>
          <span className="your-day-amount" title={reason}>{display(fieldOf('deal', 'Amount'), Math.round(stake))} <small className="your-day-meta">at stake</small></span>
        </div>))}
    </Card>
  )
}

function Card({ id, icon, tone, title, to, add, children }) {
  const { go } = useStore()
  return (
    <section className="up-next-sec your-day-card" aria-label={id}>
      <h2 className="your-day-card-head">
        <button className="your-day-card-link" onClick={() => go(to)}><span className={'your-day-tile ' + tone}><Icon name={icon} /></span>{title}<Icon name="right" /></button>
        <span className="grow" />{add}
      </h2>
      <div className="your-day-card-body">{children}</div>
    </section>
  )
}

function MeetingRow({ m }) {
  const { state, go, dispatch } = useStore()
  const end = Date.parse(m.at) + m.min * 60e3, past = end < Date.now(), live = Date.parse(m.at) <= Date.now() && !past
  const skip = state.recordSkip || {}, on = !skip[m.id]
  // A meeting opens its own brief (9 Nov 2026, docs/ia-home-2026-11-09.md), not the list or the deal.
  const open = () => go('/meetings/' + m.id)
  return (
    <div className={'your-day-row' + (past ? ' past' : '') + (live ? ' live' : '')}>
      <span className="your-day-time">{fmtClock(m.at)} to {fmtClock(new Date(end).toISOString())}</span>
      <button className="your-day-title truncate" onClick={open}>{m.title}</button>
      {m.company && <span className="your-day-meta truncate">{m.company}</span>}
      {/* Record switch per meeting (Clarify). Simulated: nothing joins a call. */}
      {past ? <span className="your-day-meta">{on ? 'Recorded' : 'Not recorded'}</span>
        : <span className="your-day-record"><Toggle on={on} label={`Record ${m.title}`} onChange={() => dispatch({ type: 'set', key: 'recordSkip', value: { ...skip, [m.id]: on } })} />Record</span>}
    </div>
  )
}

function TasksCard({ shown, late, total }) {
  const { state, dispatch, go, notify } = useStore()
  const [adding, setAdding] = useState(false), [text, setText] = useState(''), [deal, setDeal] = useState(''), [due, setDue] = useState(ymd(now()))
  const open = (state.opps || []).filter(o => !o.IsClosed)
  const add = () => { if (!text.trim() || !deal) return; dispatch({ type: 'oppActivity', id: deal, item: { kind: 'task', text: text.trim(), due } }); setText(''); setAdding(false); notify('Task added.') }
  const today = ymd(now())
  return (
    <Card id="Tasks" icon="task" tone="task" title="Tasks" to="/tasks" add={<button className="icon-button" aria-label="Add a task" aria-expanded={adding} onClick={() => setAdding(!adding)}><Icon name="plus" /></button>}>
      {adding && <div className="your-day-addtask">
        <input className="input grow" autoFocus aria-label="Task" placeholder="Send pricing to Acme" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <Select className="input select" aria-label="Deal" value={deal} onChange={e => setDeal(e.target.value)}><option value="">Pick a deal</option>{open.map(o => <option key={o.Id} value={o.Id}>{o.Name}</option>)}</Select>
        <input className="input" type="date" aria-label="Due date" value={due} onChange={e => setDue(e.target.value)} />
        <button className="btn primary" disabled={!text.trim() || !deal} onClick={add}>Add</button>
      </div>}
      {!shown.length && !adding ? <p className="your-day-empty">You are all caught up.</p> : shown.map(t => (
        <div key={t.Id} className="your-day-row">
          <input type="checkbox" className="your-day-check" aria-label={`Done: ${t.Subject || 'Task'}`} onChange={() => { const undo = { type: 'oppTask', id: t.deal.Id, task: t.Id }; dispatch(undo); notify('Task done.', { label: 'Undo', onClick: () => dispatch(undo) }) }} />
          <button className="your-day-title truncate" onClick={() => go(recordPath('deal', t.deal.Id))}>{t.Subject || 'Task'}</button>
          <span className="your-day-meta truncate">{t.deal.Name}</span>
          <span className={'your-day-due' + (t.ActivityDate && t.ActivityDate < today ? ' late' : '')}>{t.ActivityDate ? fmtDate(t.ActivityDate) : 'No date'}</span>
        </div>))}
      {late > 0 && <button className="your-day-foot" onClick={() => go('/tasks')}>See all {late} overdue {late === 1 ? 'task' : 'tasks'}<Icon name="right" /></button>}
      {!late && total > shown.length && <button className="your-day-foot" onClick={() => go('/tasks')}>See all {total} tasks<Icon name="right" /></button>}
    </Card>
  )
}

// Open deals that close in the next 30 days (Clarify: this month; 30 days keeps the old Deals at risk list in view). At risk: no contact in 14 days.
function Closing() {
  const { state, go } = useStore()
  const end = ymd(new Date(Date.parse(now()) + 30 * 864e5).toISOString())
  const risk = new Set(atRisk(state).map(o => o.Id))
  const list = (state.opps || []).filter(o => !o.IsClosed && o.CloseDate && o.CloseDate <= end).sort((a, b) => a.CloseDate.localeCompare(b.CloseDate))
  return (
    <Card id="Closing in 30 days" icon="handshake" tone="deal" title="Closing in 30 days" to="/pipeline">
      {!list.length ? <p className="your-day-empty">No deals close in the next 30 days.</p> : list.map(o => (
        <button key={o.Id} className="your-day-row your-day-deal" onClick={() => go(recordPath('deal', o.Id))}>
          <span className="your-day-title truncate">{o.Name}</span>
          <span className="chip">{o.StageName}</span>
          {risk.has(o.Id) && <span className="chip your-day-risk">At risk</span>}
          <span className="grow" />
          <span className="your-day-amount">{display(fieldOf('deal', 'Amount'), o.Amount)}</span>
          <span className="your-day-due">{fmtDate(o.CloseDate)}</span>
        </button>))}
    </Card>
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
