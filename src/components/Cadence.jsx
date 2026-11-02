/* Multi-step sequences on the sequence page (Proposed, 19 Oct 2026; cadence.js holds the rules). Due now: Call and LinkedIn tasks and
   step drafts waiting in Review. Replies: what landed, the label Raya read from the text, and what it did. The clock bar is
   Prototype only: it moves the Raya clock 1 day so later steps and replies show without waiting. Sending and replies are simulated. */
import Icon from '../icons'
import { useStore } from '../store'
import { REPLY_KINDS, clockOf, dueOf, repliesOf, timeline } from '../cadence'
import { displayName, personById } from '../model'
import { fmtTime } from '../time'

const CH = { Email: 'mail', Call: 'call', LinkedIn: 'linkedin' }
const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`

export function ClockBar() {
  const { state, dispatch, notify } = useStore()
  const off = Math.round((state.cadence?.offset || 0) / 86400000)
  return (
    <div className="row gap8 wrap small muted cadence-clock" role="group" aria-label="Prototype clock">
      <Icon name="clock" className="faint" /><span className="grow min-width-0">Prototype clock: {fmtTime(new Date(clockOf(state)).toISOString())}{off ? ` (${n(off, 'day')} ahead)` : ''}</span>
      <button className="btn sm" onClick={() => { dispatch({ type: 'cadenceClock', days: 1 }); notify('Clock moved 1 day. Due steps and replies are in.') }}>Move the clock 1 day</button>
    </div>
  )
}

export function DueNow({ q }) {
  const { state, dispatch, go, notify } = useStore()
  const due = dueOf(state, q.id)
  if (!due.length) return null
  const done = (x, skip) => { dispatch({ type: 'cadenceTask', id: x.e.id, skip }); notify(skip ? `Skipped for ${x.name}. The next step is scheduled.` : `Logged for ${x.name}. The next step is scheduled.`) }
  return (
    <section className="card" aria-label="Due now">
      <h4 className="sub row gap6"><Icon name="inbox" />Due now <span className="muted">{due.length}</span></h4>
      <ul className="cadence-due">{due.map(x => {
        const i = q.steps.indexOf(x.step), task = x.e.due.kind === 'task'
        return <li key={x.e.id} className="row gap8 wrap">
          <Icon name={CH[x.step?.channel] || 'mail'} className="faint" />
          <span className="grow min-width-0 small"><b>{x.name}</b> <span className="muted">Step {i + 1}, {x.step?.channel === 'LinkedIn' ? 'LinkedIn task' : x.step?.channel === 'Call' ? 'call' : 'email waiting for approval'}. {x.step?.subject}</span></span>
          {task ? <><button className="btn sm" onClick={() => done(x, true)}>Skip</button><button className="btn primary sm" onClick={() => done(x, false)}><Icon name="check" />Done</button></>
            : <button className="btn sm" onClick={() => go('/review')}>Open Review</button>}
        </li>
      })}</ul>
    </section>
  )
}

export function Replies({ q }) {
  const { state } = useStore()
  const list = repliesOf(state, q.id)
  return (
    <section className="card" aria-label="Replies">
      <h4 className="sub row gap6"><Icon name="reply" />Replies <span className="muted">{list.length}</span></h4>
      {!list.length ? <p className="small muted">No replies yet. A reply stops that person's rhythm.</p>
        : <ul className="cadence-replies">{list.map(e => {
          const k = REPLY_KINDS[e.reply.kind] || REPLY_KINDS.other, name = displayName(personById(e.whoId)) || 'Someone'
          return <li key={e.id}>
            <div className="row gap8 wrap"><b className="grow min-width-0 truncate">{name}</b><span className={'status cadence-' + k.tone}>{k.label}</span><small className="faint">{fmtTime(e.reply.at)}</small></div>
            <p className="small mt4">"{e.reply.text}"</p>
            <p className="small muted mt4">{e.reply.kind === 'ooo' && e.status !== 'paused' ? 'Back. The rhythm resumed.' : k.line}{e.status === 'paused' && e.resumeAt ? ` Resumes ${fmtTime(e.resumeAt)}.` : ''}</p>
          </li>
        })}</ul>}
      {(q.counts?.replies || 0) > list.length && <p className="small muted mt8">{(q.counts.replies || 0) - list.length} earlier {(q.counts.replies || 0) - list.length === 1 ? 'reply' : 'replies'} not shown.</p>}
      <p className="small faint mt8">Seed replies.</p>
    </section>
  )
}

const WORD = { sent: 'Sent', done: 'Done', skipped: 'Skipped', held: 'Held at send time', due: 'Waiting for you', scheduled: 'Scheduled', stopped: 'Will not run' }
export function StepTimeline({ e }) {
  const { state } = useStore()
  const rows = timeline(state, e)
  if (!rows.length) return null
  return (
    <ol className="cadence-line" aria-label="Steps for this person">
      {rows.map(r => <li key={r.step.id} className={'cadence-' + r.state}>
        <Icon name={CH[r.step.channel] || 'mail'} className="faint" />
        <span className="grow min-width-0 small"><b>Step {r.i + 1}</b> <span className="muted">{r.step.channel}. {r.step.subject}</span></span>
        <span className="small">{WORD[r.state]}{r.at ? ` · ${fmtTime(r.at)}` : ''}</span>
      </li>)}
    </ol>
  )
}
