import { useState } from 'react'
import { atRisk, display, fieldOf, openTasks } from '../crm'
import { meetingRows } from '../calendar'
import { holdsNeed } from '../connect'
import { opportunityById } from '../model'
import { fmtClock, fmtDate, isToday, now, ymd } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { Composer, Select, Tabs, Toggle } from '../components/ui'
import { mentionList } from '../mentions'
import { recordPath, updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import Face from '../components/Face'
import { TEAMMATE } from '../teammates'
import '../styles/crm.css'
import '../styles/your-day.css'

/* Today, as "Your day" (25 Oct 2026, roadmap 13 and 22, after Clarify's Home; docs/clarify-ux-by-roadmap.md M2).
   1 reading column: the date, "Your day", 1 line with today's counts, a composer that opens Ask Raya beside the page, then cards:
   approvals waiting (Raya's own, Clarify has none), Meetings with a Record switch each, Tasks with Add, then Closing this month.
   #/today?tab=tasks keeps every open task grouped by due date. Recording is simulated: the switch is kept in state.recordSkip. */
export function Today({ tab = 'today' }) {
  const { state } = useStore()
  const tasks = openTasks(state)
  if (tab === 'tasks') return <AllTasks tasks={tasks} />
  // Only meetings Raya can know about (9 Nov 2026, same rule as the sidebar card): a calendar on record, or one an agent booked.
  const cal = holdsNeed(state, 'calendar')
  const meetings = meetingRows(state).filter(m => isToday(m.at) && (cal || m.kind === 'booking')).sort((a, b) => a.at.localeCompare(b.at))
  const waiting = updatesOf(state).length + (state.drafts || []).filter(d => d.status === 'pending').length
  const today = ymd(now())
  const late = tasks.filter(t => t.ActivityDate && t.ActivityDate < today), due = tasks.filter(t => t.ActivityDate === today)
  const shown = [...late, ...due, ...tasks.filter(t => !late.includes(t) && !due.includes(t))].slice(0, 5)
  const hour = new Date().getHours(), hello = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`
  // The day in 1 line, without zeros (7 Nov 2026): "No meetings or tasks due today." reads better than "0 meetings and 0 tasks".
  const todayLine = meetings.length || due.length
    ? `You have ${[meetings.length && n(meetings.length, 'meeting'), due.length && n(due.length, 'task')].filter(Boolean).join(' and ')} due today.`
    : 'No meetings or tasks due today.'
  return (
    <div className="scroll your-day">
      <div className="your-day-col">
        <p className="your-day-date">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>Your day</h1>
        <p className="your-day-hello"><Face teammate={TEAMMATE.vad} size={24} dot={false} />{hello}, {(state.user.Name || '').split(' ')[0]}. {todayLine}{late.length ? ` ${late.length} overdue.` : ''}</p>
        <AskHere />
        {waiting > 0 && <section className="up-next-sec your-day-card" aria-label="Waiting for your approval">
          <button className="crm-row your-day-approve" onClick={openApprovals}><Icon name="spark" /><span className="grow">{waiting} {waiting === 1 ? 'change or draft waits' : 'changes and drafts wait'} for your approval</span><span className="btn sm">Review</span></button>
        </section>}
        <Card id="Meetings today" icon="calendar" tone="meet" title="Meetings" to="/accounts?tab=meetings">
          {!meetings.length ? <p className="your-day-empty">No meetings today.</p> : meetings.map(m => <MeetingRow key={m.id} m={m} />)}
        </Card>
        <TasksCard shown={shown} late={late.length} total={tasks.length} />
        <Closing />
      </div>
    </div>
  )
}

// The composer: the ask opens in the panel beside the page (components/SideChat.jsx), so Today stays in view.
function AskHere() {
  const { state, send, command, dispatch } = useStore()
  return <div className="your-day-ask"><Composer onSend={(t, o) => dispatch({ type: 'set', key: 'sideChat', value: send(t, undefined, undefined, o) })} onCommand={t => command(t)} placeholder="Ask, update or prepare anything" mentions={mentionList(state)} /></div>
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
  const open = m.whatId && opportunityById(state, m.whatId) ? () => go(recordPath('deal', m.whatId)) : () => go('/meetings')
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
    <Card id="Tasks" icon="task" tone="task" title="Tasks" to="/today?tab=tasks" add={<button className="icon-button" aria-label="Add a task" aria-expanded={adding} onClick={() => setAdding(!adding)}><Icon name="plus" /></button>}>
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
      {late > 0 && <button className="your-day-foot" onClick={() => go('/today?tab=tasks')}>See all {late} overdue {late === 1 ? 'task' : 'tasks'}<Icon name="right" /></button>}
      {!late && total > shown.length && <button className="your-day-foot" onClick={() => go('/today?tab=tasks')}>See all {total} tasks<Icon name="right" /></button>}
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
    <Card id="Closing in 30 days" icon="opps" tone="deal" title="Closing in 30 days" to="/pipeline">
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

// #/today?tab=tasks: every open task, grouped by when it is due.
function AllTasks({ tasks }) {
  const { go, dispatch, notify } = useStore()
  const today = ymd(now())
  const groups = [['Overdue', tasks.filter(t => t.ActivityDate && t.ActivityDate < today)], ['Due today', tasks.filter(t => t.ActivityDate === today)], ['Later', tasks.filter(t => t.ActivityDate > today)], ['No due date', tasks.filter(t => !t.ActivityDate)]]
  return (
    <>
      <div className="page-hero row gap8"><h1 className="grow">Tasks</h1></div>
      <Tabs tabs={[{ id: 'today', label: 'Today' }, { id: 'tasks', label: `Tasks · ${tasks.length}` }]} value="tasks" onChange={id => go(id === 'tasks' ? '/today?tab=tasks' : '/today')} className="page-tabs" />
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
