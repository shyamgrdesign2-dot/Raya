/* Plans, credits and usage (Proposed). Pure helpers over state.billing. Shapes: DATA_MODEL.md section 6.
   Every credit number comes from data.js PLANS, RUN_COST and CREDIT_PACKS: Demo placeholders. No payment is ever taken. */
import { FROM_PLACES, LOW_CREDITS, NAV, RUN_COST, START_CREDITS, TOPUP_THRESHOLDS, CREDIT_PACKS, planById, planCredits } from './data'
import { newId } from './model'
import { now } from './time'
import { TEAMMATE, teammateIdFor, jobName } from './teammates'

// What an account starts with, and what an old blob without billing loads with.
export const freshBilling = (credits = START_CREDITS) => ({
  plan: 'starter', credits, subscription: null, ledger: [], payments: [], teamRequests: [],
  autoTopUp: { on: false, threshold: TOPUP_THRESHOLDS[1], amount: CREDIT_PACKS[1] },
})
// An old blob: credits may sit on User.raya.credits (the rail card's first version).
export const loadBilling = s => {
  const f = freshBilling(s?.user?.raya?.credits ?? START_CREDITS), b = s?.billing || {}
  return { ...f, ...b, autoTopUp: { ...f.autoTopUp, ...(b.autoTopUp || {}) }, ledger: b.ledger || [], payments: b.payments || [], teamRequests: b.teamRequests || [] }
}
export const billingOf = s => s?.billing ? s.billing : loadBilling(s)
export const creditsOf = s => billingOf(s).credits
export const planOf = s => planById(billingOf(s).plan)
export const outOfCredits = s => creditsOf(s) < RUN_COST
export const lowOnCredits = s => creditsOf(s) < LOW_CREDITS
export const fmtCredits = n => Number(n || 0).toLocaleString('en-US')

/* A CreditLedger entry (crl_): { id, createdAt, delta, balance, reason: 'run' | 'plan' | 'topup' | 'auto_topup', teammateId?, agentId?, jobId?, paymentId? }.
   A Payment (pay_, Demo, nothing is charged): { id, createdAt, kind: 'upgrade' | 'topup' | 'auto_topup', plan?, credits, seats?, period?, amount: plan price (data.js PLANS price) for an upgrade, '<TBD: pricing>' for top-ups, status: 'simulated' }. */
const entry = (b, delta, reason, extra = {}) => ({ id: newId('crl'), createdAt: now(), delta, balance: b.credits + delta, reason, ...extra })
const pay = (kind, credits, extra = {}) => ({ id: newId('pay'), createdAt: now(), kind, credits, amount: extra.plan ? planById(extra.plan).price || null : null, status: 'simulated', ...extra })
const add = (b, n, reason, extra) => { const e = entry(b, n, reason, extra); return { ...b, credits: e.balance, ledger: [e, ...b.ledger].slice(0, 500) } }

// A run spends RUN_COST. Auto top-up, when on, refills once the balance falls under its threshold.
export function spend(b, who = {}) {
  let n = add(b, -RUN_COST, 'run', who)
  if (n.autoTopUp.on && n.credits < n.autoTopUp.threshold) {
    const p = pay('auto_topup', n.autoTopUp.amount)
    n = add({ ...n, payments: [p, ...n.payments] }, n.autoTopUp.amount, 'auto_topup', { paymentId: p.id })
  }
  return n
}
export function topUp(b, credits) { const p = pay('topup', credits); return add({ ...b, payments: [p, ...b.payments] }, credits, 'topup', { paymentId: p.id }) }
export function upgrade(b, { plan, seats, period }) {
  const allowance = planCredits(planById(plan), seats)
  const subscription = { id: newId('sub'), createdAt: now(), plan, seats, period, status: 'active', simulated: true }
  const p = pay('upgrade', allowance, { plan, seats, period })
  return add({ ...b, plan, subscription, payments: [p, ...b.payments] }, allowance, 'plan', { paymentId: p.id })
}

/* Usage this month, derived from the job runs in state (s.runs and chat run messages) times RUN_COST. Seeded runs count too:
   they are runs the teammate made. Returns { total, runs, byTeammate: [{ t, runs, credits }], byJob: [{ name, t, runs, credits }] }. */
export function usageOf(s, at = new Date()) {
  const start = new Date(at.getFullYear(), at.getMonth(), 1).getTime()
  const inMonth = iso => Date.parse(iso) >= start
  const rows = []
  for (const r of s.runs || []) {
    if (!r || !inMonth(r.startedAt || r.createdAt)) continue
    if (r.kind === 'job') { const a = (s.agents || []).find(x => x.id === r.agentId); rows.push({ tid: a ? teammateIdFor(a) : 'gagan', job: a ? jobName(a) : 'Removed job' }) }
    else if (r.kind === 'outbound') rows.push({ tid: 'sachin', job: 'Find, qualify and book meetings' })
  }
  for (const c of s.chats || []) for (const m of c.messages || []) {
    if (m.kind !== 'run' || !inMonth(m.startedAt || m.createdAt)) continue
    rows.push({ tid: teammateIdFor({ templateId: m.jobId, name: m.jobId?.replace(/_/g, ' ') }), job: c.title || 'Chat job' })
  }
  const group = key => { const m = new Map(); for (const r of rows) { const k = key(r); m.set(k, { ...(m.get(k) || { ...r, runs: 0 }), runs: (m.get(k)?.runs || 0) + 1 }) } return [...m.values()].map(x => ({ ...x, t: TEAMMATE[x.tid], credits: x.runs * RUN_COST })).sort((a, b) => b.runs - a.runs) }
  return { runs: rows.length, total: rows.length * RUN_COST, byTeammate: group(r => r.tid), byJob: group(r => r.tid + '|' + r.job) }
}

/* ?from= and ?back=: where the user came from. back is the hash path they were on (rail entries), from is the entry point. */
const NAMES = { ...Object.fromEntries(NAV.filter(n => n !== '-').map(n => [n.id, n.label])), home: 'Home', team: 'your teammate', chat: 'your chat', settings: 'Settings', meetings: 'Meetings', brief: 'your brief', review: 'Review', vault: 'Vault' }
export function backOf(query = {}) {
  const back = query.back && query.back.startsWith('/') && !query.back.startsWith('/settings/plans') ? query.back : null
  const place = FROM_PLACES[query.from]
  if (!place) return null
  if (back) { const seg = back.split(/[/?]/)[1]; const sub = back.split('/')[2]; return { to: back, label: seg === 'team' && TEAMMATE[sub] ? TEAMMATE[sub].name : seg === 'settings' && sub ? (sub === 'billing' ? 'Billing' : sub === 'usage' ? 'Usage' : 'Settings') : NAMES[seg] || 'where you were' } }
  return place.to ? { to: place.to, label: place.label } : null
}
// The current page as a back target: the hash path with its query.
const hereNow = () => (window.location.hash.slice(1) || '/home').split('&back=')[0]
export const withFrom = (path, from, back = hereNow()) => `${path}?from=${from}&back=${encodeURIComponent(back)}`
