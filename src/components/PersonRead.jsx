import Icon from '../icons'
import { useStore } from '../store'
import { isTrashed } from '@/crm'
import { personInsight } from '../reason'
import { displayName } from '../model'
import { rel } from '../time'
import { SectionLabel } from './ui'
import { ListCard, ListRow } from './List'
import { Reasoning } from './Reasoning'

/* A person or a lead, summarised (11 Nov 2026, after DreamTeam's lead page: Executive Summary, then "recommends" with points and
   Compose Email). 2 parts, both from reason.js personInsight:
     Summary          every fact Raya holds, 1 row each, with the record it came from: fit, role, company, contact so far, signals, deal.
     Raya recommends  the read, the points an email should cover, and 1 action. The reasoning opens under it.
   No score and no percent: fit is a word with its reason. A fact Raya does not hold is not shown, so a thin record reads thin. */
const ICON = { fit: 'verified', role: 'user', co: 'accounts', cro: 'people', touch: 'mail', said: 'mail', reach: 'send', deal: 'record', route: 'flow' }
export function PersonRead({ p, object, modern, readOnly }) {
  const { state, go, send } = useStore()
  const current = modern ? { ...state, opps: (state.opps || []).filter(deal => !isTrashed(deal.Id)) } : state
  const insight = personInsight(current, p)
  const r = object === 'lead' ? { ...insight, facts: insight.facts.map(fact => fact.src === 'Person record' ? { ...fact, src: 'Lead record' } : fact) } : insight
  const name = displayName(p), co = r.company?.Name || p.Company || ''
  const compose = () => go('/chat/' + send(`Draft an email to ${name}${co ? ` at ${co}` : ''}`))
  // Modern record pages (user, 8 Dec 2026): no separate Summary list. Its rows repeated the header (title, company, source); every fact
  // is still one click away under "How Raya got here" in the card below.
  return <>
    {!modern && <section className="record-page-sec" aria-labelledby="rp-sum">
      <SectionLabel id="rp-sum" icon="spark" title="Summary" count={r.facts.length} />
      <ListCard label="Summary">
        {r.facts.map(f => <ListRow key={f.id} lead={<Icon name={ICON[f.id] || 'signal'} className="muted" />} title={<span className="list-card-title text">{f.text}</span>} sub={<>{f.src}{f.at ? ` · ${rel(f.at)}` : ''}</>} />)}
      </ListCard>
    </section>}
    <section className="record-page-sec" aria-label="Raya recommends" data-detail-recommendation={modern ? '' : undefined}>
      <Reasoning bare r={r} title="Raya recommends" pointsLabel="Points to address" lead={modern ? <Icon name="spark" /> : undefined}
        action={!readOnly && r.next.kind === 'email' && <button className="btn sm" onClick={compose}><Icon name="mail" />Compose email</button>} />
    </section>
  </>
}
