/* Customer health (Proposed, 19 Oct 2026, closing build-order item 5 in research/competitor-capability-gaps.md: "a renewal and account
   health job for Renewals Manager on real usage data"). Pure: data.js, model.js, connect.js and time.js.
   1 score per customer (data.js CUSTOMERS, model.js customerOf), out of 100, from 5 parts. Each part keeps the fact behind it, so the
   score can be checked. The weights and band cut-offs are Proposed settings, not benchmarks: <TBD: source>. Usage reads from the
   connected product-data app (Snowflake, Mixpanel or PostHog) when there is one, else from the sample records, and the page says which.
   The play and its email are drafts. Nothing sends until the user approves it in Review. */
import { CUSTOMERS, ONBOARDING_PLAN } from './data'
import { customerOf, personById, displayName, firstName } from './model'
import { appFor, has } from './connect'
import { fmtDate } from './time'

// Proposed weights, out of 100. <TBD: source>.
const HEALTH_WEIGHTS = { usage: 40, trend: 20, champion: 20, support: 10, onboarding: 10 }
// Proposed bands. <TBD: source>.
const BANDS = [{ id: 'healthy', label: 'Healthy', min: 75 }, { id: 'watch', label: 'Watch', min: 50 }, { id: 'risk', label: 'At risk', min: 0 }]
const bandOf = score => BANDS.find(b => score >= b.min)
// Renewals this close get a play even when healthy.
export const RENEWAL_WINDOW = 120

const W = HEALTH_WEIGHTS
const pct = (a, b) => b ? Math.round(a / b * 100) : 0

/* The 5 parts for 1 customer view: [{ key, label, got, of, fact }]. A part with no data scores 0 and says so. */
function partsOf(c) {
  const [was, is] = c.active, seats = c.seats
  const usage = seats ? Math.round(W.usage * Math.min(1, is / seats)) : 0
  const trend = was ? Math.round(W.trend * Math.min(1, is / was)) : 0
  const champ = !c.champion ? 0 : c.champion.left ? 0 : c.champion.changedRole ? W.champion / 2 : W.champion
  const support = Math.max(0, W.support - 5 * c.escalations)
  const onboard = Math.round(W.onboarding * Math.min(1, c.milestonesDone / ONBOARDING_PLAN.length))
  return [
    { key: 'usage', label: 'Seats in use', got: usage, of: W.usage, fact: seats ? `${is} of ${seats} seats active this month (${pct(is, seats)}%).` : 'No seat data.' },
    { key: 'trend', label: 'Usage trend', got: trend, of: W.trend, fact: !was ? 'No usage last month to compare.' : is === was ? `Flat on last month at ${is}.` : `${is < was ? 'Down' : 'Up'} from ${was} last month to ${is}.` },
    { key: 'champion', label: 'Champion', got: champ, of: W.champion, fact: !c.champion ? 'No champion on record.' : c.champion.left ? `${c.champion.name} left the company.` : c.champion.changedRole ? `${c.champion.name} changed roles. Budget owner may have changed.` : `${c.champion.name} is in place.` },
    { key: 'support', label: 'Support', got: support, of: W.support, fact: c.escalations ? `${c.escalations} open ${c.escalations === 1 ? 'escalation' : 'escalations'}.` : 'No open escalations.' },
    { key: 'onboarding', label: 'Onboarding', got: onboard, of: W.onboarding, fact: `${c.milestonesDone} of ${ONBOARDING_PLAN.length} milestones done.` },
  ]
}

// A healthy customer: the renewal play inside the window, else nothing. Otherwise the weakest part decides the play; ties go to the
// part with the most points at stake.
function playOf(c, parts, band) {
  if (c.champion?.left) return { key: 'champion', text: 'Find and meet the new champion before the renewal.' }
  if (band.id === 'healthy') return c.renewIn != null && c.renewIn <= RENEWAL_WINDOW ? { key: 'renew', text: 'Send the renewal early, with this year’s usage.' } : { key: 'none', text: 'No action needed.' }
  const lost = [...parts].map(p => ({ ...p, lost: p.of - p.got })).sort((a, b) => b.lost - a.lost)[0]
  return {
    champion: { key: 'champion', text: 'Confirm who owns the renewal budget now.' },
    usage: { key: 'usage', text: 'Run a usage review with the team that is not logging in.' },
    trend: { key: 'usage', text: 'Run a usage review: find out why logins dropped.' },
    support: { key: 'support', text: 'Close the open escalations before you talk renewal.' },
    onboarding: { key: 'onboarding', text: 'Finish onboarding: book the next milestone.' },
  }[lost.key]
}

// The email for a play, to the champion. A champion who left gets no email: the play is to find the new one first.
function emailOf(c, play, user) {
  const p = c.champion && !c.champion.left ? personById(c.champion.whoId) : null
  if (!p || play.key === 'none') return null
  const first = firstName(p) || displayName(p), me = user?.Name || ''
  const renews = c.renewalDate ? fmtDate(c.renewalDate) : null
  const body = {
    champion: `Hi ${first},\n\nCongratulations on the new role. With the renewal${renews ? ` on ${renews}` : ''} coming up, I want to make sure I am working with the right person on budget. Is that still you, or should I loop someone in?\n\nHappy to walk through this year’s usage whenever suits.\n\n${me}`,
    usage: `Hi ${first},\n\nI noticed fewer of your team logged in this month than last. Could we take 20 minutes to look at where it is working and where it is not? I would rather fix it now than at renewal${renews ? ` on ${renews}` : ''}.\n\n${me}`,
    support: `Hi ${first},\n\nI know there are open issues with our support team. I am following them myself and will send you a status update this week, before we talk about the renewal.\n\n${me}`,
    onboarding: `Hi ${first},\n\nYou are ${c.milestonesDone} of ${ONBOARDING_PLAN.length} steps into onboarding. Shall we book the next one? It is the step where most teams start to see results.\n\n${me}`,
    renew: `Hi ${first},\n\nYour renewal${renews ? ` is on ${renews}` : ' is coming up'}. Your team has ${c.active[1]} of ${c.seats} seats active this month. I will send the renewal paperwork early so there are no surprises. Anything you want changed?\n\n${me}`,
  }[play.key]
  const subject = { champion: 'The renewal and your new role', usage: 'A quick usage review', support: 'Your open support issues', onboarding: 'Your next onboarding step', renew: `Your renewal${renews ? `, ${renews}` : ''}` }[play.key]
  return { whoId: p.Id, to: p.Email || '', name: displayName(p), subject, body }
}

/* Every customer, worst first, then the soonest renewal. Each: { c, score, band, parts, play, email, due } where due means the renewal
   is inside RENEWAL_WINDOW or the band is not healthy, so Renewals Manager has drafted something. */
export function customerHealth(s) {
  return CUSTOMERS.map(customerOf).filter(Boolean).map(c => {
    const parts = partsOf(c), score = parts.reduce((t, p) => t + p.got, 0), band = bandOf(score), play = playOf(c, parts, band)
    const due = band.id !== 'healthy' || (c.renewIn != null && c.renewIn <= RENEWAL_WINDOW)
    return { c, score, band, parts, play, email: due ? emailOf(c, play, s?.user) : null, due }
  }).sort((a, b) => a.score - b.score || (a.c.renewIn ?? 1e9) - (b.c.renewIn ?? 1e9))
}

// Where usage came from: the connected product-data app, else the sample records.
export const usageSource = s => has(s, 'data') ? appFor(s, 'data') : null
