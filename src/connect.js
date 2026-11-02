// 1 connection model for all of Raya. State lives in state.conn (store.jsx), keyed by app name; these helpers read it.
// A Connection: { id, app, status: 'connected' | 'admin' | 'expired', accountEmail, connectedAt, lastSyncAt, writeBack, requestedAt?,
// failedAt?, ownerId }. Tokens live in the secret store, never here. state.connected is the derived boolean map of connected apps.
// Imports data.js, metrics.js and time.js only, never a page module, so pages, the store and the ConnectSheet can all use it.
import { ACCOUNTS, BRIEF_SECTIONS, CALL_NOTES, CAL_EVENTS, CONTACTS, DOCS, MEETINGS, NEEDS, OPPORTUNITIES, SEQUENCES, TEMPLATES } from './data'
import { current } from './metrics'
import { dayDiff } from './time'

const on = (s, app) => s.conn?.[app]?.status === 'connected'

// Some app in the need is connected.
export const has = (s, need) => NEEDS[need].apps.some(a => on(s, a))

// The connected app for a need, else the app on record (expired or waiting on admin), else the first app in its group.
export const appFor = (s, need) => NEEDS[need].apps.find(a => on(s, a)) || NEEDS[need].apps.find(a => s.conn?.[a]) || NEEDS[need].apps[0]

// Some app in the need is on record: connected, expired or waiting on its admin.
export const onRecord = (s, need) => NEEDS[need].apps.some(a => !!s.conn?.[a])
// Data already imported stays in Raya while a token is expired. Only new data stops.
// visibleAccounts and the outbound run (outbound.js planRun) use the same rule, so they read the same deals.
export const holdsNeed = (s, need) => NEEDS[need].apps.some(a => ['connected', 'expired'].includes(s.conn?.[a]?.status))

export const missingNeeds = (s, needs = []) => needs.filter(n => !has(s, n))

// Outlook is both email and calendar, so an app can serve more than 1 need. HubSpot is crm and hubspot (data.js NEEDS, tab: false).
export const needsOf = app => Object.keys(NEEDS).filter(k => NEEDS[k].apps.includes(app))

// A connected other app in a pick-1 group that contains app: connecting app would replace it.
export function peerOf(s, app) {
  for (const k of needsOf(app)) {
    if (!NEEDS[k].pick1) continue
    const peer = NEEDS[k].apps.find(a => a !== app && on(s, a))
    if (peer) return peer
  }
  return null
}

// The pick-1 need that app and peer share, for the replace prompt.
export const sharedNeed = (app, peer) => needsOf(app).find(k => NEEDS[k].pick1 && NEEDS[k].apps.includes(peer)) || needsOf(app)[0]

export const agentsUsing = (s, app) => s.agents.filter(a => (a.needs || []).some(n => NEEDS[n]?.apps.includes(app) && appFor(s, n) === app))

// Template ids with no missing needs.
export const runnable = s => TEMPLATES.filter(t => !missingNeeds(s, t.needs).length).map(t => t.id)

// What a sync finds. Counts come from seed data only.
const SYNC = {
  crm: () => [`Imported ${ACCOUNTS.length} accounts, ${CONTACTS.length} contacts, ${OPPORTUNITIES.length} open deals.`],
  email: () => [`Matched ${CONTACTS.filter(p => p.raya?.emailVerified).length} contacts from your threads.`],
  // The calendar's own events: seeded meetings still to come (not on a past day, the calendar.js rule) and the user's internal events.
  calendar: () => [`Found ${MEETINGS.filter(m => dayDiff(m.StartDateTime) <= 0).length} upcoming meetings and ${CAL_EVENTS.length} internal events.`],
  // The recorded calls the call agents read (CALL_NOTES, Demo), so the sync and their first run agree.
  calls: () => [`Found ${CALL_NOTES.length} recorded ${CALL_NOTES.length === 1 ? 'call' : 'calls'}.`],
  chat: () => ['Reports can post to #sales-leadership.'],
  // The Demo documents Raya answers from (data.js DOCS).
  docs: () => [`Found ${DOCS.length} documents Raya can answer from.`],
  engagement: () => [`Found ${SEQUENCES.length} sequences to bring in as journeys.`],
  payments: () => ['Matched payments to your accounts.'],
}
export const syncResult = app => needsOf(app).flatMap(n => SYNC[n]?.() || [])

// Mid-sentence label: proper names keep their capitals ('CRM', and any label that is 1 of its own apps: Slack, LinkedIn, X, HubSpot),
// the rest read as plain words ('your email'). A need with a word reads as that ('your product usage data').
export const needWord = need => { const N = NEEDS[need]; return N.word || (N.label === 'CRM' || N.apps.includes(N.label) ? N.label : N.label.toLowerCase()) }

// Accounts the user can see: every account once a CRM is in (an expired CRM keeps what it imported), else only the ones kept from
// research (state.user.raya.myAccountIds).
export const visibleAccounts = s => holdsNeed(s, 'crm') ? ACCOUNTS : ACCOUNTS.filter(a => (s.user?.raya?.myAccountIds || []).includes(a.Id))

// Risk evidence as the screen shows it. { source: 'crm' } names the CRM the user connected (or the CRM a run read): 'Salesforce:
// Security review stage not started'. A named source ('LinkedIn', 'Enrichment') prefixes the text. No source: the text alone.
export const evidenceLabel = (e, crmName) => !e ? '' : e.source === 'crm' ? `${crmName}: ${e.text}` : e.source ? `${e.source}: ${e.text}` : e.text || ''
export const evidenceText = (s, e) => evidenceLabel(e, appFor(s, 'crm'))
// Older text that starts with 'Salesforce:' reads as the connected CRM. Seeds no longer write it; kept for saved text.
const asCrm = (name, text) => String(text || '').replace(/^Salesforce:/, name + ':')
export const crmText = (s, text) => asCrm(appFor(s, 'crm'), text)

/* Morning brief (P10). Store-safe: the store reads briefUnlocked, pages read the rest. */
// A section is live when its needs are met and, with anyOf, at least 1 of those needs is.
export const sectionLive = (s, sec) => !missingNeeds(s, sec.needs).length && (!sec.anyOf || sec.anyOf.some(n => has(s, n)))
// The first brief is prepared once a CRM with deals is in and the user has a result: a repeat user, or a first win this run.
export const briefUnlocked = s => has(s, 'crm') && (s.opps || []).length > 0 && (s.stage === 'repeat' || !!current(s.analytics)?.events.some(e => e.name === 'first_win'))
// An expired or admin-pending CRM keeps the brief (and its reconnect asks) in view. Only a removed CRM hides it.
export const briefUnread = s => !!s.brief?.issuedAt && onRecord(s, 'crm') && (!s.brief.readAt || Date.parse(s.brief.readAt) < Date.parse(s.brief.issuedAt))
// What the brief stops showing if app goes: sections that are live now and would not be, plus a delivery channel it feeds.
// Delivery settings sit on the user (state.user.raya.brief).
export function briefLoses(s, app) {
  const conn = { ...s.conn }; delete conn[app]
  const w = { ...s, conn }, lost = need => has(s, need) && !has(w, need), set = s.user?.raya?.brief || {}
  return [
    ...BRIEF_SECTIONS.filter(sec => sectionLive(s, sec) && !sectionLive(w, sec)).map(sec => sec.title),
    ...(set.slack && lost('chat') ? ['Slack delivery'] : []),
    ...(set.email && lost('email') ? ['Email delivery'] : []),
  ]
}
