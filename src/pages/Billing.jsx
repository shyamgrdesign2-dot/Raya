import { SettingsRow, SettingsSection, modernSettings } from '@/features/settings-wave/settings-controls'
import { useEffect, useId, useState } from 'react'
import Icon from '../icons'
import { CREDIT_PACKS, EXTRA_USER, PLANS, PRICE_TBD, RUN_COST, TOPUP_THRESHOLDS, planById, planCredits, priceNote, priceText, USAGE, packPriceText } from '../data'
import { useStore } from '../store'
import { Empty, Modal, Toggle, Select, Meter, Segmented } from '../components/ui'
import Face from '../components/Face'
import { backOf, billingOf, creditsOf, fmtCredits, planOf, usageOf } from '../billing'
import { dayMonth, fmtClock } from '../time'

/* Billing and usage (Proposed, structure after Indus's Settings > Plans, Billing and Usage). Plans, billing and usage pages live in
   Settings (Settings.jsx lays them out). Prices follow Lightfield's tiers (data.js PLANS, 23 Oct 2026); allowances and top-up packs are Demo placeholders; yearly totals are <TBD: pricing>.
   No payment is taken and no payment field exists anywhere: upgrades and top-ups are simulated. */

// '$0.01' for the per-run rate (data.js USAGE).
const usd = n => '$' + n.toFixed(Number.isInteger(n) ? 0 : 2)

const seen = { k: '', at: 0 }
// Back to where the user came from, quiet, when ?from= names a known place. Logs plans_viewed once per page.
function useFrom(page, query) {
  const { track } = useStore()
  // Dev StrictMode runs effects twice: the same view within 1s logs once.
  useEffect(() => { const k = page + '|' + (query.from || ''); if (seen.k === k && Date.now() - seen.at < 1000) return; seen.k = k; seen.at = Date.now(); track('plans_viewed', { from: query.from || 'direct', page }) }, [page])
  return backOf(query)
}

/* ---------- Plans and pricing ---------- */
// Info icon with a short description. Shown on hover and on keyboard focus, and toggled by a tap (phones have no hover); the text is read
// by screen readers too.
function InfoHint({ label, text }) {
  const id = useId(), [open, setOpen] = useState(false)
  return <span className={"info-hint" + (open ? " open" : "")}><button type="button" className="info-hint-btn" aria-label={`About ${label}`} aria-describedby={id} aria-expanded={open} onClick={() => setOpen(o => !o)} onBlur={() => setOpen(false)}><Icon name="info" /></button><span role="tooltip" id={id} className="info-hint-text">{text}</span></span>
}
// What each charge row means, from the plan data (data.js PLANS, EXTRA_USER, USAGE, CREDIT_PACKS).
const ROW_INFO = {
  'Price': 'Our list price for this plan, in US dollars, per workspace.',
  'Charged per': 'One charge for the workspace. Starter is billed monthly. Pro and Growth are billed annually.',
  'Users': 'Users included in the plan price. Viewers are unlimited on Pro and Growth. Starter allows up to 3 users.',
  'Credits a month': 'Credits added each month. Each job run uses 1 credit. When they run out, runs stop until you add credits.',
  'Top-ups': 'Add credits any time: 100 credits cost $1. Runs never continue past zero credits without a top-up.',
}
// Card features whose meaning the app supports. Features the app does not have yet (Dashboards, SSO, Enrichment and others) have no
// text here, so no icon: their description needs a decision first.
const FEATURE_INFO = {
  'Up to 3 users': 'Team members who can use Raya. Starter allows up to 3.',
  '5 users, unlimited viewers': 'Five people can run and approve work. Viewers do not count toward the limit.',
  '10 users, unlimited viewers': 'Ten people can run and approve work. Viewers do not count toward the limit.',
  '50,000 records': 'Companies, people and deals stored in Raya, up to 50,000.',
  '250,000 records': 'Companies, people and deals stored in Raya, up to 250,000.',
  '750,000 records': 'Companies, people and deals stored in Raya, up to 750,000.',
  'A dedicated account manager': 'A named person on the Raya team for your account.',
  'Updates from email and meetings': 'Raya reads your email and meeting notes and suggests CRM updates. You approve each one.',
  'Gmail and Calendar sync': 'Connect Gmail and Google Calendar to Raya.',
  'Raya on Slack or Telegram': 'Ask Raya and get alerts in Slack or Telegram.',
}
export function Plans({ query }) {
  const { state, go } = useStore()
  const back = useFrom('plans', query)
  const cur = planOf(state)
  const [sheet, setSheet] = useState(query.plan === 'pro' && cur.id === 'starter' ? 'pro' : null)
  const [talk, setTalk] = useState(false)
  const [done, setDone] = useState(null)
  const usage = '/settings/usage?from=plans&back=' + encodeURIComponent('/settings/plans')
  return (
    <div className="stack16">
      {/* No 2nd heading or chips (8 Nov 2026): the tab says Plan, the card says Current, the sidebar shows credits. */}
      {done && (
        <section className="card ok-card" role="status">
          <div className="row gap8"><Icon name="checkCircle" className="ok" /><b className="grow">You're on {planById(done.plan).name}. {fmtCredits(done.credits)} credits added.</b></div>
          <p className="muted mt8">Nothing was charged.</p>
          <div className="row gap8 wrap mt12">
            {back && <button className="btn primary" onClick={() => go(back.to)}>Back to {back.label}</button>}
            <button className={'btn' + (back ? '' : ' primary')} onClick={() => go(usage)}>See usage</button>
          </div>
        </section>
      )}
      <div className="plan-grid">
        {PLANS.map(p => {
          const isCur = p.id === cur.id, lower = PLANS.indexOf(p) < PLANS.indexOf(cur)
          return (
            <section key={p.id} className={'card plan-tile' + (p.popular ? ' popular' : '') + (isCur ? ' current' : '')}>
              <div className="row gap8 plan-head"><b className="plan-name grow">{p.name}</b>{p.popular && <span className="status active">Most popular</span>}{isCur && <span className="status running">Current</span>}</div>
              <p className="muted plan-who">{p.who}</p>
              <div className="plan-pricebox">
                <p className="plan-price">{priceText(p)}</p>
                <p className="muted small">{priceNote(p)}</p>
                {p.price && <p className="muted small">Top-ups: {usd(100 * USAGE.perRun)} per 100 credits.</p>}
              </div>
              <div className="plan-cta">{isCur || lower ? <button className="btn" disabled>{isCur ? 'Current plan' : 'Included'}</button>
                : p.id === 'enterprise' ? <button className="btn" onClick={() => setTalk(true)}>Talk to us</button>
                : <button className={'btn' + (p.popular ? ' primary' : '')} onClick={() => setSheet(p.id)}>Upgrade to {p.name}</button>}</div>{/* 1 primary: the popular plan (8 Nov 2026). */}
              <ul className="checks plan-list">{p.benefits.map(x => <li key={x}><Icon name="check" /><span className="grow">{x}</span>{!modernSettings && FEATURE_INFO[x] && <InfoHint label={x} text={FEATURE_INFO[x]} />}</li>)}</ul>
            </section>
          )
        })}
      </div>
      <section className="card plan-compare" aria-labelledby="plan-compare-h">
        <h2 id="plan-compare-h" className="plan-compare-h">Compare plans</h2>
        <div className="plan-compare-scroll">
          <table className="plan-compare-table">
            <thead><tr><th scope="col">&nbsp;</th>{PLANS.map(p => <th scope="col" key={p.id}>{p.name}</th>)}</tr></thead>
            <tbody>
              <tr><th scope="row"><span className="row gap4">Price<InfoHint label="Price" text={ROW_INFO['Price']} /></span></th>{PLANS.map(p => <td key={p.id}>{p.price ? priceText(p) : 'Custom pricing'}</td>)}</tr>
              <tr><th scope="row"><span className="row gap4">Charged per<InfoHint label="Charged per" text={ROW_INFO['Charged per']} /></span></th>{PLANS.map(p => <td key={p.id}>{p.price ? `${p.price.per === 'user' ? 'Seat' : 'Workspace'}, billed ${p.price.billed}` : 'Agreed with us'}</td>)}</tr>
              <tr><th scope="row"><span className="row gap4">Users<InfoHint label="Users" text={ROW_INFO['Users']} /></span></th>{PLANS.map(p => <td key={p.id}>{p.maxUsers ? `Up to ${p.maxUsers}` : p.users ? `${p.users}, unlimited viewers` : 'Custom'}</td>)}</tr>
              <tr><th scope="row"><span className="row gap4">Credits a month<InfoHint label="Credits a month" text={ROW_INFO['Credits a month']} /></span></th>{PLANS.map(p => <td key={p.id}>{p.allowance ? fmtCredits(p.allowance) : 'Custom'}</td>)}</tr>
              <tr><th scope="row"><span className="row gap4">Top-ups<InfoHint label="Top-ups" text={ROW_INFO['Top-ups']} /></span></th>{PLANS.map(p => <td key={p.id}>{p.price ? `${usd(100 * USAGE.perRun)} per 100 credits` : 'Agreed with us'}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <p className="muted small plan-compare-note">Every plan is charged per workspace. Starter includes up to 3 users. Prices are as listed in the app.</p>
      </section>
      <section className="card">
        <div className="faq">
          <details><summary>What is a credit?</summary><p className="muted">Each job run uses {RUN_COST} credit. Your plan adds credits monthly. Add more any time.</p></details>
          <details><summary>What happens when I run out?</summary><p className="muted">New runs stop until you add credits. Nothing is lost.</p></details>
          <details><summary>Can I cancel?</summary><p className="muted">Yes, from Support. You keep your credits.</p></details>
        </div>
      </section>
      {sheet && <Checkout plan={sheet} from={query.from} onClose={() => setSheet(null)} onDone={r => { setSheet(null); setDone(r) }} />}
      {talk && <TalkToUs from={query.from} onClose={() => setTalk(false)} />}
    </div>
  )
}

/* Checkout (simulated): plan, billing period, seats, what you get now, Confirm. No card fields, ever. */
function Checkout({ plan, from, onClose, onDone }) {
  const { dispatch, notify } = useStore()
  const p = planById(plan)
  const [period, setPeriod] = useState('monthly'), [seats, setSeats] = useState(1)
  const credits = planCredits(p, seats), flat = p.price?.per !== 'user'
  const confirm = () => {
    dispatch({ type: 'planUpgrade', plan, seats, period, from: from || 'direct' })
    notify(`You're on ${p.name}. ${fmtCredits(credits)} credits added.`)
    onDone({ plan, credits })
  }
  return (
    <Modal title={`Upgrade to ${p.name}`} onClose={onClose} size="small"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={confirm}>Confirm upgrade</button></span></>}>
      <p className="pref-warn row gap8"><Icon name="info" /><span className="grow">Demo. No payments taken.</span></p>
      <div className="tr row gap12 mt12"><span className="grow min-width-0"><b>{p.name}</b><small className="muted">{p.who}</small></span><span className="muted">{priceText(p)}</span></div>
      <div className="mt16"><h4 className="sub">Billing period</h4>
        <Segmented label="Billing period" value={period} onChange={setPeriod} opts={[{ id: 'monthly', label: 'Monthly' }, { id: 'yearly', label: 'Yearly' }]} />
        <small className="muted mt8 block">{period === 'monthly' ? `${priceText(p)}, billed ${p.price?.billed || 'monthly'}.` : `Yearly price: ${PRICE_TBD}.`}</small></div>
      <div className="mt16"><h4 className="sub">Seats</h4>
        {flat ? <p className="muted">{p.users} users and unlimited viewers, 1 shared allowance. Extra users ${EXTRA_USER.amount} a {EXTRA_USER.period}.</p> : <div className="stepper-count row gap8">
          <button className="icon-button" aria-label="Fewer seats" disabled={seats <= 1} onClick={() => setSeats(n => Math.max(1, n - 1))}><Icon name="minus" /></button>
          <b aria-live="polite">{seats} {seats === 1 ? 'seat' : 'seats'}</b>
          <button className="icon-button" aria-label="More seats" disabled={seats >= (p.maxUsers || 50)} onClick={() => setSeats(n => Math.min(p.maxUsers || 50, n + 1))}><Icon name="plus" /></button>
        </div>}</div>
      <div className="mt16"><h4 className="sub">What you get now</h4>
        <ul className="checks plan-list"><li><Icon name="check" />{fmtCredits(credits)} credits added today</li>{p.benefits.slice(0, 3).map(x => <li key={x}><Icon name="check" />{x}</li>)}</ul></div>
    </Modal>
  )
}

/* Enterprise: Talk to us. Records a request (Demo). Nothing is sent anywhere. */
function TalkToUs({ from, onClose }) {
  const { dispatch, notify } = useStore()
  const ok = () => { dispatch({ type: 'teamRequest', from }); notify("Request saved. We'll reach out on Slack or Telegram."); onClose() }
  return (
    <Modal title="Talk to us about Enterprise" onClose={onClose} size="small"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={ok}>Ask us to reach out</button></span></>}>
      <p>We reach out on Slack or Telegram.</p>
    </Modal>
  )
}

/* ---------- Billing ---------- */
const KIND = { upgrade: 'Plan upgrade', topup: 'Credits added', auto_topup: 'Auto top-up' }
export function Billing({ query, openAdd, onAddClose }) {
  const { state, go, dispatch, notify } = useStore()
  useFrom('billing', query)
  const b = billingOf(state), p = planOf(state)
  const [adding, setAdding] = useState(query.add === '1')
  useEffect(() => { if (modernSettings && query.add === '1') setAdding(true) }, [query.add])
  const closeAdding = () => { setAdding(false); onAddClose?.() }
  const auto = b.autoTopUp
  const setAuto = patch => { dispatch({ type: 'autoTopUpSet', patch }); notify(patch.on === false ? 'Auto top-up off' : 'Auto top-up saved') }
  const here = encodeURIComponent('/settings/billing')
  if (modernSettings) return <>
    {query.from === 'out_of_credits' && b.credits < RUN_COST && <p className="pref-warn row gap8 wrap"><Icon name="info" /><span>Out of credits. Add credits to resume.</span></p>}
    <dl data-settings-stats="">
      <div><dt>Credits left</dt><dd>{fmtCredits(b.credits)}</dd></div>
      <div><dt>Used this month</dt><dd>{fmtCredits(usageOf(state).total)}</dd></div>
      <div><dt>Current plan</dt><dd>{p.name}</dd></div>
    </dl>
    <SettingsSection id="set-billing-preferences" title="Billing preferences">
      <SettingsRow label="Your plan" hint={b.subscription ? `${b.subscription.seats} ${b.subscription.seats === 1 ? 'seat' : 'seats'}, billed ${b.subscription.period}.` : p.who} inline>
        <button className="btn" onClick={() => go(`/settings/plans?from=billing&back=${here}`)}>Change plan</button>
      </SettingsRow>
      <SettingsRow label="Auto top-up" hint="Add credits when your balance falls below a limit." inline>
        <Toggle on={auto.on} label="Auto top-up" onChange={() => setAuto({ on: !auto.on })} />
      </SettingsRow>
      {auto.on && <>
        <SettingsRow label="When credits fall below" htmlFor="settings-top-up-threshold" inline>
          <Select id="settings-top-up-threshold" className="input select" aria-label="Credit balance limit" value={auto.threshold} onChange={e => setAuto({ threshold: Number(e.target.value) })}>{TOPUP_THRESHOLDS.map(t => <option key={t} value={t}>{fmtCredits(t)}</option>)}</Select>
        </SettingsRow>
        <SettingsRow label="Credits to add" htmlFor="settings-top-up-amount" inline>
          <Select id="settings-top-up-amount" className="input select" aria-label="Credits to add" value={auto.amount} onChange={e => setAuto({ amount: Number(e.target.value) })}>{CREDIT_PACKS.map(t => <option key={t} value={t}>{fmtCredits(t)} credits, {packPriceText(t)}</option>)}</Select>
        </SettingsRow>
      </>}
    </SettingsSection>
    {(openAdd || adding) && <TopUp from={query.from} onClose={closeAdding} />}
  </>
  return (
    <div className="stack16">
      {query.from === 'out_of_credits' && b.credits < RUN_COST && <p className="pref-warn row gap8 wrap"><Icon name="info" /><span className="grow">Out of credits. Add credits to resume.</span></p>}
      <div className="bill-grid">
        <section className="card stack0 gap8 bill-card">
          <small className="muted">Current plan</small><b className="plan-name">{p.name}</b>
          <p className="muted small grow">{b.subscription ? `${b.subscription.seats} ${b.subscription.seats === 1 ? 'seat' : 'seats'}, billed ${b.subscription.period}. ${b.subscription.period === 'monthly' && p.price ? priceText(p) : PRICE_TBD}.` : p.who}</p>
          <button className="btn" onClick={() => go(`/settings/plans?from=billing&back=${here}`)}>Change plan</button>
        </section>
        <section className="card stack0 gap8 bill-card">
          <small className="muted">Credits left</small><b className="credit-big">{fmtCredits(b.credits)}</b>
          <span className="grow" title={`Each run uses ${RUN_COST} credit`} />
          <button className="btn primary" onClick={() => setAdding(true)}><Icon name="plus" />Add credits</button>
        </section>
      </div>
      <section className="card">
        <div className="row gap12"><span className="grow min-width-0" title="Adds credits when you run low"><b>Auto top-up</b></span><Toggle on={auto.on} label="Auto top-up" onChange={() => setAuto({ on: !auto.on })} /></div>
        {auto.on && <div className="row gap12 wrap mt12">
          <label className="pref-field"><span className="small muted">When credits fall below</span><Select className="input select" value={auto.threshold} onChange={e => setAuto({ threshold: Number(e.target.value) })}>{TOPUP_THRESHOLDS.map(t => <option key={t} value={t}>{fmtCredits(t)}</option>)}</Select></label>
          <label className="pref-field"><span className="small muted">Add</span><Select className="input select" value={auto.amount} onChange={e => setAuto({ amount: Number(e.target.value) })}>{CREDIT_PACKS.map(t => <option key={t} value={t}>{fmtCredits(t)} credits, {packPriceText(t)}</option>)}</Select></label>
        </div>}
      </section>
      {adding && <TopUp from={query.from} onClose={() => setAdding(false)} />}
    </div>
  )
}

function TopUp({ from, onClose }) {
  const { dispatch, notify } = useStore()
  const [n, setN] = useState(CREDIT_PACKS[1])
  const ok = () => { dispatch({ type: 'creditTopUp', credits: n, from: from || 'billing' }); notify(`${fmtCredits(n)} credits added.`); onClose() }
  return (
    <Modal title="Add credits" onClose={onClose} size="small"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={ok}>Add {fmtCredits(n)} credits</button></span></>}>
      <p className="pref-warn row gap8"><Icon name="info" /><span className="grow">Demo. No payments taken.</span></p>
      <div className="packs mt12" role="radiogroup" aria-label="Pack size">{CREDIT_PACKS.map(k => (
        <button key={k} type="button" role="radio" aria-checked={n === k} className={'pack' + (n === k ? ' on' : '')} onClick={() => setN(k)}><b>{fmtCredits(k)}</b><small className="muted">credits · {packPriceText(k)}</small></button>
      ))}</div>
    </Modal>
  )
}

/* Payment history (8 Nov 2026): its own section, after usage, which matters more. An empty history is 1 line, not an illustration. */
export function PaymentHistory() {
  const { state } = useStore()
  const b = state.billing
  return (
    <section className="card">
        <h4 className="sub">Payment history</h4>
        {!b.payments.length ? <p className="muted small">No payments yet. Upgrades and credits you add show here.</p>
          : b.payments.map(x => (
            <div key={x.id} className="tr row gap12">
              <span className="grow min-width-0"><b>{KIND[x.kind]}{x.plan ? `: ${planById(x.plan).name}` : ''}</b><small className="muted">{dayMonth(x.createdAt)}, {fmtClock(x.createdAt)} · +{fmtCredits(x.credits)} credits{x.seats ? ` · ${x.seats} ${x.seats === 1 ? 'seat' : 'seats'}, ${x.period}` : ''}</small></span>
              <span className="muted small nowrap">{x.kind === 'upgrade' && x.period !== 'yearly' && planById(x.plan).price ? priceText(planById(x.plan)) : x.kind !== 'upgrade' ? packPriceText(x.credits) : PRICE_TBD}</span><span className="status">Simulated</span>
            </div>
          ))}
    </section>
  )
}

/* ---------- Usage ---------- */
export function Usage({ query, embedded }) {
  const { state, go } = useStore()
  useFrom('usage', query)
  const u = usageOf(state), top = Math.max(1, ...u.byTeammate.map(x => x.runs))
  const month = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  return (
    <div className="stack16">
      <div className="row gap12 wrap set-head"><div className="grow min-width-0">{embedded ? <h2 className="sub">Usage this month</h2> : <h1 className="set-h1 flush">Usage</h1>}</div>
        </div>
      <div className="bill-grid">
        <section className="card stack0 gap8"><small className="muted">Used in {month}</small><b className="credit-big">{fmtCredits(u.total)}</b><small className="muted">{fmtCredits(u.runs)} {u.runs === 1 ? 'run' : 'runs'} × {RUN_COST} credit</small></section>
{!embedded &&         <section className="card stack0 gap8"><small className="muted">Credits left</small><b className="credit-big">{fmtCredits(creditsOf(state))}</b><button className="link-button bill-link" onClick={() => go('/settings/billing?from=usage&back=' + encodeURIComponent('/settings/usage'))}>Add credits</button></section>}
      </div>
      <section className="card">
        <h4 className="sub">By agent</h4>
        {!u.byTeammate.length ? <Empty icon="agents" title="No runs this month" body="Credits each agent uses show here." /> : u.byTeammate.map(x => (
          <div key={x.tid} className="use-row">
            <Face teammate={x.t} size={24} dot={false} /><b className="use-name truncate">{x.t.name}</b>
            <Meter value={x.runs} max={top} size="large" tone="neutral" className="use-bar" />
            <span className="small muted nowrap">{fmtCredits(x.runs)} {x.runs === 1 ? 'run' : 'runs'} · {fmtCredits(x.credits)} {x.credits === 1 ? 'credit' : 'credits'}</span>
          </div>
        ))}
      </section>
      {u.byJob.length > 0 && <section className="card">
        <h4 className="sub">By job</h4>
        {u.byJob.map(x => <div key={x.tid + x.job} className="tr row gap12"><Face teammate={x.t} size={24} dot={false} /><span className="grow min-width-0"><b className="truncate">{x.job}</b><small className="muted">{x.t.name}</small></span><span className="small muted nowrap">{fmtCredits(x.credits)} {x.credits === 1 ? 'credit' : 'credits'}</span></div>)}
      </section>}
    </div>
  )
}
