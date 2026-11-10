import { useStore } from '../store'
import Icon from '../icons'
import { PageHead } from '../components/PageHead'
import { openApprovals } from '../components/ReviewTable'
import { newId } from '../data/crmViews'
import { ACCOUNTS, APPS, CONTACTS, NEEDS, SIGNALS } from '../data'
import { accountById, emailVerified, personById, signalWhen } from '../model'
import { useState } from 'react'
import { Logo, Segmented, SectionLabel } from '../components/ui'
import '../styles/signals.css'

/* Signals (25 Oct 2026, roadmap 3 and 15; docs/clarify-ux-by-roadmap.md M6). Clarify's Signals page is a waitlist with 1 card per kind
   of signal. Raya's has the same cards, filled with the signals already on the accounts (data.js SIGNALS), newest first.
   Right-Time Revive (row 15): each signal drafts a short email to the best person at the account, grounded in the signal, and the draft
   waits in Approvals. Ask Raya opens the chat beside the page.
   Signal Feed (row 3): the sources are the Signals connectors (NEEDS.signals). PredictLeads is the recommended one
   (docs/signal-provider-comparison.md): job openings, including DevOps roles, and leadership hires per company, by webhook. Crunchbase
   adds funding, acquisitions and new leaders; G2 adds buyers researching the category. Connecting 1 turns the feed live: its signals join the cards, with the source and when it
   last checked. Demo: the connection and its signals are simulated, like every connector here; which provider to buy is still open. */
// Which source feeds each kind (LIVE below). An empty kind names it.
const KIND_SOURCE = { leaders: ['Crunchbase', 'PredictLeads'], hiring: ['PredictLeads'], funding: ['Crunchbase'], company: ['Crunchbase'], intent: ['G2'] }
const KINDS = [
  { id: 'leaders', title: 'New leaders', icon: 'personAdd', types: ['Leadership change'] },
  { id: 'hiring', title: 'Hiring and headcount', short: 'Hiring', icon: 'people', types: ['Hiring', 'Headcount'] },
  { id: 'funding', title: 'Funding', icon: 'wallet', types: ['Funding'] },
  { id: 'company', title: 'Company news', icon: 'news', types: ['Earnings', 'Acquisition'] },
  { id: 'intent', title: 'Buyer intent', icon: 'search', types: ['Intent'] },
]

// What each source adds once connected (Demo), at accounts already in the CRM. PredictLeads: hiring and leadership hires.
// Crunchbase: funding, acquisitions, new leaders. G2: intent.
const acct = name => ACCOUNTS.find(a => a.Name === name)?.Id
const hrsAgo = h => new Date(Date.now() - h * 3600e3).toISOString()
const LIVE = {
  PredictLeads: [
    { id: 'pl-1', type: 'Hiring', text: 'Posted 3 DevOps engineer roles this week.', nextStep: 'Ask who owns the platform rollout', at: 3, account: 'Helix Data' },
    { id: 'pl-2', type: 'Leadership change', text: 'Hired a new Head of Platform Engineering.', nextStep: 'Introduce Raya to the new leader in their first 30 days', at: 20, account: 'Brightline Health' },
  ],
  Crunchbase: [
    { id: 'cb-1', type: 'Leadership change', text: 'Named a new VP of Revenue Operations.', nextStep: 'Congratulate them and offer the RevOps onboarding plan', at: 6, account: 'Northstar Bio' },
    { id: 'cb-2', type: 'Acquisition', text: 'Acquired a 40-person logistics analytics startup.', nextStep: 'Ask how they will merge the 2 sales teams', at: 30, account: 'Vantage Freight' },
  ],
  G2: [
    { id: 'g2-1', type: 'Intent', text: 'Compared 3 CRM tools on G2 this week.', nextStep: 'Send the comparison one-pager', at: 10, account: 'Limon Industries' },
  ],
}
const liveOf = sources => sources.flatMap(src => LIVE[src].map(x => ({ ...x, id: x.id, whatId: acct(x.account), detectedAt: hrsAgo(x.at), source: src }))).filter(x => x.whatId)

// Who gets the revive email: the person the signal names, else the account's contact with a verified email and a good fit, else any.
function reviveTo(sig) {
  const named = sig.whoId && personById(sig.whoId)
  if (named?.Email) return named
  const at = CONTACTS.filter(c => c.AccountId === sig.whatId && c.Email)
  return at.find(c => emailVerified(c) && c.raya?.fit) || at.find(c => emailVerified(c)) || at[0] || null
}
const lowerFirst = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : ''

export function Signals() {
  const { state, go, send, dispatch, notify, openConnect } = useStore()
  const [kind, setKind] = useState('all')
  const sources = NEEDS.signals.apps, live = sources.filter(a => state.conn?.[a]?.status === 'connected')
  const checked = live.map(a => state.conn[a].lastSyncAt || state.conn[a].connectedAt).filter(Boolean).sort().at(-1)
  const ask = (co, sig) => dispatch({ type: 'set', key: 'sideChat', value: send(`What should I send ${co} about this: ${sig.text}`) })
  const drafted = id => (state.drafts || []).find(d => d.origin === 'revive' && d.signalId === id)
  const revive = (co, sig) => {
    const p = reviveTo(sig); if (!p) return notify(`No one at ${co} has an email on file yet.`)
    const first = p.FirstName || p.Name.split(' ')[0]
    dispatch({ type: 'draftCreate', draft: { id: newId('drf'), origin: 'revive', signalId: sig.id, whoId: p.Id, whatId: sig.whatId, toAddress: p.Email,
      subject: `${co}: ${lowerFirst(sig.text).replace(/\.$/, '')}`,
      body: `Hi ${first},\n\nI saw ${co} ${lowerFirst(sig.text).replace(/\.$/, '')}. Teams at that moment usually look again at how pipeline is tracked.\n\nWorth 20 minutes to compare notes?\n\nBen`,
      status: 'pending', source: { title: `Signal: ${sig.type}` } } })
    notify(`Revive email to ${p.Name} waits for your approval. Nothing was sent.`, { label: 'Review', onClick: openApprovals })
  }
  const newest = [...SIGNALS.map(x => ({ ...x, source: 'Sample data' })), ...liveOf(live)].sort((a, b) => String(b.detectedAt).localeCompare(String(a.detectedAt)))
  // An empty kind says what would fill it (checklist: give feedback, say what happens next), and names the source that feeds it.
  const emptyLine = k => { const srcs = KIND_SOURCE[k.id]; return srcs.some(a => live.includes(a)) ? 'Nothing new at your companies yet.' : `Connect ${srcs.join(' or ')} to see these.` }
  const groups = KINDS.map(k => ({ k, list: newest.filter(s => k.types.includes(s.type)) }))
  const shown = kind === 'all' ? groups.filter(g => g.list.length) : groups.filter(g => g.k.id === kind)
  const empty = kind === 'all' ? groups.filter(g => !g.list.length) : []
  const row = s => { const co = accountById(s.whatId)?.Name || 'Company', d = drafted(s.id), to = reviveTo(s); return (
    <li key={s.id} className="signals-row">
      <div className="signals-main">
        <span className="signals-line"><button className="link-button signals-co" onClick={() => go('/accounts/' + s.whatId)}>{co}</button><span className="signals-meta">{signalWhen(s)} · {s.source}</span></span>
        <p className="signals-text">{s.text}</p>
        {s.nextStep && <p className="signals-next"><Icon name="right" />{s.nextStep}</p>}
      </div>
      <div className="signals-actions">
        {d ? <span className={'chip events-state ' + d.status}>{d.status === 'pending' ? 'Email waiting' : d.status === 'sent' ? 'Email sent' : 'Email rejected'}</span>
          : <button className="btn sm" disabled={!to} title={to ? `Draft an email to ${to.Name}` : 'No one at this company has an email on file'} onClick={() => revive(co, s)}><Icon name="mail" />Draft email</button>}
        <button className="btn sm ghost" aria-label={`Ask about ${co}: ${s.text}`} title="Ask Raya about this" onClick={() => ask(co, s)}><Icon name="chat" />Ask</button>
      </div>
    </li>) }
  return (
    <>
      <PageHead hero title="Signals" desc={live.length ? `Live from ${live.join(' and ')}${checked ? `, last checked ${signalWhen({ detectedAt: checked })}` : ''}. Sample data stays marked.` : 'Job changes, hiring and funding at your companies. Sample data until a source is connected.'} />
      {/* 9 Nov 2026 redesign, after the Meetings tab: 1 filter bar (Segmented), groups under SectionLabel, 1 bordered list per group,
          and the sources as rows in the same list. Was: 2 columns of tinted cards with uneven heights and a squeezed sources grid. */}
      <div className="signals-bar">
        <Segmented label="Which signals" value={kind} onChange={setKind}
          opts={[{ id: 'all', label: 'All', count: newest.length }, ...groups.map(g => ({ id: g.k.id, label: g.k.short || g.k.title, count: g.list.length || null }))]} />
      </div>
      <div className="signals-scroll">
        {shown.map(({ k, list }) => (
          <section key={k.id} className="signals-group" aria-label={k.title}>
            <SectionLabel icon={k.icon} title={k.title} count={list.length || null} />
            {list.length ? <ul className="signals-list">{list.map(row)}</ul> : <p className="signals-empty">{emptyLine(k)}</p>}
          </section>))}
        {empty.length > 0 && <p className="signals-empty signals-empty-all">{empty.map(g => <span key={g.k.id}><b>{g.k.title}:</b> {emptyLine(g.k)}</span>)}</p>}
        <section className="signals-group" aria-label="Signal sources">
          <SectionLabel icon="signal" title="Sources" count={`${live.length} of ${sources.length} connected`} />
          <ul className="signals-list">
            {sources.map(a => { const app = APPS.find(x => x.name === a), on = live.includes(a); return (
              <li key={a} className="signals-row signals-source">
                <Logo name={a} size={24} />
                <div className="signals-main"><span className="signals-line"><b>{a}</b>{a === 'PredictLeads' && !on && <span className="chip events-state sent">Recommended</span>}</span><p className="signals-meta">{app?.line}</p></div>
                <div className="signals-actions">{on ? <span className="chip events-state sent">Connected</span> : <button className="btn sm" onClick={() => openConnect({ need: 'signals', app: a, reason: app?.desc })}>Connect</button>}</div>
              </li>) })}
          </ul>
        </section>
      </div>
    </>
  )
}
