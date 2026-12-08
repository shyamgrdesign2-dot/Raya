import Icon from '../icons'
import { useStore } from '../store'
import { Modal, money } from './ui'
import { Icon as RayaIcon } from './icons'
import { Alert, AlertDescription, AlertTitle } from './ui/alert'
import { Button } from './ui/button'
import { accountName } from '../model'
import { Sheet, SheetBody, SheetContent, SheetNavHeader } from './ui/sheet'
import { CardAction, CardShell } from './patterns/card-shell'
import { DEAL_SUGGESTIONS, SKIPPED_SENDERS } from '../data/inboxDeals'

/* Deals found in email (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.5). 1 quiet line on Opportunities, a dialog behind it.
   Whose move: the rep's, per suggestion: Create deal (the normal form, prefilled, so the CRM write gate still applies) or Not a deal.
   Automated senders are skipped before any suggestion is made; each shows the rule that caught it and can be counted as a person.
   State: state.dealSuggest[id] = 'created' | 'dismissed', state.senderPerson[address] = true. A suggestion leaves once the account has an
   open deal, whoever made it. */
const ago = d => d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`

function openSuggestions(state) {
  const decided = state.dealSuggest || {}, open = new Set((state.opps || []).filter(o => !o.IsClosed).map(o => o.AccountId))
  return DEAL_SUGGESTIONS.filter(s => !decided[s.id] && !open.has(s.accountId))
}

/* Collapsed notice (user, 8 Dec 2026): after the banner is closed, a small AI chip by Filter keeps the finds in view. */
export function FoundInEmailChip({ onOpen }) {
  const { state } = useStore()
  const list = openSuggestions(state)
  const dismissal = state.emailDiscoveryDismissal
  const dismissed = new Set(dismissal?.userId === state.user.Id && Array.isArray(dismissal.ids) ? dismissal.ids : [])
  if (!list.length || list.some(suggestion => !dismissed.has(suggestion.id))) return null
  return <Button type="button" variant="tonal" theme="ai" size="sm" data-found-chip="" onClick={onOpen}
    aria-label={`Raya found ${list.length} possible ${list.length === 1 ? 'deal' : 'deals'} in email. Review`}>
    <RayaIcon name="spark" size="sm" variant="bulk" />Raya found {list.length}
  </Button>
}

export default function FoundInEmail({ modern, open, onOpen, onClose, onDismiss, onCreate }) {
  const { state, dispatch, notify } = useStore()
  const list = openSuggestions(state)
  const dismissal = state.emailDiscoveryDismissal
  const dismissed = new Set(dismissal?.userId === state.user.Id && Array.isArray(dismissal.ids) ? dismissal.ids : [])
  const showNotice = list.length > 0 && (!modern || list.some(suggestion => !dismissed.has(suggestion.id)))
  const people = state.senderPerson || {}
  const skipped = SKIPPED_SENDERS.filter(x => !people[x.address])
  const counted = SKIPPED_SENDERS.filter(x => people[x.address])
  const mark = (id, v) => dispatch({ type: 'set', key: 'dealSuggest', value: { ...(state.dealSuggest || {}), [id]: v } })
  const person = (addr, v) => { const n = { ...people }; if (v) n[addr] = true; else delete n[addr]; dispatch({ type: 'set', key: 'senderPerson', value: n }) }
  const dismiss = () => {
    const ids = [...new Set([...dismissed, ...list.map(suggestion => suggestion.id)])]
    dispatch({ type: 'set', key: 'emailDiscoveryDismissal', value: { userId: state.user.Id, ids } })
    onDismiss?.()
  }
  if (!showNotice && !open) return null
  const n = list.length
  const skippedCount = skipped.reduce((total, sender) => total + sender.count, 0)
  const heading = `Raya found ${n} possible ${n === 1 ? 'deal' : 'deals'} in email`
  return (
    <>
      {showNotice && (modern ? <Alert variant="info" role="region" aria-label="Email discovery" data-email-discovery="" data-ai-notice=""
        className="found-in-email-line" icon={<RayaIcon name="mail" variant="bulk" size="md" />}>
        <div data-email-discovery-copy="">
          <AlertTitle role="status">{heading}</AlertTitle>
          {skippedCount > 0 && <AlertDescription>{skippedCount} automated {skippedCount === 1 ? 'email' : 'emails'} skipped.</AlertDescription>}
        </div>
        <div data-email-discovery-actions="">
          <Button type="button" variant="tonal" theme="ai" size="sm" onClick={onOpen}>Review</Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Dismiss email discovery notice" title="Dismiss email discovery notice" onClick={dismiss}>
            <RayaIcon name="x" size="sm" />
          </Button>
        </div>
      </Alert> : <div className="found-in-email-line row gap8 wrap">
        <Icon name="mail" />
        <span className="grow min-width-0">{heading}, after skipping {skippedCount} automated emails.</span>
        <button className="btn secondary sm" onClick={onOpen}>Review</button>
      </div>)}
      {open && modern && <FoundInEmailSheet list={list} skipped={skipped} counted={counted} skippedCount={skippedCount} onClose={onClose}
        onCreate={s => onCreate({ account: s.accountId, name: s.name, amount: s.amount || '', stage: s.stage, nextStep: s.nextStep, from: `From ${s.who}'s email, ${ago(s.days)}: “${s.quote}”`, onCreated: () => mark(s.id, 'created') })}
        onNotDeal={s => { mark(s.id, 'dismissed'); notify(`${accountName(s.accountId)} marked as not a deal`, { label: 'Undo', onClick: () => mark(s.id, null) }) }}
        onPerson={person} notify={notify} />}
      {open && !modern && <Modal title="Found in email" onClose={onClose} size="large">
        <div className="stack16">
          {list.length ? <ul className="found-in-email-list">{list.map(s => (
            <li key={s.id} className="found-in-email-card">
              <div className="row gap8 wrap"><b className="grow min-width-0">{accountName(s.accountId)}</b><span className="muted small">No open deal</span></div>
              <p className="qualification-src small"><Icon name="mail" /><span>“{s.quote}” <span className="muted">{s.who}, {s.title}, email, {ago(s.days)}</span></span></p>
              <p className="small muted">Suggested: {s.stage}{s.amount ? `, ${money(s.amount)} (stated in the email)` : ', amount not stated yet'}. Next step: {s.nextStep}.</p>
              <div className="row gap8 wrap">
                <button className="btn primary sm" onClick={() => onCreate({ account: s.accountId, name: s.name, amount: s.amount || '', stage: s.stage, nextStep: s.nextStep, from: `From ${s.who}'s email, ${ago(s.days)}: “${s.quote}”`, onCreated: () => mark(s.id, 'created') })}>Create deal</button>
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

/* Found in email as a side sheet (user, 8 Dec 2026: "a sidebar, because what if there are more deals", built like the AI cards).
   Each suggestion is an AI card: the company and who wrote, then what Raya found (the quote, as evidence), then what it suggests
   (deal name, stage, amount, next step), then 2 clear actions. Nothing is created until the rep confirms in the deal form. */
function FoundInEmailSheet({ list, skipped, counted, skippedCount, onClose, onCreate, onNotDeal, onPerson, notify }) {
  const n = list.length
  return <Sheet open onOpenChange={next => { if (!next) onClose() }}>
    <SheetContent side="right" showCloseButton={false} data-found-sheet="">
      <SheetNavHeader onBack={onClose} backLabel="Close" title="Deals found in email" icon="mail" />
      <SheetBody>
        <div data-found-summary="">
          <RayaIcon name="spark" size="sm" variant="bulk" />
          <p><b>{n ? `${n} possible ${n === 1 ? 'deal' : 'deals'}` : 'Nothing left to review'}</b>
            {n ? ' at accounts with no open deal. Raya read your synced email and ' : '. New suggestions show here as email comes in. Raya '}
            skipped {skippedCount} automated {skippedCount === 1 ? 'email' : 'emails'}. Nothing is created until you confirm.</p>
        </div>
        {n > 0 && <ul data-found-list="">{list.map(s => <li key={s.id}>
          <CardShell tone="ai" title={accountName(s.accountId)} titleElement="h3" icon="mail"
            facts={[{ key: 'who', text: `${s.who}, ${s.title}` }, { key: 'when', text: `Email, ${ago(s.days)}` }]}
            status={{ label: 'No open deal', tone: 'neutral' }}
            footerMeta="Opens the deal form, filled in"
            secondaryAction={<CardAction label="Not a deal" roleInFooter="reject" onClick={() => onNotDeal(s)} />}
            primaryAction={<CardAction label="Create deal" icon="plus" roleInFooter="primary" onClick={() => onCreate(s)} />}>
            <section data-found-part="">
              <h4>What we found</h4>
              <blockquote data-found-quote="">“{s.quote}”<cite>{s.who}, {ago(s.days)}</cite></blockquote>
            </section>
            <section data-found-part="">
              <h4><RayaIcon name="spark" size="xs" variant="bulk" />Raya suggests</h4>
              <dl data-found-facts="">
                <div><dt>Deal</dt><dd>{s.name}</dd></div>
                <div><dt>Stage</dt><dd>{s.stage}</dd></div>
                <div><dt>Amount</dt><dd>{s.amount ? <>{money(s.amount)} <small>stated in the email</small></> : <small>Not stated yet</small>}</dd></div>
                <div><dt>Next step</dt><dd>{s.nextStep}</dd></div>
              </dl>
            </section>
          </CardShell>
        </li>)}</ul>}
        {skipped.length > 0 && <details data-found-skipped="">
          <summary>Skipped {skipped.length} automated {skipped.length === 1 ? 'sender' : 'senders'}</summary>
          <p>These never count as a relationship or a deal signal. Count one as a person if Raya got it wrong.</p>
          <ul>{skipped.map(x => <li key={x.address}>
            <span><b>{x.label}</b><small>{x.address} · {x.why} · {x.count} emails</small></span>
            <Button type="button" variant="ghost" size="sm" onClick={() => { onPerson(x.address, true); notify(`${x.label} counts as a person`) }}>Count as person</Button>
          </li>)}</ul>
          {counted.length > 0 && <p>Counted as people: {counted.map((x, i) => <span key={x.address}>{i ? ', ' : ''}{x.label} <Button type="button" variant="link" size="sm" onClick={() => onPerson(x.address, false)}>Undo</Button></span>)}</p>}
        </details>}
      </SheetBody>
    </SheetContent>
  </Sheet>
}
