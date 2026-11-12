/* Customers (Proposed, 19 Oct 2026): Renewals Manager's renewals and account health. health.js scores each customer from 5 parts and picks 1 play.
   Each row opens to the parts with the fact behind each, and the email Renewals Manager drafted for the play. "Send for approval" puts it in Review
   (origin 'health'). Nothing sends from this page. Sample usage unless a product-data app is connected, and the page says which. */
import SectionTabs from '../components/SectionTabs'
import { useState } from 'react'
import Icon from '../icons'
import { Meter } from '../components/ui'
import Face from '../components/Face'
import { PageHead } from '../components/PageHead'
import { useStore } from '../store'
import { TEAMMATE, withAlias } from '../teammates'
import { customerHealth, usageSource, RENEWAL_WINDOW } from '../health'
import { fmtDate } from '../time'
import '../styles/health.css'

const BAND_CLASS = { healthy: 'running', watch: 'paused', risk: 'risk' }
const renewText = c => c.renewIn == null ? 'No renewal date' : c.renewIn < 0 ? `Renewed ${fmtDate(c.renewalDate)}` : `Renews ${fmtDate(c.renewalDate)}, in ${c.renewIn} ${c.renewIn === 1 ? 'day' : 'days'}`

export default function Customers() {
  const { state, dispatch, newId, notify, go, track } = useStore()
  const rows = customerHealth(state), isha = withAlias(state, TEAMMATE.isha), src = usageSource(state)
  const [open, setOpen] = useState(rows.find(r => r.due)?.c.accountId || null)
  const draftFor = r => (state.drafts || []).find(d => d.origin === 'health' && d.whatId === r.c.accountId && ['pending', 'sent'].includes(d.status))
  const queue = r => {
    if (!r.email || draftFor(r)) return
    dispatch({ type: 'draftCreate', draft: { id: newId('drf'), origin: 'health', teammateId: 'isha', jobId: 'renewals', status: 'pending',
      whoId: r.email.whoId, whatId: r.c.accountId, toAddress: r.email.to, subject: r.email.subject, body: r.email.body } })
    track('health_play_queued', { account: r.c.accountId, play: r.play.key, band: r.band.id })
    notify(`Waits in Review for your approval. Nothing is sent yet.`)
  }
  const atRisk = rows.filter(r => r.band.id === 'risk').length, soon = rows.filter(r => r.c.renewIn != null && r.c.renewIn >= 0 && r.c.renewIn <= RENEWAL_WINDOW).length
  return (
    <>
      <PageHead title="Companies" hero />
      <SectionTabs at="customers" />
      <div className="page-body narrow stack16">
        <p className="small muted">{rows.length} customers · {atRisk} at risk · {soon} renew in the next {RENEWAL_WINDOW} days</p>
        <div className="card row gap12">
          <Face teammate={isha} size={32} state="resting" />
          <p className="grow min-width-0">{isha.name} scores every customer each morning and drafts 1 play per company that needs it. You approve before anything goes out.</p>
        </div>
        <div className="health-list">
          {rows.map(r => {
            const id = r.c.accountId, expanded = open === id, d = draftFor(r)
            return (
              <div key={id} className="card customer-health-card">
                <button type="button" className="health-row tr" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : id)}>
                  <span className="min-width-0">
                    <b className="row gap8 wrap">{r.c.name}<span className={'status ' + BAND_CLASS[r.band.id]}>{r.band.label}</span></b>
                    <small className="muted block">{renewText(r.c)}. {r.play.text}</small>
                  </span>
                  <span className="row gap8"><span className="health-score" aria-label={`Health ${r.score} of 100`}>{r.score}</span><Icon name={expanded ? 'chevUp' : 'chev'} /></span>
                </button>
                {expanded && <div className="stack16 customer-health-detail">
                  <div className="stack8">{r.parts.map(p => (
                    <div key={p.key} className="health-parts">
                      <span className="small">{p.label}</span>
                      <Meter value={p.got} max={p.of} size="large" tone="neutral" className="health-bar" />
                      <span className="health-count">{p.got}/{p.of}</span>
                      <small className="muted customer-health-fact">{p.fact}</small>
                    </div>
                  ))}</div>
                  {r.email ? <div className="card">
                    <div className="row gap8"><Icon name="mail" /><b className="grow">Drafted by {isha.name}</b>{d && <span className={'status ' + (d.status === 'sent' ? 'running' : 'paused')}>{d.status === 'sent' ? 'Sent' : 'In Review'}</span>}</div>
                    <p className="muted mt8">To: {r.email.name}{r.email.to ? `, ${r.email.to}` : ''}</p>
                    <p className="mt8"><span className="muted">Subject: </span><b>{r.email.subject}</b></p>
                    <div className="email draft-body mt8">{r.email.body}</div>
                    <div className="row gap8 mt12"><span className="grow" />
                      {d ? <button className="btn" onClick={() => go('/review')}>Open Review<Icon name="arrowR" /></button>
                        : <button className="btn primary" onClick={() => queue(r)}><Icon name="send" />Send for approval</button>}
                    </div>
                  </div>
                    : r.due ? <p className="muted small">No email drafted: {r.c.champion?.left ? `${r.c.champion.name} left, so there is no one to write to yet. Find the new champion first.` : 'there is no contact with an email on file.'}</p>
                    : <p className="muted small">Healthy and not renewing in the next {RENEWAL_WINDOW} days. Nothing to do.</p>}
                </div>}
              </div>
            )
          })}
        </div>
        <small className="faint">{src ? `Usage from ${src}. ` : 'Usage from sample records. Connect a product data app to score your own customers. '}The score weights are a first guess, not a benchmark.</small>
      </div>
    </>
  )
}
