/* Account overview (24 Oct 2026, sidebar IA): one view of an account's deals, people, meetings and agent runs. Each part reads the
   same account, so a person preparing for a call opens one page. Deals and meetings match by the account's deal ids. Agent runs have no
   account id, so they match by the account's name in the run's output (said on the page). */
import Icon from '../icons'
import { Icon as RayaIcon } from '@/components/icons'
import { DetailLink, liveRecords } from '@/features/record-details/record-frame'
import { companyMeetings } from '@/features/record-details/record-overlays'
import { useStore } from '../store'
import { CONTACTS } from '../data'
import { meetingRows } from '../calendar'
import { recordPath } from './Suggestion'
import { money, SectionLabel } from './ui'
import OrgTree from './OrgTree'
import { roleOf } from '../model'
import { fmtDate, fmtClock, rel } from '../time'
import { emailsOf, meetingsOf, useLocal } from '../data/crmViews'

/* An empty part is not drawn as its own box (9 Nov 2026, Refactoring UI: fewer borders, plan empty states): the empty ones are
   named together in 1 quiet line under the rest. */
function Part({ title, icon, n, empty, children }) {
  if (!n) return null
  return <section className="record-page-sec" aria-label={title}>
    <SectionLabel icon={icon} title={title} count={n} />
    {n ? children : <p className="crm-none">{empty}</p>}
  </section>
}

export default function AccountOverview({ account, onOpenRecord, meetingPath, onOpenMeeting }) {
  const { state, go } = useStore()
  const local = useLocal()
  const modern = Boolean(onOpenRecord)
  const deals = (modern ? liveRecords(state, local, 'deal') : state.opps || []).filter(o => o.AccountId === account.Id)
  const dealIds = new Set(deals.map(o => o.Id))
  const people = (modern ? liveRecords(state, local, 'person') : CONTACTS).filter(p => p.AccountId === account.Id)
  const meetings = (modern ? companyMeetings(state, local, account) : meetingRows(state)
    .filter(m => dealIds.has(m.whatId) || m.company === account.Name).sort((a, b) => String(b.at).localeCompare(String(a.at)))).slice(0, 6)
  // Org tree: each person, with their roles on this account's deals. Live (green) = a role on an open deal; live people first.
  const rolesOf = pid => deals.flatMap(d => (d.contactRoles || []).filter(r => r.ContactId === pid).map(r => ({ deal: d, role: roleOf(r) })))
  const orgItems = people.map(p => { const rs = rolesOf(p.Id), open = rs.filter(r => !r.deal.IsClosed), shown = open.length ? open : rs
    // Last contacted: the newest email or meeting with them (9 Nov 2026, Intercom parity). None yet says so.
    const last = [...emailsOf('person', p), ...meetingsOf('person', p)].map(x => x.at).filter(Boolean).sort().pop()
    return { id: p.Id, title: p.Name, live: open.length > 0, badge: p.Title, when: last ? `Last contacted ${rel(last)}` : 'Not contacted yet', meta: shown.map(({ deal, role }) => `${role || 'Contact'} on ${deal.Name}`).join(', '), onOpen: () => go(recordPath('person', p.Id)) } })
    .sort((a, b) => b.live - a.live)
  const tile = icon => <span data-detail-row-tile=""><RayaIcon name={icon} variant="bold" size="sm" /></span>
  const runs = (state.runs || []).filter(r => r.output && JSON.stringify(r.output).includes(account.Name)).slice(0, 5)
  return <div className="account-overview">
    <Part title="Deals" icon="handshake" n={deals.length} empty="No deals on this company yet.">
      {deals.map(o => modern ? <DetailLink key={o.Id} className="crm-row" path={recordPath('deal', o.Id)} onOpen={event => onOpenRecord('deal', o.Id, event)}>
        {tile('handshake')}<span className="grow truncate">{o.Name}</span><span className="crm-meta" data-detail-deal-stage="">{o.StageName}</span>
        <span className="crm-meta" data-detail-amount="">{money(o.Amount)}</span><RayaIcon name="right" size="sm" />
      </DetailLink> : <button key={o.Id} className="crm-row" onClick={() => go(recordPath('deal', o.Id))}><Icon name="handshake" /><span className="grow truncate">{o.Name}</span><span className="crm-meta">{o.StageName}</span><span className="crm-meta">{money(o.Amount)}</span></button>)}
    </Part>
    <Part title="People" icon="people" n={people.length} empty="No people on this company yet.">
      {modern ? <ul className="crm-list">{orgItems.map(person => <li key={person.id}>
        <DetailLink className="crm-row" path={recordPath('person', person.id)} onOpen={event => onOpenRecord('person', person.id, event)}>
          {tile('user')}<span data-detail-person-copy="" className="grow"><strong>{person.title}</strong>
            {(person.badge || person.meta) && <span>{[person.badge, person.meta].filter(Boolean).join(' · ')}</span>}
          </span><span className="crm-meta" data-detail-person-contact="">{person.when}</span><RayaIcon name="right" size="sm" />
        </DetailLink>
      </li>)}</ul> : <OrgTree org={account.Name} label={`People at ${account.Name}`} items={orgItems} legend="Green: on an open deal." />}
    </Part>
    <Part title="Meetings" icon="meet" n={meetings.length} empty="No meetings with this company yet.">
      {meetings.map(m => modern ? <DetailLink key={m.id} className="crm-row" path={meetingPath(m.id)} onOpen={event => onOpenMeeting(m.id, event.currentTarget)}>
        {tile('meet')}<span className="grow truncate">{m.title}</span><span className="crm-meta">{fmtDate(m.at.slice(0, 10))}</span><RayaIcon name="right" size="sm" />
      </DetailLink> : <div key={m.id} className="crm-row static"><Icon name="meet" /><span className="grow truncate">{m.title}</span><span className="crm-meta">{fmtDate(String(m.at).slice(0, 10))} {fmtClock(m.at)}</span></div>)}
    </Part>
    <Part title="Agent runs" icon="botSparkle" n={runs.length} empty="No agent runs mention this company yet.">
      {runs.map(r => <div key={r.id} className="crm-row static"><Icon name="botSparkle" /><span className="grow truncate">{r.output?.headline || 'Run'}</span><span className="crm-meta">{fmtDate(String(r.startedAt || r.createdAt || '').slice(0, 10))}</span></div>)}
    </Part>
    {(() => { const none = [['deals', deals.length], ['people', people.length], ['meetings', meetings.length], ['agent runs', runs.length]].filter(x => !x[1]).map(x => x[0])
      return none.length > 0 && (!modern || none.length === 4) && <p className="crm-none rp-empty-line">No {none.length > 1 ? none.slice(0, -1).join(', ') + ' or ' + none[none.length - 1] : none[0]} with this company yet.</p> })()}
  </div>
}
