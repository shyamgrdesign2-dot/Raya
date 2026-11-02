import { useRef, useState } from 'react'
import Icon from '../icons'
import { Meter } from './ui'
import { useStore } from '../store'
import { changes, forecastRisk, money, movedToday, routeInbound, teamEmail, weeklyReview } from '../insights'
import { windowOf } from '../brief'
import { dayMonth } from '../time'
import { ReportBar, ReportFoot } from './Report'
import { roster } from '../admin'
import { accountName } from '../model'

/* Book-wide answers in chat (Proposed, 15 Oct 2026, after the Rox platform tour). The message stores only its question (m.q); the
   answer is worked out from today's data on every render, so it never goes stale, and every line shows where it came from.
   q: 'changes' (what changed and what to do), 'risk' (forecast risk), 'today' (what moved), 'team' (an email to the team). */
const SRC_ICON = { deal: 'opps', mail: 'mail', call: 'call', meet: 'meet', notes: 'notes', signal: 'signal' }
export function Sources({ list }) {
  const { go } = useStore()
  return <div className="src-chips">{list.map((x, i) => <button key={i} className="src-chip" title={x.label} onClick={() => go(x.to)}><Icon name={SRC_ICON[x.kind] || 'link'} /><span className="truncate">{x.label}</span></button>)}</div>
}
/* Suggested next (Proposed, 18 Oct 2026, after Rox's "Suggested actions", UMiPGZ15ALg @ 1:00): the answer's own top deal first, as a
   draft Raya can write now (jobs.js routes "draft ... <account>" to the brief and email job for that account), then the usual follow-ups.
   Draft lines avoid the words risk, pipeline and forecast: jobs.js RULES would route them to the risk job instead. */
const draftFor = o => o && accountName(o.AccountId) ? `Draft an email to move ${accountName(o.AccountId)} forward` : null
function Follow({ chat, asks, top }) {
  const { send } = useStore()
  if (!chat) return null
  const list = [draftFor(top), ...asks].filter(Boolean).slice(0, 3)
  return <div className="follow no-print"><small className="muted">Suggested next</small><div className="row gap8 wrap mt8">{list.map(a => <button key={a} className="starter" onClick={() => send(a, chat.id)}>{a}</button>)}</div></div>
}
function InsightList({ items, empty }) {
  if (!items.length) return <p className="muted">{empty}</p>
  return (
    <ol className="insights-list">{items.map((x, i) => (
      <li key={i}>
        <span className="row gap8 wrap"><span className={'insights-tag ' + x.tag.toLowerCase().replace(/ /g, '-')}>{x.tag}</span><b>{x.title}</b></span>
        <p className="muted">{x.why}</p>
        <p className="row gap6 top"><Icon name="arrowR" title="Action" />{x.action}</p>
        <Sources list={x.sources} />
      </li>
    ))}</ol>
  )
}

export function InsightAnswer({ chat, m }) {
  const { state } = useStore()
  if (m.q !== 'route' && !(state.opps || []).length) return <p className="muted">Connect your CRM and I can answer this from your deals.</p>
  if (m.q === 'changes' && !m.accountId) return <WeeklyReview chat={chat} m={m} />
  if (m.q === 'changes') return (
    <>
      <InsightList items={changes(state, m.accountId || null)} empty="Nothing needs you. Every open deal is on pace." />
      <Follow chat={chat} top={changes(state, m.accountId || null)[0]?.o} asks={['What are the biggest risks to the forecast this quarter?', 'What moved today?']} />
    </>
  )
  if (m.q === 'today') { const r = movedToday(state); return (
    <>
      {!r.today && <p className="muted">Quiet today. Since your last brief:</p>}
      {r.list.length ? <ul className="insights-moves">{r.list.map((x, i) => <li key={i}><b>{x.o.Name}</b> {x.text} <small className="faint">{x.by}</small></li>)}</ul> : <p className="muted">No logged changes yet.</p>}
      <Follow chat={chat} asks={['Email the team what we need to work on']} />
    </>
  ) }
  if (m.q === 'team') return <TeamEmail chat={chat} />
  if (m.q === 'route') { const list = routeInbound(); return (
    <>
      <small className="faint">Rule: account owner · 500+ Alex · 200 to 499 Taylor · under 200 nurture.</small>
      <ul className="insights-route">{list.map(x => (
        <li key={x.l.Id}><span className="grow min-width-0"><b>{x.l.Name}</b> <span className="muted">{x.l.Title}, {x.l.Company}</span><small className="muted">{x.why}</small></span>
          <span className={'insights-tag ' + (x.qualified ? 'moved' : 'stalled')}>{x.who ? 'To ' + x.who : x.why.startsWith('Company size') ? 'Ask first' : 'Nurture'}</span></li>
      ))}</ul>
    </>
  ) }
  return <ForecastReport chat={chat} m={m} />
}

/* The weekly pipeline review and the forecast risk answer as reports (Proposed, 18 Oct 2026, after Rox's report object: Publish and
   PDF in its header, "Generated with Rox" and a methodology footer, QcB8AyMTFzg @ 16.29s and 26.46s). The body is the same live
   answer as before; the report adds an eyebrow, a title with its window, Publish, Export PDF and the footer. Suggested next stays
   outside the print. The account-scoped "what changed" answer stays a plain answer. */
const reviewTitle = s => { const w = windowOf(s); return `Pipeline review, ${dayMonth(w.from)} to ${dayMonth(w.to)}` }
function WeeklyReview({ chat, m }) {
  const { state } = useStore()
  const ref = useRef(), r = weeklyReview(state), title = reviewTitle(state)
  return (
    <>
      <article className="report" ref={ref}>
        <header className="report-head"><div className="grow min-width-0"><small className="report-eyebrow">Weekly pipeline review</small><h3>{title}</h3><p className="muted small">What changed, what stalled and what to do next.</p></div>
          <ReportBar id={'rpt-' + m.id} title={title} kind="review" target={ref} /></header>
        <div className="report-kpis">{r.tiles.map(t => <div key={t.label} className="report-kpi"><small>{t.label}</small><b className={t.bad ? 'bad' : ''}>{t.value}</b><span title={t.sub}>{t.sub}</span></div>)}</div>
        <p className="report-rule">Ranked by urgency first: an open risk, then a stall, a buying-committee change, a past close date, then a move. Ties go to revenue at stake.</p>
        <InsightList items={r.list} empty="Nothing needs you. Every open deal is on pace." />
        <ReportFoot at={m.createdAt}>Window: {dayMonth(windowOf(state).from)} to {dayMonth(windowOf(state).to)}. Stages and amounts from your CRM, activity from email, calls and meetings, signals from public news. Sample data.</ReportFoot>
      </article>
      <Follow chat={chat} top={r.list[0]?.o} asks={['What are the biggest risks to the forecast this quarter?', 'What moved today?']} />
    </>
  )
}

function ForecastReport({ chat, m }) {
  const { state } = useStore()
  const ref = useRef()
  const r = forecastRisk(state)
  const title = 'Where the forecast is exposed this quarter'
  const bar = (g, max) => <div key={g.name} className="insights-bar"><span className="truncate">{g.name}</span><Meter value={Math.max(max * .04, g.amount)} max={max} size="large" tone="danger" /><small>{money(g.amount)} · {g.n}</small></div>
  return (
    <>
      <article className="report" ref={ref}>
      <header className="report-head"><div className="grow min-width-0"><small className="report-eyebrow">Forecast risk</small><h3>{title}</h3></div>
        <ReportBar id={'rpt-' + m.id} title={title} kind="forecast" target={ref} /></header>
      <p><b>{money(r.total)}</b> of {money(r.all)} open pipeline is exposed, across {r.deals.length} {r.deals.length === 1 ? 'deal' : 'deals'}.</p>
      <div className="insights-concentration">
        <div><small className="faint">By stage</small>{r.byStage.map(g => bar(g, r.byStage[0]?.amount || 1))}</div>
        <div><small className="faint">By owner</small>{r.byOwner.map(g => bar(g, r.byOwner[0]?.amount || 1))}</div>
      </div>
      <ol className="insights-list">{r.deals.slice(0, 5).map(d => (
        <li key={d.o.Id}>
          <span className="row gap8 wrap"><b>{d.o.Name}</b><span className="faint small">{money(d.o.Amount || 0)}</span></span>
          <p className="muted">Evidence: {d.why.join('; ')}.</p>
          <p><b>Recommend:</b> {d.o.NextStep?.trim() || 'Set a next step with a date'}.</p>
          <Sources list={d.sources} />
        </li>
      ))}</ol>
      <ReportFoot at={m.createdAt}>Exposed: an open deal with an open risk, idle past its stage norm, past its close date or missing a key field. Amounts are the CRM amount, ranked by amount x stage probability. Sample data.</ReportFoot>
      </article>
      <Follow chat={chat} top={r.deals[0]?.o} asks={['What moved today?', 'Email the team what we need to work on']} />
    </>
  )
}

// The team email, built from the exposed deals. Send is simulated; the To line lists the workspace roster.
function TeamEmail() {
  const { state, notify } = useStore()
  const e = teamEmail(state), to = roster(state).filter(u => u.Id !== state.user.Id).map(u => u.Name)
  const [sent, setSent] = useState(false)
  return (
    <section className="card insights-mail">
      <p className="small muted">To: {to.join(', ') || 'your team'}</p>
      <p className="small"><b>{e.subject}</b></p>
      <pre className="insights-body">{e.body}</pre>
      <div className="row gap8"><span className="grow" />
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(e.subject + '\n\n' + e.body); notify('Copied') }}><Icon name="copy" />Copy</button>
        <button className="btn primary" disabled={sent} onClick={() => { setSent(true); notify('Sent to the team. Sending is simulated.') }}><Icon name="send" />{sent ? 'Sent' : 'Send'}</button></div>
    </section>
  )
}
