/* Turn on, guarded (19 Oct 2026). Agentic since the same day (docs/adr-agentic-journeys.md): the confirm no longer lists steps and
   days. It says who is in, what the teammate decides on its own, what waits for you, the fixed limits, and how to stop.
   - The button says why it cannot run, in words, under the button (never only a tooltip): startBlocker.
   - Used by the chat brief (JourneySequence.jsx), Add accounts and Resume (pages/Journeys.jsx). Every send stays simulated. */
import { useState } from 'react'
import Icon from '../icons'
import { Modal } from './ui'
import { namesList } from '../outbound'
import { accountName } from '../model'
import { LIMITS, RUNS_PER_ACCOUNT } from '../journey'
import { useStore } from '../store'
import { creditsOf, fmtCredits } from '../billing'
import { RUN_COST } from '../data'
import '../styles/qualify.css'

const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`

// Why Start cannot run yet, as 1 sentence, or null when it can.
export function startBlocker({ accounts = 0, ready = null, rhythm }) {
  if (!accounts) return 'Pick at least 1 company.'
  if (rhythm && ready === 0) return 'Nobody here is ready: no free contact with a verified email. Create it and add people first.'
  return null
}

/* mate: the teammate who runs it ({ name }). autoOn: whether emails after the first may send without you. outreach: the journey writes
   to people (false for Renewal, which starts with a health check). people: [{ name, accountId }]. resume: open runs continue. */
export function TurnOnConfirm({ name, mate, autoOn, outreach = true, people = [], accountIds = [], resume, verb = 'Start', onCancel, onConfirm }) {
  const { state } = useStore()
  const shown = people.slice(0, 5), more = people.length - shown.length, who = mate?.name || 'Raya'
  // Cost before it runs (21 Oct 2026, docs/agentic-crm-vnext.md 3.6): a ceiling, not an estimate. The run cap makes it exact.
  const ceiling = accountIds.length * RUNS_PER_ACCOUNT * RUN_COST, have = creditsOf(state)
  /* Dry run (21 Oct 2026, docs/agentic-crm-vnext.md 3.8, after Reevo's and Coffee's dry run before going live): each account's first move,
     worked out from the same inputs the journey starts with, before anything runs. Nothing is sent, written or charged. */
  const [dry, setDry] = useState(false)
  const firstMoves = accountIds.map(id => {
    const at = people.filter(p => p.accountId === id)
    if (!outreach) return { id, ok: true, text: `${who} reads usage and escalations first. The value recap waits in Review.` }
    if (!at.length) return { id, ok: false, text: 'No free, verified contact. It waits with a task for you to add one.' }
    return { id, ok: true, text: `${who} writes to ${namesList(at.map(p => p.name))}. The first email waits in Review.` }
  })
  const starts = firstMoves.filter(m => m.ok).length
  const count = people.length ? `${plural(people.length, 'person')} at ${`${accountIds.length} ${accountIds.length === 1 ? 'company' : 'companies'}`}` : `${accountIds.length} ${accountIds.length === 1 ? 'company' : 'companies'}`
  return (
    <Modal title={`${verb} "${name}"?`} onClose={onCancel} size="medium"
      foot={<><span className="grow" /><button className="btn" onClick={onCancel}>Cancel</button>{!resume && <button className="btn" aria-pressed={dry} onClick={() => setDry(x => !x)}><Icon name="play" />{dry ? 'Hide dry run' : 'Dry run'}</button>}<button className="btn primary" onClick={onConfirm}><Icon name="play" />{verb} for {count}</button></>}>
      <div className="to-sum stack16">
        <section aria-label="Who">
          <h4 className="turn-on-heading">Who</h4>
          {resume ? <p className="small">{count} pick up where they stopped. Automatic sending goes back to how it was.</p>
            : people.length ? <p className="small">{namesList(shown.map(p => `${p.name} (${accountName(p.accountId)})`))}{more > 0 ? ` and ${more} more` : ''}.</p>
            : <p className="small">{namesList(accountIds.slice(0, 5).map(accountName))}{accountIds.length > 5 ? ` and ${accountIds.length - 5} more` : ''}.{outreach ? ' Nobody there has a free, verified contact yet, so each one waits with a task for you to add one.' : ''}</p>}
        </section>
        {dry && <section aria-label="Dry run" className="turn-on-dry">
          <h4 className="turn-on-heading">Dry run: first moves</h4>
          <p className="small muted">Nothing is sent, written or charged. {starts} of {accountIds.length} would start now, using {fmtCredits(starts * RUN_COST)} {starts * RUN_COST === 1 ? 'credit' : 'credits'}.{starts < accountIds.length ? ` ${accountIds.length - starts} would wait for you.` : ''}</p>
          <ul className="turn-on-dry-list">{firstMoves.map(m => <li key={m.id} className="row top gap8"><Icon name={m.ok ? 'checkCircle' : 'info'} className={m.ok ? 'ok' : 'turn-on-dry-wait'} /><span className="grow min-width-0"><b className="small">{accountName(m.id)}</b><small className="block">{m.text}</small></span></li>)}</ul>
        </section>}
        <section aria-label="What the agent decides">
          <h4 className="turn-on-heading">What {who} decides</h4>
          <p className="small">{outreach
            ? `${who} plans each person's next move from their replies, meetings and signals, and tells you why. A reply or "not now" changes the plan.`
            : `${who} reads usage and escalations for each company first, then plans the next move and tells you why.`}</p>
        </section>
        <section aria-label="What waits for you">
          <h4 className="turn-on-heading">What waits for you</h4>
          <p className="small">{outreach
            ? (autoOn ? `The first email to each person waits in Review. After that, ${who} may send follow-ups on their own. You can turn that off in the journey.` : 'Every email waits in Review. Nothing sends until you approve it.')
            : 'The value recap waits in Review. Pricing and the quote are always a person.'}</p>
        </section>
        <section aria-label="What it costs">
          <h4 className="turn-on-heading">What it costs</h4>
          <p className="small">At most {fmtCredits(ceiling)} credits: {RUN_COST} per agent run, up to {RUNS_PER_ACCOUNT} runs per company before {who} asks you. You have {fmtCredits(have)}.{have < ceiling ? ' That is less than the most it could use, so it may stop early. Top up in Credits and billing.' : ''}</p>
        </section>
        <section aria-label="Limits">
          <h4 className="turn-on-heading">Limits {who} cannot change</h4>
          <ul className="turn-on-limits small">{LIMITS.map(l => <li key={l}>{l}</li>)}</ul>
        </section>
        <section aria-label="How to stop">
          <h4 className="turn-on-heading">How to stop it</h4>
          <p className="small"><Icon name="pause" className="turn-on-icon" />Press Pause on the journey page at any time. Runs stop and automatic sending switches off. Drafts already in Review wait for you.</p>
        </section>
      </div>
    </Modal>
  )
}

// The reason line under a disabled Start button. Visible text, read by screen readers with the button (aria-describedby).
export const BlockedNote = ({ id, text }) => text ? <p id={id} className="small turn-on-blocked row gap6"><Icon name="info" />{text}</p> : null
