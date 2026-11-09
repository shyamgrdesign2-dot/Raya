/* Sales cycle (#/cycle, 22 Oct 2026; numbers from cycle.js). The page behind the pitch "Raya shortens your sales cycle": the baseline
   before Raya, the measured number with Raya once there are enough closed deals, where deals sit longest, which deals are behind pace,
   and how each lead source compares (Event next to Web and Outbound). Every number says what it is counted from. Demo data. */
import { useStore } from '../store'
import Icon from '../icons'
import { Meter } from '../components/ui'
import { cycleSummary, dayWord } from '../cycle'
import { recordPath } from '../components/Suggestion'
import { STAGES } from '../data'
import '../styles/crm.css'
import '../styles/cycle.css'

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

export function Cycle() {
  const { state, go, send } = useStore()
  const c = cycleSummary(state)
  const inStage = st => c.open.filter(d => d.o.StageName === st)
  const ask = name => go('/chat/' + send(`Check the sales cycle on ${name}`))
  return (
    <>
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/crm/deals')}>Deals</button><Icon name="right" /><h1 aria-current="page">Sales cycle</h1></nav>
      </div>
      <div className="sales-cycle-body">
        <p className="sales-cycle-lede">How long your deals take to close, where they wait, and whether Raya is making it shorter. Counted from your closed deals; nothing here is estimated unless it says so.</p>

        <section className="sales-cycle-numbers" aria-label="Sales cycle in numbers">
          <div className="sales-cycle-number">
            <span className="sales-cycle-key">Usual days to close, before Raya</span>
            <b>{c.baseline.median ?? '–'}</b>
            <span className="sales-cycle-subtitle">Median of {plural(c.baseline.n, 'won deal')}{c.baseline.n ? `, from ${c.baseline.min} to ${c.baseline.max} days` : ''}.</span>
          </div>
          <div className="sales-cycle-number">
            <span className="sales-cycle-key">With Raya</span>
            {c.ready ? <><b>{c.raya.median}</b><span className={'sales-cycle-subtitle ' + (c.change > 0 ? 'good' : '')}>{c.change > 0 ? `${c.change}% shorter` : c.change < 0 ? `${-c.change}% longer` : 'The same'}, from {plural(c.raya.n, 'won deal')}.</span></>
              : <><b className="sales-cycle-wait">{c.raya.n} of 3</b><span className="sales-cycle-subtitle">Won deals closed with Raya so far. The before and after shows at 3, so 1 lucky deal never sets the number.</span></>}
          </div>
          <div className="sales-cycle-number">
            <span className="sales-cycle-key">Slowest stage</span>
            <b className="sales-cycle-word">{c.slowest ? c.slowest[0] : '–'}</b>
            <span className="sales-cycle-subtitle">{c.slowest ? `Usually ${dayWord(c.slowest[1].median)}, from ${plural(c.slowest[1].n, 'past deal')}.` : 'Not enough closed deals yet.'}</span>
          </div>
        </section>

        <section aria-labelledby="cy-st">
          <h2 id="cy-st" className="sales-cycle-heading">By stage</h2>
          <table className="sales-cycle-table">
            <thead><tr><th scope="col">Stage</th><th scope="col" className="num">Usual days</th><th scope="col" className="num">Open deals now</th><th scope="col" className="num">Over the usual</th></tr></thead>
            {/* Empty cells read '–', as on Events, not 0 (8 Nov 2026, declutter; audit open item 5). */}
            <tbody>{STAGES.map(st => { const u = c.usual[st], now = inStage(st), over = now.filter(d => d.over > 0).length
              return <tr key={st}><th scope="row">{st}</th><td className="num">{u?.median ?? '–'}{u?.n ? <small> from {u.n}</small> : ''}</td><td className="num">{now.length || '–'}</td><td className={'num' + (over ? ' over' : '')}>{over || '–'}</td></tr> })}</tbody>
          </table>
        </section>

        <section aria-labelledby="cy-behind">
          <h2 id="cy-behind" className="sales-cycle-heading">Behind pace <span className="sales-cycle-count">{c.behind.length}</span></h2>
          {c.behind.length ? <ul className="sales-cycle-list">{c.behind.map(d => (
            <li key={d.o.Id}>
              <button className="link-button sales-cycle-deal" onClick={() => go(recordPath('deal', d.o.Id))}>{d.o.Name}</button>
              <span className="sales-cycle-why">In {d.o.StageName} {dayWord(d.inStage)}, usually {d.usualStage}. Open {dayWord(d.age)}{d.estimated ? ' (from the first thing on record)' : ''}; on this pace about {dayWord(d.expected)} in all.</span>
              <button className="btn sm" onClick={() => ask(d.o.Name)}><Icon name="spark" />Ask Raya why</button>
            </li>))}</ul>
            : <p className="sales-cycle-none">No open deal is past the usual for its stage.</p>}
        </section>

        <section aria-labelledby="sales-cycle-src">
          <h2 id="sales-cycle-src" className="sales-cycle-heading">Days to close by lead source</h2>
          {c.bySource.length ? <ul className="sales-cycle-src">{c.bySource.map(s => (
            <li key={s.source}><b>{s.source}</b><Meter value={s.median} max={c.bySource[c.bySource.length - 1].median || 1} size="large" tone="neutral" className="cy-bar" /><span className="num">{dayWord(s.median)}</span><small>{plural(s.n, 'won deal')}{s.n < 3 ? ', too few to trust yet' : ''}</small></li>))}</ul>
            : <p className="sales-cycle-none">Set the lead source on deals to compare events, the website, outbound and referrals.</p>}
        </section>

        <p className="sales-cycle-foot"><Icon name="info" />Days to close: opened to Closed Won. Past deals count the days they spent in each stage. Open deals count from the CRM's opened date, or from the first thing on record when there is none (marked *). Usual: the median. Demo data.</p>
      </div>
    </>
  )
}
