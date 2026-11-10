// Morning brief (Proposed). Pure selectors over the store state. Every value is computed from seed deals, sample past deals,
// meetings and signals in this browser. Never imported by store.jsx.
// Deals are Opportunity records, people and accounts are found by id (model.js), never joined by name.
import { BRIEF_SECTIONS, NEED_LABEL, PAST_OPPS, STAGES, STALL_MIN_HISTORY } from './data'
import {
  RUN_LEAD_IDS, accountById, activityBy, activityKind, activityText, activityTime, changeOf, companyProfile, displayName, isContact, openStageOf,
  personById, signalsFor, userName,
} from './model'
import { dayDiff, hoursBefore, isToday, now } from './time'
import { has, onRecord, sectionLive } from './connect'
import { meetingRows } from './calendar'
import { missing, openRisks, probOf } from './deals'
import { filterVisible } from './access'
// Record privacy (Proposed, 18 Oct 2026, SECfT2o7ixY): the brief only reads deals the signed-in user can see (access.js).
const visibleOpps = s => filterVisible(s, s.opps || [])

const t = iso => Date.parse(iso)

// The brief covers (from, to]. from is the previous brief (brief.windowFrom). The first brief looks back 7 days.
export function windowOf(s) {
  const b = s.brief || {}, to = b.issuedAt || now()
  return { to, from: b.windowFrom || hoursBefore(to, 168), first: !b.windowFrom }
}
const inWindow = (w, ts) => !!ts && t(ts) > t(w.from) && t(ts) <= t(w.to)

// Logged deal changes inside the window, newest first: { o, ts, by, byId, text, change }. by: who made it, a name (byId: the User id).
export function movements(s) {
  const w = windowOf(s)
  return visibleOpps(s).flatMap(o => (o.activity || []).filter(x => changeOf(x) && inWindow(w, activityTime(x)))
    .map(x => ({ o, ts: activityTime(x), by: userName(activityBy(x)), byId: activityBy(x), text: activityText(x), change: changeOf(x) })))
    .sort((a, b) => t(b.ts) - t(a.ts))
}

// Days a deal usually spends in each stage, from the closed past deals (PAST_OPPS raya.stageDays): { stage: { n, avg } }.
export function stageNorms() {
  return Object.fromEntries(STAGES.map(st => {
    const xs = PAST_OPPS.map(h => h.raya?.stageDays?.[st]).filter(d => d != null)
    return [st, { n: xs.length, avg: xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null }]
  }))
}

// The last time anything happened on the deal: its stage date, calls, emails, notes, meetings and done tasks (model.js activityTime).
const TOUCH = ['call', 'email', 'note', 'event']
const touched = x => { const k = activityKind(x); return TOUCH.includes(k) || (k === 'task' && !!x.IsClosed) }
function lastTouch(o) {
  const all = [o.LastStageChangeDate, ...(o.activity || []).filter(touched).map(activityTime)].filter(Boolean)
  return all.length ? all.reduce((a, b) => t(b) > t(a) ? b : a) : null
}

// A deal is stalled when it has been idle longer than its stage's usual time. Stages with too few past deals are not judged.
export function stalls(s) {
  const norms = stageNorms(), open = visibleOpps(s).filter(o => !o.IsClosed)
  const stalled = [], ok = [], thin = {}
  for (const o of open) {
    const st = openStageOf(o), norm = norms[st]
    if (!norm || norm.n < STALL_MIN_HISTORY) { (thin[st] = thin[st] || { stage: st, n: norm?.n || 0, deals: [] }).deals.push(o); continue }
    const last = lastTouch(o)
    if (!last) continue
    const row = { o, idle: dayDiff(last), norm }
    if (row.idle > norm.avg) stalled.push(row); else ok.push(row)
  }
  stalled.sort((a, b) => b.idle / b.norm.avg - a.idle / a.norm.avg)
  return { stalled, ok, thin: STAGES.map(st => thin[st]).filter(Boolean), checked: stalled.length + ok.length, open: open.length }
}

/* 1 opening line per person, from seed facts only: a signal about them (its whoId), their last quoted email on the deal, or an
   account signal. The seed's email activity carries no WhoId, so a quote is matched on the 'Priya: "..."' Subject it was logged with. */
function opener({ name, person, account, signal, deal }) {
  const first = name.split(' ')[0]
  const named = person && account ? signalsFor(account.Id).find(x => x.whoId === person.Id) : null
  if (named) return `I saw you joined ${account.Name} as ${person.Title}.`
  if (deal) {
    const quote = (deal.activity || []).filter(x => activityKind(x) === 'email').sort((a, b) => t(activityTime(b)) - t(activityTime(a)))
      .map(x => ({ x, m: /^(\w+): "(.+)"$/.exec(activityText(x)) })).find(({ x, m }) => m && (x.WhoId ? x.WhoId === person?.Id : m[1] === first))
    if (quote) return `Following up on your note: "${quote.m[2]}"`
  }
  if (signal && account) return `I saw this about ${account.Name}: ${signal.text}`
  return null
}

/* Today's meetings that are still to come or live, by time, with everyone in them. 1 calendar (calendar.js meetingRows):
   seeded meetings and the meetings agents booked. Each attendee: { whoId, name, person, company, account, signal, deal, opener }.
   person: the Contact, or the Lead a run booked (its title shows); a lead an agent booked from a search shows by name only.
   company: model.js companyProfile ({ accountId, name, industry, employees, fit }): the person's Account, else their Company's facts.
   account: that Account record, or null. signal: the account's first seed signal. deal: its open deal, while a CRM is connected. */
// An Account's facts in the companyProfile shape.
const accountFacts = a => ({ accountId: a.Id, name: a.Name, industry: a.Industry ?? null, employees: a.NumberOfEmployees ?? null, fit: a.raya?.fitScore ?? null })
export function people(s) {
  const crm = has(s, 'crm')
  return meetingRows(s).filter(m => isToday(m.at) && m.state !== 'done' && m.whoIds?.length).sort((a, b) => t(a.at) - t(b.at)).map(m => ({
    m,
    attendees: m.whoIds.map(whoId => {
      const p = personById(whoId), name = displayName(p)
      const person = p && (isContact(p) || (m.runId && RUN_LEAD_IDS.includes(whoId))) ? p : null
      const prof = p ? companyProfile(p) : null, accountId = prof?.accountId || m.whatId || null, account = accountById(accountId)
      const company = account ? accountFacts(account) : prof?.name ? prof : null
      const signal = account ? signalsFor(account.Id)[0] || null : null
      const deal = crm && account ? visibleOpps(s).find(o => !o.IsClosed && o.AccountId === account.Id) || null : null
      const a = { whoId, name, person, company, account, signal, deal }
      return { ...a, opener: opener(a) }
    }),
  }))
}

// The 3 open deals with the most revenue at stake (Amount x stage probability), each with the reason and 1 action.
export function priorities(s) {
  const w = windowOf(s), { stalled } = stalls(s)
  return visibleOpps(s).filter(o => !o.IsClosed).map(o => ({ o, stake: (o.Amount || 0) * probOf(o) / 100 })).sort((a, b) => b.stake - a.stake).slice(0, 3).map(({ o, stake }) => {
    const st = stalled.find(x => x.o.Id === o.Id), risk = openRisks(o)[0], need = missing(o)[0], stage = openStageOf(o)
    const fresh = (o.activity || []).some(x => changeOf(x)?.type === 'created' && inWindow(w, activityTime(x)))
    const reason = `${stage}, ${probOf(o)}% probability.` + (st ? ` Idle ${st.idle} days, longer than usual.` : '')
      + (fresh ? (w.first ? ' New in the last 7 days.' : ' New since your last brief.') : '') + (risk ? ` Risk: ${risk.title}.` : '')
    // A next step of only digits or 1 to 2 characters is not a step (9 Nov 2026: the brief showed "→ 1"): ask for one instead.
    const ns = o.NextStep?.trim(), real = ns && ns.length > 2 && !/^\d+$/.test(ns)
    const action = real ? ns : need ? `Add ${NEED_LABEL[need].toLowerCase()}` : 'Set a next step'
    return { o, stake, reason, action }
  })
}

// What each section holds. null: the section's needs are not met, so it shows a preview instead.
export function counts(s) {
  const live = key => sectionLive(s, BRIEF_SECTIONS.find(x => x.key === key))
  const pp = live('meetings') ? people(s) : null
  return {
    moves: live('moves') ? movements(s).length : null,
    updates: live('updates') ? (s.reviewItems || []).filter(u => u.status === 'pending').length : null,
    stalled: live('stalled') ? stalls(s).stalled.length : null,
    people: pp ? pp.reduce((n, x) => n + x.attendees.length, 0) : null,
    meetings: pp ? pp.length : null,
    priorities: live('priorities') ? priorities(s).length : null,
  }
}

// The Home card shows once a brief exists and a CRM is on record. An expired or admin-pending CRM keeps the card,
// so its 'reconnect' tiles and broken-connection rows show exactly when the user needs them. Moved from pages/Brief.jsx (23 Oct 2026).
export const briefCardShown = s => !!s.brief?.issuedAt && onRecord(s, 'crm')
