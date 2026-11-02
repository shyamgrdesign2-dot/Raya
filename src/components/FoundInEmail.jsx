import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal, money } from './ui'
import { accountName } from '../model'
import { DEAL_SUGGESTIONS, SKIPPED_SENDERS } from '../data/inboxDeals'

/* Deals found in email (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.5). 1 quiet line on Opportunities, a dialog behind it.
   Whose move: the rep's, per suggestion: Create deal (the normal form, prefilled, so the CRM write gate still applies) or Not a deal.
   Automated senders are skipped before any suggestion is made; each shows the rule that caught it and can be counted as a person.
   State: state.dealSuggest[id] = 'created' | 'dismissed', state.senderPerson[address] = true. A suggestion leaves once the account has an
   open deal, whoever made it. */
const ago = d => d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`

export function openSuggestions(state) {
  const decided = state.dealSuggest || {}, open = new Set((state.opps || []).filter(o => !o.IsClosed).map(o => o.AccountId))
  return DEAL_SUGGESTIONS.filter(s => !decided[s.id] && !open.has(s.accountId))
}

export default function FoundInEmail({ onCreate }) {
  const { state, dispatch, notify } = useStore()
  const [open, setOpen] = useState(false)
  const list = openSuggestions(state)
  const people = state.senderPerson || {}
  const skipped = SKIPPED_SENDERS.filter(x => !people[x.address])
  const counted = SKIPPED_SENDERS.filter(x => people[x.address])
  const mark = (id, v) => dispatch({ type: 'set', key: 'dealSuggest', value: { ...(state.dealSuggest || {}), [id]: v } })
  const person = (addr, v) => { const n = { ...people }; if (v) n[addr] = true; else delete n[addr]; dispatch({ type: 'set', key: 'senderPerson', value: n }) }
  if (!list.length && !open) return null
  const n = list.length
  return (
    <>
      <div className="found-in-email-line row gap8 wrap">
        <Icon name="mail" />
        <span className="grow min-width-0">Raya found {n} possible {n === 1 ? 'deal' : 'deals'} in email, after skipping {skipped.reduce((t, x) => t + x.count, 0)} automated emails.</span>
        <button className="btn secondary sm" onClick={() => setOpen(true)}>Review</button>
      </div>
      {open && <Modal title="Found in email" onClose={() => setOpen(false)} size="large">
        <div className="stack16">
          {list.length ? <ul className="found-in-email-list">{list.map(s => (
            <li key={s.id} className="found-in-email-card">
              <div className="row gap8 wrap"><b className="grow min-width-0">{accountName(s.accountId)}</b><span className="muted small">No open deal</span></div>
              <p className="qualification-src small"><Icon name="mail" /><span>“{s.quote}” <span className="muted">{s.who}, {s.title}, email, {ago(s.days)}</span></span></p>
              <p className="small muted">Suggested: {s.stage}{s.amount ? `, ${money(s.amount)} (stated in the email)` : ', amount not stated yet'}. Next step: {s.nextStep}.</p>
              <div className="row gap8 wrap">
                <button className="btn primary sm" onClick={() => { setOpen(false); onCreate({ account: s.accountId, name: s.name, amount: s.amount || '', stage: s.stage, nextStep: s.nextStep, from: `From ${s.who}'s email, ${ago(s.days)}: “${s.quote}”`, onCreated: () => mark(s.id, 'created') }) }}>Create deal</button>
                <button className="btn sm" onClick={() => { mark(s.id, 'dismissed'); notify('Marked as not a deal', { label: 'Undo', onClick: () => mark(s.id, null) }) }}>Not a deal</button>
              </div>
            </li>
          ))}</ul> : <p className="muted">Nothing left to review. New suggestions show here as email comes in.</p>}
          <details className="found-in-email-skip">
            <summary>Skipped {skipped.length} automated {skipped.length === 1 ? 'sender' : 'senders'}</summary>
            <p className="small muted mt8">These never count as a relationship or a deal signal.</p>
            <ul className="found-in-email-slist">{skipped.map(x => (
              <li key={x.address} className="row gap8 wrap">
                <span className="grow min-width-0"><b className="small">{x.label}</b> <span className="muted small">{x.address}</span><small className="block muted">{x.why}. {x.count} emails, e.g. “{x.sample}”</small></span>
                <button className="link-button small" onClick={() => { person(x.address, true); notify(`${x.label} counts as a person`) }}>Count as person</button>
              </li>
            ))}</ul>
            {counted.length > 0 && <p className="small mt8">Counted as people: {counted.map((x, i) => <span key={x.address}>{i ? ', ' : ''}{x.label} <button className="link-button small" onClick={() => person(x.address, false)}>Undo</button></span>)}</p>}
          </details>
        </div>
      </Modal>}
    </>
  )
}
