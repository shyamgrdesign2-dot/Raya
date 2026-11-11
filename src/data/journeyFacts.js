/* Journey facts (10 Nov 2026, Mothi: "Yes, bind them"). What a journey's Wait until, Split, goal and exits read, from the CRM's own
   records. Each name maps to 1 source; nothing is made up. A name with no source in the CRM is not offered (Email opened, Form filled,
   Unsubscribes and Owner takes over were dropped: no open tracking, no per-company form log, no opt-out field, no takeover flag).
   A dry run cannot wait, so it looks back the same number of days instead, and says so. */
import { emailsOf, meetingsOf } from './crmViews'
import { WEB_VISITS, JOB_CHANGES, USAGE_CHANGES, CRM_EVENTS } from './signalPlays'
import { SIGNALS, ICP } from '../data'
import { recordsOf, getPath, fieldOf } from '../crm'

const DAY = 864e5
const since = (iso, days) => !!iso && Date.parse(iso) >= Date.now() - days * DAY
const ago = iso => { const d = Math.round((Date.now() - Date.parse(iso)) / DAY); return d <= 0 ? (Date.parse(iso) > Date.now() ? 'upcoming' : 'today') : d === 1 ? '1 day ago' : `${d} days ago` }
const accountOf = (object, r) => object === 'company' ? r.Id : r.AccountId
const inbound = e => !e.system && !/@raya\.ai$/i.test(e.email)

// Activity a journey can wait for or split on. find: the latest matching item in the last `days` days, as 1 line of evidence, or null.
export const EVENT_SOURCES = {
  Reply: { from: 'Emails on the record, from someone outside your team', find: (s, o, r, days) => { const e = emailsOf(o, r).find(x => inbound(x) && since(x.at, days)); return e && `${e.from} replied ${ago(e.at)}: "${e.subject}"` } },
  'Meeting booked': { from: 'Meetings on the record', find: (s, o, r, days) => { const m = meetingsOf(o, r).find(x => since(x.at, days)); return m && `"${m.title}", ${ago(m.at)}` } },
  'Pricing page visit': { from: 'Website visits, from Signals', find: (s, o, r, days) => { const v = WEB_VISITS.find(x => x.accountId === accountOf(o, r) && x.page === '/pricing' && since(x.lastAt, days)); return v && `${v.visits} visits to /pricing, last ${ago(v.lastAt)}` } },
  'New signal': { from: 'Signals on the company', find: (s, o, r, days) => { const g = SIGNALS.find(x => x.whatId === accountOf(o, r) && since(x.detectedAt, days)); return g && `${g.type}: ${g.text}` } },
  // Connector-fed (10 Nov 2026): each reads what that connector brings into the CRM, so the canvas can branch on any of them.
  'Job change': { from: 'Job changes, from your signal source (PredictLeads, Crunchbase or G2)', find: (s, o, r, days) => { const j = JOB_CHANGES.find(x => x.accountId === accountOf(o, r) && since(x.at, days)); return j && `${j.title}: ${j.text}, ${ago(j.at)}` } },
  'Usage drop': { from: 'Product usage, from Snowflake, Mixpanel or PostHog', find: (s, o, r, days) => { const u = USAGE_CHANGES.find(x => x.accountId === accountOf(o, r) && x.to < x.from && since(x.at, days)); return u && `${u.metric} fell from ${u.from} to ${u.to}, ${ago(u.at)}` } },
  'Usage growth': { from: 'Product usage, from Snowflake, Mixpanel or PostHog', find: (s, o, r, days) => { const u = USAGE_CHANGES.find(x => x.accountId === accountOf(o, r) && x.to > x.from && since(x.at, days)); return u && `${u.metric} grew from ${u.from} to ${u.to}, ${ago(u.at)}` } },
  'Deal stage change': { from: 'Deal changes, from your CRM', find: (s, o, r, days) => { const c = CRM_EVENTS.find(x => x.accountId === accountOf(o, r) && x.kind === 'stage' && since(x.at, days)); return c && `${c.text}, ${ago(c.at)}` } },
}
export const EVENTS = Object.keys(EVENT_SOURCES)
const happened = (state, object, r, event, days) => EVENT_SOURCES[event]?.find(state, object, r, days) || null

const openDeal = (s, o, r) => recordsOf(s, 'deal').find(d => d.AccountId === accountOf(o, r) && !d.IsClosed)
const closedDeal = (s, o, r) => recordsOf(s, 'deal').find(d => d.AccountId === accountOf(o, r) && d.IsClosed)
// Goals: the outcome the journey works toward. A record that meets it leaves.
export const GOAL_SOURCES = {
  'Meeting booked': { from: 'Meetings on the record', check: (s, o, r) => happened(s, o, r, 'Meeting booked', 30) },
  'Deal created': { from: 'Open deals at the company', check: (s, o, r) => { const d = openDeal(s, o, r); return d && `Open deal: ${d.Name}` } },
  Replied: { from: 'Emails on the record', check: (s, o, r) => happened(s, o, r, 'Reply', 30) },
}
export const GOALS = Object.keys(GOAL_SOURCES)
// Exits: a record that meets any of these leaves too, without meeting the goal.
const FIT_EXIT = `ICP fit below ${ICP.fitMin}`
export const EXIT_SOURCES = {
  'Deal is closed': { from: 'Closed deals at the company', check: (s, o, r) => { const d = closedDeal(s, o, r); return d && `${d.Name} is ${d.StageName}` } },
  [FIT_EXIT]: { from: 'The company’s ICP fit field', check: (s, o, r) => { const c = o === 'company' ? r : recordsOf(s, 'company').find(x => x.Id === r.AccountId); const f = Number(getPath(c || {}, 'raya.fitScore')); return c && Number.isFinite(f) && f < ICP.fitMin && `ICP fit is ${f}` } },
}
export const EXITS = Object.keys(EXIT_SOURCES)
// Why a record would leave before step 1, or null: the goal first, then each exit.
export function leaves(state, object, r, def) {
  const g = def.goal && GOAL_SOURCES[def.goal]?.check(state, object, r)
  if (g) return `Already meets the goal (${def.goal}). ${g}.`
  for (const x of def.exits || []) { const e = EXIT_SOURCES[x]?.check(state, object, r); if (e) return `Meets an exit rule (${x}). ${e}.` }
  return null
}

/* Split rules. rule = { kind: 'event', event, days } or { kind: 'field', field, op, value }.
   Field rules read the record's own fields, like If / else. */
export function ruleText(object, rule) {
  if (!rule) return 'No rule yet'
  if (rule.kind === 'event') return `${rule.event} in the last ${rule.days || 7} days`
  const f = fieldOf(object, rule.field)
  return `${f?.label || rule.field} ${rule.op}${rule.op === 'is empty' ? '' : ' ' + (rule.value ?? '')}`
}
function ruleHolds(state, object, r, rule) {
  if (!rule) return null
  if (rule.kind === 'event') return happened(state, object, r, rule.event, rule.days || 7)
  const v = getPath(r, rule.field), n = Number(rule.value)
  const ok = rule.op === 'is empty' ? v == null || v === '' : rule.op === 'is not' ? String(v ?? '') !== String(rule.value) : rule.op === 'is at least' ? Number(v) >= n : rule.op === 'is below' ? Number(v) < n : String(v ?? '') === String(rule.value)
  return ok ? `${fieldOf(object, rule.field)?.label || rule.field} is ${v ?? 'empty'}` : null
}
export const SPLIT_OPS = ['is', 'is not', 'is empty', 'is at least', 'is below']

// Which path a record takes at a branching step, with the reason in words.
export function choosePath(state, object, r, s, hash) {
  if (s.type === 'waitFor') {
    const ev = happened(state, object, r, s.event || 'Reply', s.days || 3)
    return ev ? { path: s.paths[0], why: `Looked back ${s.days || 3} days, as a dry run cannot wait. Found: ${ev}.` } : { path: s.paths.find(p => p.timeout) || s.paths[1], why: `Looked back ${s.days || 3} days, as a dry run cannot wait. Nothing found.` }
  }
  if (s.type === 'abtest') {
    let n = hash % 100
    for (const p of s.paths) { if (n < (Number(p.share) || 0)) return { path: p, why: `Assigned by a fixed draw on the record, so it gets the same path every run.` }; n -= Number(p.share) || 0 }
    return { path: s.paths.at(-1), why: 'Shares do not add up to 100%, so it takes the last path.' }
  }
  for (const p of s.paths) {
    if (p.other) continue
    const why = ruleHolds(state, object, r, p.rule)
    if (why) return { path: p, why: `Meets "${ruleText(object, p.rule)}". ${why}.` }
  }
  const other = s.paths.find(p => p.other) || s.paths.at(-1)
  return { path: other, why: 'Meets no rule above, so it takes Everyone else.' }
}
