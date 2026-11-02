/* Journeys (Proposed, 19 Oct 2026; docs/adr-journeys.md). A Journey is a goal plus bounded rules. Raya keeps 1 JourneyRun per account,
   1 record per run, and picks the next allowed action whenever a signal lands. Pure: data.js, model.js, cadence.js, calendar.js.
   The store runs tick() after every change, so a signal (a reply, an approval, a deal closing) moves its run at once.

   Execution model (ADR section 7): a loop that reacts to events, shown as ordered stages. The decision step is rules only: the same
   signal on the same state gives the same next action, and every decision logs the rule that fired. Nothing here calls a model.
   Voice is out of scope for this build (Mothi, 19 Oct 2026): calls stay rep tasks from the sequence.

   Journey (jny_): { id, createdAt, ownerId, template ('newlogo' | 'renewal'), name, goal { text, done, ends[] }, stages [{ id, name,
     teammateId, actions[], exits }], limits [text], starts [signal types], sequenceId (Reach, newlogo only), status ('live' | 'paused') }.
   JourneyRun (jrn_): { id, createdAt, ownerId, journeyId, accountId, dealId, whoIds[], enrollmentIds[], status ('active' | 'waiting' |
     'parked' | 'done' | 'ended'), stageId, startedAt (ISO or null when the seed never gave it), nextAt, endedAt, due ({ kind: 'draft' |
     'task', draftId?, text, since, then? } | null), meetingAt, outcome ({ kind: 'won' | 'lost' | 'renewed' | 'churned' | 'no_reply' |
     'unsubscribed', line } | null), log [{ id, at | null, day | null, kind ('signal' | 'decision' | 'action' | 'stage' | 'outcome'),
     stageId, by (teammate id | 'you' | 'rule'), text, rule? }], seeded? }. */
import { ACCOUNT_IDS as AC, OPPORTUNITY_IDS as O, CONTACTS, CONTRACTS, CASES, SEQUENCE_IDS, CURRENT_USER_ID, OTHER_CONTACTS } from './data'
import { accountById, accountName, displayName, newId, personById } from './model'
import { accountsFor, suggest } from './data/plays'
import { CUSTOMERS } from './data'
const CUSTOMERS_LIST = () => CUSTOMERS.map(accountById).filter(Boolean)
import { clockIso, clockOf } from './cadence'
import { freeSlots, nextWeek } from './calendar'
import { daysAgo, fmtTime } from './time'

const DAY = 86400000
const T = iso => Date.parse(iso) || 0
const iso = ms => new Date(ms).toISOString()
const sid = (prefix, n) => prefix + '_0000000000RAYASEED' + String(n).padStart(8, '0')
export const JOURNEY_IDS = { newlogo: sid('jny', 1), renewal: sid('jny', 2) }
// Templates whose first stage is Reach, run by a rhythm (the journey's sequence).
export const hasRhythm = j => j?.template === 'newlogo' || j?.template === 'outreach'
const J = JOURNEY_IDS

/* ---------- Templates ---------- */
// Proposed settings, not benchmarks: park length and the no-reply give-up. Source: <TBD: source>.
const PARK_DAYS = 30
// Run cap (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.6): teammate runs per account before it stops and asks. A fence, not a
// benchmark. It makes the cost ceiling on Turn on exact: accounts x RUNS_PER_ACCOUNT x RUN_COST.
export const RUNS_PER_ACCOUNT = 12
export const LIMITS = [
  'Every CRM write waits for approval.',
  'Emails wait in Review until you let the teammate send on its own.',
  'Pricing, discounts and contract terms: always a person.',
  'Replies Raya cannot read go to a person.',
  'The do-not-contact list wins over every rule.',
  `At most ${RUNS_PER_ACCOUNT} teammate runs per account, then it waits for you.`,
]
export const TEMPLATES = {
  newlogo: {
    name: 'New logo', icon: 'send',
    goal: { text: 'Win the deal: from the first email to Closed Won.', done: 'The deal is Closed Won.', ends: ['Closed Lost', 'Unsubscribe', 'No reply after the last try'] },
    stages: [
      { id: 'reach', name: 'Reach', teammateId: 'sachin', actions: ['Picks who to write to and why now', 'Writes by email or LinkedIn, or sets you a call', 'Follows up if there is no reply'], exits: 'A reply is read, or the rhythm ends with no reply' },
      { id: 'engage', name: 'Engage', teammateId: 'tara', actions: ['Answer the reply', 'Send material', 'Ask for a referral'], exits: 'Interested, or Not now (parked), or Unsubscribe (ended)' },
      { id: 'meet', name: 'Meet', teammateId: 'neel', actions: ['Propose times', 'Book', 'Send a prep brief'], exits: 'The meeting is held' },
      { id: 'commit', name: 'Commit', teammateId: 'gagan', actions: ['Follow up after the meeting', 'Log the next step', 'Update the deal (approval)'], exits: 'The deal closes, won or lost' },
    ],
    starts: ['Added by you', 'Signal play', 'Website visit', 'Job change'],
  },
  // Simple outreach (19 Oct 2026, journeys refactor): Reach only. A reply ends the run as Replied and hands it to you. Every sequence
  // that is not part of a journey becomes one of these (ensurePlays), so a rhythm always lives inside a journey.
  outreach: {
    name: 'Simple outreach', icon: 'send',
    goal: { text: 'Get a reply from the right person at each account.', done: 'Someone replies.', ends: ['Unsubscribe', 'No reply after the last try'] },
    stages: [
      { id: 'reach', name: 'Reach', teammateId: 'sachin', actions: ['Picks who to write to and why now', 'Writes by email or LinkedIn, or sets you a call', 'Follows up if there is no reply'], exits: 'A reply is read, or the rhythm ends with no reply' },
    ],
    starts: ['Added by you', 'Signal play'],
  },
  renewal: {
    name: 'Renewal', icon: 'checklist',
    goal: { text: 'Renew every customer before the contract end date.', done: 'The renewal is signed.', ends: ['Churned'] },
    stages: [
      { id: 'health', name: 'Health check', teammateId: 'isha', actions: ['Read usage and escalations', 'Flag risk to you'], exits: 'You mark the health check done' },
      { id: 'recap', name: 'Value recap', teammateId: 'isha', actions: ['Draft the value recap email'], exits: 'The recap is sent' },
      { id: 'commercials', name: 'Commercials', teammateId: 'gagan', actions: ['Prepare the renewal quote for a person to send'], exits: 'You mark the quote sent' },
      { id: 'signed', name: 'Signed', teammateId: 'gagan', actions: ['Chase the signature', 'Log the renewal (approval)'], exits: 'You mark it signed, or churned' },
    ],
    starts: ['Added by you', 'Contract end date within 90 days'],
  },
}
const journeyOf = (template, extra = {}) => ({ id: J[template], createdAt: daysAgo(20), ownerId: CURRENT_USER_ID, template, name: TEMPLATES[template].name,
  goal: TEMPLATES[template].goal, stages: TEMPLATES[template].stages, limits: LIMITS, starts: TEMPLATES[template].starts, status: 'live', ...extra })
export const seedJourneys = () => [journeyOf('newlogo', { sequenceId: SEQUENCE_IDS.s1 }), journeyOf('renewal')]

/* New journey (Proposed, 19 Oct 2026): a user makes a journey from a template. A New logo journey always has a sequence: its Reach
   stage enrols every run's contacts in it, so step 1 waits in Review. The sequence is a new one made for the journey (default) or
   an existing one. Renewal journeys send their emails from their stages (Value recap), so they have no sequence. */
export const DEFAULT_STEPS = [
  { channel: 'Email', day: 1, mode: 'manual', subject: 'Quick idea for your team' },
  { channel: 'LinkedIn', day: 3, mode: 'auto', subject: 'Connection request with note' },
  { channel: 'Email', day: 6, mode: 'auto', subject: 'Following up' },
  { channel: 'Call', day: 9, mode: 'manual', subject: 'Call with a short script' },
]
export function newJourney(s, { name, template, goal, sequenceId }) {
  const t = TEMPLATES[template] || TEMPLATES.newlogo
  return { id: newId('jny'), createdAt: new Date().toISOString(), ownerId: s.user?.Id || CURRENT_USER_ID, template, name: name || t.name,
    goal: { ...t.goal, ...(goal ? { text: goal } : {}) }, stages: t.stages, limits: LIMITS, starts: t.starts, status: 'live', ...(hasRhythm({ template }) ? { sequenceId } : {}) }
}
/* Every rhythm lives in a journey (19 Oct 2026, journeys refactor). A sequence that no journey uses (an outbound run's, one made before journeys,
   a seeded one) gets a Simple outreach play with its name, and 1 run per account its people are enrolled from, so the Board shows
   them. Idempotent: returns s itself when every sequence already has a play. Runs read the enrolment's state: active is Working,
   a reply or booking is Replied, finished or removed is ended. */
export function ensurePlays(s) {
  const used = new Set((s.journeys || []).map(j => j.sequenceId).filter(Boolean))
  const orphans = (s.sequences || []).filter(q => !used.has(q.id))
  if (!orphans.length) return s
  const plays = [], runs = []
  for (const q of orphans) {
    const j = { ...newJourney(s, { name: q.name, template: 'outreach', sequenceId: q.id }), createdAt: q.createdAt || null, ownerId: q.ownerId || s.user?.Id, status: q.active === false ? 'paused' : 'live', fromSequence: true }
    plays.push(j)
    const byAcct = new Map()
    for (const e of (s.enrollments || []).filter(e => e.sequenceId === q.id)) {
      const acct = personById(e.whoId)?.AccountId || personById(e.whoId)?.raya?.accountId || null
      if (!acct) continue
      byAcct.set(acct, [...(byAcct.get(acct) || []), e])
    }
    for (const [accountId, ens] of byAcct) {
      const replied = ens.find(e => ['replied', 'interested', 'booked'].includes(e.status)), open = ens.some(e => ['active', 'paused'].includes(e.status))
      const outcome = replied ? { kind: 'replied', line: OUTCOME.replied } : open ? null : { kind: ens.some(e => e.reply?.kind === 'unsubscribe') ? 'unsubscribed' : 'no_reply', line: OUTCOME.no_reply }
      runs.push({ id: newId('jrn'), createdAt: q.createdAt || null, ownerId: j.ownerId, journeyId: j.id, accountId, dealId: null, whoIds: ens.map(e => e.whoId), enrollmentIds: ens.map(e => e.id), sequenceId: q.id,
        status: outcome ? (outcome.kind === 'replied' ? 'done' : 'ended') : 'active', stageId: 'reach', startedAt: ens[0].enrolledAt || null, nextAt: null, endedAt: null, due: null, meetingAt: null, outcome,
        log: [{ id: newId('jlg'), at: ens[0].enrolledAt || null, day: null, kind: 'stage', stageId: 'reach', by: 'sachin', text: `Moved into a journey from the ${q.name} sequence.` }] })
    }
  }
  return { ...s, journeys: [...(s.journeys || []), ...plays], journeyRuns: [...runsOf(s), ...runs] }
}

/* Describe a journey (19 Oct 2026): 'Start a journey: book demos with new CROs at Series B companies'. Raya reads the goal with word
   rules (data/plays.js suggest, the same reader the shared plays use), picks a template, and proposes the accounts that pass the
   filters, each filter with its reason. No model: what it cannot filter on, it says. Accounts already in an open run of a journey with
   the same template are left out. Returns { name, goal, template, accountIds, reasons, leftOut }. */
export const isJourneyAsk = t => /^\s*(start|create|new|build|set up|make)\s+(a\s+)?journey\b/i.test(t || '')
export const journeyGoalOf = t => String(t || '').replace(/^\s*(start|create|new|build|set up|make)\s+(a\s+)?journey\b\s*(to|for|that|:|-)?\s*/i, '').trim()
export function proposeJourney(s, goal) {
  const t = goal.toLowerCase()
  const template = /renew|churn|retain|renewal|expansion|upsell/.test(t) ? 'renewal' : /\b(reply|replies|intro|introduce|outreach|warm up|reach out)\b/.test(t) && !/\b(demo|meeting|book|deal|close|win)\b/.test(t) ? 'outreach' : 'newlogo'
  let pool, reasons
  if (template === 'renewal') { pool = CUSTOMERS_LIST(); reasons = ['Renewals start from your customers.'] }
  else { const plan = suggest(goal); pool = accountsFor(plan); reasons = plan.columns.filter(c => plan.filters.some(f => f.col === c.id)).map(c => c.reason) }
  const busy = new Set(runsOf(s).filter(r => isOpen(r) && journeyById(s, r.journeyId)?.template === template).map(r => r.accountId))
  const accountIds = pool.map(a => a.Id).filter(id => !busy.has(id)), leftOut = pool.filter(a => busy.has(a.Id)).map(a => a.Name)
  const name = goal.length > 40 ? goal.slice(0, 40).replace(/\s+\S*$/, '') : goal
  return { name: name ? name[0].toUpperCase() + name.slice(1) : TEMPLATES[template].name, goal, template, accountIds, reasons, leftOut }
}

// Where each run's people are in the journey's sequence: { [stepId]: count } over open runs' active enrolments.
export function stepCounts(s, j) {
  const runs = runsFor(s, j.id).filter(isOpen), ids = new Set(runs.flatMap(r => r.enrollmentIds || []))
  const out = {}
  for (const e of s.enrollments || []) if (ids.has(e.id) && ['active', 'paused'].includes(e.status) && e.currentStepId) out[e.currentStepId] = (out[e.currentStepId] || 0) + 1
  return out
}

/* ---------- Seed runs (Demo) ----------
   Sample runs on the seeded accounts: 4 open deals, 2 won, 2 lost, 2 renewals. Every line restates seed data (deal stage, activity,
   contacts, contract dates, escalations); the reply texts are the cadence.js seed scripts. Dates come from the seed where it has them
   (opportunity activity, contract start as the won date). Where it never gave one (Pellam, Tidewater), the run shows Day N, not a date. */
const C = Object.fromEntries([...CONTACTS, ...OTHER_CONTACTS].map(p => [p.Name.split(' ')[0].toLowerCase(), p.Id]))
const contractOf = accountId => CONTRACTS.find(x => x.AccountId === accountId)
const daysSince = ymd => ymd ? Math.round((Date.now() - T(ymd + 'T09:00')) / DAY) : null
function seedRun(n, { journeyId, accountId, dealId = null, whoIds = [], status, stageId, ago = null, events, outcome = null, due = null, meetingAt = null }) {
  const start = ago != null ? T(daysAgo(ago)) : null
  const log = events.map(([day, kind, stage, by, text, rule, tag], i) => ({ id: sid('jlg', n * 100 + i), at: start != null ? iso(start + day * DAY) : null, day: start != null ? null : day, kind, stageId: stage, by, text, ...(rule ? { rule } : {}), ...(tag ? { tag } : {}) }))
  const last = log[log.length - 1]
  return { id: sid('jrn', n), createdAt: start != null ? iso(start) : null, ownerId: CURRENT_USER_ID, journeyId, accountId, dealId, whoIds, enrollmentIds: [], status, stageId,
    startedAt: start != null ? iso(start) : null, nextAt: null, endedAt: ['done', 'ended'].includes(status) ? last.at : null, due, meetingAt, outcome, log, seeded: true }
}
export function seedRuns() {
  const ridge = daysSince(contractOf(AC.ridgeview)?.StartDate), sable = daysSince(contractOf(AC.sable)?.StartDate)
  const corvidEnd = contractOf(AC.corvid)?.EndDate, brightEnd = contractOf(AC.brightline)?.EndDate
  const corvidEsc = CASES.filter(x => x.AccountId === AC.corvid).length
  return [
    // Open pipeline.
    seedRun(1, { journeyId: J.newlogo, accountId: AC.acme, dealId: O.o1, whoIds: [C.ron, C.priya], status: 'waiting', stageId: 'commit', ago: 40, events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Acme Corp. Ron Blankfield and Priya Natarajan added to NY AI Startup CTOs.'],
      [1, 'signal', 'reach', 'rule', 'Ron replied: "Sounds interesting. Are you free next week for 30 minutes?" Read as Interested.'],
      [1, 'decision', 'meet', 'rule', 'Moved to Meet. Times proposed to Ron.', 'Interested reply → Meet'],
      [26, 'signal', 'meet', 'rule', 'Pricing call with Ron held. Agreed on a 3-year term.'],
      [26, 'decision', 'commit', 'rule', 'Moved to Commit. Follow-up drafted for your approval.', 'Meeting held → Commit'],
      [29, 'signal', 'commit', 'rule', 'Priya: "Procurement will need the full security pack."'],
      [29, 'decision', 'commit', 'gagan', 'Next step set: send the security pack to Priya. Waiting on you.', 'Material asked → task for a person'],
    ], due: { kind: 'task', text: 'Send the security pack to Priya', since: daysAgo(11) } }),
    seedRun(2, { journeyId: J.newlogo, accountId: AC.limon, dealId: O.o2, whoIds: [C.lena], status: 'waiting', stageId: 'engage', ago: 60, events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Limon Industries. Lena Morris added to New CRO welcome.'],
      [6, 'signal', 'reach', 'rule', 'Lena replied: "Happy to chat. Send me a time that works." Read as Interested.'],
      [6, 'decision', 'meet', 'rule', 'Moved to Meet. Times proposed to Lena.', 'Interested reply → Meet'],
      [12, 'decision', 'commit', 'rule', 'Discovery held. Moved to Commit, proposal sent.', 'Meeting held → Commit'],
      [37, 'signal', 'commit', 'rule', '3 emails to Lena Morris, no reply.'],
      [39, 'signal', 'commit', 'rule', 'Meeting "Proposal review" cancelled.'],
      [39, 'decision', 'engage', 'rule', 'Moved back to Engage. Inbound Responder drafted a re-engage email with the forecasting case study.', 'Meeting cancelled and no reply for 2 weeks → back to Engage'],
    ], due: { kind: 'task', text: 'Approve the re-engage email to Lena with the forecasting case study', since: daysAgo(21) } }),
    seedRun(3, { journeyId: J.newlogo, accountId: AC.northstar, dealId: O.o3, whoIds: [C.maya], status: 'waiting', stageId: 'meet', ago: 25, events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Northstar Bio. Maya Reeves added to New CRO welcome.'],
      [9, 'signal', 'reach', 'rule', 'Maya replied asking for a demo. Read as Interested.'],
      [9, 'decision', 'meet', 'rule', 'Moved to Meet. Times proposed to Maya.', 'Interested reply → Meet'],
      [18, 'signal', 'meet', 'rule', 'Discovery recap call with Maya held. Next: agree pilot success criteria.'],
      [18, 'decision', 'meet', 'neel', 'Second meeting needed for pilot criteria. Times proposed.', 'Open next step needs a meeting → stay in Meet'],
    ], due: { kind: 'task', text: 'Book the pilot criteria meeting with Maya', since: daysAgo(7) } }),
    seedRun(4, { journeyId: J.newlogo, accountId: AC.helix, dealId: O.o4, whoIds: [C.sam], status: 'waiting', stageId: 'meet', ago: 12, events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Helix Data from a funding signal (Series B). Sam Whitaker added to NY AI Startup CTOs.', null, 'Started from a buying signal'],
      [8, 'action', 'reach', 'sachin', 'Intro sent: congrats on the Series B.'],
      [9, 'signal', 'reach', 'rule', 'Sam booked a call from the rhythm.'],
      [9, 'decision', 'meet', 'rule', 'Moved to Meet. Deal moved to Discovery.', 'Meeting booked → Meet'],
    ], due: { kind: 'task', text: 'Book the technical deep dive with Sam', since: daysAgo(3) } }),
    // Won.
    seedRun(5, { journeyId: J.newlogo, accountId: AC.ridgeview, dealId: O.h1, whoIds: [C.paula], status: 'done', stageId: 'commit', ago: ridge != null ? ridge + 60 : null, events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Ridgeview Analytics. Paula Hart added.'],
      [3, 'decision', 'meet', 'rule', 'Paula replied Interested. Moved to Meet.', 'Interested reply → Meet'],
      [10, 'decision', 'commit', 'rule', 'Discovery held (10 days). Moved to Commit.', 'Meeting held → Commit'],
      [38, 'signal', 'commit', 'rule', 'Evaluation 16 days, proposal 12 days.'],
      [60, 'outcome', 'commit', 'rule', 'Closed Won after 22 days in Negotiation. Goal met.', 'Deal Closed Won → done'],
    ], outcome: { kind: 'won', line: 'Closed Won' } }),
    seedRun(6, { journeyId: J.newlogo, accountId: AC.sable, dealId: O.h4, whoIds: [C.nora], status: 'done', stageId: 'commit', ago: sable != null ? sable + 71 : null, events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Sable Robotics. Nora Vance added.'],
      [4, 'decision', 'meet', 'rule', 'Nora replied Interested. Moved to Meet.', 'Interested reply → Meet'],
      [15, 'decision', 'commit', 'rule', 'Discovery held (15 days). Pilot scoped. Moved to Commit.', 'Meeting held → Commit'],
      [71, 'outcome', 'commit', 'rule', 'Closed Won after 25 days in Negotiation. Goal met.', 'Deal Closed Won → done'],
    ], outcome: { kind: 'won', line: 'Closed Won' } }),
    // Lost. The seed gave no close dates: Day N only.
    seedRun(7, { journeyId: J.newlogo, accountId: AC.pellam, dealId: O.h3, whoIds: [C.marta], status: 'ended', stageId: 'commit', events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Pellam Logistics. Marta Ruiz added.'],
      [30, 'decision', 'meet', 'rule', 'Marta replied after 30 days in Lead Staging. Moved to Meet.', 'Interested reply → Meet'],
      [39, 'decision', 'commit', 'rule', 'Discovery held (9 days). Moved to Commit.', 'Meeting held → Commit'],
      [73, 'outcome', 'commit', 'rule', 'Closed Lost after 13 days in Proposal. No loss reason logged.', 'Deal Closed Lost → ended'],
    ], outcome: { kind: 'lost', line: 'Closed Lost' } }),
    seedRun(8, { journeyId: J.newlogo, accountId: AC.tidewater, dealId: O.h5, whoIds: [], status: 'ended', stageId: 'engage', events: [
      [0, 'stage', 'reach', 'sachin', 'Started for Tidewater Media. No verified contact, so the rhythm ran on the lead.'],
      [26, 'decision', 'engage', 'rule', 'Reply after 26 days in Lead Staging. Moved to Engage.', 'Reply → Engage'],
      [38, 'outcome', 'engage', 'rule', 'Closed Lost in Discovery, before a meeting. No loss reason logged.', 'Deal Closed Lost → ended'],
    ], outcome: { kind: 'lost', line: 'Closed Lost' } }),
    // Renewals.
    seedRun(9, { journeyId: J.renewal, accountId: AC.corvid, whoIds: [C.elliot], status: 'waiting', stageId: 'health', ago: 2, events: [
      [0, 'stage', 'health', 'isha', `Started: Corvid Health's contract ends ${corvidEnd || '<TBD: source>'}.`],
      [0, 'signal', 'health', 'rule', `Active seats fell from 22 to 14 last month. ${corvidEsc} open escalations.`],
      [0, 'decision', 'health', 'isha', 'Flagged as at risk. Health check waits for you before the value recap.', 'Usage drop or open escalation → a person reviews first'],
    ], due: { kind: 'task', text: 'Review Corvid Health: usage down, 2 escalations open', since: daysAgo(2) } }),
    seedRun(10, { journeyId: J.renewal, accountId: AC.brightline, dealId: O.o5, whoIds: [C.ines], status: 'waiting', stageId: 'recap', ago: 18, events: [
      [0, 'stage', 'health', 'isha', `Started: Brightline Health's contract ends ${brightEnd || '<TBD: source>'}. Renewal and upsell deal open.`],
      [3, 'signal', 'health', 'rule', 'Ines Duarte promoted to Head of RevOps. Budget owner may have changed.'],
      [11, 'signal', 'health', 'rule', 'QBR with Ines held. Active seats 41 of 60, down from 52.'],
      [11, 'decision', 'recap', 'rule', 'Health check done. Moved to Value recap.', 'Health check done → Value recap'],
      [11, 'decision', 'recap', 'isha', 'Recap waits until the new budget owner is confirmed.', 'Champion changed role → confirm the buyer first'],
    ], due: { kind: 'task', text: 'Confirm the new budget owner after Ines’s promotion', since: daysAgo(7) } }),
  ]
}

/* ---------- Reading ---------- */
export const journeysOf = s => Array.isArray(s?.journeys) ? s.journeys : []
export const runsOf = s => Array.isArray(s?.journeyRuns) ? s.journeyRuns : []
export const journeyById = (s, id) => journeysOf(s).find(j => j.id === id) || null
export const runById = (s, id) => runsOf(s).find(r => r.id === id) || null
export const runsFor = (s, journeyId) => runsOf(s).filter(r => r.journeyId === journeyId)
export const runsAt = (s, accountId) => runsOf(s).filter(r => r.accountId === accountId)
export const openRun = (s, journeyId, accountId) => runsOf(s).find(r => r.journeyId === journeyId && r.accountId === accountId && !['done', 'ended'].includes(r.status)) || null
export const stageOf = (j, stageId) => j?.stages.find(x => x.id === stageId) || null
export const stageIndex = (j, stageId) => Math.max(0, (j?.stages || []).findIndex(x => x.id === stageId))
export const STATUS = { active: 'Working', waiting: 'Needs you', parked: 'Parked', done: 'Done', ended: 'Ended' }
export const OUTCOME = { replied: 'Replied', won: 'Closed Won', lost: 'Closed Lost', renewed: 'Renewed', churned: 'Churned', no_reply: 'No reply', unsubscribed: 'Unsubscribed' }
export const isOpen = r => !['done', 'ended'].includes(r.status)
// The bucket a run sits in on the Journeys page: open pipeline, won, lost.
export const bucketOf = r => ['won', 'renewed', 'replied'].includes(r.outcome?.kind) ? 'won' : isOpen(r) ? 'open' : 'lost'
// A sequence step due for a run's people (Reach): 'Step 2 due for Maya Reeves: LinkedIn task'. s is optional (older callers pass r only).
function seqDue(s, r) {
  if (!s || r.stageId !== 'reach') return null
  const e = (s.enrollments || []).find(x => (r.enrollmentIds || []).includes(x.id) && x.due && x.status === 'active')
  if (!e) return null
  const steps = (s.sequences || []).find(q => q.id === e.sequenceId)?.steps || [], i = steps.findIndex(x => x.id === e.due.stepId), st = steps[i]
  return `Step ${i + 1} due for ${displayName(personById(e.whoId)) || 'a contact'}: ${st?.channel === 'Email' ? 'email in Review' : st?.channel === 'Call' ? 'call' : 'LinkedIn task'}`
}
export const nextLine = (r, s) => r.due?.text || seqDue(s, r) || (r.status === 'parked' && r.nextAt ? `Parked until ${fmtTime(r.nextAt)}` : isOpen(r) ? 'Raya is working. Nothing waits on you.' : r.outcome ? OUTCOME[r.outcome.kind] : '')
export const whenOf = x => x.at ? fmtTime(x.at) : x.day != null ? `Day ${x.day}` : 'Date not recorded'

/* ---------- Changing runs (reducer helpers) ---------- */
const mapRun = (s, id, f) => ({ ...s, journeyRuns: runsOf(s).map(r => r.id === id ? f(r) : r) })
const line = (s, r, kind, by, text, rule, stageId) => ({ id: newId('jlg'), at: clockIso(s), day: null, kind, stageId: stageId || r.stageId, by, text, ...(rule ? { rule } : {}) })
const push = (s, r, ...entries) => ({ ...r, log: [...r.log, ...entries] })
export const contactsAt = accountId => CONTACTS.filter(p => p.AccountId === accountId && p.raya?.fit && p.raya?.emailVerified)

// New runs for these accounts. Accounts with an open run on this journey are skipped. Returns { s, made: [run], whoIds: [] }.
export function startRuns(s, journeyId, accountIds, from = 'Added by you', opts = {}) {
  const j = journeyById(s, journeyId)
  if (!j) return { s, made: [], whoIds: [] }
  const made = []
  for (const accountId of accountIds) {
    if (openRun(s, journeyId, accountId) || made.some(r => r.accountId === accountId)) continue
    const at = clockIso(s), first = j.stages[0], whoIds = opts.people?.[accountId] || (hasRhythm(j) ? contactsAt(accountId).map(p => p.Id) : contactsAt(accountId).slice(0, 1).map(p => p.Id))
    const deal = (s.opps || []).find(o => o.AccountId === accountId && !o.IsClosed)
    const r0 = { id: newId('jrn'), createdAt: new Date().toISOString(), ownerId: s.user?.Id || CURRENT_USER_ID, journeyId, accountId, dealId: deal?.Id || null, whoIds, enrollmentIds: [], sequenceId: opts.sequenceId || j.sequenceId || null,
      status: 'active', stageId: first.id, startedAt: at, nextAt: null, endedAt: null, due: null, meetingAt: null, outcome: null, log: [] }
    const names = whoIds.map(id => displayName(personById(id))).join(' and ')
    let r = push(s, r0, { ...line(s, r0, 'stage', first.teammateId, `Started for ${accountName(accountId)} (${from}).${names ? ` ${names} added.` : ''}`), ...(/^Signal play/.test(from) ? { tag: 'Started from a buying signal' } : {}) })
    if (hasRhythm(j) && !whoIds.length) r = { ...push(s, r, line(s, r, 'decision', 'rule', 'No verified contact at this account.', 'No contact → a person adds one')), status: 'waiting', due: { kind: 'task', text: 'Add a verified contact to start the sequence', since: at } }
    if (j.template === 'renewal') r = healthCheck(s, r)
    made.push(r)
  }
  return { s: made.length ? { ...s, journeyRuns: [...made, ...runsOf(s)] } : s, made, whoIds: made.flatMap(r => hasRhythm(j) ? r.whoIds : []) }
}

/* After a New logo start enrols its people (store.jsx journeyStart): say what happened. Step 1 drafts in Review, or nobody could be
   enrolled (already in another sequence, or no verified email), in which case the run waits for a person to add a contact.
   why: { [runId]: the left-out sentence from outbound.js enrollLeftOut }. */
export function afterEnroll(s, runIds, seqId, why = {}) {
  let n = s
  for (const id of runIds) {
    const r = runById(n, id)
    if (!r || r.stageId !== 'reach' || !r.whoIds.length) continue
    const k = (n.drafts || []).filter(d => d.sequenceId === seqId && d.status === 'pending' && r.whoIds.includes(d.whoId)).length
    n = mapRun(n, id, x => k
      ? push(n, x, line(n, x, 'action', 'sachin', `Step 1 for ${k === 1 ? '1 person waits' : k + ' people wait'} in Review.`))
      : { ...push(n, x, line(n, x, 'decision', 'rule', `Nobody could be enrolled. ${why[id] || 'They are already in another journey.'}`, 'Nobody enrolled → a person adds a contact')),
          status: 'waiting', due: { kind: 'task', text: 'Add a contact who is not in another journey', since: clockIso(n) } })
  }
  return n
}

function healthCheck(s, r) {
  const a = accountById(r.accountId), u = a?.raya?.usage, esc = CASES.filter(x => x.AccountId === r.accountId && x.IsEscalated && !x.IsClosed).length
  const drop = u && u.activeThisMonth < u.activeLastMonth
  const facts = [u ? `Active seats ${u.activeLastMonth} last month, ${u.activeThisMonth} this month, of ${u.seats}.` : 'No usage data.', esc ? `${esc} open escalation${esc === 1 ? '' : 's'}.` : 'No open escalations.'].join(' ')
  const n = push(s, r, line(s, r, 'signal', 'rule', facts))
  return { ...push(s, n, line(s, n, 'decision', 'isha', drop || esc ? 'Flagged as at risk. Waits for you before the recap.' : 'Healthy. Waits for your quick look before the recap.', drop || esc ? 'Usage drop or open escalation → a person reviews first' : 'Every health check → a person confirms')),
    status: 'waiting', due: { kind: 'task', text: `Review ${a?.Name || 'the account'}: ${drop || esc ? 'at risk' : 'looks healthy'}`, since: clockIso(s) } }
}

const moveTo = (s, r, stageId, text, rule) => { const j = journeyById(s, r.journeyId), st = stageOf(j, stageId); return push(s, { ...r, stageId }, line(s, r, 'decision', 'rule', text, rule, stageId), line(s, r, 'stage', st?.teammateId || 'rule', `${st?.name || stageId} stage starts.`, null, stageId)) }
const finish = (s, r, kind, text, rule) => ({ ...push(s, r, line(s, r, 'outcome', 'rule', text, rule)), status: ['won', 'renewed'].includes(kind) ? 'done' : 'ended', endedAt: clockIso(s), due: null, nextAt: null, outcome: { kind, line: OUTCOME[kind] } })

function draftFor(s, r, kind, subject, body) {
  const who = personById(r.whoIds[0]), j = journeyById(s, r.journeyId)
  return { id: newId('drf'), ownerId: s.user?.Id || CURRENT_USER_ID, origin: 'journey', journeyRunId: r.id, journeyKind: kind, teammateId: stageOf(j, r.stageId)?.teammateId,
    status: 'pending', createdAt: clockIso(s), whoId: who?.Id || null, whatId: r.accountId, toAddress: who?.Email || '', subject, body: `Hi ${(displayName(who) || 'there').split(' ')[0]},\n\n${body}\n\n${s.user?.Name || ''}`.trim() }
}
const withDraft = (s, r, d, text, then) => ({ s: { ...s, drafts: [d, ...(s.drafts || [])] }, r: { ...r, status: 'waiting', due: { kind: 'draft', draftId: d.id, text, since: clockIso(s), then } } })
function times(s) {
  try { const t = freeSlots(s, nextWeek(), { count: 3 }); if (t.length) return t.map(x => fmtTime(x)).join(', ') } catch {}
  return 'a few times next week'
}

/* A task on a run marked done (or skipped) by the user. Moves the run on by the stage's rule. */
export function taskDone(s, runId, skip) {
  const r0 = runById(s, runId)
  if (!r0?.due || r0.due.kind !== 'task') return s
  const j = journeyById(s, r0.journeyId)
  let r = { ...push(s, r0, line(s, r0, 'action', 'you', `${skip ? 'Skipped' : 'Done'}: ${r0.due.text}.`)), due: null, status: 'active' }
  // Run cap: Done allows RUNS_PER_ACCOUNT more runs; Skip parks the account.
  if (r0.due.cap) return mapRun(s, r.id, () => skip ? { ...push(s, r, line(s, r, 'decision', 'rule', `Parked for ${PARK_DAYS} days at the run cap.`, 'Run cap skipped → park')), status: 'parked', nextAt: iso(clockOf(s) + PARK_DAYS * DAY) } : { ...r, capRaises: (r0.capRaises || 0) + 1 })
  if (j?.template === 'renewal') {
    if (r.stageId === 'health') { r = moveTo(s, r, 'recap', 'Health check done. Moved to Value recap.', 'Health check done → Value recap'); const x = withDraft(s, r, draftFor(s, r, 'recap', 'What your team got from Raya this year', 'Before your renewal, here is a short recap of what your team did with Raya this year, and what we would focus on next.'), 'Approve the value recap email'); return mapRun(x.s, r.id, () => x.r) }
    if (r.stageId === 'recap') { r = moveTo(s, r, 'commercials', 'Recap handled. Moved to Commercials.', 'Recap sent → Commercials'); return mapRun(s, r.id, () => ({ ...r, status: 'waiting', due: { kind: 'task', text: 'Send the renewal quote (pricing is always a person)', since: clockIso(s) } })) }
    if (r.stageId === 'commercials') { r = moveTo(s, r, 'signed', 'Quote sent. Moved to Signed.', 'Quote sent → Signed'); return mapRun(s, r.id, () => ({ ...r, status: 'waiting', due: { kind: 'task', text: 'Mark signed when the order form is back', since: clockIso(s) } })) }
    if (r.stageId === 'signed') return mapRun(s, r.id, () => finish(s, r, 'renewed', 'Renewal signed. Goal met.', 'Signed → done'))
  }
  if (hasRhythm(j)) {
    // Engage: you read the reply or added who they named. Done moves to Meet with times to approve; Skip parks it.
    if (r.stageId === 'engage') {
      if (skip) return mapRun(s, r.id, () => ({ ...push(s, r, line(s, r, 'decision', 'rule', `Parked for ${PARK_DAYS} days.`, 'Skipped in Engage → park')), status: 'parked', nextAt: iso(clockOf(s) + PARK_DAYS * DAY) }))
      r = moveTo(s, r, 'meet', 'Moved to Meet. Meeting Coordinator drafted times.', 'Engage task done → Meet')
      const x = withDraft(s, r, draftFor(s, r, 'times', 'Times for next week', `Here are times that work on my side: ${times(s)}. Pick one and I will send the invite.`), 'Approve the times email', 'Book the meeting yourself')
      return mapRun(x.s, r.id, () => x.r)
    }
    // Reach: you added a contact. Enrol them from the sequence; the run attaches the enrolment when step 1 is sent.
    if (r.stageId === 'reach') return mapRun(s, r.id, () => ({ ...push(s, r, line(s, r, 'action', 'you', 'Add them from People with Add to journey. This run picks them up when step 1 is sent.')), status: 'active', due: { kind: 'wait', text: 'Waiting for step 1 to be sent', since: clockIso(s) } }))
    // Meet: you booked it yourself. The meeting is tomorrow on the Raya clock (Demo).
    if (r.stageId === 'meet' && !skip) { const at = iso(clockOf(s) + DAY); return mapRun(s, r.id, () => ({ ...push(s, r, line(s, r, 'signal', 'rule', `Meeting booked for ${fmtTime(at)}.`)), meetingAt: at, due: { kind: 'wait', text: `Meeting on ${fmtTime(at)}`, since: clockIso(s) } })) }
    // Commit: the next step is done. Deal Manager watches the deal.
    if (r.stageId === 'commit') return mapRun(s, r.id, () => ({ ...r, due: { kind: 'wait', text: 'Waiting for the deal to move in the CRM', since: clockIso(s) } }))
  }
  return mapRun(s, r.id, () => r)
}
// The user ends a run by hand: won, lost, churned.
export function endRun(s, runId, kind) {
  const r = runById(s, runId)
  return r && isOpen(r) ? mapRun(s, runId, () => finish(s, r, kind, `${OUTCOME[kind]}, marked by you.`, 'Marked by you')) : s
}

/* ---------- The tick ----------
   Reads signals from state and lets the rules move each open run. Returns s itself when nothing changed. Signals read here:
   enrollment replies and endings (cadence.js), journey draft approvals and skips (Review), the deal closing in the CRM (state.opps),
   the meeting time passing, and park dates. */
const REPLY_RULES = {
  interested: ['meet', 'Interested reply → Meet'],
  not_now: ['park', 'Not now → park'],
  referral: ['engage', 'Referral → a person adds who they named'],
  other: ['engage', 'Reply Raya cannot read → a person reads it'],
  unsubscribe: ['end', 'Unsubscribe → end'],
}
export function tick(s) {
  if (!runsOf(s).length) return s
  const now = clockOf(s)
  let n = s, changed = false
  for (const r0 of runsOf(s)) {
    if (!isOpen(r0)) continue
    let r = runById(n, r0.id)
    const j = journeyById(n, r.journeyId)
    if (!j || j.status === 'paused') continue
    const set = (next, ns = n) => { n = mapRun(ns, r.id, () => next); r = next; changed = true }
    // Run cap: past RUNS_PER_ACCOUNT teammate actions (times the raises a person allowed), the run waits with a task for a person.
    // It never interrupts a draft waiting in Review. Done allows RUNS_PER_ACCOUNT more; Skip parks the account (taskDone).
    const used = r.log.filter(x => x.kind === 'action' && x.by && x.by !== 'you').length
    if (r.due?.cap) continue
    if (used >= RUNS_PER_ACCOUNT * (1 + (r.capRaises || 0)) && (!r.due || r.due.kind === 'wait')) {
      set({ ...push(n, r, line(n, r, 'decision', 'rule', `${used} teammate runs on this account. Waiting for you before it uses more credits.`, 'Run cap reached → a person decides')), status: 'waiting', due: { kind: 'task', cap: true, text: `Allow ${RUNS_PER_ACCOUNT} more runs on this account`, since: clockIso(n) } }); continue
    }
    // The deal closed in the CRM: the strongest signal, any stage.
    const deal = r.dealId ? (n.opps || []).find(o => o.Id === r.dealId) : (n.opps || []).find(o => o.AccountId === r.accountId && o.IsClosed && T(o.raya?.closedAt) >= T(r.startedAt))
    if (deal?.IsClosed && j.template === 'newlogo') {
      // The loss reason and the close note from the CRM go on the record, so win/loss can count them.
      const why = deal.raya?.lossReason, note = deal.raya?.closeNote
      const sig = { ...line(n, r, 'signal', 'rule', `Deal moved to ${deal.StageName} in the CRM.${why ? ` Loss reason: ${why}.` : ''}${note ? ` Note: "${note}"` : ''}`), ...(why ? { tag: 'Loss reason: ' + why } : {}) }
      set(finish(n, push(n, r, sig), deal.IsWon ? 'won' : 'lost', deal.IsWon ? 'Closed Won. Goal met.' : 'Closed Lost.', deal.IsWon ? 'Deal Closed Won → done' : 'Deal Closed Lost → ended')); continue
    }
    // Parked: wake on the park date.
    if (r.status === 'parked' && T(r.nextAt) <= now) { set({ ...push(n, r, line(n, r, 'decision', 'rule', 'Park date reached. Inbound Responder picks it up again.', 'Park ends → Engage')), status: 'waiting', nextAt: null, due: { kind: 'task', text: 'Check in again: they asked for later', since: clockIso(n) } }); continue }
    // A journey draft was decided in Review.
    if (r.due?.kind === 'draft') {
      const d = (n.drafts || []).find(x => x.id === r.due.draftId)
      if (d && d.status === 'sent') {
        const kind = d.journeyKind
        let next = { ...push(n, r, line(n, r, 'action', 'you', `Approved and sent: ${d.subject}.`)), due: null, status: 'active' }
        if (kind === 'times') next = { ...push(n, next, line(n, next, 'action', 'neel', 'Times sent. Meeting Coordinator watches for the booking.')), status: 'waiting', due: { kind: 'wait', text: 'Waiting for them to pick a time', since: clockIso(n) } }
        if (kind === 'followup') next = { ...push(n, next, line(n, next, 'action', 'gagan', 'Follow-up sent. Deal Manager watches the deal for its next stage.')), due: { kind: 'wait', text: 'Waiting for the deal to move in the CRM', since: clockIso(n) } }
        if (kind === 'recap') next = { ...moveTo(n, next, 'commercials', 'Recap sent. Moved to Commercials.', 'Recap sent → Commercials'), status: 'waiting', due: { kind: 'task', text: 'Send the renewal quote (pricing is always a person)', since: clockIso(n) } }
        set(next); continue
      }
      if (d && d.status === 'skipped') { set({ ...push(n, r, line(n, r, 'decision', 'rule', `You skipped "${d.subject}". It is yours now.`, 'Skipped draft → task for a person')), status: 'waiting', due: { kind: 'task', text: r.due.then || 'Handle this step yourself', since: clockIso(n) } }); continue }
    }
    // Meet: a time was picked (Demo: 1 day after the times email, on the Raya clock), then the meeting passes.
    if (r.stageId === 'meet' && r.due?.kind === 'wait' && !r.meetingAt && T(r.due.since) + DAY <= now) {
      const at = iso(T(r.due.since) + 3 * DAY)
      set({ ...push(n, r, line(n, r, 'signal', 'rule', `Meeting booked for ${fmtTime(at)}.`)), meetingAt: at, status: 'active', due: { kind: 'wait', text: `Meeting on ${fmtTime(at)}`, since: clockIso(n) } }); continue
    }
    if (r.stageId === 'meet' && r.meetingAt && T(r.meetingAt) <= now) {
      const moved = { ...push(n, r, line(n, r, 'signal', 'rule', 'Meeting held.')), meetingAt: null }
      const next = moveTo(n, moved, 'commit', 'Moved to Commit. Follow-up drafted for your approval.', 'Meeting held → Commit')
      const x = withDraft(n, next, draftFor(n, next, 'followup', 'Thanks for the time today', 'Thanks for the time today. Here is what I heard, and the next step we agreed. Shall I send the proposal this week?'), 'Approve the follow-up email', 'Send the follow-up yourself')
      set(x.r, x.s); continue
    }
    // Reach: attach the enrolments the step-1 batch made, then read replies and endings.
    const seqId = r.sequenceId || j.sequenceId
    if (r.stageId === 'reach' && seqId) {
      const mine = (n.enrollments || []).filter(e => e.sequenceId === seqId && (r.whoIds.includes(e.whoId) || personById(e.whoId)?.AccountId === r.accountId) && T(e.enrolledAt || e.createdAt) >= T(r.createdAt) - 1000)
      const add = mine.filter(e => !r.enrollmentIds.includes(e.id))
      if (add.length) set(push(n, { ...r, status: 'active', due: null, whoIds: [...new Set([...r.whoIds, ...add.map(e => e.whoId)])], enrollmentIds: [...r.enrollmentIds, ...add.map(e => e.id)] }, line(n, r, 'action', 'sachin', `Step 1 sent to ${add.length === 1 ? displayName(personById(add[0].whoId)) : add.length + ' people'}. The sequence runs the later steps.`)))
      const ens = (n.enrollments || []).filter(e => r.enrollmentIds.includes(e.id))
      const replied = ens.find(e => e.reply && e.reply.kind !== 'ooo')
      if (replied) {
        const who = displayName(personById(replied.whoId)), [to, rule] = REPLY_RULES[replied.reply.kind] || REPLY_RULES.other
        let next = push(n, r, line(n, r, 'signal', 'rule', `${who} replied: "${replied.reply.text}"`))
        if (to === 'end') { set(finish(n, next, 'unsubscribed', `${who} asked to be removed.`, rule)); continue }
        // Simple outreach has no later stages: any other reply ends the run as Replied and it is yours from here.
        if (j.template === 'outreach') { set(finish(n, next, 'replied', `${who} replied. It is yours from here.`, 'Reply → yours')); continue }
        if (to === 'park') { set({ ...moveTo(n, next, 'engage', `Parked for ${PARK_DAYS} days.`, rule), status: 'parked', nextAt: iso(now + PARK_DAYS * DAY) }); continue }
        if (to === 'engage') { set({ ...moveTo(n, next, 'engage', replied.reply.kind === 'referral' ? 'They named someone else. Waiting on you to add them.' : 'Raya could not read this reply. A person decides.', rule), status: 'waiting', due: { kind: 'task', text: replied.reply.kind === 'referral' ? 'Add the person they named' : `Read ${who}'s reply and decide`, since: clockIso(n) } }); continue }
        next = moveTo(n, { ...next, whoIds: [replied.whoId, ...next.whoIds.filter(x => x !== replied.whoId)] }, 'meet', `Moved to Meet. Meeting Coordinator drafted times for ${who}.`, rule)
        const x = withDraft(n, next, draftFor(n, next, 'times', 'Times for next week', `Thanks for the reply. Here are times that work on my side: ${times(n)}. Pick one and I will send the invite.`), `Approve the times email to ${who}`, 'Book the meeting yourself')
        set(x.r, x.s); continue
      }
      if (ens.length && ens.length === r.whoIds.length && ens.every(e => ['finished', 'removed'].includes(e.status))) { set(finish(n, r, 'no_reply', 'The rhythm ended with no reply.', 'Last step, no reply → end')); continue }
    }
  }
  return changed ? n : s
}

/* ---------- Win/loss (Proposed, 19 Oct 2026) ----------
   Reads the run records, not a model: every log line is typed (signal, decision, action, stage, outcome) and every decision carries
   the rule that fired, so a factor is a rule or tag seen in a run. Compares closed runs (won vs lost) on factors and on days spent in
   each stage, then checks open runs against the won pattern. Counts only: with a handful of closed runs it points at what to check,
   it proves nothing. */
const FACTOR = {
  'Interested reply → Meet': 'Replied interested', 'Meeting held → Commit': 'Meeting held', 'Meeting booked → Meet': 'Booked from the rhythm',
  'Material asked → task for a person': 'Asked for material', 'Meeting cancelled and no reply for 2 weeks → back to Engage': 'Went quiet after a cancelled meeting',
  'Open next step needs a meeting → stay in Meet': 'Needed a 2nd meeting', 'Referral → a person adds who they named': 'Referred to someone else',
  'Not now → park': 'Said not now', 'Reply → Engage': 'Replied', 'Reply Raya cannot read → a person reads it': 'Reply needed a person',
  'Usage drop or open escalation → a person reviews first': 'Usage drop or open escalation', 'Champion changed role → confirm the buyer first': 'Champion changed role',
  'Skipped draft → task for a person': 'A draft was skipped',
}
const sinceStart = (r, x) => x.at ? (T(x.at) - T(r.startedAt || x.at)) / DAY : (x.day ?? 0)
// Days spent in each stage, from the stage changes in the log. An open run counts up to now on the Raya clock.
function stageDays(s, r) {
  const log = r.log || [], out = {}
  if (!log.length) return out
  let cur = log[0].stageId, since = sinceStart(r, log[0])
  for (const x of log) { if (x.stageId !== cur) { const t = sinceStart(r, x); out[cur] = (out[cur] || 0) + t - since; cur = x.stageId; since = t } }
  const end = !isOpen(r) || !r.startedAt ? sinceStart(r, log[log.length - 1]) : (clockOf(s) - T(r.startedAt)) / DAY
  out[cur] = (out[cur] || 0) + Math.max(0, end - since)
  return out
}
// The factors a run shows: tags, the rules that fired, and 4 read from the record (first reply time, contacts, moved back, a meeting).
function factorsOf(s, r) {
  const j = journeyById(s, r.journeyId), f = new Set()
  for (const x of r.log || []) { if (x.tag) f.add(x.tag); if (x.rule && FACTOR[x.rule]) f.add(FACTOR[x.rule]) }
  const first = (r.log || []).find(x => x.rule && /reply|booked/i.test(x.rule))
  if (first) { const d = sinceStart(r, first); if (d <= 7) f.add('First reply within 7 days'); else if (d >= 21) f.add('First reply after 3 weeks or more') }
  if ((r.whoIds || []).length >= 2) f.add('More than 1 contact in the run')
  let max = 0; for (const x of r.log || []) { const i = stageIndex(j, x.stageId); if (i < max) f.add('Moved back a stage'); max = Math.max(max, i) }
  return [...f]
}
const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
export const days1 = x => x == null ? '' : `${Math.round(x)} ${Math.round(x) === 1 ? 'day' : 'days'}`
export function winLoss(s, journeyId) {
  const j = journeyById(s, journeyId), runs = runsFor(s, journeyId)
  if (!j) return null
  const won = runs.filter(r => bucketOf(r) === 'won'), lost = runs.filter(r => !isOpen(r) && bucketOf(r) === 'lost')
  const sd = new Map(runs.map(r => [r.id, stageDays(s, r)])), fx = new Map(runs.map(r => [r.id, factorsOf(s, r)]))
  const stages = j.stages.map(st => {
    const w = won.map(r => sd.get(r.id)[st.id]).filter(x => x != null), l = lost.map(r => sd.get(r.id)[st.id]).filter(x => x != null)
    return { id: st.id, name: st.name, won: avg(w), wonMax: w.length ? Math.max(...w) : null, lost: avg(l), nWon: w.length, nLost: l.length }
  })
  const labels = [...new Set([...won, ...lost].flatMap(r => fx.get(r.id)))]
  const ORDER = { won: 0, lost: 1, both: 2 }
  const factors = labels.map(label => {
    const w = won.filter(r => fx.get(r.id).includes(label)).length, l = lost.filter(r => fx.get(r.id).includes(label)).length
    return { label, w, l, side: w && !l ? 'won' : l && !w ? 'lost' : 'both' }
  }).sort((a, b) => ORDER[a.side] - ORDER[b.side] || (b.w + b.l) - (a.w + a.l))
  // The stage with the biggest gap between won and lost, where both have data.
  const gap = stages.filter(x => x.won != null && x.lost != null).sort((a, b) => Math.abs(b.won - b.lost) - Math.abs(a.won - a.lost))[0]
  const headline = gap ? `Won runs spent ${days1(gap.won)} in ${gap.name} on average. Lost runs spent ${days1(gap.lost)}.` : 'Not enough closed runs to compare yet.'
  const wonOnly = factors.filter(x => x.side === 'won').map(x => x.label), lostOnly = factors.filter(x => x.side === 'lost').map(x => x.label)
  // Open runs against the won pattern: slower than every won run in the current stage, or showing a factor seen only in lost runs.
  const open = runs.filter(isOpen).map(r => {
    const st = stages.find(x => x.id === r.stageId), here = sd.get(r.id)[r.stageId], f = fx.get(r.id), flags = []
    if (st?.wonMax != null && here > st.wonMax) flags.push(`${days1(here)} in ${st.name}. The slowest won run took ${days1(st.wonMax)}.`)
    for (const x of f.filter(y => lostOnly.includes(y))) flags.push(`${x}: seen only in lost runs.`)
    const has = f.filter(y => wonOnly.includes(y))
    return { r, flags, has }
  })
  return { j, won, lost, stages, factors, headline, open, small: won.length + lost.length < 10 }
}
