/* Account overview (24 Oct 2026, sidebar IA): one view of an account's deals, people, meetings and agent runs. Each part reads the
   same account, so a person preparing for a call opens one page. Deals and meetings match by the account's deal ids. Agent runs have no
   account id, so they match by the account's name in the run's output (said on the page). */
import Icon from '../icons'
import { useStore } from '../store'
import { CONTACTS } from '../data'
import { meetingRows } from '../calendar'
import { recordPath } from './Suggestion'
import { money } from './ui'
import { fmtDate, fmtClock } from '../time'

function Part({ title, n, empty, children }) {
  return <section className="record-page-sec" aria-label={title}>
    <h2 className="record-page-heading">{title} <span className="record-page-count">{n}</span></h2>
    {n ? children : <p className="crm-none">{empty}</p>}
  </section>
}

export default function AccountOverview({ account }) {
  const { state, go } = useStore()
  const deals = (state.opps || []).filter(o => o.AccountId === account.Id)
  const dealIds = new Set(deals.map(o => o.Id))
  const people = CONTACTS.filter(p => p.AccountId === account.Id)
  const meetings = meetingRows(state).filter(m => dealIds.has(m.whatId) || m.company === account.Name).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 6)
  const runs = (state.runs || []).filter(r => r.output && JSON.stringify(r.output).includes(account.Name)).slice(0, 5)
  return <div className="account-overview">
    <Part title="Deals" n={deals.length} empty="No deals on this account yet.">
      {deals.map(o => <button key={o.Id} className="crm-row" onClick={() => go(recordPath('deal', o.Id))}><Icon name="handshake" /><span className="grow truncate">{o.Name}</span><span className="crm-meta">{o.StageName}</span><span className="crm-meta">{money(o.Amount)}</span></button>)}
    </Part>
    <Part title="People" n={people.length} empty="No people on this account yet.">
      {people.map(p => <button key={p.Id} className="crm-row" onClick={() => go(recordPath('person', p.Id))}><Icon name="people" /><span className="grow truncate">{p.Name}</span><span className="crm-meta">{p.Title}</span></button>)}
    </Part>
    <Part title="Meetings" n={meetings.length} empty="No meetings with this account yet.">
      {meetings.map(m => <div key={m.id} className="crm-row static"><Icon name="meet" /><span className="grow truncate">{m.title}</span><span className="crm-meta">{fmtDate(String(m.at).slice(0, 10))} {fmtClock(m.at)}</span></div>)}
    </Part>
    <Part title="Agent runs" n={runs.length} empty="No agent runs mention this account yet.">
      {runs.map(r => <div key={r.id} className="crm-row static"><Icon name="agents" /><span className="grow truncate">{r.output?.headline || 'Run'}</span><span className="crm-meta">{fmtDate(String(r.startedAt || r.createdAt || '').slice(0, 10))}</span></div>)}
    </Part>
  </div>
}
