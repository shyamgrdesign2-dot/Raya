import { useRef, useState } from 'react'
import '../styles/upsell.css'
import Icon from '../icons'
import { useStore } from '../store'
import { accountName } from '../model'
import { fmtTime } from '../time'
import { Sources } from './Insights'
import { ReportBar, ReportFoot } from './Report'

/* The upsell strategy brief (Proposed, 18 Oct 2026, after the "Talk track for your meeting" email Rox's pre-meeting upsell workflow
   writes, lzdEAqML-u8 @ 0:37.1 to 0:51.5). r is the jobs.js upsellBrief result, a snapshot of the run.
   Sections in Rox's order: anchor, evidence, business outcomes, the 2-phase expansion, objections and responses, talking points with
   proof lines, the word-for-word ask, success metrics, bottom line, then the human-review line. Each claim carries its sources.
   "Not in your data" marks what the seed does not hold. With no clear upsell (the gate), the card says so first and folds the rest.
   The brief is for the rep: it is a report (Publish, Export PDF), never a customer email. Copy puts the ask on the clipboard. */
const Src = ({ list }) => list?.length ? <Sources list={list} /> : null
const NIX = /Not in your data/
const Line = ({ x }) => <li className={NIX.test(x.text) ? 'upsell-gap' : ''}><span>{x.text}</span><Src list={x.src} /></li>

export function UpsellCard({ r, m }) {
  const { notify } = useStore()
  const ref = useRef()
  const [more, setMore] = useState(r.gate.pass)
  const name = accountName(r.whatId) || 'Customer', title = `Upsell strategy: ${name}`
  const copy = () => { try { navigator.clipboard?.writeText(r.ask)?.catch?.(() => {}) } catch {} notify('Ask copied') }
  return (
    <article className="report upsell-brief" ref={ref}>
      <header className="report-head">
        <div className="grow min-width-0">
          <small className="report-eyebrow">Pre-meeting upsell strategy</small>
          <h3>{title}</h3>
          <p className="muted small">{r.meeting ? `${r.meeting.upcoming ? 'For' : 'Last meeting:'} ${r.meeting.title}, ${fmtTime(r.meeting.at)}.` : `No meeting with ${name} on your calendar.`}{r.sample ? ' Sample deals.' : ''}</p>
        </div>
        <ReportBar id={'rpt-' + m.id} title={title} kind="upsell" target={ref} />
      </header>
      <div className={'upsell-gate row top gap8 ' + (r.gate.pass ? 'pass' : 'stop')}><Icon name={r.gate.pass ? 'checkCircle' : 'info'} /><span><b>{r.gate.pass ? 'Clear upsell.' : 'No clear upsell yet.'}</b> {r.gate.why}</span></div>
      {!more ? <button className="btn sm no-print" onClick={() => setMore(true)}>Show what Raya found</button> : <>
        <Sec n={1} title="Anchor"><ul className="upsell-list">{r.anchor.map((x, i) => <Line key={i} x={x} />)}</ul></Sec>
        <Sec n={2} title="Evidence"><ul className="upsell-list">{r.evidence.map((x, i) => <Line key={i} x={x} />)}</ul></Sec>
        <Sec n={3} title="Business outcomes"><ul className="upsell-list">{r.outcomes.map((x, i) => <Line key={i} x={x} />)}</ul></Sec>
        <Sec n={4} title="Expansion plan">
          <div className="upsell-phases">{r.phases.map(p => <div key={p.title} className="upsell-phase"><b>{p.title}</b><ul className="upsell-list">{p.lines.map((x, i) => <Line key={i} x={x} />)}</ul></div>)}</div>
        </Sec>
        <Sec n={5} title="Objections">
          <ul className="upsell-list upsell-objection">{r.objections.map((x, i) => <li key={i}><b>{x.q}</b><span>{x.a}</span><Src list={x.src} /></li>)}</ul>
        </Sec>
        <Sec n={6} title="Talking points">
          <ol className="upsell-points">{r.points.map((x, i) => <li key={i}><b>{x.t}</b><span className={'muted' + (NIX.test(x.proof) ? ' upsell-gap' : '')}>Proof: {x.proof}</span><Src list={x.src} /></li>)}</ol>
        </Sec>
        <Sec n={7} title="The ask, word for word">
          <blockquote className="upsell-ask">“{r.ask}”</blockquote>
          <div className="row no-print"><span className="grow" /><button className="btn sm" onClick={copy}><Icon name="copy" />Copy the ask</button></div>
        </Sec>
        <Sec n={8} title="Success metrics to propose"><ul className="upsell-list">{r.metrics.map((x, i) => <Line key={i} x={x} />)}</ul><small className="muted">Agree targets with the customer.</small></Sec>
        <Sec n={9} title="Bottom line"><p><b>{r.bottom}</b></p></Sec>
      </>}
      <p className="upsell-review row top gap6"><Icon name="lock" />{r.review}</p>
      <ReportFoot at={m.startedAt}>From usage and contract dates (sample data), the open deal, call notes, signals and your calendar. Each line restates a record.</ReportFoot>
    </article>
  )
}

function Sec({ n, title, children }) {
  return <section className="upsell-sec"><h4 className="upsell-heading"><span className="brief-number" aria-hidden="true">{n}</span>{title}</h4>{children}</section>
}
