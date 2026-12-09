import { flags } from '@/app/flags'
import { canAccessJob } from '@/features/agents-pilot/job-access'
import { jobsVisibleToUser, restrictJobVisibility } from './teammates'
import { jobRunRevertPlan } from '@/features/job-settings/run-model'
import { createUndoStack } from '@/lib/undo'
import { clearUserRecovery, createStorePersistence } from '@/lib/persist'
import { autofillOf, isRfpAsk, newQuestionnaire } from './data/autofill'
import { isMine, kbCore, knowledgeOf, readableDoc } from './knowledge'
import { isIndexed } from './data/autofill'
import { summarize } from './uploads'
import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react'
import {
  ACCOUNTS, AGENT_IDS, CLOSE_IN, CLOSED_LOST, CLOSED_WON, CONTACTS, CURRENT_USER_ID, DEFAULT_TOOLS, EMAIL_MESSAGES, LEADS, MEETINGS,
  OTHER_CONTACTS, OUTBOUND_PLAN, OUTBOUND_RUN, OUTBOUND_STEPS, PITCH, SCHEMA_VERSION, SEED_CONN, SEED_DRAFTS,
  SEED_ENROLLMENTS, SEED_IDS, SEED_LEAD_SOURCE, SEED_NEXT_STEP, SEED_REVIEW_ITEMS, SEED_RISKS, SEED_RUN_IDS, SEED_VERSION, SEQUENCES, SEQUENCE_IDS, SHARED_OWNER_ID,
  SIGNALS, TUNING_SETTINGS, USERS, inDays, seedOpps,
} from './data'
import {
  LEGACY_KEYS, RUN_LOG_CAP, STORAGE_KEY, accountIdOf, accountName, attendeesOf, colsKey, companyOf, draftEmail, firstName, isClosedStage,
  activityId, changedField, newChange, newContactRole, newId, openStageOf, outboundRuns, personByEmail, personById, pickId, recipientOf, runById, sequenceOf, stageFlags, tempId, typeOf,
  ulid, whoName, withRole, withStepIds,
} from './model'
import { SESSION_GAP_MS, daysAgo, fmtClock, fmtDate, fmtShortDay, fmtTime, hoursAgo, hoursBefore, isToday, lastDelivery, noonOf, now, ymd } from './time'
import { appFor, briefUnlocked, briefUnread, has, holdsNeed, missingNeeds, needWord, needsOf, peerOf } from './connect'
import { APPROVAL_EVENTS, current } from './metrics'
import { accountIn, agentOutput, batchDrafts, jobFor, jobResult, matchJob, money, runStatus, sourceLabel, titleFor, tuningSummary } from './jobs'
import { RECIPES, makePage, matchArtifact } from './artifacts'
import { sendCheck } from './deliverability'
import { enrollSent, stepDraftDone, taskDone, tick as cadenceTick, DAY, emailOf } from './cadence'
import { check as mailguardCheck, health as mailguardHealth, toCheck, verifyOf } from './mailguard'
import { resolveConflict, syncNow, syncOf } from './crmSync'
import { enrollLeftOut } from './outbound'
import { POST_BEATS, RUN_BEATS, enrollBlockIn, enrollDraft, enrollLine, heldEmails, isEnroll, leadDraft, leadsDest, leftOutParts, n as nOf, peopleByIds, planEnroll, planRun, restoreHeld, runNumbers, runReplies } from './outbound'
import { busyTitle, freeSlots, isFree, meetingRows, nextWeek } from './calendar'
import { agentReply } from './agentChat'
import { LINK_MS, methodLabel, safeNext, defaultPrefs, inQuietHours, isReminderAsk, newReminder, newSession, nudgeChannel, parseReminder, prefsOf, dueLabel } from './account'
import { boothLeadsOf, eventInAsk, eventsOf, inviteList, isFollowupAsk, rankLeads } from './data/events'
import { stageGate } from './data/crmViews'
import { memId, sourcesOfApp } from './memory'
import { mask } from './safety'
import { chatTriageDrafts, draftFor, inboxThreads, isSendWord, isTriageAsk, triageDraft } from './inbox'
import { INSIGHT_LEAD, answerDoc, appsByName, insightAsk, isDocAsk, isFindTime, isRemindBefore, parseBook, parseCommand, personIn, slotWords } from './assist'
import { TEAMMATE, jobName, jobsOf, nameOf, teamPath, teammateIdFor, withTeammateIds } from './teammates'
import { teamReply } from './teamChat'
import { importJobs, isStepJob } from './data/automations'
import { freshBilling, loadBilling, outOfCredits, spend, topUp, upgrade, billingOf } from './billing'
import { RUN_COST } from './data'
// Salesforce Admin console (Proposed): roles, access, write rules, kill switch, Team queue and audit log (admin.js).
import { freshAdmin, loadAdmin, withAdmin } from './admin'
import { specV, withSpec } from './record'
// Team threads (Proposed): several teammates in 1 thread hand work to each other (handoff.js). Only what leaves Raya waits for approval.
import { advance, answer as threadAnswer, newThread, nextRound, threadById, threadsOf } from './handoff'
// Journeys (Proposed, 19 Oct 2026, docs/adr-journeys.md): 1 run per account, moved by rules whenever a signal lands (journey.js).
import { isJourneyAsk, journeyGoalOf, proposeJourney } from './journey'
import { isSegmentAsk, segmentQueryOf } from './segments'
import { queueSync, tickSync } from './sync'
// Model-invoked skills (22 Oct 2026): chat and teammates match a line to a skill's description and run it.
import { allSkills, matchSkill, skillsNow } from './data/skills'
import { recordFor, runSkill } from './skillRun'
import { openedOf } from './cycle'
// Loops (22 Oct 2026): a chat that repeats its request on a schedule, like a Codex task.
import { changesSince, finished, loopWords, nextRun, parseLoopAsk, whenWords } from './loop'
import { changedSince, crmOf, decide as crmDecide, fieldOf as crmField, getPath as crmGet, recordOf as crmRecord, seedSuggestions, withEdit as crmWithEdit, withLog as crmWithLog } from './crm'
import { allowed as channelAllows } from './channels'
import { DEFAULT_STEPS as JOURNEY_STEPS, ensurePlays, hasRhythm, newJourney, afterEnroll as journeyAfterEnroll, endRun as journeyEnd, journeyById, openRun as journeyOpenRun, seedJourneys, seedRuns as seedJourneyRuns, startRuns, taskDone as journeyTaskDone, tick as journeyTick } from './journey'
import { currencyOf, setCurrency } from './locale'


/* One persisted blob under STORAGE_KEY (model.js), shaped by DATA_MODEL.md (schemaVersion 2). Server lists in the live product,
   local state here. A blob an older build saved under LEGACY_KEYS.state is migrated once by migrate() (below) in load(). */
const ANALYTICS_CAP = 500
const modernOnboarding = flags.shell && flags.pages.onboarding
const modernAuth = flags.shell && (flags.pages.onboarding || flags.pages.auth)
// A manual agent run (Run now, Test Run, the first run on creation) takes this long: long enough to see its work trace
// (Thinking, Spawning, Scaffolding, Working; AgentChat.jsx WorkTrace).
export const AGENT_RUN_MS = 4200
// Agent chat (Proposed): a mocked reply lands this long after the user's line. A thread keeps its last THREAD_CAP messages.
export const AGENT_REPLY_MS = 2600
const THREAD_CAP = 100

const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))
const ME = CURRENT_USER_ID
// A line the user typed is masked before it is stored (safety.js): passwords, one-time codes, card and bank numbers. masked: what was hidden.
const masked = m => { if (!m || m.role !== 'user' || typeof m.text !== 'string') return m; const x = mask(m.text); return x.masked ? { ...m, text: x.text, masked: x.masked } : m }

/* ---------- Seed ---------- */
// createdAt is relative to now (Demo seed), and every seeded agent is younger than the seeded connections (daysAgo(45)).
// The NY agent is older than its 30-day Performance chart (data.js PERF), and it books meetings, so its Meeting scheduling setting is on.
// seed: the old id, which the dot-matrix icon hashes (ui.jsx Dots), so every seeded agent keeps its look.
// ownerId + visibility replace owner 'me' | 'shared' ('shared' agents belong to Taylor Reed). counts: the agent's numbers.
const NY_TUNING = { settings: TUNING_SETTINGS.map(z => z.id === 'meet' ? { ...z, value: true } : z) }
const SEED_AGENTS = [
  { id: AGENT_IDS.ny, seed: 'a-ny', needs: ['email'], kind: 'outbound', ownerId: ME, visibility: 'private', name: 'NY AI Startup CTOs', status: 'running', autopilot: true, sequenceId: SEQUENCE_IDS.s1, sendMode: 'followups', clean: 2, seeded: true, createdAt: daysAgo(30), tuning: NY_TUNING, counts: { prospects: 48, sent: 112, replies: 9, meetings: 3 }, brief: { target: 'CTOs and co-founder CTOs of AI startups in New York', goal: 'Book a 30 minute discovery call', positioning: 'Clean pipeline data so your AI acts on the right leads' } },
  { id: AGENT_IDS.inbound, seed: 'a-inbound', needs: ['email'], kind: 'inbound', ownerId: SHARED_OWNER_ID, visibility: 'shared', name: 'Demo request responder', status: 'running', autopilot: true, sequenceId: SEQUENCE_IDS.s3, seeded: true, createdAt: daysAgo(33), counts: { prospects: 131, sent: 131, replies: 64, meetings: 22 }, brief: { target: 'Every inbound demo request', goal: 'Qualify and book within 5 minutes', positioning: 'Speed to lead' } },
  // Names, "On Home" badges and Active status captured from the Agents > Custom screenshot. The 4 step-built jobs (Update Org Chart,
  // CRO Summit RSVP Form Intake, Deal Update, Upsell Deal Demo Report) are automations now: data/automations.js JOB_SEEDS (10 Nov 2026).
  { id: AGENT_IDS.forecast, seed: 'a-forecast', needs: ['crm', 'chat'], templateId: 'forecast', kind: 'custom', name: 'Weekly Forecast', status: 'paused', ownerId: ME, visibility: 'private', schedule: 'Every Monday at 9:00', createdAt: daysAgo(42), prompt: 'Every Monday at 9am, generate a weekly sales forecast and send it via Slack.', counts: { runs: 5 }, tools: DEFAULT_TOOLS },
]
// Google Workspace covers mail and calendar in 1 sign-in, so once it connects, the single-scope Gmail and Google Calendar rows fold
// into it (Gmail already goes as the pick-1 email peer). Mutates the conn copy the reducer is building.
export const COVERED_BY = { 'Google Workspace': ['Gmail', 'Google Calendar'] }
function foldCovered(conn, app) { for (const x of COVERED_BY[app] || []) delete conn[x] }
const isSeedAgent = id => SEED_AGENTS.some(x => x.id === id)
// Seeded job runs. The 2 that had one (Deal Update, Upsell) are automations now, with their runs in data/automations.js (10 Nov 2026).
const seedRuns = () => []
// Every seeded job carries its teammate (teammates.js ROLE_OWNER, kind and keyword rules).
const seedAgents = () => withTeammateIds(SEED_AGENTS.map(a => ({ ...a, thread: [] })))

// Review queue (Proposed). Draft status: saved | pending | sent | skipped. Pending drafts wait in Review for approval.
// Demo seed: 3 step-1 drafts from NY AI Startup CTOs to 3 CTO search leads, written from the agent's captured positioning line.
const seedDrafts = () => SEED_DRAFTS.map((x, i) => {
  const p = personById(x.whoId)
  return { id: x.id, createdAt: hoursAgo(5 - i), ownerId: ME, origin: 'agent', agentId: AGENT_IDS.ny, sequenceId: SEQUENCE_IDS.s1, status: 'pending', step: 1,
    whoId: x.whoId, whatId: accountIdOf(p), toAddress: p?.Email || '', subject: 'Your AI needs clean pipeline data',
    body: `Hi ${firstName(p)},\n\nClean pipeline data so your AI acts on the right leads.\n\nWorth a 30 minute discovery call next week?\n\nBen` }
})
/* A review item: a CRM update found in email or a meeting. { id, ownerId, kind: 'crmUpdate', field: 'StageName' | 'CloseDate' | 'Role', value,
   appliedValue?, status: 'pending' | 'applied' | 'skipped', edited?, decidedAt?, createdAt, quote?, note?, whatId (Opportunity),
   whoId? (Contact, for Role), evidenceId (EmailMessage or Event), evidenceAt (when the email or meeting happened) }.
   Review and the morning brief read the same list (state.reviewItems). */
const evidenceAtOf = id => EMAIL_MESSAGES.find(m => m.Id === id)?.MessageDate || MEETINGS.find(e => e.Id === id)?.StartDateTime || null
const evidenceKind = id => typeOf(id) === 'EmailMessage' ? 'email' : 'meeting'
const makeReviewItem = u => clean({ id: u.id, ownerId: ME, kind: 'crmUpdate', field: u.field, value: u.value, whatId: u.whatId, whoId: u.whoId, evidenceId: u.evidenceId, evidenceAt: evidenceAtOf(u.evidenceId), quote: u.quote, note: u.note, status: 'pending', createdAt: now() })
// Analytics events keep their old op names ('stage' | 'close' | 'role').
const OP = { StageName: 'stage', CloseDate: 'close', Role: 'role' }

// Connections (Proposed). state.conn[app] = Connection { id, createdAt, app, status, accountEmail, connectedAt, lastSyncAt, writeBack, requestedAt?, failedAt?, ownerId }.
// state.connected stays a boolean map of connected apps, rebuilt on every change, so readers can test 1 app quickly.
const withConn = (s, conn) => ({ ...s, conn, connected: Object.fromEntries(Object.keys(conn).filter(k => conn[k].status === 'connected').map(k => [k, true])) })
// Connecting an app starts its Vault sources fresh: a source forgotten or kept at its last disconnect learns again (memory.js).
const relearn = (s, app) => {
  const xs = sourcesOfApp(needsOf(app)), m = s.memory || {}
  if (!xs.some(x => m.sources?.[x] || m.kept?.[x])) return s
  const sources = { ...(m.sources || {}) }, kept = { ...(m.kept || {}) }
  for (const x of xs) { delete sources[x]; delete kept[x] }
  return { ...s, memory: { ...m, sources, kept } }
}
// A CRM brings its deals with it: the first CRM connection imports the seed deals when there are none yet.
const importDeals = (s, name) => needsOf(name).includes('crm') && !s.opps.length ? { ...s, opps: seedOpps() } : s

// The signed-in user: Ben's User record plus Raya-only per-user settings (DATA_MODEL section 4): org, myAccountIds (the accounts
// kept from research) and brief delivery { time, slack, email }.
// prefs and channels (Proposed, after the earlier live app): account.js prefsOf and channelOf read them with defaults, so older blobs load.
// The repeat user reaches Raya on Slack (Slack is connected in the seed). A new user links the channel they sign in with.
const freshUser = (stage = 'repeat') => ({ ...USERS.find(u => u.Id === ME), raya: { org: 'Raya', myAccountIds: [], brief: { time: '8:00', slack: false, email: false }, prefs: defaultPrefs(),
  channels: stage === 'repeat' ? { slack: { linked: true, handle: 'ben@raya.ai', linkedAt: daysAgo(45), saidHiAt: daysAgo(45) } } : {},
  // Demo seed: the repeat user capped their own inbox at 50 a day (Settings > Sending). A new user has no cap until they set one.
  ...(stage === 'repeat' ? { sending: { inboxLimit: 50 } } : {}) } })
// A channel link the user just made. handle: what the channel knows them as (the Slack account email; Telegram shows no handle here).
const linkOf = (s, ch) => ({ linked: true, handle: ch === 'slack' ? s.user.Email : null, linkedAt: now(), saidHiAt: null })
const withChannel = (s, ch, patch) => ({ ...s, user: { ...s.user, raya: { ...(s.user.raya || {}), channels: { ...(s.user.raya?.channels || {}), [ch]: { ...(s.user.raya?.channels?.[ch] || {}), ...patch } } } } })
const withPrefs = (s, patch) => ({ ...s, user: { ...s.user, raya: { ...(s.user.raya || {}), prefs: { ...prefsOf(s), ...patch } } } })
const splitName = v => { const t = String(v || '').trim().split(/\s+/); return { FirstName: t[0] || null, LastName: t.slice(1).join(' ') || null, Name: t.join(' ') } }
// The morning brief (Proposed). issuedAt: when the current brief was prepared, windowFrom: the one before (its window starts there),
// readAt: when it was opened, channels: where it was delivered (the user's settings when it was issued).
const channelsOf = s => ({ slack: !!s.user?.raya?.brief?.slack, email: !!s.user?.raya?.brief?.email })

// kind: 'new' or 'repeat'. A legacy 'first' means 'new'. Every fresh state opens an analytics segment with stage_start.
function freshState(kind = 'repeat') {
  const stage = kind === 'new' || kind === 'first' ? 'new' : 'repeat'
  const base = {
    schemaVersion: SCHEMA_VERSION, seedVersion: SEED_VERSION, stage, user: freshUser(stage),
    // Signed in on this browser (Session, ses_), or null when signed out. login: a sign-in link waiting to be opened { via, invite, sentAt }.
    session: newSession(ME, 'slack'), login: null,
    // Plan, credits, ledger and simulated payments (billing.js, Proposed). Support requests (tkt_, Demo: nothing is sent).
    billing: freshBilling(), support: [],
    // Admin console settings (AdminSettings, admin.js): roles, the org connection, access, rules, kill switch, queue, audit.
    admin: freshAdmin(stage),
    // returnTo: the page a sign-out left, so signing back in lands there.
    returnTo: null,
    // Invite links the user made (ivt_), reminders (rem_), and the user's Vault choices (memory.js).
    invites: [], reminders: [], memory: { items: {}, sources: {}, kept: {} },
    // The invite prompt after the first approval (growth loop, Proposed): { shownAt, dismissedAt }, null until it shows. Shown once.
    invitePrompt: null,
    // team: the teammate-level chat lines by teammate id ({ thread }), for a teammate with more than 1 job (Proposed).
    // threads: team threads (TeamThread, thr_, handoff.js), newest first.
    agents: [], team: {}, threads: [], runs: [], chats: [], sequences: SEQUENCES, enrollments: [], conn: {}, connected: {}, opps: [],
    // Journeys and their runs (journey.js). A new user gets the 2 templates and no runs.
    journeys: seedJourneys(), journeyRuns: [],
    // Columns asked about every account, and their answers by Account id then column id (Account.raya.answers, kept here).
    columns: [], answers: {},
    // Getting started (new user, after the first win) is shown until the user hides it. The user menu brings it back.
    role: null, gettingStartedHidden: false,
    // Outputs: the pitch line drafts use, saved and sent drafts, kept outputs.
    pitch: PITCH, drafts: [], kept: [],
    // CRM updates found in email and meetings, and which sources have been read for them.
    reviewItems: [], reviewItemsFrom: { email: false, meeting: false },
    // Agentic CRM layer (crm.js, Proposed 22 Oct 2026): edits laid over seed companies and people, every change, and suggested updates.
    crm: { edits: {}, history: [], suggestions: [] },
    // Events the outbound runs booked (1 per reply). calendar.js meetingRows reads them with the seeded meetings.
    bookings: [],
    brief: { id: newId('brf'), createdAt: now(), ownerId: ME, issuedAt: null, windowFrom: null, readAt: null, channels: { slack: false, email: false } },
    visits: { prev: null, last: now() },
    analytics: [{ name: 'stage_start', at: now(), stage }],
    // Old ids to new ids for records an older build created (migrate). model.js remapRoute and liveId read it.
    idRemap: {},
  }
  if (stage === 'repeat') {
    // Demo seed: today's brief was prepared at the latest 8:00, and the seeded deal changes sit inside its window.
    const issuedAt = lastDelivery('8:00')
    return withConn({ ...base, opps: seedOpps(issuedAt), agents: seedAgents(), runs: seedRuns(), enrollments: SEED_ENROLLMENTS, role: 'ae', visits: { prev: daysAgo(2, 17), last: now() },
      drafts: seedDrafts(), journeyRuns: seedJourneyRuns(), reviewItems: SEED_REVIEW_ITEMS.map(makeReviewItem), reviewItemsFrom: { email: true, meeting: true }, crm: { edits: {}, history: [], suggestions: seedSuggestions() },
      brief: { ...base.brief, createdAt: issuedAt, issuedAt, windowFrom: hoursBefore(issuedAt, 24) } }, SEED_CONN())
  }
  return { ...base, sequences: [] }
}

// A reload inside SESSION_GAP_MS is the same visit. A longer gap moves last to prev and logs a visit event.
function nextVisit(saved, fallback) {
  const v = saved.visits || fallback, at = now(), log = saved.analytics || []
  if (v.last && Date.now() - Date.parse(v.last) > SESSION_GAP_MS) return { visits: { prev: v.last, last: at }, analytics: [...log, { name: 'visit', at, stage: saved.stage }].slice(-ANALYTICS_CAP) }
  return { visits: { prev: v.prev ?? null, last: at }, analytics: log }
}

/* ---------- Seed refresh ---------- */
/* A blob saved under an older SEED_VERSION gets the current text of seed-owned fields only: pending seeded review items, seeded deal
   risks and old next steps, seeded agent runs and dates, the old default tuning summary and the owner of seeded sequences.
   Never touched: drafts, kept, chats, conn, myAccountIds, brief, visits, decided review items, user runs, saved tunings, sequence steps
   and counts. Nothing the user did changes, so nothing is shown. 1 'seed_refreshed' analytics event when a field changed.
   Its own try/catch: any error returns the blob unchanged, so a bug here never resets the user. */
// Seeded next steps as older seeds wrote them.
const OLD_NEXT = { [SEED_IDS.opp.o1]: 'Send security pack to Priya by Friday' }
// Legacy text from an older seed, matched only to replace it.
const LEGACY_TUNING_SUMMARY = 'Outbound campaign targeting CEOs at San Francisco-based tech companies with fewer than 1000 employees. Goal: introduce Rox as an AI-powered sales productivity platform and book a 30 minute intro.'
const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k)
// JSON with sorted keys, so key order never reads as a change.
const stable = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : x)
const same = (x, y) => stable(x) === stable(y)
function refreshSeed(saved) {
  try {
    if (!saved || typeof saved !== 'object' || (saved.seedVersion || 1) >= SEED_VERSION) return saved
    const out = { ...saved }, fields = new Set()
    // a) Pending seeded review items take the seed's field, record, value, person, quote, note and evidence. evidenceAt stays, like
    //    createdAt, unless the evidence changed. Seed 6 moves the pending close date sample (rvw 1) from Acme to Northstar Bio, Pilot;
    //    an approved or skipped one stays where the user decided it.
    if (Array.isArray(saved.reviewItems)) out.reviewItems = saved.reviewItems.map(u => {
      const seed = u?.status === 'pending' && SEED_REVIEW_ITEMS.find(x => x.id === u.id)
      if (!seed) return u
      const m = makeReviewItem(seed), pick = x => clean({ field: x.field, whatId: x.whatId, value: x.value, whoId: x.whoId, quote: x.quote, note: x.note, evidenceId: x.evidenceId })
      const next = clean({ ...u, ...pick(m), whoId: m.whoId, quote: m.quote, note: m.note, evidenceAt: u.evidenceId === m.evidenceId ? u.evidenceAt || m.evidenceAt : m.evidenceAt })
      if (!same(pick(u), pick(next))) fields.add('reviewItems')
      return next
    })
    // b) Seeded deals: each seeded risk (by id) takes the seed title, why and evidence. resolved is the user's and stays. Close dates are
    //    reanchor's job. A next step still reading an old seed text takes the current one. A next step the user wrote stays.
    if (Array.isArray(saved.opps)) out.opps = saved.opps.map(o => {
      // Seed 7: a seeded deal with no lead source takes the seed's (Event, Web, Outbound...). A source the user set stays.
      if (o && !own(o, 'LeadSource') && SEED_LEAD_SOURCE[o.Id]) { o = { ...o, LeadSource: SEED_LEAD_SOURCE[o.Id] }; fields.add('LeadSource') }
      const seed = o && SEED_RISKS[o.Id]
      if (!seed) return o
      const was = Array.isArray(o.raya?.risks) ? o.raya.risks : []
      const risks = was.map(r => { const x = r && seed.find(z => z.id === r.id); return x ? { ...r, title: x.title, why: x.why, evidence: x.evidence } : r })
      if (!same(risks, was)) fields.add('opps')
      const NextStep = OLD_NEXT[o.Id] && o.NextStep === OLD_NEXT[o.Id] ? SEED_NEXT_STEP[o.Id] : o.NextStep
      if (NextStep !== o.NextStep) fields.add('opps')
      return { ...o, NextStep, raya: { ...(o.raya || {}), risks } }
    })
    // c) Seeded agents: their seeded runs take the current seed output and time (the latest past time of the agent's schedule).
    //    User runs stay. createdAt takes the earlier of the saved and the seed date, so an agent is never younger than its chart.
    // d) The old default tuning summary restates the agent's own brief. Settings and summaries the user saved stay.
    if (Array.isArray(saved.agents)) {
      const live = new Set(saved.agents.map(a => a?.id)), seeds = seedRuns().filter(r => live.has(r.agentId))
      const runs = Array.isArray(saved.runs) ? saved.runs : []
      const kept = runs.filter(r => !(r?.seeded && r.kind === 'job' && isSeedAgent(r.agentId)))
      const old = runs.filter(r => r?.seeded && r.kind === 'job' && isSeedAgent(r.agentId))
      if (!same(old.map(r => [r.id, r.startedAt, r.output]), seeds.map(r => [r.id, r.startedAt, r.output]))) { out.runs = [...kept, ...seeds]; fields.add('agents') }
      out.agents = saved.agents.map(a => {
        if (!a || typeof a !== 'object') return a
        let next = a
        if (isSeedAgent(a.id)) {
          const born = SEED_AGENTS.find(x => x.id === a.id).createdAt
          if (Date.parse(born) < Date.parse(next.createdAt)) { next = { ...next, createdAt: born }; fields.add('agents') }
        }
        if (next.tuning?.summary === LEGACY_TUNING_SUMMARY) {
          const b = next.brief || {}
          const summary = isSeedAgent(next.id) ? tuningSummary({ kind: next.kind, target: b.target, goal: b.goal }) : tuningSummary({ kind: next.kind, prompt: b.target })
          next = { ...next, tuning: { ...next.tuning, summary } }
          fields.add('agents')
        }
        return next
      })
    }
    // f) 1 owner line per sequence: seeded sequences take the seed's owner, agent and agent kind. Steps, counts and the active switch stay.
    if (Array.isArray(saved.sequences)) out.sequences = saved.sequences.map(q => {
      const seed = q && SEQUENCES.find(x => x.id === q.id)
      if (!seed) return q
      const next = clean({ ...q, ownerId: seed.ownerId, agentId: seed.agentId, agentKind: seed.agentKind })
      if (!same([q.ownerId, q.agentId, q.agentKind], [next.ownerId, next.agentId, next.agentKind])) fields.add('sequences')
      return next
    })
    // e) The blob is current now. The event shows only in the Activation metrics event log.
    out.seedVersion = SEED_VERSION
    if (fields.size) out.analytics = [...(saved.analytics || []), { name: 'seed_refreshed', at: now(), stage: saved.stage === 'new' ? 'new' : 'repeat', from: saved.seedVersion || 1, to: SEED_VERSION, fields: [...fields] }].slice(-ANALYTICS_CAP)
    return out
  } catch { return saved }
}

/* Seeded close dates are days from today (data.js CLOSE_IN). On every load an open seeded deal takes today's date for its offset,
   so a repeat user who comes back weeks later still sees the Acme deal 17 days out (Northstar Bio too, since seed 6). A close date the user approved or edited
   (a logged change with field 'CloseDate', model.js changedField) never moves. A pending seeded close-date review item takes the seed's value. */
const CLOSE_TO = Object.fromEntries(SEED_REVIEW_ITEMS.filter(u => u.field === 'CloseDate').map(u => [u.id, u.value]))
function reanchor(s) {
  try {
    if (!s || typeof s !== 'object') return s
    const moved = o => (Array.isArray(o.activity) ? o.activity : []).some(x => changedField(x) === 'CloseDate')
    const n = { ...s }
    // Lists missing from a blob stay missing, so load() still fills them from the fresh state.
    if (Array.isArray(s.opps)) n.opps = s.opps.map(o => o && !o.IsClosed && own(CLOSE_IN, o.Id) && !moved(o) ? { ...o, CloseDate: inDays(CLOSE_IN[o.Id]) } : o)
    if (Array.isArray(s.reviewItems)) n.reviewItems = s.reviewItems.map(u => u && u.status === 'pending' && u.field === 'CloseDate' && own(CLOSE_TO, u.id) ? { ...u, value: CLOSE_TO[u.id] } : u)
    return n
  } catch { return s }
}

/* ---------- Migration from the older build's blob (schema 1) ---------- */
// Legacy values, matched only to replace them.
const LEGACY_PITCH = 'Rox gives each rep an agent that preps companies, drafts outreach and keeps the CRM current.'
const LEGACY_EMAIL = 'ben@rox.com'
// Generated text (assistant replies, run outputs, notes Raya wrote) names the product as Raya. User-typed text is never rewritten.
const asRaya = t => typeof t === 'string' ? t.replace(/\bRox\b/g, 'Raya') : t
const asRayaOutput = o => o && typeof o === 'object' ? clean({ ...o, headline: asRaya(o.headline), why: asRaya(o.why), lines: Array.isArray(o.lines) ? o.lines.map(asRaya) : o.lines }) : o
const FIELD_OF_TEXT = [[/^Stage changed/, 'StageName'], [/^Created at/, 'created'], [/^Amount changed/, 'Amount'], [/^Close date changed/, 'CloseDate'],
  [/^Owner changed/, 'OwnerId'], [/^Next step changed/, 'NextStep'], [/^Description changed/, 'Description'], [/^Closed (won|lost)/, 'StageName'], [/^Reopened/, 'StageName']]
const EVIDENCE_SOURCES = [['Salesforce: ', 'crm'], ['LinkedIn: ', 'LinkedIn'], ['Enrichment: ', 'Enrichment']]

/* migrate(saved): the older build's blob (no schemaVersion) to the DATA_MODEL shape (DATA_MODEL section 7, Storage and State).
   1 remap table: seeded ids to the fixed new ids in data.js SEED_IDS, ids the user created to fresh ids (newId or tempId).
   Every reference is rewritten in 1 pass from typed fields; ids are never string-replaced. Names become ids: owners to Users
   ('Ben' and 'me' to the user, 'shared' to Taylor Reed), attendees to Contacts. Dates become ISO, stage + status becomes StageName.
   The user-created part of the table is kept as state.idRemap, so old routes and old analytics ids still resolve.
   Analytics entries keep their old ids. Its own try/catch: any error returns the blob unchanged (load() then keeps the old key and
   never saves over it). seedVersion stays, so refreshSeed runs next. */
function migrate(saved) {
  try {
    if (!saved || typeof saved !== 'object' || saved.schemaVersion === SCHEMA_VERSION) return saved
    const R = {}
    const map = (ns, old, make) => {
      if (old == null || old === '') return undefined
      const seed = pickId(SEED_IDS[ns], old)
      if (seed) return seed
      R[ns] = R[ns] || Object.create(null)
      return pickId(R[ns], old) || (R[ns][old] = make())
    }
    const acc = old => pickId(SEED_IDS.account, old) || undefined
    const who = old => pickId(SEED_IDS.person, old) || undefined
    const opp = old => map('opp', old, () => tempId('Opportunity'))
    const evt = old => map('event', old, () => tempId('Event'))
    const agent = old => map('agent', old, () => newId('agt'))
    const seq = old => map('sequence', old, () => newId('seq'))
    const draft = old => map('draft', old, () => newId('drf'))
    const chat = old => map('chat', old, () => newId('cht'))
    const msg = old => map('message', old, () => newId('msg'))
    const run = old => map('run', old, () => newId('run'))
    const keep = old => map('keep', old, () => newId('kep'))
    const col = old => map('column', old, () => newId('col'))
    const review = old => map('reviewItem', old, () => newId('rvw'))
    const userOf = name => pickId(SEED_IDS.user, name) || (name ? USERS.find(u => u.Name === name)?.Id : undefined) || ME
    const email = e => e === LEGACY_EMAIL ? 'ben@raya.ai' : e
    const stage = saved.stage === 'new' || saved.stage === 'first' ? 'new' : 'repeat'
    // A list the old blob never had stays missing (undefined), so load() fills it from freshState(stage), as the older build did.
    const hasAgents = Array.isArray(saved.agents), hasSeqs = Array.isArray(saved.sequences)
    const oldAgents = hasAgents ? saved.agents : []
    const oldRuns = Array.isArray(saved.outboundRuns) ? saved.outboundRuns : []
    const oldSeqs = hasSeqs ? saved.sequences : []
    const seqOf = a => a.seq || 's-' + a.id
    // An old sequence id the blob holds. With no sequences list, load() fills the fresh seed's, so the seeded ids count as there.
    const seqThere = id => hasSeqs ? oldSeqs.some(q => q?.id === id) : stage === 'repeat' && !!pickId(SEED_IDS.sequence, id)
    // The sequence an outbound or inbound agent runs, as a new id (an agent draft carries it).
    const agentSeq = id => { const g = id && oldAgents.find(a => a?.id === id && a.kind !== 'custom'); return g && (seqThere(seqOf(g)) || Array.isArray(g.steps)) ? seq(seqOf(g)) : undefined }

    // People: by id when the old record had one, else by email, else by name with company and title (the old drafts kept those).
    // Name matches happen here only, once, to turn old names into ids. Readers never join by name.
    const accountByName = name => name ? ACCOUNTS.find(a => a.Name === name)?.Id : undefined
    const personByName = (name, company, title) => {
      if (!name) return null
      const all = [...CONTACTS, ...OTHER_CONTACTS, ...LEADS].filter(p => p.Name === name)
      return all.find(p => (!company || companyOf(p) === company) && (!title || p.Title === title)) || all.find(p => !company || companyOf(p) === company) || null
    }

    // Opportunities.
    const seedOppById = Object.fromEntries(seedOpps().map(o => [o.Id, o]))
    const convertEvidence = e => {
      if (!e || typeof e !== 'object') return e
      const hit = EVIDENCE_SOURCES.find(([p]) => String(e.text || '').startsWith(p))
      return clean({ kind: e.kind, id: e.id, ...(hit ? { source: hit[1], text: e.text.slice(hit[0].length) } : { text: e.text }) })
    }
    const convertActivity = (x, oppId, seedActs) => {
      const by = userOf(x.by), ts = x.ts || (x.at ? noonOf(x.at) : undefined), text = x.text || ''
      const seedMatch = t => seedActs.find(y => !used.has(activityId(y)) && t(y))
      let rec
      if (x.kind === 'call' || x.kind === 'email' || x.kind === 'task') {
        const sub = x.kind === 'call' ? 'Call' : x.kind === 'email' ? 'Email' : 'Task', s = seedMatch(y => y.TaskSubtype === sub && y.Subject === text)
        rec = x.kind === 'task'
          ? clean({ Id: s?.Id || tempId('Task'), TaskSubtype: 'Task', Subject: text, ActivityDate: x.due, Status: x.done ? 'Completed' : 'Not Started', IsClosed: !!x.done, CompletedDateTime: x.done ? ts : undefined, CreatedDate: x.done ? undefined : x.ts, OwnerId: by, WhatId: oppId })
          : clean({ Id: s?.Id || tempId('Task'), TaskSubtype: sub, Subject: text, Status: 'Completed', IsClosed: true, ActivityDate: x.at || (ts ? ymd(ts) : undefined), CreatedDate: ts, OwnerId: by, WhatId: oppId })
      } else if (x.kind === 'note') {
        const s = seedMatch(y => typeOf(y.Id) === 'Note' && y.Title === text)
        rec = clean({ Id: s?.Id || tempId('Note'), Title: text, Body: null, IsPrivate: false, ParentId: oppId, OwnerId: by, CreatedDate: ts })
      } else if (x.kind === 'event') {
        const s = seedMatch(y => typeOf(y.Id) === 'Event' && y.Subject === text)
        rec = clean({ Id: s?.Id || tempId('Event'), Subject: text, StartDateTime: ts, CreatedDate: ts, OwnerId: by, WhatId: oppId })
      } else {
        // A seeded change a teammate made stays the CRM's OpportunityFieldHistory row. Any other logged line is Raya's own Change.
        const s = seedMatch(y => y.raya?.text === text), c = x.change
        const field = s?.Field ?? FIELD_OF_TEXT.find(([re]) => re.test(text))?.[1] ?? null
        const vals = c?.type === 'stage' || c?.type === 'amount' ? [c.from, c.to] : c?.type === 'won' ? [null, CLOSED_WON] : c?.type === 'lost' ? [null, CLOSED_LOST] : [s?.OldValue ?? null, s?.NewValue ?? null]
        rec = s ? clean({ Id: s.Id, OpportunityId: oppId, Field: field, OldValue: vals[0], NewValue: vals[1], CreatedDate: ts, CreatedById: by, raya: clean({ text: asRaya(text), change: c }) })
          : clean(newChange({ whatId: oppId, ownerId: by, field, oldValue: vals[0], newValue: vals[1], text: asRaya(text), change: c, at: ts || null }))
      }
      used.add(activityId(rec))
      return rec
    }
    const used = new Set()
    const convertOpp = o => {
      const Id = opp(o.id), seed = seedOppById[Id], status = o.status || 'open'
      const StageName = status === 'won' ? CLOSED_WON : status === 'lost' ? CLOSED_LOST : o.stage
      const seedRisks = SEED_RISKS[Id] || []
      const stageAt = o.stageAt || (!saved.brief && seed ? seed.LastStageChangeDate : undefined)
      const activity = (o.activity || []).map(x => convertActivity(x, Id, seed?.activity || []))
      // Seeded risk evidence links to its activity record by id, as the seed does, when that record came across.
      const linkEvidence = (e, se) => e && se?.id && !e.id && se.kind === e.kind && activity.some(x => activityId(x) === se.id) ? { ...e, id: se.id } : e
      return clean({
        Id, Name: o.name, AccountId: acc(o.account), OwnerId: userOf(o.owner), StageName, ...stageFlags(StageName), Amount: Number(o.amount) || 0, CloseDate: o.close || null,
        NextStep: o.nextStep || '', Description: o.description || '', LastStageChangeDate: stageAt,
        contactRoles: (o.roles || []).map(r => {
          const ContactId = who(r.person), s = seed?.contactRoles.find(x => x.ContactId === ContactId && !used.has(x.Id))
          const rec = withRole({ Id: s?.Id || tempId('OpportunityContactRole'), OpportunityId: Id, ContactId, Role: null, IsPrimary: !!r.primary }, r.role)
          used.add(rec.Id)
          return rec
        }),
        activity,
        raya: clean({
          risks: (o.risks || []).map((r, i) => ({ id: seedRisks[i]?.id || newId('rsk'), title: r.title, why: r.why, evidence: (r.evidence || []).map((e, j) => linkEvidence(convertEvidence(e), seedRisks[i]?.evidence?.[j])), resolved: !!r.resolved })),
          lossReason: o.lossReason || undefined, closeNote: o.closeNote || undefined, closedAt: o.closedAt ? noonOf(o.closedAt) : undefined,
          lastOpenStage: status !== 'open' ? o.stage : undefined, captured: o.captured || undefined,
        }),
      })
    }
    const opps = Array.isArray(saved.opps) ? saved.opps.filter(Boolean).map(convertOpp) : undefined

    // Drafts. origin replaces source.kind and is never overwritten: a run draft the approval relabelled 'agent' is a run draft.
    const ORIGIN = { outbound: 'run', enroll: 'enroll', job: 'job', meeting: 'meeting', agent: 'agent' }
    const convertDraft = (d, fallbackOrigin = 'job') => {
      if (!d || typeof d !== 'object') return d
      const src = d.source || {}, meeting = src.kind === 'meeting' ? MEETINGS.find(e => e.Id === pickId(SEED_IDS.event, src.meeting)) : null
      const company = d.account && !pickId(SEED_IDS.account, d.account) ? d.account : d.account ? accountName(acc(d.account)) : undefined
      // A name, company and title that match 1 record exactly win over the email: the CEO search's Sam Whitaker (a Lead) shared the
      // Helix Data Contact's address in the older build.
      const exact = d.title ? personByName(d.to, company, d.title) : null
      const p = d.lead ? personById(who(d.lead) || who(String(d.lead).replace(/^lead-/, ''))) : meeting ? null
        : (exact && exact.Title === d.title && (!company || companyOf(exact) === company) ? exact : null) || personByEmail(d.email) || personByName(d.to, company, d.title)
      const whoIds = meeting ? attendeesOf(meeting) : undefined
      const pitch = d.pitch === LEGACY_PITCH ? PITCH : d.pitch
      const body = typeof d.body === 'string' ? d.body.split(LEGACY_PITCH).join(PITCH) : d.body
      const origin = d.batch ? (src.kind === 'enroll' ? 'enroll' : 'run') : ORIGIN[src.kind] || fallbackOrigin
      return clean({
        id: draft(d.id), createdAt: d.createdAt, ownerId: ME, origin, status: d.status, step: d.step,
        whoId: whoIds ? whoIds[0] : p?.Id || undefined, whoIds, toName: p || whoIds ? undefined : d.to,
        whatId: (d.account && acc(d.account)) || accountByName(d.account) || accountIdOf(p) || (meeting?.WhatId) || null,
        toAddress: d.email || p?.Email || '', subject: d.subject, body, pitch, swap: d.swap && clean({ ...d.swap, text: asRaya(d.swap.text) }),
        agentId: src.agentId ? agent(src.agentId) : undefined, runId: d.batch ? run(d.batch) : src.run ? run(src.run) : undefined,
        sequenceId: src.seq ? seq(src.seq) : agentSeq(src.agentId), eventId: meeting ? meeting.Id : undefined, jobId: src.job,
        edited: d.edited, sentAt: d.sentAt, decidedAt: d.decidedAt,
      })
    }
    let drafts = Array.isArray(saved.drafts) ? saved.drafts.filter(Boolean).map(d => convertDraft(d)) : undefined
    // Blobs saved before the review queue: a repeat user gets the seeded drafts (review items come from the fresh seed).
    if (!saved.updatesFrom && stage === 'repeat') drafts = [...seedDrafts(), ...(drafts || [])]

    // Runs: outbound runs and enroll batches, then the agents' run logs as job runs. A run agent's log entry for a booking is that
    // outbound run's output (matched on its booking time), not a second run.
    const convertRun = r => {
      const kind = r.kind === 'enroll' ? 'enroll' : 'outbound', p = r.plan || r, ids = xs => (xs || []).map(who).filter(Boolean)
      return clean({
        id: run(r.id), kind, status: r.status, prompt: p.prompt, matched: p.matched, crm: p.crm, sample: p.sample, expired: r.expired,
        startedAt: r.startedAt, readyAt: r.readyAt, approvedAt: r.approvedAt, decidedAt: r.decidedAt, repliedAt: r.repliedAt, bookedAt: r.bookedAt,
        chatId: chat(r.chatId), messageId: msg(r.msgId),
        leads: kind === 'outbound' ? { found: ids(p.found), fresh: ids(p.fresh), qualified: ids(p.qualified), low: ids(p.low), held: ids(r.held) } : undefined,
        skipped: kind === 'outbound' ? (p.skipped || []).map(x => clean({ whoId: who(x.id), why: x.why, company: x.name, stage: x.stage, runId: x.run ? run(x.run) : undefined, sequenceName: x.seq, meetingTitle: x.meeting })) : undefined,
        postedAt: p.postedAt ? Object.fromEntries(Object.entries(p.postedAt).map(([k, v]) => [who(k), v]).filter(([k]) => k)) : undefined,
        draftIds: (r.drafts || []).map(x => draft(typeof x === 'string' ? x : x?.id)).filter(Boolean),
        eventIds: (r.bookings || []).map(x => evt(typeof x === 'string' ? x : x?.id)).filter(Boolean),
        replies: Array.isArray(r.replies) ? r.replies.map(x => clean({ whoId: who(x.lead), at: x.at, text: x.text })) : undefined,
        sequenceId: r.seqId ? seq(r.seqId) : undefined, sequenceName: r.seqName, stepCount: r.steps, leftOut: r.leftOut,
        approvedFrom: r.origin, edited: r.edited, from: email(r.from), via: r.via, cal: r.cal, dest: r.dest === 'Rox' ? 'Raya' : r.dest,
        agentId: r.agentId ? agent(r.agentId) : undefined, createdAt: r.startedAt || now(), ownerId: ME,
      })
    }
    const runs = oldRuns.filter(Boolean).map(convertRun)
    for (const a of oldAgents) {
      for (const e of Array.isArray(a?.runLog) ? a.runLog : []) {
        const booked = a.fromRun && runs.find(r => r.kind === 'outbound' && r.bookedAt && r.bookedAt === e.at && !r.output)
        if (booked) { booked.output = asRayaOutput(e.output); continue }
        const seededId = e.seeded && (a.id === 'a-deal' ? SEED_RUN_IDS.deal : a.id === 'a-upsell' ? SEED_RUN_IDS.upsell : null)
        runs.push(clean({ id: seededId || newId('run'), kind: 'job', status: 'done', agentId: agent(a.id), startedAt: e.at, createdAt: e.at, ownerId: a.owner === 'shared' ? SHARED_OWNER_ID : ME,
          output: asRayaOutput(e.output), sample: e.sample, seeded: e.seeded }))
      }
    }
    // No agents list: load() fills the fresh seed's agents, so their seeded runs come too (the older build read them from the seed).
    if (!hasAgents && stage === 'repeat') runs.push(...seedRuns())

    // Sequences. agentKind keeps the owner line ('Outbound agent', 'Inbound agent'); ownerId is a User.
    const seqAgent = q => oldAgents.find(a => a && a.kind !== 'custom' && seqOf(a) === q.id)
    const KIND_OF = { 'outbound agent': 'outbound', 'inbound agent': 'inbound' }
    const sequences = oldSeqs.filter(Boolean).map(q => {
      const id = seq(q.id), seed = SEQUENCES.find(x => x.id === id), g = seqAgent(q), agentKind = KIND_OF[String(q.owner || '').toLowerCase()] || (g ? g.kind : undefined)
      return clean({
        id, createdAt: seed ? seed.createdAt : g?.createdAt || now(), name: q.name, active: q.active !== false, ownerId: g?.owner === 'shared' ? SHARED_OWNER_ID : agentKind ? ME : userOf(q.owner),
        agentId: g ? agent(g.id) : undefined, agentKind,
        counts: { enrolled: q.enrolled || 0, replies: q.replies || 0, meetings: q.meetings || 0 },
        steps: (q.steps || []).map((st, i) => ({ id: seed?.steps[i]?.id || newId('stp'), channel: st.ch, day: st.day, mode: st.mode, subject: st.subject })),
      })
    })
    // An outbound or inbound agent whose sequence is gone keeps its steps as a sequence of its own.
    for (const a of oldAgents) {
      if (!a || a.kind === 'custom' || !Array.isArray(a.steps) || seqThere(seqOf(a))) continue
      sequences.push({ id: seq(seqOf(a)), createdAt: a.createdAt || now(), name: a.name, active: true, ownerId: a.owner === 'shared' ? SHARED_OWNER_ID : ME, agentId: agent(a.id), agentKind: a.kind,
        counts: { enrolled: 0, replies: 0, meetings: 0 }, steps: a.steps.map(st => ({ id: newId('stp'), channel: st.ch, day: st.day, mode: st.mode, subject: st.subject })) })
    }

    // Agents. Older blobs: needs, template, tuning and the sequence fields come from the seed agent with the same id.
    const COUNT_KEYS = ['prospects', 'sent', 'replies', 'meetings', 'runs']
    const agents = oldAgents.filter(Boolean).map(a => {
      const id = agent(a.id), seed = SEED_AGENTS.find(x => x.id === id)
      const { owner, template, seq: _s, lastRun, runLog, steps, prospects, sent, replies, meetings, runs: _r, thread, ...rest } = a
      const counts = Object.fromEntries(COUNT_KEYS.filter(k => a[k] != null).map(k => [k, a[k]]))
      const old = seed && !('seeded' in a)
      return clean({
        ...rest, id, seed: a.seed || a.id, ownerId: owner === 'shared' ? SHARED_OWNER_ID : ME, visibility: owner === 'shared' ? 'shared' : 'private',
        needs: a.needs || seed?.needs || [], templateId: template || seed?.templateId, tuning: a.tuning || seed?.tuning,
        sequenceId: a.kind !== 'custom' && (seqThere(seqOf(a)) || Array.isArray(steps)) ? seq(seqOf(a)) : undefined,
        lastRunId: lastRun ? run(lastRun) : undefined, counts: { ...(seed?.counts || {}), ...counts },
        ...(old ? clean({ sendMode: seed.sendMode, clean: seed.clean, seeded: seed.seeded }) : {}),
        thread: (Array.isArray(thread) ? thread : []).map(m => { const { at, ...x } = m || {}; return clean({ ...x, id: msg(m?.id), createdAt: at, text: x.role === 'agent' ? asRaya(x.text) : x.text, lines: x.role === 'agent' && Array.isArray(x.lines) ? x.lines.map(asRaya) : x.lines }) }),
      })
    })

    // Bookings: Events a run booked, 1 attendee each.
    const bookings = (Array.isArray(saved.bookings) ? saved.bookings : []).filter(b => b && b.at).map(b => {
      const min = b.min || 30, WhoId = who(b.lead) || personByName(b.who?.[0], b.company)?.Id
      return clean({ Id: evt(b.id), Subject: b.title, StartDateTime: b.at, EndDateTime: new Date(Date.parse(b.at) + min * 60e3).toISOString(), DurationInMinutes: min, IsAllDayEvent: false, ShowAs: 'Busy',
        WhoId, WhatId: (b.account && acc(b.account)) || accountIdOf(personById(WhoId)) || null, OwnerId: ME, CreatedDate: b.bookedAt,
        raya: clean({ runId: b.run ? run(b.run) : undefined, agentId: b.agentId ? agent(b.agentId) : undefined, reply: b.reply, bookedAt: b.bookedAt, by: b.by }) })
    })

    // Chats and their messages. Job results keep their snapshot text; their links become ids (whatId, whoId, signalId, opportunityId).
    const convertInput = i => i && typeof i === 'object' ? clean({ whatId: acc(i.account), source: i.source, templateId: i.template }) : i
    const signalFor = (accountId, type) => SIGNALS.find(s => s.whatId === accountId && (!type || s.type === type))
    const convertResult = r => {
      if (!r || typeof r !== 'object') return r
      const steps = Array.isArray(r.steps) ? r.steps.map(asRaya) : r.steps
      if (r.kind === 'brief_email') {
        const whatId = acc(r.account), b = r.brief || {}
        return clean({ kind: r.kind, whatId, steps, brief: clean({ industry: b.industry, employees: b.size != null ? Number(String(b.size).replace(/,/g, '')) : undefined, website: b.domain,
          signalId: b.signal ? signalFor(whatId, b.signal.type)?.id : undefined, contact: b.contact ? clean({ whoId: who(b.contact.id), why: b.contact.why }) : null }),
          draft: r.draft ? convertDraft(r.draft, 'job') : null })
      }
      if (r.kind === 'list') return clean({ ...r, account: undefined, whatId: acc(r.account), steps, rows: (r.rows || []).map(x => ({ whatId: acc(x.account), reason: x.reason })) })
      if (r.kind === 'signals') return clean({ ...r, steps, rows: (r.rows || []).map(x => { const whatId = acc(x.account); return { whatId, signalId: signalFor(whatId, x.type)?.id } }) })
      if (r.kind === 'risks') return clean({ ...r, steps, rows: (r.rows || []).map(x => ({ opportunityId: opp(x.id), whatId: acc(x.account), name: x.name, amount: x.amount, risks: (x.risks || []).map(k => ({ title: k.title, why: k.why, evidence: (k.evidence || []).map(convertEvidence) })) })) })
      if (r.kind === 'template') return clean({ ...r, template: undefined, templateId: r.template, steps, output: asRayaOutput(r.output) })
      return r
    }
    const convertMessage = m => {
      if (!m || typeof m !== 'object') return m
      const { at, job, run: r, accounts, picked, alt, ...x } = m
      return clean({
        ...x, id: msg(m.id), createdAt: at, jobId: job, runId: r ? run(r) : undefined, input: convertInput(x.input), result: convertResult(x.result),
        whatIds: Array.isArray(accounts) ? accounts.map(acc).filter(Boolean) : undefined, pickedId: picked ? acc(picked) : undefined,
        alt: alt && clean({ label: alt.label, jobId: alt.job, input: convertInput(alt.input) }),
        text: x.role === 'assistant' ? asRaya(x.text) : x.text,
      })
    }
    const chats = (Array.isArray(saved.chats) ? saved.chats : []).filter(Boolean).map(c => ({ id: chat(c.id), title: c.title, createdAt: c.createdAt, ownerId: ME, pending: false, messages: (c.messages || []).map(convertMessage) }))

    // Review items (was updates).
    const FIELD = { stage: 'StageName', close: 'CloseDate', role: 'Role' }
    const reviewItems = (Array.isArray(saved.updates) ? saved.updates : []).filter(Boolean).map(u => {
      const id = review(u.id), seed = SEED_REVIEW_ITEMS.find(x => x.id === id), src = u.source || {}
      return clean({ id, kind: 'crmUpdate', field: FIELD[u.op], value: u.op === 'role' ? u.role : u.to, appliedValue: u.applied, status: u.status, edited: u.edited, decidedAt: u.decidedAt, createdAt: u.createdAt || now(), ownerId: ME,
        whatId: opp(u.opp), whoId: u.person ? who(u.person) : undefined, evidenceId: src.kind === 'meeting' ? pickId(SEED_IDS.event, src.meeting) : seed?.evidenceId,
        evidenceAt: src.at, quote: src.quote, note: src.note })
    })

    // Kept outputs: accounts become whatIds, ref becomes draftId or runId.
    const kept = (Array.isArray(saved.kept) ? saved.kept : []).filter(Boolean).map(k => clean({
      id: keep(k.id), createdAt: k.at || now(), ownerId: ME, kind: k.kind, action: k.action, jobId: k.job, label: asRaya(k.label), sample: k.sample,
      whatIds: Array.isArray(k.accounts) ? k.accounts.map(acc).filter(Boolean) : undefined,
      draftId: k.kind === 'draft' && k.ref ? draft(k.ref) : undefined, runId: k.kind === 'outbound' && k.ref ? run(k.ref) : undefined,
      chatId: k.chatId ? chat(k.chatId) : undefined, messageId: k.msgId ? msg(k.msgId) : undefined,
    }))

    // Columns and their answers: the old cell key was column key + account id. Read for every known pair, never parsed.
    const columns = (Array.isArray(saved.columns) ? saved.columns : []).filter(Boolean).map(c => ({ id: col(c.key), createdAt: now(), ownerId: ME, name: c.name, prompt: c.prompt, type: c.bool ? 'bool' : 'text' }))
    const answers = {}
    for (const c of saved.columns || []) for (const [old, id] of Object.entries(SEED_IDS.account)) {
      const v = saved.cells?.[c.key + old]
      if (v != null) (answers[id] = answers[id] || {})[col(c.key)] = v
    }

    // Connections: keyed by app name, as the UI needs. Blobs saved before the connection model only have the boolean map.
    // An app the boolean map names takes the fresh seed's record when it has one (the older build read fresh.conn the same way).
    const seedConn = !saved.conn && stage === 'repeat' ? SEED_CONN() : {}
    const oldConn = saved.conn || Object.fromEntries(Object.keys(saved.connected || {}).filter(k => saved.connected[k]).map(k => [k, { status: 'connected', account: LEGACY_EMAIL, at: now(), lastSync: now(), write: false }]))
    const conn = Object.fromEntries(Object.entries(oldConn).filter(([, c]) => c).map(([app, c]) => [app, own(seedConn, app) ? seedConn[app] : clean({
      id: newId('cxn'), createdAt: c.at || c.requestedAt || now(), app, status: c.status, accountEmail: email(c.account), connectedAt: c.at, lastSyncAt: c.lastSync, writeBack: !!c.write, requestedAt: c.requestedAt, failedAt: c.failedAt, ownerId: ME,
    })]))

    const b = saved.brief || {}
    // undefined: the old blob never had it, and load() fills it from freshState(stage), as the older build did ({ ...fresh, ...saved }).
    const out = clean({
      schemaVersion: SCHEMA_VERSION, seedVersion: saved.seedVersion || 1, stage,
      user: { ...freshUser(), raya: { org: 'Raya', myAccountIds: (saved.myAccounts || []).map(acc).filter(Boolean), brief: { time: b.time || '8:00', slack: !!b.slack, email: !!b.email } } },
      agents: hasAgents ? agents : undefined, runs: hasAgents || Array.isArray(saved.outboundRuns) ? runs : undefined, chats,
      sequences: hasSeqs ? sequences : sequences.length ? [...(stage === 'repeat' ? SEQUENCES : []), ...sequences] : undefined,
      enrollments: stage === 'repeat' ? SEED_ENROLLMENTS : [], opps, columns, answers,
      role: own(saved, 'role') ? saved.role : undefined, gettingStartedHidden: !!saved.gettingStartedHidden,
      pitch: saved.pitch === LEGACY_PITCH || !saved.pitch ? PITCH : saved.pitch, drafts, kept,
      reviewItems: Array.isArray(saved.updates) ? reviewItems : undefined, reviewItemsFrom: saved.updatesFrom || undefined, bookings,
      brief: saved.brief ? { id: newId('brf'), createdAt: b.issuedAt || now(), ownerId: ME, issuedAt: b.issuedAt || null, windowFrom: b.prevAt || null, readAt: b.readAt || null, channels: { slack: !!b.slack, email: !!b.email } } : undefined,
      visits: saved.visits || undefined,
      analytics: Array.isArray(saved.events) ? saved.events : undefined,
      idRemap: R,
    })
    return withConn(out, conn)
  } catch (e) {
    console.error('Raya: could not migrate the saved state. It stays under the old key.', e)
    return saved
  }
}

/* ---------- Load ---------- */
// Set when a saved blob exists but could not be loaded or migrated: this session runs on fresh state and never saves over it.
let saveBlocked = false
// Old column picks (DataTable) move to their new keys. A column id a migration remapped is rewritten.
function migrateSideKeys(remap) {
  try {
    const keys = []
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i))
    for (const k of keys.filter(k => k && k.startsWith(LEGACY_KEYS.cols))) {
      const id = k.slice(LEGACY_KEYS.cols.length), raw = localStorage.getItem(k)
      if (localStorage.getItem(colsKey(id)) == null && raw != null) {
        let v = raw
        try { const list = JSON.parse(raw); if (Array.isArray(list)) v = JSON.stringify(list.map(c => pickId(remap?.column, c) || c)) } catch {}
        localStorage.setItem(colsKey(id), v)
      }
      if (localStorage.getItem(colsKey(id)) != null) localStorage.removeItem(k)
    }
  } catch {}
}
function load() {
  let saved = null, had = false
  try {
    localStorage.removeItem(LEGACY_KEYS.statePrefix + 'v1')
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) { had = true; saved = JSON.parse(raw) }
    else {
      const old = localStorage.getItem(LEGACY_KEYS.state)
      if (old) {
        had = true
        const m = migrate(JSON.parse(old))
        if (m?.schemaVersion !== SCHEMA_VERSION) { saveBlocked = true; return freshState('repeat') }
        // Save under the new key, then remove the old key only once the new one reads back.
        localStorage.setItem(STORAGE_KEY, JSON.stringify(m))
        if (localStorage.getItem(STORAGE_KEY)) localStorage.removeItem(LEGACY_KEYS.state)
        saved = m
      }
    }
    migrateSideKeys(saved?.idRemap)
    // A first visit straight to #/signin (a link from the website) starts signed out, so Start free is the first thing it sees.
    // Sign in (returning) then brings back the demo account. Any other first visit opens the demo account signed in, as before.
    if (!saved) return /^#\/signin/.test(window.location.hash) ? { ...freshState('repeat'), session: null } : freshState('repeat')
    if (saved.schemaVersion !== SCHEMA_VERSION) { saveBlocked = true; return freshState('repeat') }
    // Seed refresh first (once per SEED_VERSION), then re-anchor seeded close dates (every load).
    const s = reanchor(refreshSeed(saved))
    const kind = s.stage === 'new' ? 'new' : 'repeat'
    const fresh = freshState(kind)
    let n = { ...fresh, ...s, stage: kind, ...nextVisit({ ...s, stage: kind }, fresh.visits) }
    // Per-user settings a blob saved before prefs and channels existed take the defaults (User.raya is merged, never replaced).
    n = { ...n, user: { ...fresh.user, ...(s.user || {}), raya: { ...fresh.user.raya, ...(s.user?.raya || {}) } }, memory: { items: {}, sources: {}, ...(s.memory || {}) } }
    // Jobs saved before teammates existed get their owner (teammates.js teammateIdFor). team (teammate chats) defaults to {}.
    n = { ...n, agents: withTeammateIds(n.agents), team: n.team && typeof n.team === 'object' ? n.team : {} }
    // Step-built jobs are automations (10 Nov 2026, IA step 2). They move to the automations store once, kept raw in a backup key
    // first (data/automations.js importJobs), and leave the agents list with their job runs.
    const stepJobs = (n.agents || []).filter(isStepJob)
    if (stepJobs.length) { importJobs(stepJobs); const gone = new Set(stepJobs.map(a => a.id)); n = { ...n, agents: n.agents.filter(a => !gone.has(a?.id)), runs: (n.runs || []).filter(r => !(r?.kind === 'job' && gone.has(r.agentId))) } }
    // Team threads (Proposed): a blob saved before them loads with none. A thread that was playing resumes from its saved step.
    n = { ...n, threads: Array.isArray(s.threads) ? s.threads.filter(t => t && t.id && Array.isArray(t.messages)) : [] }
    // Billing and support (Proposed): a blob saved before them loads with the defaults (plan starter, 100 credits, no history, auto top-up off).
    n = { ...n, billing: loadBilling(s), support: Array.isArray(s.support) ? s.support : [], returnTo: s.returnTo || null }
    // Admin console (Proposed): a blob saved before it loads with Ben as Admin, production, kill switch off and read-only access.
    n = { ...n, admin: loadAdmin(s, n) }
    // A delivery time passed since the last brief: prepare a new one. Its window starts where the last one ended.
    const b = n.brief, due = b?.issuedAt && lastDelivery(n.user?.raya?.brief?.time || '8:00')
    if (due && Date.parse(due) > Date.parse(b.issuedAt)) n = ev({ ...n, brief: { ...b, windowFrom: b.issuedAt, issuedAt: due, readAt: null, channels: channelsOf(n) } }, 'brief_issued')
    return derive(withConn(n, n.conn || {}))
  } catch (e) {
    console.error('Raya: could not load the saved state. It is kept and not saved over this session.', e)
    if (had) saveBlocked = true
  }
  return freshState('repeat')
}

/* ---------- Reducer ---------- */
const mapAgent = (s, id, f) => ({ ...s, agents: s.agents.map(a => a.id === id ? f(a) : a) })
const mapChat = (s, id, f) => ({ ...s, chats: s.chats.map(c => c.id === id ? f(c) : c) })
const mapSeq = (s, id, f) => ({ ...s, sequences: s.sequences.map(q => q.id === id ? f(q) : q) })
const mapReview = (s, id, f) => ({ ...s, reviewItems: (s.reviewItems || []).map(u => u.id === id ? f(u) : u) })
const mapRun = (s, id, f) => ({ ...s, runs: (s.runs || []).map(r => r.id === id ? f(r) : r) })
const mapThread = (s, id, f) => ({ ...s, threads: threadsOf(s).map(t => t.id === id ? f(t) : t) })
const tmsg = m => clean({ id: newId('msg'), createdAt: now(), ...m })
const bump = (counts, k, by) => ({ ...(counts || {}), [k]: ((counts || {})[k] || 0) + by })

const ev = (s, name, props = {}) => {
  const at = now()
  const analytics = [...(s.analytics || []), clean({ name, at, stage: s.stage, ...props })]
  if (modernOnboarding && s.stage === 'new' && APPROVAL_EVENTS.includes(name) && !s.firstApprovalAt) {
    const recorded = current(s.analytics)?.events.find(event => APPROVAL_EVENTS.includes(event.name) && !event.sample)
    const firstApprovalAt = recorded?.at || (!props.sample ? at : null)
    if (firstApprovalAt) {
      if (!recorded) analytics.push({ name: 'first_approval', at, stage: s.stage, source: name })
      return { ...s, firstApprovalAt, analytics: analytics.slice(-ANALYTICS_CAP) }
    }
  }
  return { ...s, analytics: analytics.slice(-ANALYTICS_CAP) }
}

// After every change: find CRM updates, then prepare the first morning brief once it is unlocked.
const derive = s => ensureBrief(findReviewItems(s))

// The first brief is prepared the moment a CRM with deals and a result are both in (connect.js briefUnlocked).
function ensureBrief(s) {
  if (!s.brief || s.brief.issuedAt || !briefUnlocked(s)) return s
  return ev({ ...s, brief: { ...s.brief, issuedAt: now(), windowFrom: null, readAt: null, channels: channelsOf(s) } }, 'brief_issued', { first: true })
}

// Review items found in sample email and meetings (Demo). Each source is read once, when the CRM, deals and that source are all in:
// email needs an email app, meeting needs a calendar. Only items on open deals are added.
function findReviewItems(s) {
  if (!has(s, 'crm') || !s.opps?.length) return s
  let n = s
  for (const kind of ['email', 'meeting']) {
    const from = n.reviewItemsFrom || { email: false, meeting: false }
    if (from[kind] || !has(n, kind === 'email' ? 'email' : 'calendar')) continue
    const open = new Set(n.opps.filter(o => !o.IsClosed).map(o => o.Id)), have = new Set((n.reviewItems || []).map(u => u.id))
    const add = SEED_REVIEW_ITEMS.filter(u => evidenceKind(u.evidenceId) === kind && open.has(u.whatId) && !have.has(u.id)).map(makeReviewItem)
    n = ev({ ...n, reviewItems: [...(n.reviewItems || []), ...add], reviewItemsFrom: { ...from, [kind]: true } }, 'updates_found', { kind, n: add.length })
  }
  return n
}

// review: every step asks first. followups: step 1 asks, later Email and LinkedIn steps send. all: Email and LinkedIn send.
// Call steps are dialer tasks and always stay manual. Steps live on the sequence only.
const SENDS = ['Email', 'LinkedIn']
const modeSteps = (steps, mode) => steps.map((st, i) => ({ ...st, mode: !SENDS.includes(st.channel) || mode === 'review' || (mode === 'followups' && i === 0) ? 'manual' : 'auto' }))
// Runs whose leads are not emailed again (outbound.js planRun holds the same 3).
const HOLDS = ['awaiting', 'sent', 'booked']
// The Opportunity fields a logged change can name, in the order a patch is read.
const LOGGED_FIELDS = ['StageName', 'Amount', 'CloseDate', 'OwnerId', 'NextStep', 'Description']

// Every action runs core, then derive when the state changed.
// withAdmin (admin.js) gates, queues and logs the actions that write to Salesforce, and runs the Admin console's own actions.
// Journeys read their signals from state, so every change (and every cadence tick) is offered to journey.js tick.
// Every rhythm lives in a journey (journey.js ensurePlays): a sequence made anywhere gets its Simple outreach journey on the next change.
function reducer(s, a) { const n = journeyTick(ensurePlays(withAdmin(s, a, core))); return n === s ? s : derive(n) }

function core(s, a) {
  switch (a.type) {
    case 'reset': { const f = freshState(a.kind); return { ...f, analytics: [...(s.analytics || []), ...f.analytics].slice(-ANALYTICS_CAP), idRemap: s.idRemap || {} } } // the analytics log survives resets
    case 'event': return ev(s, a.name, a.props)
    // Credits (Proposed, Demo). creditSpend: a chat job or outbound run. planUpgrade: { plan, seats, period, from }. creditTopUp: { credits }.
    case 'creditSpend': return { ...s, billing: spend(billingOf(s), clean({ teammateId: a.teammateId, jobId: a.jobId })) }
    case 'planUpgrade': return ev({ ...s, billing: upgrade(billingOf(s), a) }, 'plan_upgraded', clean({ plan: a.plan, from: a.from, seats: a.seats, period: a.period }))
    case 'creditTopUp': return ev({ ...s, billing: topUp(billingOf(s), a.credits) }, 'credits_added', { credits: a.credits, from: a.from })
    case 'autoTopUpSet': return ev({ ...s, billing: { ...billingOf(s), autoTopUp: { ...billingOf(s).autoTopUp, ...a.patch } } }, 'auto_topup_set', { on: a.patch.on })
    // Enterprise: a request to talk (Demo). Nothing is sent anywhere.
    case 'teamRequest': return ev({ ...s, billing: { ...billingOf(s), teamRequests: [{ id: newId('req'), createdAt: now(), plan: 'enterprise', from: a.from || null, status: 'requested' }, ...billingOf(s).teamRequests] } }, 'team_plan_requested', { from: a.from })
    // A support request (tkt_, Demo): saved here, nothing is sent. route: what the user was looking at, when they chose to attach it.
    case 'supportSend': { const x = mask(a.message || ''); return ev({ ...s, support: [{ id: newId('tkt'), createdAt: now(), ownerId: s.user.Id, topic: a.topic, message: x.text, route: a.route || null, status: 'sent' }, ...(s.support || [])] }, 'support_sent', { topic: a.topic }) }
    // Settings > Notifications: per-event switches on prefs (drafts waiting, runs finished, low credits).
    case 'profileSave': {
      const n = withPrefs(s, { timezone: a.timezone, savedAt: now() })
      return ev({ ...n, user: { ...n.user, ...splitName(a.name), Email: a.email } }, 'profile_saved')
    }
    // key: 'pitch' | 'role' | 'gettingStartedHidden'.
    case 'set': return { ...s, [a.key]: a.value }
    case 'workspacePatch': return { ...s, workspace: { ...(s.workspace || {}), ...a.patch } }
    // Welcome (22 Oct 2026, pages/Welcome.jsx): the answers, the role and the company name, saved once at the end.
    case 'welcomeDone': { const x = a.answers || {}; return ev({ ...s, role: x.role || s.role, onboarding: { ...x, doneAt: now() }, user: { ...s.user, raya: { ...(s.user.raya || {}), org: x.company?.trim() || s.user.raya?.org } } }, 'onboarding_finished', { skipped: !!x.skipped }) }
    // Morning brief: opening an unread brief marks it read and logs what it showed. Delivery settings are the user's (user.raya.brief).
    case 'briefOpened': return briefUnread(s) ? ev({ ...s, brief: { ...s.brief, readAt: now() } }, 'brief_opened', a.counts) : s
    case 'briefSettings': { const d = { time: a.time, slack: !!a.slack, email: !!a.email }; return ev({ ...s, user: { ...s.user, raya: { ...(s.user.raya || {}), brief: d } } }, 'brief_delivery_set', d) }
    // { id, agent }. Outbound and inbound agents send email, so they need it unless told otherwise, and start in review mode.
    // teammateId: the teammate who owns the job, from the caller or teammates.js teammateIdFor (role, kind, keywords).
    case 'agentCreate': return { ...s, agents: [{ id: a.id, createdAt: now(), ownerId: s.user.Id, visibility: 'private', thread: [], counts: {}, needs: a.agent.kind === 'custom' ? [] : ['email'], ...(a.agent.kind === 'custom' ? {} : { sendMode: 'review', clean: 0 }), ...a.agent, teammateId: a.agent.teammateId || teammateIdFor(a.agent) }, ...s.agents] }
    // Send mode from the unlock card in Review: rewrites the steps of the agent's sequence.
    case 'agentMode': {
      const x = s.agents.find(g => g.id === a.id)
      if (!x) return s
      const q = sequenceOf(s, x), n = mapAgent(s, a.id, g => ({ ...g, sendMode: a.mode }))
      const m = q ? mapSeq(n, q.id, z => ({ ...z, steps: modeSteps(z.steps, a.mode) })) : n
      return a.mode === 'review' ? m : ev(m, 'autopilot_on', { mode: a.mode, agent: a.id })
    }
    // { id, steps }: step edits on the agent's Sequence tab change its sequence, so the Sequences page agrees.
    case 'agentSteps': { const q = sequenceOf(s, s.agents.find(g => g.id === a.id)); return q ? mapSeq(s, q.id, z => ({ ...z, steps: withStepIds(a.steps) })) : s }
    // { id, output }: 1 agent run, a job run in state.runs. counts.runs + 1. The first run in an analytics segment logs agent_first_output.
    case 'agentRun': {
      const x = s.agents.find(g => g.id === a.id)
      if (!x) return s
      const at = now(), seg = current(s.analytics), first = !seg?.events.some(e => e.name === 'agent_first_output')
      // A run can hand back drafts (Revenue Recovery's reconnection emails). They are filed as pending agent drafts, so they wait in
      // the teammate's chat and in Review. A person who already has a pending draft from this job gets no second one.
      const { drafts: handed, ...out } = a.output || {}
      const held = new Set((s.drafts || []).filter(d => d.status === 'pending' && d.agentId === x.id).map(d => d.whoId))
      const newDrafts = (handed || []).filter(d => !held.has(d.whoId)).map(d => clean({ ...d, id: newId('drf'), createdAt: at, ownerId: s.user.Id, origin: 'agent', agentId: x.id, status: 'pending', runId: undefined }))
      const r = clean({ id: a.runId || newId('run'), createdAt: at, ownerId: x.ownerId || s.user.Id, kind: 'job', status: 'done', agentId: x.id, specV: specV(x), startedAt: at, output: out, sample: a.output?.sample || undefined, draftIds: newDrafts.map(draft => draft.id) })
      const mine = (s.runs || []).filter(z => z.kind === 'job' && z.agentId === x.id).sort((p, q) => Date.parse(q.startedAt) - Date.parse(p.startedAt))
      const drop = new Set(mine.slice(RUN_LOG_CAP - 1).map(z => z.id))
      const n0 = mapAgent({ ...s, drafts: [...newDrafts, ...(s.drafts || [])], runs: [r, ...(s.runs || []).filter(z => !drop.has(z.id))] }, x.id, g => ({ ...g, counts: bump(g.counts, 'runs', 1) }))
      // Each run spends RUN_COST credits (Demo), from now on.
      const n = { ...n0, billing: spend(billingOf(n0), { teammateId: teammateIdFor(x), agentId: x.id, runId: r.id }) }
      return ev(n, first ? 'agent_first_output' : 'agent_run', { agent: x.id, template: x.templateId })
    }
    case 'jobRunRevert': {
      const ids = new Set(jobRunRevertPlan(s, a.jobId, a.id))
      if (!ids.size) return s
      const changed = mapRun(s, a.id, run => ({ ...run, revertedAt: now() }))
      return ev({ ...changed, drafts: s.drafts.filter(draft => !ids.has(draft.id)) }, 'job_run_reverted', { run: a.id, drafts: ids.size })
    }
    // A change to what the agent was told (prompt, rules, tools, tuning) is a new version (record.js). Pause, rename and Home are not.
    case 'agentUpdate': return mapAgent(s, a.id, x => withSpec(x, { ...x, ...a.patch }, s.user?.Id, now()))
    // Agent chat (Proposed): 1 line in the agent's own thread, { role: 'user' | 'agent', text, ... }. Never in state.chats.
    case 'agentSay': return mapAgent(s, a.id, x => ({ ...x, thread: [...(x.thread || []), { id: newId('msg'), createdAt: now(), ...masked(a.message) }].slice(-THREAD_CAP) }))
    // Its job runs go with it. Outbound runs stay with their chats.
    // A teammate-level chat line (teamChat.js). patch: an update to 1 line (the job picked from 'Which job?').
    case 'teamSay': { const t = (s.team || {})[a.id] || {}; return { ...s, team: { ...(s.team || {}), [a.id]: { ...t, thread: [...(t.thread || []), { id: newId('msg'), createdAt: now(), ...masked(a.message) }].slice(-THREAD_CAP) } } } }
    // Settings > Sending (Proposed, prototype): user.raya.sending { domains, rules }.
    case 'sendingSet': return { ...s, user: { ...s.user, raya: { ...(s.user.raya || {}), sending: { ...(s.user.raya?.sending || {}), ...a.patch } } } }
    // A teammate's profile (Proposed, side panel Settings): { title, desc, notify, alias }. alias: what you call them (teammates.js nameOf); id and face never change.
    case 'teamProfile': { const t = (s.team || {})[a.id] || {}; return { ...s, team: { ...(s.team || {}), [a.id]: { ...t, profile: { ...(t.profile || {}), ...a.patch } } } } }
    // The first meeting (meet.js): a patch to state.team[id].meet.
    case 'teamMeet': { const t = (s.team || {})[a.id] || {}; return { ...s, team: { ...(s.team || {}), [a.id]: { ...t, meet: { ...(t.meet || {}), ...a.patch } } } } }
    // 1 line in a job's thread changes (the choice picked on a schedule question).
    case 'agentMessageUpdate': return mapAgent(s, a.id, x => ({ ...x, thread: (x.thread || []).map(m => m.id === a.msgId ? { ...m, ...a.patch } : m) }))
    case 'teamMessageUpdate': { const t = (s.team || {})[a.id] || {}; return { ...s, team: { ...(s.team || {}), [a.id]: { ...t, thread: (t.thread || []).map(m => m.id === a.msgId ? { ...m, ...a.patch } : m) } } } }
    case 'agentDelete': return { ...s, agents: s.agents.filter(x => x.id !== a.id), runs: (s.runs || []).filter(r => !(r.kind === 'job' && r.agentId === a.id)) }
    // { id, patch }: any sequence fields (Proposed, 18 Oct 2026: name, steps, autoOn, stepOn, tuning). A step patch replaces the steps.
    case 'seqUpdate': return mapSeq(s, a.id, q => ({ ...q, ...a.patch, ...(a.patch.steps ? { steps: withStepIds(a.patch.steps) } : {}) }))
    // { id, patch }: 1 Enrollment (status 'interested' when the user confirms a suggested status on a reply).
    /* Multi-step sequences (cadence.js). cadenceTick: due steps and landed replies. cadenceClock { days }: Prototype only, moves the Raya
       clock so later steps and replies can be seen without waiting. cadenceTask { id, skip }: a Call or LinkedIn task done or skipped. */
    case 'cadenceTick': { let n = s; for (let i = 0; i < 8; i++) { const r = cadenceTick(n); if (r.s === n) break; n = r.events.reduce((m, [name, p]) => ev(m, name, p), r.s) } return n }
    case 'cadenceClock': return core({ ...s, cadence: { ...(s.cadence || {}), offset: (s.cadence?.offset || 0) + a.days * DAY } }, { type: 'cadenceTick' })
    case 'cadenceTask': return core(taskDone(s, a.id, a.skip), { type: 'cadenceTick' })
    /* Journeys (journey.js). journeyStart { journeyId, accountIds, from }: 1 run per account; a New logo run enrols its contacts in the
       Reach sequence, so step 1 waits in Review as 1 batch. journeyTask { id, skip }: the run's task done or skipped. journeyEnd { id, kind }. */
    case 'journeyStart': {
      const j = journeyById(s, a.journeyId), r = startRuns(s, a.journeyId, a.accountIds, a.from, { people: a.people, sequenceId: a.sequenceId })
      let n = ev(r.s, 'journey_started', { journey: a.journeyId, n: r.made.length, from: a.from })
      if (j?.sequenceId && r.whoIds.length && !a.noEnroll) {
        // Why each run's people may be left out, read before enrolling (outbound.js planEnroll), so the run can say it.
        const why = Object.fromEntries(r.made.map(x => [x.id, enrollLeftOut(planEnroll(n, peopleByIds(n, x.whoIds)).leftOut)]))
        n = core(n, { type: 'enrollStart', id: newId('run'), sequenceId: j.sequenceId, ids: r.whoIds })
        n = journeyAfterEnroll(n, r.made.map(x => x.id), j.sequenceId, why)
      }
      return n
    }
    case 'journeyTask': return ev(journeyTaskDone(s, a.id, a.skip), 'journey_task', { run: a.id, skip: !!a.skip })
    /* New journey (journey.js newJourney). { journey: { name, template, goal }, sequence: 'new' | <sequence id> }. A New logo journey with
       'new' gets its own sequence (DEFAULT_STEPS), owned by Outbound Prospector's outbound work. journeySet { id, patch }: link another sequence. */
    case 'journeyCreate': {
      let n = s, seqId = a.sequence !== 'new' ? a.sequence : null
      if (hasRhythm(a.journey) && a.sequence === 'new') { seqId = newId('seq'); n = core(n, { type: 'seqCreate', seq: { id: seqId, name: `${a.journey.name} outreach`, ownerId: s.user.Id, agentKind: 'outbound', active: true, steps: JOURNEY_STEPS } }) }
      const j = newJourney(n, { ...a.journey, sequenceId: seqId })
      return ev({ ...n, journeys: [...(n.journeys || []), { ...j, id: a.id || j.id }] }, 'journey_created', { template: a.journey.template, sequence: a.sequence === 'new' ? 'new' : 'existing' })
    }
    case 'journeySet': return { ...s, journeys: (s.journeys || []).map(j => j.id === a.id ? { ...j, ...a.patch } : j) }
    /* Pause means stop (19 Oct 2026, TurnOn.jsx promises it): pausing a journey also turns off its rhythm's automatic steps, and keeps what
       the switch was so Resume puts it back. Manual steps already wait for a person, so nothing sends while paused. */
    case 'journeyToggle': {
      const j = (s.journeys || []).find(x => x.id === a.id)
      if (!j) return s
      const pausing = j.status === 'live', q = j.sequenceId && (s.sequences || []).find(x => x.id === j.sequenceId)
      const was = q ? (q.autoOn ?? !!q.active) : null
      const sequences = q ? (s.sequences || []).map(x => x.id === q.id ? { ...x, autoOn: pausing ? false : (j.autoBefore ?? was) } : x) : s.sequences
      const journeys = s.journeys.map(x => x.id === a.id ? { ...x, status: pausing ? 'paused' : 'live', autoBefore: pausing ? was : undefined } : x)
      return { ...s, journeys, sequences }
    }
    case 'journeyEnd': return ev(journeyEnd(s, a.id, a.kind), 'journey_ended', { run: a.id, kind: a.kind })
    /* Two-way CRM sync (crmSync.js). crmSyncNow: pull the next round of CRM changes. crmConflict { id, side: 'crm' | 'raya' }. crmRule { rule }. */
    case 'crmSyncNow': { const n = syncNow(s); return n === s ? s : ev(n, 'crm_synced', { app: syncOf(n).log[0]?.app, round: syncOf(n).round }) }
    case 'crmConflict': return ev(resolveConflict(s, a.id, a.side), 'crm_conflict_resolved', { side: a.side })
    // Email validation (mailguard.js). { status, version, results }: merges new results in. Nothing else changes.
    case 'verifySet': { const V = verifyOf(s); return { ...s, verify: { ...V, ...(a.status ? { status: a.status } : {}), ...(a.version ? { version: a.version } : {}), at: now(), results: { ...V.results, ...(a.results || {}) } } } }
    // Knowledge base docs you add (knowledge.js). kbAdd { docs }, kbUpdate { id, patch }, kbRemove { id }.
    case 'kbAdd': case 'kbUpdate': case 'kbRemove': case 'kbRestore': return ev(kbCore(s, a), 'knowledge_' + a.type.slice(2).toLowerCase(), { n: a.docs?.length })
    case 'crmRule': return { ...s, crmSync: { ...syncOf(s), rule: a.rule } }
    // { seq }: a new sequence. Steps get ids. Defaults: active, the user as owner, zero counts.
    case 'seqCreate': return { ...s, sequences: [{ active: true, ownerId: s.user.Id, createdAt: now(), counts: { enrolled: 0, replies: 0, meetings: 0 }, ...a.seq, steps: withStepIds(a.seq.steps) }, ...s.sequences] }
    // { col: { id, name, prompt, type: 'bool' | 'text' } }. createdAt and ownerId default here.
    case 'columnAdd': return { ...s, columns: [...s.columns, { createdAt: now(), ownerId: s.user.Id, ...a.col }] }
    // { accountId, colId, value }: 1 answer (Account.raya.answers, kept in state.answers).
    case 'answerSet': return { ...s, answers: { ...s.answers, [a.accountId]: { ...(s.answers?.[a.accountId] || {}), [a.colId]: a.value } } }
    /* ---------- Team threads (Proposed, handoff.js) ---------- */
    case 'threadCreate': return ev({ ...s, threads: [a.thread, ...threadsOf(s)] }, 'thread_created', { thread: a.thread.id, playbook: a.thread.playbook, from: a.from })
    // { id, msgId, value }: an ask answered. 'add' hires the teammate quietly (a new job, no first-run), then the next ask or the script.
    case 'threadAnswer': {
      const t = threadById(s, a.id)
      if (!t) return s
      const { thread, hire } = threadAnswer(s, t, a.msgId, a.value)
      if (thread === t) return s
      const n = hire ? core(s, { type: 'agentCreate', id: hire.id, agent: hire.agent }) : s
      return ev(mapThread(n, t.id, () => advance(n, thread)), hire ? 'thread_hired' : 'thread_answered', { thread: t.id, value: a.value })
    }
    /* { id, step }: the next scripted step lands. A step that starts a teammate spends RUN_COST credits and logs a Handoff (hof_).
       An outcome files a pending draft (origin 'team') or CRM update in Review; a learn step adds a Vault memory (memory.learned). */
    case 'threadStep': {
      const t = threadById(s, a.id)
      if (!t || t.status !== 'working' || t.step !== a.step) return s
      const x = t.script[t.step]
      if (!x) return mapThread(s, t.id, z => ({ ...z, status: 'done', working: [], live: null, nextAt: null }))
      let n = s
      const at = now(), m = { role: x.k === 'status' ? 'status' : 'mate', k: x.k, from: x.from, to: x.to, text: x.text, lines: x.lines?.length ? x.lines : undefined, working: x.working?.length ? x.working : undefined }
      const hof = []
      if (x.spend) {
        n = { ...n, billing: spend(billingOf(n), { teammateId: x.spend, jobId: 'handoff', teamThreadId: t.id }) }
        hof.push({ id: newId('hof'), createdAt: at, from: x.k === 'plan' ? 'user' : x.from, to: x.spend, what: x.what, credits: RUN_COST })
      } else if (x.k === 'status' && x.to && x.to !== x.from) hof.push({ id: newId('hof'), createdAt: at, from: x.from, to: x.to, what: x.what, credits: 0 })
      if (x.outcome?.kind === 'draft') {
        const id = newId('drf')
        n = { ...n, drafts: [clean({ id, createdAt: at, ownerId: n.user.Id, origin: 'team', teamThreadId: t.id, teammateId: x.from, status: 'pending', ...x.outcome.draft }), ...(n.drafts || [])] }
        m.outcome = { kind: 'draft', id }
      }
      if (x.outcome?.kind === 'update') {
        const it = x.outcome.item, have = (n.reviewItems || []).find(u => u.status === 'pending' && u.whatId === it.whatId && u.field === it.field)
        const id = have?.id || newId('rvw')
        if (!have) n = { ...n, reviewItems: [...(n.reviewItems || []), { ...makeReviewItem({ id, ...it }), teamThreadId: t.id }] }
        m.outcome = { kind: 'update', id }
      }
      if (x.learn) {
        const mem = n.memory || {}
        n = { ...n, memory: { ...mem, learned: { ...(mem.learned || {}), [x.learn.key]: { key: x.learn.key, text: x.learn.text, teammateId: x.from, threadId: t.id, at } } } }
        m.memory = x.from
      }
      const next = t.step + 1, done = next >= t.script.length
      n = mapThread(n, t.id, z => ({ ...z, messages: [...z.messages, tmsg(m)], handoffs: [...(z.handoffs || []), ...hof], step: next, working: done ? [] : x.working || [],
        // live: the hand-off Home and the sidebar show. A teammate's own work ('Renewals Manager is pulling usage') keeps the last hand-off in view.
        live: done ? null : x.k === 'status' && (x.to !== x.from || !z.live) ? { from: x.from, to: x.to, what: x.what } : (x.working || []).length ? z.live : null,
        status: done ? 'done' : 'working', nextAt: done ? null : new Date(Date.now() + (z.script[next].wait || 1000)).toISOString() }))
      return hof.length || x.outcome || x.learn ? ev(n, x.outcome ? 'thread_outcome' : x.learn ? 'thread_learned' : 'handoff', { thread: t.id, to: x.spend || x.to, credits: x.spend ? RUN_COST : 0 }) : n
    }
    // Out of credits: the hand-off stops before the teammate starts. { id, to }. Resume journeys the same step once credits are back.
    case 'threadStop': return mapThread(s, a.id, z => z.status !== 'working' ? z : { ...z, status: 'stopped', working: [], live: null, nextAt: null,
      messages: [...z.messages, tmsg({ role: 'mate', k: 'stop', from: z.leadId, to: a.to, text: `I stopped here. {@${a.to}} can't start: you're out of credits. Add credits and I'll pick up where we left off.` })] })
    case 'threadResume': return mapThread(s, a.id, z => z.status !== 'stopped' ? z : { ...z, status: 'working', nextAt: new Date(Date.now() + 400).toISOString(), messages: z.messages.map(m => m.k === 'stop' && !m.resumedAt ? { ...m, resumedAt: now() } : m) })
    // A line from you. In a finished thread it starts a new round with the same teammates (handoff.js nextRound).
    case 'threadSay': return mapThread(s, a.id, z => {
      const w = { ...z, messages: [...z.messages, masked(tmsg({ role: 'user', text: a.text }))] }
      return z.status === 'done' && z.memberIds.length ? nextRound(s, w, a.text) : w
    })
    case 'threadAddMate': return mapThread(s, a.id, z => z.memberIds.includes(a.tid) ? z : { ...z, memberIds: [...z.memberIds, a.tid], messages: [...z.messages, tmsg({ role: 'system', text: `You added {@${a.tid}} to this thread.` })] })
    case 'threadDelete': return { ...s, threads: threadsOf(s).filter(t => t.id !== a.id) }
    case 'chatCreate': return { ...s, chats: [{ id: a.id, title: a.title, createdAt: now(), ownerId: s.user.Id, messages: [], ...(a.kind ? { kind: a.kind } : {}) }, ...s.chats] }
    // { name, outcome: 'connected' | 'admin' | 'cancelled', replace }. replace: the pick-1 peer this connection takes over from.
    // Admin merges into the existing record, so a reconnect that waits on an admin keeps its account, date and write-back.
    case 'connectResult': {
      const prev = s.conn[a.name]
      if (a.outcome === 'admin') return withConn(s, { ...s.conn, [a.name]: { ...prev, id: prev?.id || newId('cxn'), createdAt: prev?.createdAt || now(), app: a.name, ownerId: s.user.Id, status: 'admin', requestedAt: now() } })
      // Cancelled or failed (plan B): nothing connects, but the outcome is kept so the step that asked can say so and offer Try again.
      if (a.outcome !== 'connected') return { ...s, connectLast: { name: a.name, outcome: a.outcome, at: Date.now(), ...(a.reason ? { reason: a.reason } : {}) } }
      const t = now(), conn = { ...s.conn, [a.name]: { id: prev?.id || newId('cxn'), createdAt: prev?.createdAt || t, app: a.name, status: 'connected', accountEmail: s.user.Email, connectedAt: prev?.connectedAt || t, lastSyncAt: t, writeBack: prev?.writeBack || false, ownerId: s.user.Id } }
      if (a.replace && a.replace !== a.name) delete conn[a.replace]
      foldCovered(conn, a.name)
      // First sync (sync.js): queue it; SyncDriver walks it 1 kind at a time and the toast shows the counts.
      return queueSync(importDeals(relearn(withConn(s, conn), a.name), a.name), a.name, s.user.Email)
    }
    case 'syncTick': return tickSync(s)
    case 'syncHide': return { ...s, sync: { ...(s.sync || {}), hidden: true } }
    // Removing the imported deals also drops the pending review items on them. Reconnecting imports the deals and finds the items again.
    // What the app taught Raya (Vault sources it fed and no other app still holds) is forgotten by default, or kept with a.keep
    // (Proposed, after the earlier live app's disconnect dialog). A request still waiting on its admin taught nothing.
    case 'disconnect': {
      const conn = { ...s.conn }; delete conn[a.name]
      const n = withConn(a.removeDeals ? { ...s, opps: [], reviewItems: (s.reviewItems || []).filter(u => u.status !== 'pending'), reviewItemsFrom: { email: false, meeting: false } } : s, conn)
      const lost = sourcesOfApp(needsOf(a.name)).filter(x => holdsNeed(s, x) && !holdsNeed(n, x))
      if (!lost.length) return n
      const m = s.memory || {}, sources = { ...(m.sources || {}) }, kept = { ...(m.kept || {}) }
      for (const x of lost) { if (a.keep) { kept[x] = { app: a.name, at: now() }; delete sources[x] } else { sources[x] = now(); delete kept[x] } }
      return ev({ ...n, memory: { ...m, sources, kept } }, a.keep ? 'memory_kept_on_disconnect' : 'memory_source_forgotten', { app: a.name, sources: lost, via: 'disconnect' })
    }
    case 'syncNow': return s.conn[a.name] ? withConn(s, { ...s.conn, [a.name]: { ...s.conn[a.name], lastSyncAt: now() } }) : s
    // Keeps what the record had before it waited on the admin: first connection date and write-back.
    case 'adminApprove': {
      const { requestedAt, failedAt, ...prev } = s.conn[a.name] || {}
      const t = now(), peer = peerOf(s, a.name), conn = { ...s.conn, [a.name]: { ...prev, id: prev.id || newId('cxn'), createdAt: prev.createdAt || t, app: a.name, status: 'connected', accountEmail: prev.accountEmail || s.user.Email, connectedAt: prev.connectedAt || t, lastSyncAt: t, writeBack: prev.writeBack || false, ownerId: prev.ownerId || s.user.Id } }
      if (peer) delete conn[peer] // pick 1: an approved app replaces the connected peer
      foldCovered(conn, a.name)
      return importDeals(relearn(withConn(s, conn), a.name), a.name)
    }
    case 'expire': return s.conn[a.name] ? withConn(s, { ...s.conn, [a.name]: { ...s.conn[a.name], status: 'expired', failedAt: now() } }) : s
    // { name, on }: CRM write-back. Off until the user allows it from Opportunities or turns it on in the App drawer.
    case 'writeBack': return s.conn[a.name] ? withConn(s, { ...s.conn, [a.name]: { ...s.conn[a.name], writeBack: !!a.on } }) : s
    case 'oppsSet': return { ...s, opps: a.opps }
    /* ---------- Account (Proposed, after the earlier live app) ---------- */
    // A sign-in link sent to Slack or Telegram. It lasts LINK_MS. Expire (Demo) moves sentAt back past it.
    // mode: 'start' (Start free, a new account) or 'signin' (returning). next: where to land after (account.js safeNext).
    case 'loginStart': return ev({ ...s, login: { via: a.via, invite: a.invite || null, mode: a.mode || 'signin', next: a.next || null, sentAt: now() } }, 'login_link_sent', { via: a.via })
    case 'loginExpire': return s.login ? { ...s, login: { ...s.login, sentAt: new Date(Date.now() - LINK_MS - 1000).toISOString() } } : s
    case 'loginCancel': return { ...s, login: null }
    /* Open sign-up (PLG, Proposed 16 Oct 2026). Start free (a.fresh) and an invite both start a new account: a new user, stage new, the
       Starter plan with its free starter credits (billing.js freshBilling). Start free makes a new workspace (its first user is the Admin);
       an invite joins the inviter's as a Member (admin.js). A plain sign-in brings this browser's account back as it was.
       Google signs in with no chat channel to link; Slack and Telegram link the channel the user signed in with. */
    case 'signIn': {
      const link = (n, via) => via === 'google' ? n : withChannel(n, via, linkOf(n, via))
      if (a.invite || a.fresh) {
        const f = freshState('new'), n = { ...f, analytics: [...(s.analytics || []), ...f.analytics].slice(-ANALYTICS_CAP), idRemap: s.idRemap || {} }
        const user = a.invite && a.modern ? {
          ...n.user,
          ...(a.useCurrentAccount ? { ...splitName(s.user.Name), Email: s.user.Email } : {}),
          raya: { ...n.user.raya, org: a.workspace || n.user.raya.org },
        } : n.user
        const ses = newSession(user.Id, a.via)
        const workspace = a.invite && a.modern && a.workspace ? { name: a.workspace } : n.workspace
        const m = ev(link({ ...n, user, workspace, session: ses, login: null, invitedBy: a.invite ? a.inviter || null : null }, a.via), 'signed_in', { via: a.via, invite: a.invite || undefined })
        return ev(m, 'signup_completed', { method: a.via, next: a.next || undefined, invite: a.invite ? true : undefined })
      }
      const ch = s.user.raya?.channels?.[a.via]?.linked ? s : link(s, a.via), ses = newSession(s.user.Id, a.via)
      return ev({ ...ch, session: ses, login: null }, 'signed_in', { via: a.via })
    }
    // { op: 'shown' | 'dismissed' }: the 'Invite a teammate' prompt after the first approval. Shown once per account.
    case 'invitePrompt': return a.op === 'shown' ? (s.invitePrompt?.shownAt ? s : ev({ ...s, invitePrompt: { shownAt: now(), dismissedAt: null } }, 'invite_prompt_shown', { from: a.from }))
      : s.invitePrompt ? { ...s, invitePrompt: { ...s.invitePrompt, dismissedAt: now() } } : s
    // Log out ends this browser's session. returnTo: the page to land on after signing back in.
    case 'signOut': return ev({ ...s, session: null, login: null, returnTo: a.returnTo || null }, 'signed_out')
    // Removes the account and everything Raya remembers. The prototype starts over, signed out. The event log stays, as on every reset.
    case 'deleteAccount': { const f = freshState('new'); return ev({ ...f, session: null, analytics: [...(s.analytics || []), ...f.analytics].slice(-ANALYTICS_CAP), idRemap: s.idRemap || {} }, 'account_deleted') }
    // { prefs, name }: Preferences > Save changes. Name is the User record's.
    case 'prefsSave': {
      const n = withPrefs(s, { ...a.prefs, savedAt: now() })
      return ev(a.name && a.name !== s.user.Name ? { ...n, user: { ...n.user, ...splitName(a.name) } } : n, 'prefs_saved', { reach: a.prefs.reach, quiet: !!a.prefs.quiet?.on })
    }
    // { ch: 'slack' | 'telegram' }: say hi on a channel (the first message), linking it if needed.
    case 'channelHi': return ev(withChannel(s, a.ch, { ...(s.user.raya?.channels?.[a.ch]?.linked ? {} : linkOf(s, a.ch)), saidHiAt: now() }), 'channel_hi', { ch: a.ch })
    // Vault: { key, patch } on 1 MemoryItem (status, text, corrected, forgottenAt). { source, forget }: forget or learn again from a source.
    // A corrected text is masked before it is stored (safety.js).
    case 'memSet': {
      const m = s.memory || {}, items = m.items || {}, was = items[a.key] || {}, x = typeof a.patch?.text === 'string' ? mask(a.patch.text) : null
      const patch = x ? { ...a.patch, text: x.text, masked: x.masked || null } : a.patch
      return { ...s, memory: { ...m, items: { ...items, [a.key]: { id: was.id || memId(a.key), ...was, ...patch } } } }
    }
    case 'memSource': {
      const m = s.memory || {}, sources = { ...(m.sources || {}) }, kept = { ...(m.kept || {}) }
      if (a.forget) { sources[a.source] = now(); delete kept[a.source] } else delete sources[a.source]
      return ev({ ...s, memory: { ...m, sources, kept } }, a.forget ? 'memory_source_forgotten' : 'memory_source_restored', { source: a.source })
    }
    case 'inviteCreate': return ev({ ...s, invites: [a.invite, ...(s.invites || [])] }, 'invite_created')
    case 'inviteRevoke': return ev({ ...s, invites: (s.invites || []).map(i => i.id === a.id ? { ...i, revokedAt: now() } : i) }, 'invite_revoked')
    case 'reminderAdd': { const x = mask(a.reminder.text); return ev({ ...s, reminders: [...(s.reminders || []), x.masked ? { ...a.reminder, text: x.text, masked: x.masked } : a.reminder] }, 'reminder_created') }
    case 'reminderDone': return { ...s, reminders: (s.reminders || []).map(r => r.id === a.id ? { ...r, status: 'done', doneAt: now() } : r) }
    case 'reminderNudged': return { ...s, reminders: (s.reminders || []).map(r => r.id === a.id ? { ...r, nudgedAt: now(), heldForQuiet: !!a.held } : r) }
    // { opp: { Id (tempId('Opportunity')), Name, AccountId, Amount, CloseDate, StageName, NextStep } }. The rest is filled here, with
    // 1 logged 'created' change (a Raya Change, model.js newChange), so the morning brief lists it as a pipeline movement.
    // { id }: removes a deal the user just added (onboarding Undo, plan B).
    // { id, object, rows, columns, mapping }: a people or companies list imported from chat (plan C). Kept as a list until those records
    // have their own store; Undo removes it.
    case 'importListAdd': return { ...s, importLists: [...(s.importLists || []), { id: a.id, object: a.object, rows: a.rows, columns: a.columns, mapping: a.mapping, at: now() }] }
    case 'importListRemove': return { ...s, importLists: (s.importLists || []).filter(x => x.id !== a.id) }
    case 'oppRemove': return { ...s, opps: s.opps.filter(o => o.Id !== a.id) }
    /* Sample data (plan B, 9 Dec 2026): a user with nothing to connect can try Raya on the seeded demo deals, each marked sample, with
       state.sampleData set so the app can label it and offer Remove. Removing takes only the sample deals away. */
    case 'sampleLoad': return s.sampleData ? s : { ...s, sampleData: { loadedAt: now() }, opps: [...s.opps, ...seedOpps().map(o => ({ ...o, sample: true }))] }
    case 'sampleRemove': return { ...s, sampleData: null, opps: s.opps.filter(o => !o.sample) }
    case 'oppCreate': {
      const t = now(), o = a.opp, me = s.user.Id
      const created = newChange({ whatId: o.Id, ownerId: me, field: 'created', text: `Created at ${o.StageName}`, change: { type: 'created', to: o.StageName }, at: t })
      // A deal made from a lead (Convert) or a form keeps what it brings: its contact roles, owner and raya fields (10 Nov 2026, P0-1).
      return { ...s, opps: [{ Description: '', NextStep: '', ...o, OwnerId: o.OwnerId || me, ...stageFlags(o.StageName), LastStageChangeDate: t, contactRoles: o.contactRoles || [],
        activity: [created, ...(o.activity || [])], raya: { risks: [], ...(o.raya || {}) } }, ...s.opps] }
    }
    /* { id, patch, log?: { text } }. patch uses Salesforce field names (StageName, Amount, CloseDate, OwnerId, NextStep, Description),
       contactRoles, or raya (merged into the deal's raya, never replacing it). A StageName change sets IsClosed and IsWon, and a
       move to a different open stage sets LastStageChangeDate; closing keeps the open stage in raya.lastOpenStage (Reopen sends StageName: raya.lastOpenStage).
       log adds 1 Raya Change (model.js newChange; field: the first changed field, null for roles, risks and notes) with a typed change.
       Raya never writes OpportunityFieldHistory: it is read-only, and Salesforce writes its own rows on write-back. */
    case 'oppUpdate': {
      const o = s.opps.find(x => x.Id === a.id)
      if (!o) return s
      const t = now(), p = a.patch || {}
      const next = { ...o, ...p, ...(p.raya ? { raya: { ...(o.raya || {}), ...p.raya } } : {}) }
      const stageMoved = 'StageName' in p && p.StageName !== o.StageName
      // A move to an open stage other than the one the deal sat in (from), as before. A closed deal dragged to a new open stage counts.
      const from = openStageOf(o), openMove = !!p.StageName && !isClosedStage(p.StageName) && p.StageName !== from
      if (stageMoved) {
        // Only an open move restamps LastStageChangeDate, as before: closing and reopening at the same stage leave it alone, so the
        // brief's stall check and 'going quiet' outputs read a reopened deal the same way. Salesforce sets its own value on write-back.
        Object.assign(next, stageFlags(p.StageName), openMove ? { LastStageChangeDate: t } : {})
        // Sales cycle (22 Oct 2026, cycle.js): a deal that closes in Raya keeps when it opened and when it closed, so its days to close
        // count toward the 'With Raya' number. openedAt is fixed the first time (the CRM's CreatedDate, else the first thing on record).
        if (isClosedStage(p.StageName) && !o.IsClosed) next.raya = { ...(next.raya || {}), lastOpenStage: o.StageName, closedAt: t, openedAt: o.raya?.openedAt || openedOf(o)?.at || t }
        else if (!isClosedStage(p.StageName) && o.IsClosed && next.raya?.closedAt) next.raya = { ...next.raya, closedAt: null }
      }
      const change = p.StageName === CLOSED_WON ? { type: 'won', amount: next.Amount } : p.StageName === CLOSED_LOST ? { type: 'lost', reason: next.raya?.lossReason }
        : openMove ? { type: 'stage', from, to: p.StageName }
        : 'Amount' in p && Number(p.Amount) !== Number(o.Amount) ? { type: 'amount', from: Number(o.Amount), to: Number(p.Amount) } : undefined
      const field = LOGGED_FIELDS.find(k => k in p) || null
      const entry = a.log && newChange({ whatId: o.Id, ownerId: s.user.Id, field, oldValue: field ? o[field] ?? null : null, newValue: field ? next[field] ?? null : null,
        text: a.log.text, change, at: t })
      // A pending review item on this deal that the edit made moot leaves the queue: the deal closed (skipped), or its stage or close
      // date now equals the proposed value (applied). Else Review would offer an Approve that changes nothing.
      const moot = u => u.status === 'pending' && u.whatId === o.Id && (next.IsClosed ? 'skipped' : (u.field === 'StageName' || u.field === 'CloseDate') && next[u.field] === u.value ? 'applied' : null)
      const reviewItems = (s.reviewItems || []).some(moot) ? s.reviewItems.map(u => { const st = moot(u); return st ? { ...u, status: st, decidedAt: t, ...(st === 'applied' ? { appliedValue: u.value } : {}) } : u }) : s.reviewItems
      return { ...s, reviewItems, opps: s.opps.map(x => x.Id === a.id ? { ...next, activity: entry ? [entry, ...(next.activity || [])] : next.activity } : x) }
    }
    /* { id, item: { kind: 'call' | 'email' | 'note' | 'task' | 'system', text, due? } }: 1 record on the deal, owned by the user.
       call and email: a completed Task (TaskSubtype Call or Email). task: an open Task due item.due (default today). note: a Note.
       system: a Raya log line (a Raya Change with field null), e.g. 'Notes and risks written back to Salesforce'. */
    /* Agentic CRM (crm.js, Proposed 22 Oct 2026). crmEdit { object, id, field, value, by?, source? }: 1 field on 1 record, logged as a
       Change. A deal edit also goes through oppUpdate, so Opportunities, the brief and Review see it. crmApprove { id, value? } writes a
       suggestion (value = the user's edit of it), crmSkip drops it, crmRestore brings a skipped one back. */
    // crmLog { object, id, field?, from?, to?, by?, source?, text?, icon? } (9 Nov 2026): a write that changed something outside crmEdit
    // (Records store, tags, a draft, an event form) leaves its Change here, so every write is on the record's Activity. Writes nothing else.
    case 'crmLog': return crmWithLog(s, a)
    case 'crmEdit': {
      const f = crmField(a.object, a.field)
      if (!f) return s
      const n = crmWithEdit(s, a)
      // An event's value lands on the event itself (state.events), like a deal's lands on the deal: 1 source for the Events page.
      if (n !== s && a.object === 'event') return { ...n, events: eventsOf(n).map(e => e.id === a.id ? { ...e, [a.field]: a.value } : e) }
      if (n === s || a.object !== 'deal') return n
      return core(n, { type: 'oppUpdate', id: a.id, patch: { [a.field]: a.value }, log: { text: `${f.label} changed by ${a.edited ? 'you, editing Raya\'s suggestion' : a.by === 'raya' ? 'Raya, approved by you' : 'you'}.${a.source?.from ? ` Source: ${a.source.kind} from ${a.source.from}.` : ''}` } })
    }
    /* crmApprove { id, value?, force?, channel? } (23 Oct 2026, Rox Tether): approving happens in the app only (channels.js), and the write
       carries when Raya read the record. A person's newer edit to the field refuses it unless force (the user chose Approve over my edit). */
    case 'crmApprove': {
      const x = crmOf(s).suggestions.find(u => u.id === a.id)
      if (!x || x.status !== 'pending') return s
      if (!channelAllows('approve', a.channel)) return ev(s, 'channel_required', { action: 'approve', channel: a.channel, field: x.field })
      if (!a.force && (x.conflict || changedSince(s, x.object, x.recordId, x.field, x.at || x.source?.at))) return ev(s, 'precondition_failed', { field: x.field })
      const v = a.value ?? x.value
      // 1 gate for every stage move (10 Nov 2026, UX research P0-2): an approval that moves a deal into a stage with empty entry fields,
      // or to Closed Lost, is refused unless it came through the gate form (a.gated). Nothing is written; the suggestion stays pending.
      if (x.object === 'deal' && x.field === 'StageName' && !a.gated && stageGate(crmRecord(s, 'deal', x.recordId) || {}, v)) return ev(s, 'stage_gate_required', { field: x.field, stage: v })
      // 9 Nov 2026 (happy-flow test): keep the value it replaced, so Undo puts it back in 1 click; an edited value is credited to you.
      const prevValue = crmGet(crmRecord(s, x.object, x.recordId) || {}, x.field) ?? null
      const n = core(s, { type: 'crmEdit', object: x.object, id: x.recordId, field: x.field, value: v, by: 'raya', edited: v !== x.value, source: { ...x.source, quote: x.quote }, approvedBy: s.user?.Id || null, suggestionId: x.id, decisionId: x.decisionId })
      return ev(crmDecide(n, x.id, 'applied', { appliedValue: v, edited: v !== x.value, prevValue }), 'crm_suggestion_approved', { field: x.field, edited: v !== x.value })
    }
    /* crmUndo { id } (9 Nov 2026): undo an approved change. The field goes back to the value it replaced, logged as yours. The suggestion
       stays approved, marked undoneAt, so Activity shows both decisions. Not if the field changed again since: that would undo someone's later edit. */
    case 'crmUndo': {
      const x = crmOf(s).suggestions.find(u => u.id === a.id)
      if (!x || x.status !== 'applied' || x.undoneAt || !('prevValue' in x)) return s
      if (crmGet(crmRecord(s, x.object, x.recordId) || {}, x.field) !== x.appliedValue) return ev(s, 'precondition_failed', { field: x.field })
      const n = core(s, { type: 'crmEdit', object: x.object, id: x.recordId, field: x.field, value: x.prevValue ?? '', by: 'you', source: { kind: 'undo' } })
      const c = crmOf(n)
      return ev({ ...n, crm: { ...c, suggestions: c.suggestions.map(u => u.id === x.id ? { ...u, undoneAt: new Date().toISOString() } : u) } }, 'crm_suggestion_undone', { field: x.field })
    }
    case 'crmSkip': { const x = crmOf(s).suggestions.find(u => u.id === a.id); return x?.status === 'pending' ? ev(crmDecide(s, x.id, 'skipped'), 'crm_suggestion_skipped', { field: x.field }) : s }
    case 'crmRestore': { const x = crmOf(s).suggestions.find(u => u.id === a.id); return x?.status === 'skipped' ? crmDecide(s, x.id, 'pending') : s }
    /* crmSuggest { object, recordId, field, value, quote, source, why, origin? } (22 Oct 2026): a skill, automation, meeting, import or
       a field-history restore proposes a change. It only queues a pending suggestion for Approvals; nothing is written here.
       A pending suggestion for the same record and field is replaced, so Approvals never shows 2 values for 1 field. */
    case 'crmSuggest': {
      if (!crmField(a.object, a.field) || !a.recordId) return s
      // The same change already waiting (a loop's next run, a skill run twice): keep the 1 in Approvals, add nothing.
      if (crmOf(s).suggestions.some(u => u.status === 'pending' && u.object === a.object && u.recordId === a.recordId && u.field === a.field && String(u.value) === String(a.value))) return s
      const c = crmOf(s), x = { id: 'sug_' + Math.random().toString(36).slice(2, 10), object: a.object, recordId: a.recordId, field: a.field, value: a.value,
        quote: a.quote || '', source: a.source || null, why: a.why || '', ...(a.origin ? { origin: a.origin } : {}), ...(a.decisionId ? { decisionId: a.decisionId } : {}), status: 'pending', at: new Date().toISOString() }
      const rest = c.suggestions.map(u => u.status === 'pending' && u.object === a.object && u.recordId === a.recordId && u.field === a.field ? { ...u, status: 'replaced', decidedAt: x.at } : u)
      return ev({ ...s, crm: { ...c, suggestions: [x, ...rest] } }, 'crm_suggestion_added', { field: a.field, origin: a.origin || 'unknown' })
    }
    case 'oppActivity': {
      const o = s.opps.find(x => x.Id === a.id)
      if (!o) return s
      const t = now(), me = s.user.Id, x = a.item || {}
      const rec = x.kind === 'task' ? { Id: tempId('Task'), TaskSubtype: 'Task', Subject: x.text, ActivityDate: x.due || ymd(t), Status: 'Not Started', IsClosed: false, OwnerId: me, WhatId: o.Id, CreatedDate: t }
        : x.kind === 'call' || x.kind === 'email' ? { Id: tempId('Task'), TaskSubtype: x.kind === 'call' ? 'Call' : 'Email', Subject: x.text, Status: 'Completed', IsClosed: true, ActivityDate: ymd(t), OwnerId: me, WhatId: o.Id, CreatedDate: t }
        : x.kind === 'note' ? { Id: tempId('Note'), Title: x.text, Body: null, IsPrivate: false, ParentId: o.Id, OwnerId: me, CreatedDate: t }
        : newChange({ whatId: o.Id, ownerId: me, text: x.text, at: t })
      return { ...s, opps: s.opps.map(z => z.Id === a.id ? { ...z, activity: [rec, ...(z.activity || [])] } : z) }
    }
    // { id, task }: tick or untick an open task. Done: Status Completed, CompletedDateTime now.
    case 'oppTask': {
      const t = now()
      return { ...s, opps: s.opps.map(o => o.Id !== a.id ? o : { ...o, activity: o.activity.map(x => x.Id !== a.task ? x : x.IsClosed ? clean({ ...x, Status: 'Not Started', IsClosed: false, CompletedDateTime: undefined }) : { ...x, Status: 'Completed', IsClosed: true, CompletedDateTime: t }) }) }
    }
    // After Stop (chatStop), a reply that was already on its way is dropped for 4s. The person's next line lifts the guard.
    case 'chatMessage': return mapChat(s, a.chatId, c => a.message.role !== 'user' && c.stopUntil && Date.now() < c.stopUntil ? c
      : ({ ...c, stopUntil: a.message.role === 'user' ? undefined : c.stopUntil, messages: [...c.messages, { id: newId('msg'), createdAt: now(), ...masked(a.message) }] }))
    // Stop (10 Nov 2026, Mothi: "use stop icon when raya agent is running"). The composer's Send turns into Stop while Raya is thinking
    // or a job runs in this chat. Stop ends the wait, marks every running job stopped where it is (same as the run card's Stop), and
    // says so in 1 line.
    case 'chatStop': {
      const c0 = s.chats.find(c => c.id === a.id); if (!c0) return s
      const at = new Date().toISOString(), wasPending = !!c0.pending
      const n = mapChat(s, a.id, c => ({ ...c, pending: false, stopUntil: wasPending ? Date.now() + 4000 : c.stopUntil,
        messages: [...c.messages.map(m => m.jobId && !m.stoppedAt && runStatus(m).state === 'running' ? { ...m, stoppedAt: at } : m),
          ...(wasPending ? [{ id: newId('msg'), createdAt: now(), role: 'assistant', demo: true, text: 'Stopped. I did nothing more.' }] : [])] }))
      return ev(n, 'chat_stopped', { chat: a.id, pending: wasPending })
    }
    // /clear (Proposed): the chat stays, its lines go. A run still working in it keeps its record in state.runs.
    case 'chatClear': return ev(mapChat(s, a.id, c => ({ ...c, messages: [], pending: false })), 'chat_cleared', { chat: a.id })
    // /clear in a teammate chat: the typed lines and replies go (teammate and job threads). Run outputs stay: they are the jobs' records.
    case 'teamClear': {
      const ids = new Set(a.jobIds || []), team = { ...(s.team || {}) }
      if (team[a.id]) team[a.id] = { ...team[a.id], thread: [] }
      return ev({ ...s, team, agents: s.agents.map(g => ids.has(g.id) ? { ...g, thread: [] } : g) }, 'chat_cleared', { teammate: a.id })
    }
    // { event }: a meeting Raya booked from chat (Proposed): an Event in state.bookings, read by calendar.js meetingRows. Simulated.
    case 'eventBook': return ev({ ...s, bookings: [...(s.bookings || []), a.event] }, 'meeting_booked', { event: a.event.Id, from: 'chat' })
    case 'chatPending': return mapChat(s, a.chatId, c => ({ ...c, pending: a.pending }))
    case 'chatMessageUpdate': return mapChat(s, a.chatId, c => ({ ...c, messages: c.messages.map(m => m.id === a.id ? { ...m, ...a.patch } : m) }))
    // { draft }: a Draft (see contract). createdAt and ownerId default here.
    // Idempotent (8 Nov 2026, tests/modules/chat-tools: a double click on Approve made 2 sent emails): a draft whose id already exists
    // is updated in place, so a retry or a 2nd click never writes a 2nd record.
    case 'draftCreate': return s.drafts.some(d => d.id === a.draft.id) ? { ...s, drafts: s.drafts.map(d => d.id === a.draft.id ? { ...d, ...a.draft } : d) }
      : { ...s, drafts: [{ createdAt: now(), ownerId: s.user.Id, ...a.draft }, ...s.drafts] }
    case 'draftUpdate': return { ...s, drafts: s.drafts.map(d => d.id === a.id ? { ...d, ...a.patch } : d) }
    // Undo a decline (8 Nov 2026): the declined draft is removed, and the card asks again.
    case 'draftRemove': return { ...s, drafts: s.drafts.filter(d => d.id !== a.id) }
    // Approve and send from Review. An approval with no edits counts toward the agent's autopilot offer.
    case 'draftApprove': {
      const d = s.drafts.find(x => x.id === a.id)
      if (!d || d.status === 'sent') return s
      if (!channelAllows('send', a.channel)) return ev(s, 'channel_required', { action: 'send', channel: a.channel })
      // Checked at send time (deliverability.js, 18 Oct 2026): a draft to a missing or unverified email is held, not sent.
      const held = sendCheck(s, d)
      if (held) return ev({ ...s, drafts: s.drafts.map(x => x.id === a.id ? { ...x, held } : x) }, 'draft_held', { draft: a.id })
      const at = now(), agent = d.origin === 'agent' ? d.agentId : undefined
      let n = { ...s, drafts: s.drafts.map(x => x.id === a.id ? { ...x, status: 'sent', sentAt: at, edited: !!a.edited } : x) }
      if (agent) n = mapAgent(n, agent, g => ({ ...g, counts: bump(g.counts, 'sent', 1), clean: (g.clean || 0) + (a.edited ? 0 : 1) }))
      // A later sequence step (cadence.js): sending it moves the person on to the next step.
      if (d.origin === 'step') n = stepDraftDone(n, { ...d, sentAt: at }, 'sent')
      return ev(n, 'draft_approved', { edited: !!a.edited, agent, draft: a.id, sample: d?.sample || undefined })
    }
    // Undo send (10 Nov 2026, Apple HIG: a send gets a way back). Within 15s of sending, a sent draft goes back to pending. Not for
    // a sequence step: sending one has already moved the person to the next step.
    case 'draftUnsend': {
      const d = s.drafts.find(x => x.id === a.id)
      if (!d || d.status !== 'sent' || d.origin === 'step' || Date.now() - new Date(d.sentAt).getTime() > 15000) return s
      const agent = d.origin === 'agent' ? d.agentId : undefined
      let n = { ...s, drafts: s.drafts.map(x => x.id === a.id ? { ...x, status: 'pending', sentAt: undefined } : x) }
      if (agent) n = mapAgent(n, agent, g => ({ ...g, counts: bump(g.counts, 'sent', -1), clean: Math.max(0, (g.clean || 0) - (d.edited ? 0 : 1)) }))
      return ev(n, 'draft_unsent', { draft: a.id })
    }
    case 'draftSkip': {
      const d = s.drafts.find(x => x.id === a.id), t = now()
      const n = { ...s, drafts: s.drafts.map(x => x.id === a.id ? { ...x, status: 'skipped', decidedAt: t } : x) }
      return d?.origin === 'step' ? stepDraftDone(n, { ...d, decidedAt: t }, 'skipped') : n
    }
    // { id, origin }: a stage move sent to its approvers (approvals.js). It leaves To review; the deal's Approvals tab tracks it.
    case 'updateRoute': return ev({ ...s, reviewItems: (s.reviewItems || []).map(u => u.id === a.id ? { ...u, status: 'routed', decidedAt: now() } : u) }, 'update_routed', { id: a.id, origin: a.origin })
    // A draft removed from a run's batch comes back only while that run still waits for approval.
    // A person removed from a batch (a run's, an enroll batch's or an agent's) stays out while another batch holds them (outbound.js restoreHeld).
    case 'draftRestore': {
      const d = s.drafts.find(x => x.id === a.id)
      if (!d || d.status !== 'skipped' || (d.runId && runById(s, d.runId)?.status !== 'awaiting') || restoreHeld(s, d)) return s
      return { ...s, drafts: s.drafts.map(x => x.id === a.id ? clean({ ...x, status: 'pending', decidedAt: undefined }) : x) }
    }
    // { ids, agentId, edited, origin }: 1 Approve for an outbound agent's pending step-1 drafts (Review agent batch). 1 approval toward autopilot.
    case 'draftBatchApprove': {
      if (!channelAllows('send', a.channel)) return ev(s, 'channel_required', { action: 'send', channel: a.channel })
      const ids = new Set(a.ids || []), all = s.drafts.filter(d => ids.has(d.id) && d.status === 'pending')
      // Checked at send time (deliverability.js): drafts that fail stay pending with the reason; the rest send.
      const holds = new Map(all.map(d => [d.id, sendCheck(s, d)]).filter(([, r]) => r)), list = all.filter(d => !holds.has(d.id))
      if (!list.length) return holds.size ? { ...s, drafts: s.drafts.map(d => holds.has(d.id) ? { ...d, held: holds.get(d.id) } : d) } : s
      const at = now(), edited = !!a.edited || list.some(d => d.edited), sent = new Set(list.map(d => d.id))
      let n = { ...s, drafts: s.drafts.map(d => sent.has(d.id) ? { ...d, status: 'sent', sentAt: at, edited: !!d.edited } : holds.has(d.id) ? { ...d, held: holds.get(d.id) } : d) }
      if (a.agentId) n = mapAgent(n, a.agentId, g => ({ ...g, counts: bump(g.counts, 'sent', list.length), clean: (g.clean || 0) + (edited ? 0 : 1) }))
      return ev(n, 'draft_batch_approved', { agent: a.agentId, n: list.length, edited, origin: a.origin, sample: list.every(draft => draft.sample) || undefined })
    }
    // Review items (Proposed). { id, value?, origin }. Analytics names carry 'brief_' because most approvals happen in the morning brief.
    // Approving applies the change as a logged opportunity edit, so Review and the brief are 1 action.
    case 'updateApprove': {
      const u = (s.reviewItems || []).find(x => x.id === a.id), o = u && s.opps.find(x => x.Id === u.whatId)
      if (!u || u.status !== 'pending' || !o || o.IsClosed) return s
      // Channel and precondition, as crmApprove: app only, and a person's newer edit to the field wins unless a.force.
      if (!channelAllows('approve', a.channel)) return ev(s, 'channel_required', { action: 'approve', channel: a.channel, field: u.field })
      if (!a.force && u.field !== 'Role' && changedSince(s, 'deal', o.Id, u.field, u.createdAt || u.evidenceAt)) return ev(s, 'precondition_failed', { field: u.field })
      const v = a.value ?? u.value, edited = v !== u.value
      if (u.field === 'StageName' && !a.gated && stageGate(o, v)) return ev(s, 'stage_gate_required', { field: u.field, stage: v }) // P0-2, as crmApprove
      const roles = o.contactRoles || []
      const patch = u.field === 'StageName' ? { StageName: v } : u.field === 'CloseDate' ? { CloseDate: v }
        : { contactRoles: roles.some(r => r.ContactId === u.whoId) ? roles.map(r => r.ContactId === u.whoId ? withRole(r, v) : r) : [...roles, newContactRole(o.Id, u.whoId, v)] }
      // a.sfWrite (admin.js withAdmin): false when Access, Write rules or the kill switch keep this write in Raya.
      const crm = appFor(s, 'crm'), write = a.sfWrite ?? !!s.conn[crm]?.writeBack
      const what = u.field === 'StageName' ? `Stage changed from ${o.StageName} to ${v}.` : u.field === 'Role' ? `${whoName(u.whoId)} set as ${v}.` : `Close date changed to ${fmtDate(v)}.`
      const n = core(s, { type: 'oppUpdate', id: o.Id, patch, log: { text: `${what} Source: ${sourceLabel(u)}.${write ? ` Written to ${crm}.` : ''}` } })
      return ev(mapReview(n, u.id, x => ({ ...x, status: 'applied', decidedAt: now(), appliedValue: v, edited })), 'brief_update_approved', { id: u.id, op: OP[u.field], edited, origin: a.origin })
    }
    case 'updateSkip': {
      const u = (s.reviewItems || []).find(x => x.id === a.id)
      if (!u || u.status !== 'pending') return s
      return ev(mapReview(s, u.id, x => ({ ...x, status: 'skipped', decidedAt: now() })), 'brief_update_skipped', { id: u.id, op: OP[u.field], origin: a.origin })
    }
    // Only a skipped item goes back to pending. An applied one already changed the deal.
    case 'updateRestore': return mapReview(s, a.id, x => x.status === 'skipped' ? clean({ ...x, status: 'pending', decidedAt: undefined }) : x)
    /* { item: { kind, action, jobId, label, sample?, whatIds?, draftId?, runId?, chatId?, messageId? } }. A keep is the activation unit.
       The first non-sample keep of a new-user segment is its first_win. Its accounts join user.raya.myAccountIds.
       Analytics props keep their names (job, chatId, msgId). */
    case 'keep': {
      // The same action on the same draft or output is kept once (a double click, a retry).
      if (s.kept.some(k => k.kind === a.item.kind && k.action === a.item.action && ((a.item.draftId && k.draftId === a.item.draftId) || (!a.item.draftId && a.item.messageId && k.messageId === a.item.messageId)))) return s
      const at = now(), item = { id: newId('kep'), createdAt: at, ownerId: s.user.Id, ...a.item }, seg = current(s.analytics)
      const log = [...(s.analytics || []), clean({ name: item.sample ? 'sample_kept' : 'output_kept', at, stage: s.stage, kind: item.kind, job: item.jobId, action: item.action })]
      if (!item.sample && s.stage === 'new' && seg && !seg.events.some(e => e.name === 'first_win'))
        log.push(clean({ name: 'first_win', at, stage: s.stage, job: item.jobId, action: item.action, chatId: item.chatId, msgId: item.messageId, ttfs_ms: Date.parse(at) - Date.parse(seg.start) }))
      const mine = s.user.raya?.myAccountIds || []
      return { ...s, kept: [item, ...s.kept], user: { ...s.user, raya: { ...(s.user.raya || {}), myAccountIds: [...new Set([...mine, ...(item.whatIds || [])])] } }, analytics: log.slice(-ANALYTICS_CAP) }
    }
    case 'chatDelete': return { ...s, chats: s.chats.filter(c => c.id !== a.id) }
    // Chat lifecycle (chatLife.js): pin, rename, read state, archive. chatRestore puts a deleted chat back (Undo).
    case 'chatPatch': return mapChat(s, a.id, c => ({ ...c, ...a.patch }))
    // Loops (loop.js): loopSet starts or replaces a chat's loop, loopPatch changes it (pause, resume, stop, after a run).
    case 'loopSet': return mapChat(s, a.chatId, c => ({ ...c, loop: a.loop }))
    case 'loopPatch': return mapChat(s, a.chatId, c => c.loop ? ({ ...c, loop: { ...c.loop, ...a.patch } }) : c)
    case 'chatRestore': return s.chats.some(c => c.id === a.chat.id) ? s : { ...s, chats: [a.chat, ...s.chats] }
    /* Outbound run (Proposed). Run: { id, createdAt (= startedAt), ownerId, kind: 'outbound', chatId, messageId, prompt, matched, crm, sample, expired, startedAt,
       leads: { found, fresh, qualified, low, held } (whoIds), skipped: [{ whoId, why, company, stage?, runId?, sequenceName?, meetingTitle? }],
       postedAt: { [whoId]: iso }, status: 'working' | 'awaiting' | 'empty' | 'sent' | 'booked' | 'skipped', readyAt, draftIds,
       then from approval: approvedAt, approvedFrom, edited, from, via, cal, dest, agentId, sequenceId, and once booked: repliedAt,
       replies: [{ whoId, at, text }], bookedAt, eventIds, output }.
       Start adds the run's chat message and logs counts only, never the lead arrays.
       A batch from People's Enroll in sequence is a run of kind 'enroll' (enrollStart below): it has no chat, no plan and no booking,
       and Approve, Remove, Skip and Restore below handle it. */
    case 'outboundStart': {
      const r = a.run, L = r.leads || {}
      const n = mapChat({ ...s, runs: [...(s.runs || []), { ...r, status: 'working' }] }, r.chatId,
        c => ({ ...c, messages: [...c.messages, { id: r.messageId, role: 'assistant', kind: 'outbound', runId: r.id, demo: true, createdAt: r.startedAt }] }))
      // skipped is split by reason, so Activation metrics words it the way the chat does.
      const why = k => (r.skipped || []).filter(x => x.why === k).length
      return ev(n, 'outbound_run_start', { run: r.id, found: (L.found || []).length, skipped: (r.skipped || []).length, skippedDeal: why('deal'), skippedContact: why('contact'), skippedEarlier: why('earlier'), fresh: (L.fresh || []).length, qualified: (L.qualified || []).length, crm: r.crm || 'sample' })
    }
    /* Only from 'working'. 1 pending draft per qualified lead, in fit order, in this run's batch. No qualified lead: nothing to send.
       Backstop: a qualified lead another batch already holds (a run awaiting, sent or booked, matched by whoId, or an enroll batch or
       an agent's step-1 email, matched by email) gets no draft. Those leads are kept as run.leads.held, so the chat can say why the
       batch is smaller. None left: 'empty', nothing to send. */
    case 'outboundReady': {
      const r = runById(s, a.id)
      if (!r || r.status !== 'working') return s
      const at = now(), qualified = r.leads?.qualified || []
      if (!qualified.length) return mapRun(s, r.id, x => ({ ...x, status: 'empty', readyAt: at, draftIds: [] }))
      const taken = new Set(outboundRuns(s).filter(x => x.id !== r.id && HOLDS.includes(x.status)).flatMap(x => batchDrafts(s, x).filter(d => d.status !== 'skipped').map(d => d.whoId)))
      const emails = heldEmails(s, r.id), isHeld = id => taken.has(id) || emails.has(String(personById(id)?.Email || '').toLowerCase())
      const held = qualified.filter(isHeld), mine = qualified.filter(id => !isHeld(id))
      if (!mine.length) return mapRun(s, r.id, x => ({ ...x, status: 'empty', readyAt: at, draftIds: [], leads: { ...x.leads, held } }))
      const drafts = mine.map(id => leadDraft(id, s, r.id)).filter(Boolean).map(d => ({ ...d, createdAt: at }))
      const n = { ...mapRun(s, r.id, x => ({ ...x, status: 'awaiting', readyAt: at, draftIds: drafts.map(d => d.id), ...(held.length ? { leads: { ...x.leads, held } } : {}) })), drafts: [...drafts, ...s.drafts] }
      return ev(n, 'outbound_ready', { run: r.id, emails: drafts.length, ...(held.length ? { held: held.length } : {}) })
    }
    /* { id, sequenceId, ids }: Enroll in sequence from People (Proposed, outbound.js planEnroll). ids: People row ids (= whoIds).
       The plan is made again here from state, so a stale page never enrolls someone a batch already holds. Logs enroll_planned.
       Nobody new: nothing else changes. Else 1 batch, a run of kind 'enroll': status 'awaiting' and 1 pending step-1 draft per person,
       in Review. Nothing sends. A paused sequence, or one whose agent is paused, takes nobody (outbound.js enrollBlockIn). */
    case 'enrollStart': {
      const q = (s.sequences || []).find(z => z?.id === a.sequenceId)
      if (!q || enrollBlockIn(s, q.id)) return s
      const plan = planEnroll(s, peopleByIds(s, a.ids), a.opts)
      const n = ev(s, 'enroll_planned', { sequence: q.name, n: plan.n, leftOut: plan.left, run: plan.n ? a.id : undefined })
      if (!plan.n) return n
      const at = now(), drafts = plan.add.map(p => ({ ...enrollDraft(p, q, s, a.id), createdAt: at }))
      const run = { id: a.id, createdAt: at, ownerId: s.user.Id, kind: 'enroll', sequenceId: q.id, sequenceName: q.name, stepCount: q.steps.length, startedAt: at, readyAt: at, status: 'awaiting', draftIds: drafts.map(d => d.id), leftOut: plan.leftOut }
      return { ...n, drafts: [...drafts, ...n.drafts], runs: [...(n.runs || []), run] }
    }
    /* { id, origin }: the 1 click that sends (Proposed). Only from 'awaiting', and only the batch drafts still pending.
       Every outbound run feeds 1 run agent, 'Outbound agent', and its sequence: the first approval creates both, later ones add to them.
       Leads go to the CRM only with write-back on (leadsDest), else they stay in Raya. The leads that don't fit never had a draft.
       Ends in a keep, so a new user's first approval is their first win. Sending is simulated.
       An enroll batch adds the emails sent to its sequence's enrolled count. The agent that runs that sequence, if any, adds them to its
       prospects and sent counts and counts it as 1 approval toward autopilot, the same rule as an agent batch (draftBatchApprove).
       Nothing books and nothing is kept. A sequence that is paused now, or whose agent is paused, sends nothing (enrollBlockIn). */
    case 'outboundApprove': {
      const r = runById(s, a.id)
      if (!r || r.status !== 'awaiting') return s
      const batch = batchDrafts(s, r).filter(d => d.status === 'pending')
      if (!batch.length) return s
      if (isEnroll(r)) {
        if (enrollBlockIn(s, r.sequenceId)) return s
        // Checked at send time (deliverability.js): drafts that fail stay pending with the reason; the rest send.
        const holds = new Map(batch.map(d => [d.id, sendCheck(s, d)]).filter(([, why]) => why)), send = batch.filter(d => !holds.has(d.id))
        const mark = z => holds.has(z.id) ? { ...z, held: holds.get(z.id) } : z
        if (!send.length) return { ...s, drafts: s.drafts.map(mark) }
        const t = now(), via = appFor(s, 'email'), from = s.conn?.[via]?.accountEmail || s.user.Email, k = send.length, edited = send.some(x => x.edited)
        const g = s.agents.find(x => x.kind !== 'custom' && x.sequenceId === r.sequenceId), ids = new Set(send.map(b => b.id))
        let n = mapSeq({ ...s, drafts: s.drafts.map(z => ids.has(z.id) ? { ...z, status: 'sent', sentAt: t, edited: !!z.edited } : mark(z)) }, r.sequenceId, q => ({ ...q, counts: bump(q.counts, 'enrolled', k) }))
        if (g) n = mapAgent(n, g.id, x => ({ ...x, counts: bump(bump(x.counts, 'prospects', k), 'sent', k), clean: (x.clean || 0) + (edited ? 0 : 1) }))
        n = mapRun(n, r.id, z => clean({ ...z, status: 'sent', approvedAt: t, approvedFrom: a.origin, edited, from, via, agentId: g?.id }))
        // Multi-step sequences (cadence.js): each person sent step 1 gets an Enrollment that walks the later steps.
        n = enrollSent(n, r.sequenceId, send, t)
        return ev(n, 'outbound_approved', { run: r.id, emails: k, edited, origin: a.origin, sample: r.sample || undefined, sequence: r.sequenceName, agent: g?.id })
      }
      const t = now(), via = appFor(s, 'email'), from = s.conn?.[via]?.accountEmail || s.user.Email, cal = appFor(s, 'calendar'), d = leadsDest(s)
      const k = batch.length, edited = batch.some(x => x.edited), fresh = (r.leads?.fresh || []).length
      const x = s.agents.find(g => g.fromRun)
      let n = s, agentId, sequenceId
      if (!x) {
        agentId = newId('agt'); sequenceId = newId('seq')
        const settings = TUNING_SETTINGS.map(z => z.id === 'reply' || z.id === 'meet' ? { ...z, value: true } : z)
        n = core(n, { type: 'agentCreate', id: agentId, agent: { kind: 'outbound', ownerId: s.user.Id, visibility: 'private', fromRun: true, teammateId: 'sachin', name: OUTBOUND_RUN.job, desc: OUTBOUND_RUN.desc, seed: OUTBOUND_RUN.seed,
          status: 'running', schedule: 'On demand', needs: ['email', 'calendar'], sendMode: 'review', clean: edited ? 0 : 1, sequenceId, counts: { prospects: fresh, sent: k, replies: 0, meetings: 0, runs: 0 }, onHome: true, lastRunId: r.id,
          brief: { target: r.prompt, goal: 'Book a 30 minute intro' }, tuning: { summary: tuningSummary({ kind: 'outbound', prompt: r.prompt }), settings } } })
        n = core(n, { type: 'seqCreate', seq: { id: sequenceId, name: OUTBOUND_RUN.job, ownerId: s.user.Id, agentId, agentKind: 'outbound', counts: { enrolled: k, replies: 0, meetings: 0 }, active: true, steps: OUTBOUND_STEPS } })
        n = ev(n, 'agent_created', { agent: agentId, template: 'outbound' })
      } else {
        agentId = x.id; sequenceId = x.sequenceId
        n = mapAgent(n, x.id, g => ({ ...g, counts: bump(bump(g.counts, 'prospects', fresh), 'sent', k), clean: (g.clean || 0) + (edited ? 0 : 1), lastRunId: r.id }))
        if (sequenceId) n = mapSeq(n, sequenceId, q => ({ ...q, counts: bump(q.counts, 'enrolled', k) }))
      }
      const ids = new Set(batch.map(b => b.id))
      n = { ...n, drafts: n.drafts.map(z => ids.has(z.id) ? clean({ ...z, status: 'sent', sentAt: t, agentId, sequenceId }) : z) }
      n = mapRun(n, r.id, z => ({ ...z, status: 'sent', approvedAt: t, approvedFrom: a.origin, edited, from, via, cal, dest: d.write ? d.app : 'Raya', agentId, sequenceId }))
      n = ev(n, 'outbound_approved', { run: r.id, emails: k, edited, origin: a.origin, sample: r.sample || undefined })
      if (d.write) n = ev(n, 'leads_written', { run: r.id, n: k, crm: d.app })
      // A deleted chat keeps no link: the kept result and the first win point at the run only.
      const chat = n.chats.some(c => c.id === r.chatId)
      return core(n, { type: 'keep', item: clean({ kind: 'outbound', action: 'send', jobId: 'outbound', whatIds: [], chatId: chat ? r.chatId : undefined, messageId: chat ? r.messageId : undefined, runId: r.id, label: `${nOf(k, 'email')} sent, ${OUTBOUND_RUN.agent}` }) })
    }
    // { id, draft }: Remove from batch. That 1 draft is skipped. The last one out skips the run.
    case 'outboundRemove': {
      const r = runById(s, a.id)
      if (!r || r.status !== 'awaiting' || !(r.draftIds || []).includes(a.draft)) return s
      const t = now(), n = { ...s, drafts: s.drafts.map(d => d.id === a.draft && d.status === 'pending' ? { ...d, status: 'skipped', decidedAt: t } : d) }
      return batchDrafts(n, r).some(d => d.status === 'pending') ? n : mapRun(n, r.id, x => ({ ...x, status: 'skipped', decidedAt: t }))
    }
    // Skip: the run and its pending drafts are skipped. Nothing sends.
    case 'outboundSkip': {
      const r = runById(s, a.id)
      if (!r || r.status !== 'awaiting') return s
      const t = now(), ids = new Set(batchDrafts(s, r).filter(d => d.status === 'pending').map(d => d.id))
      const n = mapRun({ ...s, drafts: s.drafts.map(d => ids.has(d.id) ? { ...d, status: 'skipped', decidedAt: t } : d) }, r.id, x => ({ ...x, status: 'skipped', decidedAt: t }))
      return ev(n, 'outbound_skipped', { run: r.id, emails: ids.size, sequence: isEnroll(r) ? r.sequenceName : undefined })
    }
    /* Replies and bookings (Proposed). Only from 'sent', so it books once. outbound.js runReplies: the qualified leads whose email was
       sent and that have a seed reply, in fit order, each at the slot bookSlots picks from the later of approvedAt and now. bookings are
       Event records (tempId('Event')). The run agent and its sequence count the replies and meetings. The run's output is the agent's
       run log entry (model.js agentRunLog), with absolute times, so a stored line never reads 'Tomorrow' on a later day. Simulated. */
    case 'outboundBook': {
      const r = runById(s, a.id)
      if (!r || r.status !== 'sent' || isEnroll(r)) return s
      const t = now(), { replies, bookings } = runReplies(r, s, t), k = bookings.length
      let n = mapRun({ ...s, bookings: [...(s.bookings || []).filter(b => b?.raya?.runId !== r.id), ...bookings] }, r.id,
        x => ({ ...x, status: 'booked', repliedAt: t, replies, bookedAt: t, eventIds: bookings.map(b => b.Id) }))
      const nums = runNumbers(runById(n, r.id), n), out = leftOutParts(nums), crmDest = r.dest && r.dest !== 'Raya'
      const output = {
        headline: `${nOf(k, 'meeting')} booked from ${nOf(nums.emailed, 'email')}. ${nOf(nums.fresh, 'new lead')}${out.length ? `. Left out: ${out.join(', ')}` : ''}.`,
        lines: bookings.map(b => `${b.Subject}, ${fmtTime(b.StartDateTime)} with ${whoName(b.WhoId)}.`), demo: true,
        why: `Seed leads and replies. Sending, booking${crmDest ? ` and writing to ${r.dest}` : ''} are simulated.`,
      }
      n = mapRun(n, r.id, x => ({ ...x, output }))
      if (r.agentId) n = mapAgent(n, r.agentId, g => ({ ...g, counts: bump(bump(bump(g.counts, 'replies', replies.length), 'meetings', k), 'runs', 1) }))
      if (r.sequenceId) n = mapSeq(n, r.sequenceId, q => ({ ...q, counts: bump(bump(q.counts, 'replies', replies.length), 'meetings', k) }))
      return ev(n, 'outbound_booked', { run: r.id, replies: replies.length, meetings: k })
    }
    // { id, keep }: Restore. The run waits again with its skipped drafts, except leads a later run already holds (keep: draft ids to bring back).
    // Every batch also checks here: a person another batch holds (by email, outbound.js heldEmails) stays out.
    // An enroll batch whose sequence or agent is paused stays skipped (enrollBlockIn).
    case 'outboundRestore': {
      const r = runById(s, a.id)
      if (!r || r.status !== 'skipped' || (isEnroll(r) && enrollBlockIn(s, r.sequenceId))) return s
      const held = heldEmails(s, r.id)
      const back = new Set(batchDrafts(s, r).filter(d => d.status === 'skipped' && (!a.keep || a.keep.includes(d.id)) && !held.has(draftEmail(d))).map(d => d.id))
      if (!back.size) return s
      return mapRun({ ...s, drafts: s.drafts.map(d => back.has(d.id) ? clean({ ...d, status: 'pending', decidedAt: undefined }) : d) }, r.id, x => clean({ ...x, status: 'awaiting', decidedAt: undefined }))
    }
    default: return s
  }
}

// Replies that are not jobs. Kept from the captured prospecting and custom agent flows.
const OUTBOUND_REPLY = text => ({ text: 'Outbound Prospector can take this on as an outbound job. Here is who it will target.', thought: true, card: { kind: 'outbound', ...OUTBOUND_PLAN, prompt: text } })
// 10 Nov 2026 (IA step 2): fixed steps on a trigger are an automation, so chat hands the words to New automation.
const AGENT_REPLY = text => ({ text: 'This works as an automation: a trigger, then steps you check and test before it goes live.', thought: true, link: { label: 'Set up this automation', to: '/automations/new?p=' + encodeURIComponent(text) } })
const PICK = 'Which company? Pick one from the sample data.'

const Ctx = createContext(null)
export const INVITE_PROMPT = 'Raya works better with your team. Invite a teammate.'

export function StoreProvider({ children, navigation }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const shellRouting = !!navigation
  const persistence = useRef(null)
  const [persistenceIssue, setPersistenceIssue] = useState(null)
  const reloadWorkspace = () => window.location.reload()
  // Latest state for callbacks that run after a dispatch, such as a ConnectSheet onDone.
  const stateRef = useRef(state); stateRef.current = state
  // The workspace currency (locale.js) for every money formatter below this, set before children render (9 Nov 2026).
  setCurrency(currencyOf(state))
  const getState = () => stateRef.current
  // Timers started before a reset belong to the old run: later() drops them once the user starts over.
  const epoch = useRef(0)
  const later = (fn, ms) => { const e = epoch.current; return setTimeout(() => { if (epoch.current === e) fn() }, ms) }
  // Saved on every change, never while a saved blob could not be loaded (load() keeps it for a fixed build).
  /* Email validation (mailguard.js): on sign-in, Raya asks whether mailguard is running. While it is, every new address on a pending draft
     or an active sequence is checked in 1 bulk call (at most 1 call in flight). Off: the send check uses the verified flag on file. */
  const mgBusy = useRef(false)
  useEffect(() => { if (!state.session) return; mailguardHealth().then(h => dispatch({ type: 'verifySet', status: h ? 'on' : 'off', version: h?.version })) }, [!!state.session])
  useEffect(() => {
    if (verifyOf(state).status !== 'on' || mgBusy.current) return
    const list = toCheck(state, emailOf)
    if (!list.length) return
    mgBusy.current = true
    mailguardCheck(list).then(r => { mgBusy.current = false; dispatch(r ? { type: 'verifySet', results: r } : { type: 'verifySet', status: 'off' }) })
  }, [state.drafts, state.enrollments, state.verify?.status])
  // Multi-step sequences (cadence.js): due steps and replies are read on load and every minute while the app is open.
  useEffect(() => { if (!state.session) return; dispatch({ type: 'cadenceTick' }); const id = setInterval(() => dispatch({ type: 'cadenceTick' }), 60000); return () => clearInterval(id) }, [!!state.session])
  useEffect(() => {
    if (!shellRouting || saveBlocked) return
    try {
      const writer = createStorePersistence({
        key: STORAGE_KEY,
        onIssue: issue => { if (issue.kind !== 'size-warning') setPersistenceIssue(issue) },
      })
      persistence.current = writer
      return () => {
        writer.flush()
        writer.dispose()
        persistence.current = null
      }
    } catch (error) {
      setPersistenceIssue({ kind: 'error', error })
    }
  }, [shellRouting])
  useEffect(() => {
    if (saveBlocked) return
    const saved = { ...state, chats: state.chats.map(c => ({ ...c, pending: false })) }
    if (shellRouting) persistence.current?.schedule(saved)
    else {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)) } catch {}
    }
  }, [state, shellRouting])

  const [legacyRoute, setRoute] = useState(parseHash)
  useEffect(() => {
    if (shellRouting) return
    const on = () => setRoute(parseHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [shellRouting])
  const route = navigation?.route ?? legacyRoute
  const go = navigation?.go ?? (path => { window.location.hash = path })

  // A toast: text, and an optional action ({ label, onClick }, such as Undo). A toast with an action stays 5s, so it can be clicked.
  // text can be a function of state, worded on each render, so a toast that names a teammate follows a rename while it is up.
  const [toast, setToast] = useState(null)
  const [undoStack] = useState(createUndoStack)
  useEffect(() => { undoStack.clear() }, [state.session?.id, state.user.Id])
  const tRef = useRef()
  // 10 Nov 2026 (Apple HIG, accessibility: avoid UI that vanishes on a timer): pointer or focus on the toast pauses it; leaving
  // restarts the full time. holdToast(true | false) is wired on the toast in App.jsx.
  const tLeft = useRef(0)
  const arm = ms => { clearTimeout(tRef.current); tLeft.current = ms; tRef.current = setTimeout(() => setToast(null), ms) }
  const notify = (text, action, opts = {}) => {
    const undo = shellRouting && action?.label === 'Undo' && typeof action.onClick === 'function'
    const onClick = undo ? undoStack.register(action.onClick) : action?.onClick
    // Status for the HMS-style toast (opts.status wins): an Undo means something was done; failure words read as an error.
    const words = typeof text === 'string' ? text : ''
    const status = opts.status || (/\b(couldn.t|could not|failed|error|not sent)\b/i.test(words) ? 'error' : /\b(no credits|limit|paused|waiting)\b/i.test(words) ? 'warning' : /\bwaits?\b/i.test(words) && !undo ? 'info' : undo || /\b(saved|sent|done|added|booked|loaded|connected|copied|created|updated|removed|deleted|archived|scheduled|marked)\b/i.test(words) ? 'success' : 'info')
    setToast({ text, status, action: action ? { ...action, onClick } : null })
    arm(shellRouting ? (undo ? 8000 : 4000) : (action ? 5000 : 2000))
  }
  const holdToast = on => { if (on) clearTimeout(tRef.current); else if (tLeft.current) arm(tLeft.current) }
  const dismissToast = () => { clearTimeout(tRef.current); tLeft.current = 0; setToast(null) }

  // Chat routed to jobs (Proposed). After 1100 ms the reply is a job run, a question, a connect ask or the list of jobs.
  // forced: a match picked from a suggestion chip ({ job, whatId? }), used instead of matchJob(text).
  // opts.mode 'ask' (the composer's Ask only mode, 18 Oct 2026): questions are answered; anything that would draft, book, send or run is declined.
  const send = (text, chatId, forced, opts = {}) => {
    let id = chatId
    // The title is masked too: it is the first words of the line.
    if (!id) { id = newId('cht'); dispatch({ type: 'chatCreate', id, title: mask(text).text.split(/\s+/).slice(0, 5).join(' ') }) }
    // context (25 Oct 2026, Ask Raya beside a page): the record on screen goes with the ask, shown as a chip on the user's line.
    dispatch({ type: 'chatMessage', chatId: id, message: { role: 'user', text, ...(opts.files?.length ? { files: opts.files } : {}), ...(opts.context ? { context: opts.context } : {}) } })
    // The reply reads the record's name, so "summarise this" on Acme answers about Acme.
    const about = opts.context && !text.toLowerCase().includes(opts.context.label.toLowerCase()) ? `${text} (${opts.context.label})` : text
    dispatch({ type: 'chatPending', chatId: id, pending: true })
    if (opts.files?.length && !forced) filesReply(id, text, opts.files, opts.mode)
    else if (opts.mode === 'ask' && !forced && wouldAct(text)) later(() => {
      dispatch({ type: 'chatPending', chatId: id, pending: false })
      dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, text: 'Ask only is on, so I changed nothing. Switch the mode to Agent and send it again to have me do this.' } })
    }, 700)
    // Import from chat (plan C, 9 Dec 2026): "import my contacts" answers with the import card; nothing is saved until Import.
    else if (!forced && opts.mode !== 'ask' && /\bimport\b/i.test(text) && /\b(list|csv|xlsx|spreadsheet|file|deals?|contacts?|people|leads?|compan(y|ies)|accounts?)\b/i.test(text)) later(() => {
      const object = /\b(contacts?|people|leads?)\b/i.test(text) ? 'people' : /\b(compan(y|ies)|accounts?)\b/i.test(text) ? 'companies' : 'deals'
      dispatch({ type: 'chatPending', chatId: id, pending: false })
      dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, kind: 'import', object, ...(/from (Google Drive|Google Sheets|HubSpot|Salesforce|Pipedrive)/i.exec(text) ? { from: /from (Google Drive|Google Sheets|HubSpot|Salesforce|Pipedrive)/i.exec(text)[1].replace(/\b\w/g, c => c.toUpperCase()).replace('Hubspot', 'HubSpot') } : {}), text: `Send me the ${object === 'deals' ? 'deals' : object} and I will map the columns. Nothing is saved until you press Import.` } })
    })
    // A page from a conversation (10 Nov 2026, src/artifacts.js): the reply carries the artifact, private to the asker. Never in Ask only.
    else if (!forced && opts.mode !== 'ask' && matchArtifact(text)) later(() => {
      const st = getState(), hit = matchArtifact(text)
      // Nothing to read yet (10 Nov 2026, UAT): no empty page, and no claim to have read an app that is not connected. Ask for the app.
      const gone = missingNeeds(st, RECIPES[hit.recipe].needs)
      if (gone.length) {
        dispatch({ type: 'chatPending', chatId: id, pending: false })
        dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, kind: 'connect', need: gone[0], text: `I need ${needWord(gone[0])} to write this page. Connect it and I will make it.`, retry: { label: 'Make the page', text } } })
        return
      }
      const aid = newId('art'), art = makePage(st, hit.recipe, hit.args, { chatId: id, prompt: text })
      dispatch({ type: 'set', key: 'published', value: { ...(st.published || {}), [aid]: art } })
      dispatch({ type: 'chatPending', chatId: id, pending: false })
      dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, artifactId: aid, text: `I made "${art.title}" as an interactive dashboard. I read ${art.connectors.map(c => c.app).join(' and ')}. Only you can open it until you share it.` } })
    }, 900)
    else if (!forced && isReminderAsk(text)) remind(id, text)
    else if (!forced && opts.mode !== 'ask' && eventInAsk(text, eventsOf(getState()))) eventInvites(id, text)
    else if (!forced && opts.mode !== 'ask' && parseLoopAsk(text)) loopFromChat(id, text)
    else reply(id, about, forced)
    return id
  }

  /* Loops (22 Oct 2026, like Codex tasks; loop.js). 'Deal review on Acme every weekday at 8' answers now and repeats on that schedule;
     'do this every morning' repeats the chat's last request. Each run posts a 'Run n' line, then the answer, then what changed since
     the last run. The scheduler (loopTick) runs due loops while the app is open: 1 run per slot, missed runs catch up once. */
  const startLoop = (id, l) => {
    const loop = { status: 'on', runs: 1, startedAt: new Date().toISOString(), lastRunAt: new Date().toISOString(), until: { kind: 'never' }, notify: 'change', ...l }
    loop.nextAt = nextRun(loop)
    dispatch({ type: 'loopSet', chatId: id, loop })
    track('loop_started', { every: loop.every })
    return loop
  }
  const loopFromChat = (id, text) => {
    const p = parseLoopAsk(text), chat = getState().chats.find(c => c.id === id)
    const prev = [...(chat?.messages || [])].reverse().find(m => m.role === 'user' && m.text !== text && !parseLoopAsk(m.text))
    const prompt = p.prompt || prev?.text
    if (!prompt) return later(() => { dispatch({ type: 'chatPending', chatId: id, pending: false }); dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, text: 'What should I repeat? Ask it first, then say how often, like "every weekday at 8".' } }) }, 700)
    if (p.prompt) reply(id, prompt)
    else dispatch({ type: 'chatPending', chatId: id, pending: false })
    const loop = startLoop(id, { prompt, every: p.every, at: p.at })
    later(() => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, kind: 'loopSet', text: `I'll run this ${loopWords(loop).toLowerCase()}. Next run ${whenWords(loop.nextAt).toLowerCase()}. I'll tell you when something changes.` } }), p.prompt ? 1300 : 600)
  }
  // 1 run of a loop: the 'Run n' line, the answer (the same reply path as a typed line), then what changed against the last run.
  const runLoop = (id, { manual = false } = {}) => {
    const s = getState(), chat = s.chats.find(c => c.id === id), loop = chat?.loop
    if (!loop || chat.pending) return
    if (outOfCredits(s)) { dispatch({ type: 'loopPatch', chatId: id, patch: { status: 'paused', pausedFor: 'credits' } }); notify(`Paused "${chat.title}": out of credits.`); return }
    const n = (loop.runs || 0) + 1, at = new Date()
    const prevRun = [...chat.messages].reverse().find(m => m.kind === 'skillRun')
    dispatch({ type: 'loopPatch', chatId: id, patch: { runs: n, lastRunAt: at.toISOString(), nextAt: nextRun(loop, at) } })
    dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', kind: 'loopMark', n, manual, at: at.toISOString(), text: '' } })
    dispatch({ type: 'chatPending', chatId: id, pending: true })
    reply(id, loop.prompt)
    later(() => {
      const c = getState().chats.find(x => x.id === id), last = c && [...c.messages].reverse().find(m => m.role === 'assistant' && m.kind !== 'loopMark')
      if (!c || !last) return
      const ch = last.kind === 'skillRun' ? changesSince(prevRun?.blocks, last.blocks) : { added: [], same: false, unknown: true }
      dispatch({ type: 'chatMessageUpdate', chatId: id, id: last.id, patch: { loopRun: { n, count: ch.added.length, added: ch.added.slice(0, 3), same: ch.same, unknown: !!ch.unknown } } })
      const done = finished({ ...c.loop, runs: n })
      if (done) { dispatch({ type: 'loopPatch', chatId: id, patch: { status: 'done' } }); dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, kind: 'loopDone', text: `Loop finished after ${n} runs.` } }) }
      const open = window.location.hash === '#/chat/' + id
      if (!open && (c.loop.notify === 'every' || ch.added.length || done)) notify(`${c.title}: run ${n}${ch.added.length ? `, ${ch.added.length} new` : ''}${done ? '. Loop finished' : ''}.`, { label: 'Open', onClick: () => { window.location.hash = '#/chat/' + id } })
      track('loop_ran', { n, manual, changes: ch.added.length })
    }, 1500)
  }
  const loopTick = () => {
    const now = Date.now()
    for (const c of getState().chats) if (c.loop?.status === 'on' && !c.archivedAt && Date.parse(c.loop.nextAt) <= now) runLoop(c.id)
  }
  const setLoop = (id, l) => l ? (getState().chats.find(c => c.id === id)?.loop ? dispatch({ type: 'loopPatch', chatId: id, patch: { ...l, nextAt: nextRun({ ...getState().chats.find(c => c.id === id).loop, ...l }) } }) : startLoop(id, { ...l, runs: 0, lastRunAt: null })) : dispatch({ type: 'loopSet', chatId: id, loop: null })
  useEffect(() => { if (!state.session) return; const t = setInterval(loopTick, 15000); loopTick(); return () => clearInterval(t) }, [!!state.session])
  // 'remind me to <x> at <time>' (Proposed): a Reminder on Home's Today list. Raya nudges at that time while the app is open.
  const remind = (id, text) => later(() => {
    dispatch({ type: 'chatPending', chatId: id, pending: false })
    const r = parseReminder(text), s = getState()
    const say = message => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, ...message } })
    if (!r) return say({ text: 'When should I remind you? Try "remind me to call Ron at 3pm" or "in 20 minutes".' })
    dispatch({ type: 'reminderAdd', reminder: newReminder(s.user.Id, r, id) })
    const ch = nudgeChannel(s)
    say({ text: `Done. I will remind you to ${r.text}, ${dueLabel(r.dueAt).replace(/^(Today|Tomorrow)/, w => w.toLowerCase())}${ch ? `, on ${ch}` : ''}. It is on Home under Today.`, link: { label: 'Open Home', to: '/home' } })
  }, 1100)
  // Events in chat (25 Oct 2026, roadmap 2, 7 and 8, after Clarify's Find then Reach). Before the event: the ranked invite list.
  // After it (or "follow up with the booth leads"): the ranked booth leads. Each answer links to that list beside the chat; nothing is
  // drafted until the rep picks people on the event page, and every draft waits in Approvals.
  const eventInvites = (id, text) => later(() => {
    dispatch({ type: 'chatPending', chatId: id, pending: false })
    const s = getState(), e = eventInAsk(text, eventsOf(s)), town = e.city.split(',')[0]
    const say = message => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, ...message } })
    const booth = boothLeadsOf(s, e.id)
    if (isFollowupAsk(text) || (booth.length && !/\binvit/i.test(text))) {
      const ranked = rankLeads(s, booth), high = ranked.filter(l => l.score === 'High')
      return say({ text: booth.length ? `${booth.length} booth leads from ${e.name}, best first: ${high.length} High. Pick who to follow up and I will draft each one from the booth note, for your approval.` : `No booth leads from ${e.name} yet. Import the scanner export and I will match each lead to the CRM.`,
        lines: high.slice(0, 3).map(l => `${l.name}${l.company ? ', ' + l.company : ''}. ${l.why}. Note: ${l.note || 'none'}`),
        link: { label: booth.length ? 'Open the follow-ups' : 'Import booth leads', to: `/events/${e.id}?tab=${booth.length ? 'followups' : 'booth'}` } })
    }
    const list = inviteList(s, e), high = list.filter(p => p.score === 'High')
    say({ text: list.length ? `${list.length} people in your CRM live near ${town}. I ranked them for ${e.name}: ${high.length} High, ${list.filter(p => p.score === 'Medium').length} Medium. Pick who to invite and I will draft each invite for your approval.` : `Nobody in your CRM lives near ${town} yet.`,
      lines: high.slice(0, 3).map(p => `${p.name}, ${p.title}${p.company ? ' at ' + p.company : ''}. ${p.why}`),
      link: { label: 'Open the invite list', to: `/events/${e.id}?tab=invites` } })
  }, 1100)
  // The routed reply lands after 1100 ms. A chat a reload left waiting gets its reply on the next load (see below).
  // Starts a questionnaire from the indexed docs and replies with its card (components/RfpCard.jsx). Used by a typed ask and an uploaded RFP.
  const rfpStart = (s, say, text, file) => {
    const qid = newId('afd'), doc = newQuestionnaire(s, { id: qid, category: /\brf[pi]\b/i.test(text) ? 'RFP' : 'Infosec', ownerId: s.user.Id })
    const af = autofillOf(s)
    dispatch({ type: 'set', key: 'autofill', value: { ...af, docs: [doc, ...af.docs] } })
    say({ kind: 'rfp', docId: qid, text: file
      ? `${file} looks like a questionnaire. The prototype cannot parse it yet, so I am answering the built-in sample's ${doc.questions.length} questions from your indexed docs to show the flow. None is final until you approve it.`
      : `On it. I am answering the ${doc.questions.length} questions in ${doc.name} from your indexed docs. Each answer shows its confidence and sources, and none is final until you approve it.` })
    track('rfp_started', { questions: doc.questions.length, from: file ? 'upload' : 'ask' })
  }
  /* Uploaded files (18 Oct 2026, uploads.js): Raya says what it read, file by file, and nothing more. A file named like an RFP or
     questionnaire starts the RFP job, unless Ask only is on. */
  const filesReply = (id, text, files, mode) => later(() => {
    dispatch({ type: 'chatPending', chatId: id, pending: false })
    const s = getState(), say = message => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, ...message } })
    const read = files.filter(f => f.readable).length
    say({ kind: 'files', files: files.map(f => ({ id: f.id, name: f.name, size: f.size, ext: f.ext, readable: f.readable, ...summarize(f) })),
      text: read === files.length ? `I read ${files.length === 1 ? 'it' : `all ${files.length}`}. Here is what is in ${files.length === 1 ? 'the file' : 'them'}.` : read ? `I read ${read} of ${files.length}. The ${files.length - read === 1 ? "other" : "others"} I can only see by name and size.` : `I can see ${files.length === 1 ? 'the file' : 'the files'} but cannot read ${files.length === 1 ? 'it' : 'them'} in the prototype.` })
    const rfp = files.find(f => isRfpAsk(f.name.replace(/[_.-]+/g, ' ')))
    if ((rfp || isRfpAsk(text)) && mode !== 'ask') rfpStart(s, say, text + ' ' + (rfp?.name || ''), rfp?.name || files[0].name)
    track('files_uploaded', { n: files.length, read })
  }, 900)
  // A line that drafts, books, sends, reminds or runs a job. Book-wide questions and finding a free time only read.
  // Thirteenth review (8 Dec 2026): in the shell a chat reply thinks for about 5 s, so the character's thinking, searching and
  // writing poses (AgentState.jsx PENDING_POSES) each get time on screen. The legacy UI keeps its 1.1 s.
  const THINK_MS = flags.shell ? 5000 : 1100
  const wouldAct = text => !insightAsk(text) && !isFindTime(text) && !!(isRfpAsk(text) || isSendWord(text) || parseBook(text, nextWeek()) || isTriageAsk(text) || isRemindBefore(text) || isReminderAsk(text) || matchJob(text))
  const reply = (id, text, forced) => later(() => {
    dispatch({ type: 'chatPending', chatId: id, pending: false })
    // A company name answers this chat's open 'Which company?' question.
    const last = [...(getState().chats.find(c => c.id === id)?.messages || [])].reverse().find(m => m.role === 'assistant')
    const pick = last?.kind === 'pick' && accountIn(text)
    if (!forced && assist(id, text)) return
    if (!forced && skillAsk(id, text, last)) return
    respond(id, forced || matchJob(text) || (pick ? { job: last.jobId, whatId: pick } : null), text)
  }, THINK_MS)

  /* Model-invoked skills (22 Oct 2026, like Claude Code). A line whose words match a skill's description runs that skill on the record it
     names (skillRun.js), and the answer card says which skill ran and why it was picked. A job that also matches wins unless the skill
     was named ('deal review', '/deal-review'). No company named: Raya asks which, with chips, and the next line answers it. Field changes
     go to Approvals, never to the record. Returns true when handled. */
  const skillAsk = (id, text, last) => {
    const s = getState(), sks = allSkills(skillsNow())
    const say = message => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, ...message } })
    const waiting = last?.kind === 'skillAsk' && !last.pickedId ? sks.find(k => k.id === last.skillId) : null
    const m = waiting ? { sk: waiting, terms: last.terms || [], strong: !!last.named } : matchSkill(sks, text)
    if (!m) return false
    if (!waiting && !m.strong && matchJob(text)) return false
    const rec = recordFor(s, m.sk, text)
    if (!rec) {
      if (waiting) return false
      const whatIds = [...new Set((s.opps || []).filter(o => !o.IsClosed).map(o => o.AccountId))].slice(0, 4)
      say({ kind: 'skillAsk', skillId: m.sk.id, terms: m.terms, named: m.strong, whatIds, text: `I'll use the ${m.sk.name} skill for this. Which company?` })
      return true
    }
    if (waiting) dispatch({ type: 'chatMessageUpdate', chatId: id, id: last.id, patch: { pickedId: rec.id } })
    const out = runSkill(s, m.sk, rec, 'Raya in chat')
    out.sugs.forEach(u => dispatch({ type: 'crmSuggest', object: rec.object, recordId: rec.id, field: u.f.key, value: u.value, quote: u.e.quote,
      source: { kind: u.e.kind, from: u.e.from, at: u.e.at, ...(u.e.title ? { title: u.e.title } : {}) }, why: u.why, origin: 'skill:' + m.sk.id }))
    say({ kind: 'skillRun', skillId: m.sk.id, object: rec.object, recordId: rec.id, terms: m.terms, named: m.strong, blocks: out.blocks, sugs: out.sugs.length, cost: out.cost,
      text: `I used the ${m.sk.name} skill on ${out.title}.` })
    track('skill_auto_run', { skill: m.sk.id, from: 'chat', named: !!m.strong })
    return true
  }

  /* The assistant jobs (Proposed, after the earlier live app): inbox triage, finding and booking a time, a reminder before a meeting,
     answers from documents, and 'send' for the drafts this chat holds. Keyword rules (inbox.js, assist.js), checked before the job
     rules. Each needs its connector, else it asks for it in place and runs again once connected (m.retry). Returns true when handled. */
  const assist = (id, text) => {
    const s = getState(), chat = s.chats.find(c => c.id === id)
    const say = message => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, ...message } })
    const ask = (need, line, retry) => say({ text: line, kind: 'connect', need, retry: { label: retry, text } })
    if (isSendWord(text)) {
      const list = chatTriageDrafts(s, chat)
      if (!list.length) { say({ text: 'Nothing is waiting to send in this chat.' }); return true }
      if (!has(s, 'email')) { ask('email', 'Connect your email so these replies go from your address.', 'Send them'); return true }
      sendDrafts(id, list.map(d => d.id)); return true
    }
    // RFP as a chat job (18 Oct 2026): 'answer this security questionnaire'. Raya starts it from the indexed knowledge and replies
    // with a card (components/RfpCard.jsx) that opens the review table. Nothing is sent anywhere: every answer waits for approval.
    if (isRfpAsk(text)) { rfpStart(s, say, text); return true }
    /* Book-wide questions (Proposed, after the Rox platform tour): what changed, forecast risk, what moved today, email the team.
       The answer is worked out at render (components/Insights.jsx), so it stays current. They need the CRM. */
    const q = insightAsk(text)
    if (q) {
      // No CRM: say so, offer to connect, and (as the risk job does) offer the sample deals now, so a new user sees a real result first.
      if (q !== 'route' && !has(s, 'crm')) { say({ text: "I can't see your deals yet. Connect your CRM and I'll answer from them, or try it on sample deals now.", kind: 'connect', need: 'crm', retry: { label: 'Ask again', text }, alt: { label: 'Try on sample deals', jobId: 'pipeline_risk', input: { source: 'sample' } } }); return true }
      // A named account scopes the answer to it (the account agent's question): 'What changed at Acme Corp?'.
      const acc = q === 'changes' ? accountIn(text) : null
      say({ kind: 'insight', q, accountId: acc, text: acc ? `What changed at ${ACCOUNTS.find(a => a.Id === acc)?.Name}.` : INSIGHT_LEAD[q] }); track('insight_asked', { q, account: !!acc }); return true
    }
    if (isRemindBefore(text)) { remindBefore(id, say); return true }
    const book = parseBook(text, nextWeek())
    if (book) {
      if (!has(s, 'calendar')) { ask('calendar', "I can't see your calendar yet. Connect it and I'll book the time.", 'Book it'); return true }
      bookTime(id, text, say); return true
    }
    if (isFindTime(text)) {
      if (!has(s, 'calendar')) { ask('calendar', "I can't see your calendar yet. Connect it and I'll find a time.", 'Find a time'); return true }
      findTime(id, text, say); return true
    }
    if (isTriageAsk(text)) {
      if (!has(s, 'email')) { ask('email', "I can't read your inbox yet. Connect your email and I'll sort it.", 'Triage my inbox'); return true }
      triage(id, say); return true
    }
    // Make a segment from chat (components/SegmentCard.jsx): Raya shows what it read and who matches. Nothing saves until you press Save.
    if (isSegmentAsk(text)) {
      const query = segmentQueryOf(text)
      if (!query) { say({ text: 'Who should the segment hold? For example: CROs at fintech companies, not contacted yet.' }); return true }
      say({ kind: 'segmentProposal', query, text: 'Here is who matches. Check it, then save it to People.' })
      track('segment_proposed', {})
      return true
    }
    // Describe a journey (journey.js proposeJourney): Raya proposes the accounts, rhythm and limits as a card. Nothing starts until you press Start.
    if (isJourneyAsk(text)) {
      const goal = journeyGoalOf(text)
      if (!goal) { say({ text: 'What should the journey achieve? For example: book demos with new CROs at Series B companies.' }); return true }
      const p = proposeJourney(s, goal)
      say({ kind: 'journeyProposal', proposal: p, text: p.accountIds.length ? `Here is a journey for that. ${p.accountIds.length === 1 ? '1 company fits' : p.accountIds.length + ' accounts fit'}. Check it, then start it.` : 'No company fits that yet. You can still create the journey and add companies later.' })
      track('journey_proposed', { template: p.template, n: p.accountIds.length })
      return true
    }
    if (isDocAsk(text)) {
      // Your Knowledge base docs always count. Google Drive docs count once Google Workspace is connected (knowledge.js).
      const pool = knowledgeOf(s).filter(d => (isMine(s, d.id) || has(s, 'docs')) && readableDoc(d) && isIndexed(s, d.id))
      if (!pool.length) { ask('docs', "I can't open your documents yet. Connect Google Workspace, or add docs in Knowledge base.", 'Ask again'); return true }
      const r = answerDoc(text, pool)
      if (!r.doc) say({ text: `I could not find that in your documents. I looked in ${r.searched} ${r.searched === 1 ? 'file' : 'files'}.` })
      else say({ kind: 'doc', docId: r.doc.id, page: r.page.n, text: `Here is what ${r.doc.name} says.` })
      track('doc_answered', { found: !!r.doc })
      return true
    }
    return false
  }
  // Inbox triage: reads the threads (inbox.js), drafts a reply for each 'draft' thread once (a thread with a draft keeps it), and waits.
  const triage = (id, say) => {
    const s = getState(), threads = inboxThreads(), draftIds = []
    for (const t of threads.filter(x => x.bucket === 'draft')) {
      const had = draftFor(s, t.id)
      if (had) { draftIds.push(had.id); continue }
      const d = triageDraft(t, s)
      dispatch({ type: 'draftCreate', draft: d }); draftIds.push(d.id)
    }
    const k = b => threads.filter(t => t.bucket === b).length
    say({ kind: 'triage', threadIds: threads.map(t => t.id), draftIds, text: `I read ${threads.length} threads. ${k('needs')} ${k('needs') === 1 ? 'needs' : 'need'} you, ${k('draft')} ${k('draft') === 1 ? 'is' : 'are'} drafted for your yes, ${k('fyi')} ${k('fyi') === 1 ? 'is' : 'are'} FYI.` })
    track('inbox_triaged', { threads: threads.length, drafted: draftIds.length })
  }
  // The approval: 'send' in the chat, or Send on 1 draft. Sending is simulated: each draft is marked sent (draftApprove).
  const sendDrafts = (id, ids) => {
    const s = getState(), from = s.conn?.[appFor(s, 'email')]?.accountEmail || s.user.Email
    const list = s.drafts.filter(d => ids.includes(d.id) && d.status === 'pending')
    if (!list.length) return
    for (const d of list) dispatch({ type: 'draftApprove', id: d.id })
    const names = list.map(d => recipientOf(d).name)
    if (id) dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, text: `Sent ${list.length === 1 ? '1 reply' : list.length + ' replies'} from ${from}, to ${names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)}. Sending is simulated.` } })
    notify(`${list.length === 1 ? 'Reply' : list.length + ' replies'} sent. Sending is simulated.`)
  }
  // 3 free times next week on the user's calendar (calendar.js freeSlots), for the person the line names.
  const findTime = (id, text, say) => {
    const s = getState(), p = personIn(text)
    if (!p) return say({ text: 'Who is the meeting with? Try "find a time with Priya next week".' })
    const days = nextWeek(), slots = freeSlots(s, days)
    if (!slots.length) return say({ text: 'Your calendar has no free 30 minutes next week between 9:00 and 17:00.' })
    say({ kind: 'slots', whoId: p.Id, days, slots, text: `${slots.length} free ${slots.length === 1 ? 'time' : 'times'} next week for 30 minutes with ${p.Name}. I can only see your calendar, so ${firstName(p)} confirms when the invite lands.` })
    track('time_found', { slots: slots.length })
  }
  // 'book Thursday 2pm': the time must be free. The user's line is the approval; the invite and the booking are simulated.
  const bookTime = (id, text, say) => {
    const s = getState(), chat = s.chats.find(c => c.id === id)
    const offer = [...(chat?.messages || [])].reverse().find(m => m.kind === 'slots')
    const p = personIn(text) || personById(offer?.whoId)
    if (!p) return say({ text: 'Who is the meeting with? Try "find a time with Priya next week" first.' })
    const b = parseBook(text, offer?.days || nextWeek())
    if (!b?.at) return say({ text: 'Which day? I can book Monday to Friday next week.' })
    if (Date.parse(b.at) <= Date.now()) return say({ text: 'That time has passed. Pick a time next week.' })
    if (!isFree(s, b.at)) return say({ text: `${slotWords(b.at)} is busy: ${busyTitle(s, b.at) || 'another meeting'}. Pick 1 of the free times, or another time.` })
    const at = b.at, end = new Date(Date.parse(at) + 30 * 60e3).toISOString(), whatId = accountIdOf(p)
    const event = { Id: tempId('Event'), Subject: `${accountName(whatId) || p.Name}, 30 minutes with ${firstName(p)}`, StartDateTime: at, EndDateTime: end, DurationInMinutes: 30, IsAllDayEvent: false, ShowAs: 'Busy',
      WhoId: p.Id, WhatId: whatId || null, OwnerId: s.user.Id, CreatedDate: now(), raya: { bookedAt: now(), chatId: id } }
    dispatch({ type: 'eventBook', event })
    if (offer) dispatch({ type: 'chatMessageUpdate', chatId: id, id: offer.id, patch: { bookedEventId: event.Id } })
    say({ kind: 'booked', eventId: event.Id, text: `Booked ${fmtShortDay(at)} at ${fmtClock(at)} with ${p.Name}, 30 minutes. The invite to ${p.Email || p.Name} is simulated.` })
    notify(`Booked with ${firstName(p)}, ${fmtShortDay(at)} ${fmtClock(at)}. Booking is simulated.`)
  }
  // 'remind me before it starts': 10 minutes before the meeting this chat booked last.
  const remindBefore = (id, say) => {
    const s = getState(), chat = s.chats.find(c => c.id === id)
    const m = [...(chat?.messages || [])].reverse().find(x => x.kind === 'booked'), e = m && (s.bookings || []).find(x => x.Id === m.eventId)
    if (!e) return say({ text: 'Which meeting? Book a time in this chat first, or say "remind me to call Ron at 3pm".' })
    const dueAt = new Date(Date.parse(e.StartDateTime) - 10 * 60e3).toISOString()
    dispatch({ type: 'reminderAdd', reminder: newReminder(s.user.Id, { text: `${e.Subject} starts at ${fmtClock(e.StartDateTime)}`, dueAt }, id) })
    const ch = nudgeChannel(s)
    say({ text: `Done. I will remind you 10 minutes before, ${fmtShortDay(dueAt)} at ${fmtClock(dueAt)}${ch ? `, on ${ch}` : ''}. It is on Home under Reminders.`, link: { label: 'Open Home', to: '/home' } })
  }

  /* Slash commands (Proposed, after the earlier live app's /clear, /disconnect and /delete_me). where: { chatId } in a Home chat,
     { teammateId } in a teammate chat, {} on Home before a chat exists. Destructive ones open a confirm (askFor): nothing happens on the
     line alone. where.onChat(id): a new chat stays where it was typed (the side panel). Returns true when the line was a command. */
  const [confirmAsk, askFor] = useState(null)
  const command = (text, where = {}) => {
    const c = parseCommand(text)
    if (!c) return false
    const s = getState()
    const note = (line, lines) => {
      if (where.teammateId) { dispatch({ type: 'teamSay', id: where.teammateId, message: { role: 'user', text } }); dispatch({ type: 'teamSay', id: where.teammateId, message: clean({ role: 'agent', demo: true, intent: 'command', text: line, lines }) }); return }
      let id = where.chatId
      if (!id) { id = newId('cht'); dispatch({ type: 'chatCreate', id, title: text }); where.onChat ? where.onChat(id) : go('/chat/' + id) }
      dispatch({ type: 'chatMessage', chatId: id, message: { role: 'user', text } })
      dispatch({ type: 'chatMessage', chatId: id, message: clean({ role: 'assistant', kind: 'help', text: line, lines }) })
    }
    track('command', { cmd: c.cmd })
    if (c.cmd === '/help') { note('You can type these in any chat:', ['/clear clears this chat, after you confirm.', '/disconnect <app> disconnects an app, after you confirm.', '/delete_me deletes your account. You type DELETE to confirm.', '/help shows this list.']); return true }
    if (c.cmd === '/clear') {
      if (where.chatId || where.teammateId) askFor({ kind: 'clear', ...where })
      else notify('Nothing to clear here. Open a chat first.')
      return true
    }
    if (c.cmd === '/disconnect') {
      const names = Object.keys(s.conn || {}), apps = appsByName(c.arg, names)
      if (!names.length) { notify('No apps are connected.'); return true }
      if (apps.length > 1) { note(`Which one? ${apps.slice(0, -1).join(', ')} or ${apps.at(-1)}. Type /disconnect and its full name.`); return true }
      if (!apps.length) { note(c.arg ? `No connected app called "${c.arg}". Connected: ${names.join(', ')}.` : `Which app? Connected: ${names.join(', ')}. Type /disconnect and its name.`); return true }
      askFor({ kind: 'disconnect', app: apps[0] }); return true
    }
    if (c.cmd === '/delete_me') { askFor({ kind: 'delete' }); return true }
    note(`I don't know ${c.cmd}. Type /help for the list.`)
    return true
  }
  /* A question about 1 account that no job or skill takes ("Summarise Acme Corp", Ask Raya on a signal, 30 Oct 2026): what the CRM
     already says about it, open deals, the newest signal and the next step, with a link. Reads only; nothing is drafted or sent. */
  const accountAnswer = (s, aid, text) => {
    const name = accountName(aid), deals = s.opps.filter(o => o.AccountId === aid && !isClosedStage(o.StageName))
    const sig = SIGNALS.filter(x => x.whatId === aid).sort((a, b) => String(b.detectedAt).localeCompare(String(a.detectedAt)))[0]
    const next = sig?.nextStep || deals.find(o => o.NextStep)?.NextStep
    const lines = [deals.length ? `Open deals: ${deals.map(o => `${o.Name}, ${o.StageName}, ${money(o.Amount)}`).join('; ')}.` : 'No open deals.',
      sig ? `Newest signal: ${sig.text.replace(/\.$/, '')} (${sig.type}).` : 'No signals yet.', ...(next ? [`Next step: ${next.replace(/\.$/, '')}.`] : [])]
    const send = /\bsend|write|email\b/i.test(text) && sig
    return { text: send ? `For ${name}, write about the signal: ${sig.text.replace(/\.$/, '').toLowerCase()}. Draft revive on Signals writes it, and it waits for your approval.` : `Here is what your CRM says about ${name}.`,
      lines, link: { label: 'Open ' + name, to: '/accounts/' + aid } }
  }
  const respond = (id, m, text) => {
    const s = getState()
    const say = message => dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', demo: true, ...message } })
    if (!m) { const aid = accountIn(text); if (aid) return say(accountAnswer(s, aid, text))
      say({ text: 'Here is what I can run now.', kind: 'jobs' }); return track('goal_unmatched', { text }) }
    if (m.brief) {
      if (!has(s, 'crm')) return say({ text: 'Your morning brief needs a CRM. Connect one and Raya prepares it every morning.', kind: 'connect', need: 'crm', brief: true })
      if (!s.brief?.issuedAt) return say({ text: 'Your first brief is prepared after your first result. Pick a job on Home.', link: { label: 'Go to Home', to: '/home' } })
      return say({ text: "Your morning brief has what changed, updates to approve, stalled deals, today's meetings and your top 3 priorities.", link: { label: 'Open brief', to: '/brief' } })
    }
    // The run reads the prompt the user typed (text), never a copy read back from state.
    if (m.job === 'outbound') return runOutbound({ chatId: id, prompt: text })
    // An expired CRM sign-in still runs: its 1st step fails inline with the reason and Reconnect (jobs.js pipelineRisk).
    if (m.job === 'pipeline_risk') return has(s, 'crm') || holdsNeed(s, 'crm') ? runJob('pipeline_risk', { source: 'crm' }, { chatId: id })
      : say({ text: "I can't see your deals yet. Connect your CRM and I'll check each open deal for risk.", kind: 'connect', need: 'crm', alt: { label: 'Try on sample deals', jobId: 'pipeline_risk', input: { source: 'sample' } } })
    if (m.job) {
      const job = jobFor(m.job)
      if (job.input && !m.whatId) return say({ text: PICK, kind: 'pick', jobId: m.job, whatIds: job.suggest })
      return runJob(m.job, job.input ? { whatId: m.whatId } : {}, { chatId: id })
    }
    if (m.meetings) {
      if (!has(s, 'calendar')) return say({ text: "I can't see your calendar yet.", kind: 'connect', need: 'calendar' })
      // 9 Nov 2026 (happy-flow test): "Prep me for my next meeting" got only a count. Now: today's meetings with times, the next one,
      // and Open brief on it. The brief lives on the Meetings page (data/meetings.js meetingOf maps the calendar id to it).
      const hm = iso => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      const rows = meetingRows(s).filter(x => x.state !== 'done').sort((x, y) => Date.parse(x.at) - Date.parse(y.at))
      const today = rows.filter(x => isToday(x.at)), next = rows.find(x => Date.parse(x.at) + x.min * 60e3 > Date.now()) || null, n = today.length
      const list = today.map(x => `${x.title} at ${hm(x.at)}`).join('; ')
      const lead = n ? `You have ${n} ${n === 1 ? 'meeting' : 'meetings'} today: ${list}.` : 'You have no meetings today.'
      return say({ text: next ? `${lead} Next: ${next.title}${isToday(next.at) ? ` at ${hm(next.at)}` : ''}. Its brief has who is coming, what changed and what to ask.` : lead,
        link: next ? { label: 'Open brief', to: '/meetings/' + next.id } : { label: 'Open Meetings', to: '/accounts?tab=meetings' } })
    }
    if (m.enrich) return say({ text: 'I can answer that for every company.', link: { label: 'Add a column', to: '/accounts?ask=' + encodeURIComponent(text) } })
    if (m.outbound) return say(OUTBOUND_REPLY(text))
    return say(AGENT_REPLY(text))
  }

  // At 0 credits no run starts (Proposed, Demo credits). The toast's action closes the loop on Billing.
  const blockedByCredits = () => {
    if (!outOfCredits(getState())) return false
    track('run_blocked_credits', { origin: window.location.hash.slice(1) })
    notify('Out of credits. Add credits to keep your agents working.', { label: 'Add credits', onClick: () => go('/settings/billing?from=out_of_credits&back=' + encodeURIComponent(window.location.hash.slice(1))) })
    return true
  }
  const track = (name, props = {}) => dispatch({ type: 'event', name, props: Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) })

  // 1 ConnectSheet for every entry point. Not persisted: a reload closes it.
  // req = {need, app?, title?, reason, job?, doneLabel?, onDone?, fallback?: {label, onClick}, mode?: 'connect'|'reconnect'}
  const [connectReq, setConnectReq] = useState(null)
  const openConnect = req => { track('connect_prompt_shown', { need: req.need, app: req.app, job: req.job, origin: route.path }); setConnectReq({ ...req, id: ulid() }) }
  const closeConnect = () => setConnectReq(null)

  // Run a job. input: { whatId?, source?, templateId? }. With opts.chatId the run joins that chat (opts.say adds the user's answer
  // first); otherwise it opens a new chat. The result is computed now and revealed step by step from startedAt (Outputs.jsx RunCard).
  const runJob = (jobId, input = {}, opts = {}) => {
    if (jobId === 'outbound') return runOutbound({ chatId: opts.chatId, say: opts.say, prompt: OUTBOUND_RUN.prompt })
    if (blockedByCredits()) return opts.chatId || null
    // The result is worked out first: a run that fails (an expired sign-in) costs nothing.
    const result = jobResult(jobId, input, getState())
    if (!result?.fail) dispatch({ type: 'creditSpend', jobId, teammateId: teammateIdFor({ templateId: jobId, name: jobId.replace(/_/g, ' ') }) })
    let id = opts.chatId
    if (!id) {
      id = newId('cht')
      dispatch({ type: 'chatCreate', id, title: titleFor(jobId, input) })
      dispatch({ type: 'chatMessage', chatId: id, message: { role: 'user', text: jobFor(jobId)?.title || titleFor(jobId, input) } })
    } else if (opts.say) dispatch({ type: 'chatMessage', chatId: id, message: { role: 'user', text: opts.say } })
    dispatch({ type: 'chatMessage', chatId: id, message: { role: 'assistant', kind: 'run', jobId, input, startedAt: now(), result, demo: true } })
    track('job_run_start', { job: jobId, account: input.whatId, source: input.source, template: input.templateId })
    if (!opts.chatId) go('/chat/' + id)
    return id
  }
  const keep = item => dispatch({ type: 'keep', item })

  /* Outbound run (Proposed): 1 prompt finds, qualifies and books. The plan is decided now (outbound.js planRun) and revealed on
     RUN_BEATS from startedAt (OutboundRun.jsx), so a reload resumes it. The drafts are written at the approval beat.
     No chatId: a new chat with the demo prompt. say: the demo prompt joins that chat as the user's message.
     prompt is always passed in: getState() lags a render behind a dispatch, so it is never read back from the chat. */
  const runOutbound = ({ chatId, say, prompt = OUTBOUND_RUN.prompt } = {}) => {
    if (blockedByCredits()) return chatId || null
    dispatch({ type: 'creditSpend', jobId: 'outbound', teammateId: 'sachin' })
    let id = chatId
    if (!id) {
      id = newId('cht')
      dispatch({ type: 'chatCreate', id, title: 'Find, qualify and book meetings' })
      dispatch({ type: 'chatMessage', chatId: id, message: { role: 'user', text: OUTBOUND_RUN.prompt } })
    } else if (say) dispatch({ type: 'chatMessage', chatId: id, message: { role: 'user', text: OUTBOUND_RUN.prompt } })
    const s = getState(), startedAt = now()
    // A run still working waits for approval once its drafts exist, so its leads are held already: nobody is drafted twice.
    const held = { ...s, runs: (s.runs || []).map(r => r?.status === 'working' && (r.leads?.qualified || []).length ? { ...r, status: 'awaiting' } : r) }
    const plan = planRun(held, prompt, startedAt)
    // expired: the CRM's token had expired when the run read it (imported deals, not syncing). A snapshot, like the plan.
    const run = { id: newId('run'), createdAt: startedAt, ownerId: s.user.Id, kind: 'outbound', chatId: id, messageId: newId('msg'), startedAt, ...plan, expired: !!plan.crm && s.conn?.[plan.crm]?.status === 'expired' }
    dispatch({ type: 'outboundStart', run })
    later(() => dispatch({ type: 'outboundReady', id: run.id }), RUN_BEATS.approval)
    track('job_run_start', { job: 'outbound' })
    if (!chatId) go('/chat/' + id)
    return id
  }

  /* Where a run is on screen (Proposed): OutboundRunLive, and the Review card while it shows, add the run id on mount and drop it
     on unmount (showRun returns the cleanup). The booking toast shows only when the run is not on screen: when it is, the calendar
     card in the thread is the credit. toasted keeps it to 1 toast per run. */
  const visibleRuns = useRef({}), toasted = useRef({})
  const showRun = id => {
    const v = visibleRuns.current
    v[id] = (v[id] || 0) + 1
    return () => { v[id] = (v[id] || 1) - 1; if (v[id] <= 0) delete v[id] }
  }
  const toastIfHidden = id => {
    const r = runById(getState(), id), k = (r?.eventIds || []).length
    if (!r || r.status !== 'booked' || !k || visibleRuns.current[id] || toasted.current[id]) return
    toasted.current[id] = true
    notify(`${OUTBOUND_RUN.agent} booked ${nOf(k, 'meeting')}. Booking is simulated.`)
  }

  /* The approval (Proposed). Approve is always the 1 click that sends: it never opens a sheet. Connecting email and calendar happens
     on the card first, so here a missing need means no send. approving holds the run id from the click, so a double click sends once.
     The replies land at POST_BEATS.reply and book at once; the toast waits for POST_BEATS.booked, when the calendar card credits the agent. */
  // An enroll batch only sends, so it needs email only. It books nothing, so no replies or toast follow.
  // A paused sequence, or one whose agent is paused, sends nothing: the card shows why and keeps Approve disabled (enrollBlockIn).
  const approving = useRef({})
  const approveOutbound = (id, origin = 'chat') => {
    const s = getState(), r = runById(s, id), enroll = isEnroll(r)
    if (!r || r.status !== 'awaiting' || missingNeeds(s, enroll ? ['email'] : ['email', 'calendar']).length || approving.current[id]) return
    if (enroll) { const block = enrollBlockIn(s, r.sequenceId); if (block) return notify(block) }
    const k = batchDrafts(s, r).filter(d => d.status === 'pending').length
    if (!k) return
    approving.current[id] = true
    dispatch({ type: 'outboundApprove', id, origin })
    if (origin === 'review') notify(`${nOf(k, 'email')} sent. Sending is simulated.`)
    if (enroll) return
    later(() => dispatch({ type: 'outboundBook', id }), POST_BEATS.reply)
    later(() => toastIfHidden(id), POST_BEATS.booked)
  }
  const removeFromBatch = (id, draftId) => {
    const d = getState().drafts.find(x => x.id === draftId)
    dispatch({ type: 'outboundRemove', id, draft: draftId })
    if (d) notify(`${recipientOf(d).name} is out of this batch.`)
  }
  const skipBatch = id => { dispatch({ type: 'outboundSkip', id }); notify('Skipped. Nothing was sent.') }
  // A lead a later run already holds stays out: nobody gets the same first email twice. A run still working holds its fresh
  // leads already (its drafts land at its approval beat), the same rule as runOutbound. A person an enroll batch or an agent's
  // step-1 email holds stays out too (matched by email, outbound.js heldEmails).
  const restoreBatch = id => {
    const s = getState(), r = runById(s, id)
    if (!r || r.status !== 'skipped') return
    const emails = heldEmails(s, id), free = d => !emails.has(draftEmail(d))
    // An enroll batch: its sequence must take people now (not paused, its agent not paused), and a person another batch holds stays out.
    if (isEnroll(r)) {
      const block = enrollBlockIn(s, r.sequenceId)
      if (block) return notify(block)
      const keep = batchDrafts(s, r).filter(d => d.status === 'skipped' && free(d)).map(d => d.id)
      if (!keep.length) return notify('Another batch already has these people.')
      dispatch({ type: 'outboundRestore', id, keep })
      return notify('Back in To review')
    }
    const holds = x => HOLDS.includes(x.status) || (x.status === 'working' && (x.leads?.qualified || []).length)
    const held = new Set(outboundRuns(s).filter(x => x.id !== id && holds(x)).flatMap(x => x.leads?.fresh || []))
    const keep = batchDrafts(s, r).filter(d => d.status === 'skipped' && !held.has(d.whoId) && free(d)).map(d => d.id)
    if (!keep.length) return notify('Another batch already has these leads.')
    dispatch({ type: 'outboundRestore', id, keep })
    notify('Back in To review')
  }

  /* Enroll in sequence from People (Proposed). ids: People row ids (whoIds). Returns what Raya says, { text, n }, for the page to show
     in place. A paused sequence, one whose agent is paused, or one whose step 1 is not an email, takes nobody and logs nothing. Else
     the reducer plans again from state (enrollStart), so the line and the batch read the same rule. Nothing sends: the batch waits in Review. */
  const enrollIn = (sequenceId, ids, opts) => {
    const s = getState(), q = (s.sequences || []).find(z => z?.id === sequenceId), block = enrollBlockIn(s, sequenceId)
    if (block) return { text: block, n: 0 }
    const plan = planEnroll(s, peopleByIds(s, ids), opts)
    dispatch({ type: 'enrollStart', id: newId('run'), sequenceId, ids, opts })
    return { text: enrollLine(plan, q), n: plan.n }
  }

  /* Add to journey (19 Oct 2026, journeys refactor): the 1 way people enter outreach. People are grouped by account. An account with no open
     run in the play starts one with exactly those people (journeyStart: step 1 drafts in Review, or the run says why nobody could be
     enrolled). An account already running gets the extra people in the play's rhythm. People with no account on file are left out. */
  const addToPlay = (journeyId, ids) => {
    const s = getState(), j = journeyById(s, journeyId)
    if (!j) return null
    if (j.status !== 'live') return { text: `${j.name} is paused. Resume it in Journeys first.`, n: 0 }
    const byAcct = {}, none = []
    for (const id of ids) { const a = accountIdOf(personById(id)); if (a) (byAcct[a] = byAcct[a] || []).push(id); else none.push(id) }
    const fresh = Object.keys(byAcct).filter(a => !journeyOpenRun(s, journeyId, a)), running = Object.keys(byAcct).filter(a => journeyOpenRun(s, journeyId, a))
    if (fresh.length) dispatch({ type: 'journeyStart', journeyId, accountIds: fresh, from: 'Added by you', people: Object.fromEntries(fresh.map(a => [a, byAcct[a]])) })
    const more = running.flatMap(a => byAcct[a])
    const r = more.length && j.sequenceId ? enrollIn(j.sequenceId, more) : null
    const parts = [fresh.length && `${fresh.length === 1 ? '1 company starts' : fresh.length + ' accounts start'} ${j.name}. Step 1 waits in Review.`,
      r && r.text, none.length && `${none.length === 1 ? '1 person has' : none.length + ' people have'} no company on file, so I left them out.`].filter(Boolean)
    return { text: parts.join(' ') || 'Nobody new to add.', n: fresh.length + (r?.n || 0) }
  }

  // Run an agent once (Proposed). Not persisted: a reload drops a run in flight. The output is computed when it lands.
  const [agentPending, setAgentPending] = useState({})
  const pendingRef = useRef({})
  const runAgent = id => {
    const initial = getState()
    const job = initial.agents.find(item => item.id === id)
    if ((job && restrictJobVisibility && !canAccessJob(job, initial.user.Id)) || pendingRef.current[id] || blockedByCredits()) return
    pendingRef.current[id] = true; setAgentPending(p => ({ ...p, [id]: true }))
    later(() => {
      delete pendingRef.current[id]; setAgentPending(p => { const n = { ...p }; delete n[id]; return n })
      const s = getState(), a = jobsVisibleToUser(s).find(x => x.id === id)
      if (!a) return
      // A job reads its template's output (jobs.js agentOutput).
      const output = agentOutput(a, s)
      dispatch({ type: 'agentRun', id, output })
      notify(s => `${nameOf(s, TEAMMATE[teammateIdFor(a)])} ran ${jobName(a)}. ${firstSentence(output.headline)}`)
    }, AGENT_RUN_MS)
  }
  // A template agent starts running, pinned to Home, and runs once now so it shows an output on day 1.
  // The job goes to the teammate who owns the role (teammates.js ROLE_OWNER). A first job hires them.
  const startTemplate = t => {
    // 1 job per template (8 Nov 2026, tests/modules/agents-team.test.mjs): a direct link to a template already added made a 2nd job.
    const have = jobsVisibleToUser(getState()).find(a => a.templateId === t.id)
    if (have) { notify(`${jobName(t.title)} is already set up.`); return have.id }
    const id = newId('agt'), tid = teammateIdFor({ templateId: t.id }), hired = jobsOf(getState(), tid).length > 0
    dispatch({ type: 'agentCreate', id, agent: { kind: 'custom', name: jobName(t.title), status: 'running', schedule: t.schedule, prompt: t.desc, templateId: t.id, teammateId: tid, needs: t.needs, tools: DEFAULT_TOOLS, onHome: true, counts: { runs: 0 } } })
    track('agent_created', { agent: id, template: t.id })
    // A first job for a teammate you have not met yet: the first meeting (meet.js) leads, and its first-task offer starts the run.
    // A teammate you already know runs the new job once now, as before.
    const meeting = !hired && !getState().team?.[tid]?.meet
    if (!meeting) runAgent(id)
    notify(s => hired ? `${nameOf(s, TEAMMATE[tid])} took on ${jobName(t.title)}` : `${nameOf(s, TEAMMATE[tid])} joined your team`)
    go(teamPath(tid) + '?job=' + id)
    return id
  }
  // Connect each missing need in turn, then start. Reads the latest state, so it works as a ConnectSheet onDone.
  const connectThen = t => {
    const missing = missingNeeds(getState(), t.needs)
    if (!missing.length) return startTemplate(t)
    openConnect({ need: missing[0], reason: `${t.title} needs your ${needWord(missing[0])}.`, doneLabel: missing.length > 1 ? 'Next' : 'Start the job', onDone: () => connectThen(t) })
  }

  /* Agent chat (Proposed). The user's line lands at once, the mocked reply after AGENT_REPLY_MS (agentChat.js agentReply).
     A reply that changes the agent (pause, resume, schedule, a new rule) patches it as it lands. A run reply starts runAgent,
     whose output lands as a job run. Typing is not persisted: a reload answers the open line once (see below). */
  /* Teammates pick skills too (22 Oct 2026): a line that matches a skill and names a company runs the skill as that teammate. Without a
     company the teammate's own reply handles the line (its jobs, rules and schedule come first). by: the teammate, for run history. */
  const teammateSkill = (text, by) => {
    const s = getState(), m = matchSkill(allSkills(skillsNow()), text)
    const rec = m && recordFor(s, m.sk, text)
    if (!rec) return null
    const out = runSkill(s, m.sk, rec, by)
    out.sugs.forEach(u => dispatch({ type: 'crmSuggest', object: rec.object, recordId: rec.id, field: u.f.key, value: u.value, quote: u.e.quote,
      source: { kind: u.e.kind, from: u.e.from, at: u.e.at, ...(u.e.title ? { title: u.e.title } : {}) }, why: u.why, origin: 'skill:' + m.sk.id }))
    track('skill_auto_run', { skill: m.sk.id, from: 'teammate', named: !!m.strong })
    return { role: 'agent', demo: true, kind: 'skillRun', skillId: m.sk.id, object: rec.object, recordId: rec.id, terms: m.terms, named: m.strong,
      blocks: out.blocks, sugs: out.sugs.length, cost: out.cost, text: `I used the ${m.sk.name} skill on ${out.title}.` }
  }
  const [agentTyping, setAgentTyping] = useState({})
  // quiet: the user's line is already in the teammate's chat (teammateAsk), so only the job's reply lands in the job's thread.
  const agentAsk = (id, text, { quiet = false } = {}) => {
    if (restrictJobVisibility && !jobsVisibleToUser(getState()).some(job => job.id === id)) return
    if (!quiet) dispatch({ type: 'agentSay', id, message: { role: 'user', text } })
    setAgentTyping(p => ({ ...p, [id]: true }))
    agentAnswer(id, text)
  }
  const agentAnswer = (id, text) => later(() => {
    setAgentTyping(p => { const n = { ...p }; delete n[id]; return n })
    const s = getState(), a = jobsVisibleToUser(s).find(x => x.id === id)
    if (!a) return
    // prev: the agent's line just before the user's, so 'yes' or '9am' can answer the question it asked.
    const th = a.thread || [], i = th.findLastIndex(m => m.role === 'user'), prev = th[i - 1]?.role === 'agent' ? th[i - 1] : null
    const viaSkill = teammateSkill(text, TEAMMATE[teammateIdFor(a)]?.name || jobName(a))
    if (viaSkill) { dispatch({ type: 'agentSay', id, message: viaSkill }); return }
    const r = agentReply(text, a, s, { pending: !!pendingRef.current[id], prev })
    if (r.patch) dispatch({ type: 'agentUpdate', id, patch: r.patch })
    // Times are saved as ISO (nextAt, runAt) and worded when shown, so a saved line never reads 'tomorrow' on a later day.
    dispatch({ type: 'agentSay', id, message: clean({ role: 'agent', demo: true, intent: r.intent, text: r.reply, lines: r.lines?.length ? r.lines : undefined, runAt: r.runAt, sample: r.sample || undefined, nextAt: r.nextAt, keep: r.keep, chips: r.chips, need: r.need, action: r.action, link: r.link }) })
    if (r.run) runAgent(id)
    track('agent_chat', { agent: id, intent: r.intent })
  }, AGENT_REPLY_MS)

  /* Teammate chat (Proposed): 1 chat per teammate across all their jobs (pages/TeamChat.jsx). With 1 job, a line goes to that job
     (agentAsk). With more, teamChat.js teamReply decides: a line that names a job goes to it, a question is answered for every job,
     help is answered here, and a run, pause, resume, schedule or rule asks 'Which job?' with 1 chip per job. Not persisted while typing. */
  const [teamTyping, setTeamTyping] = useState({})
  const teammateAsk = (tid, text) => {
    const jobs = jobsOf(getState(), tid)
    if (jobs.length === 1) return agentAsk(jobs[0].id, text)
    dispatch({ type: 'teamSay', id: tid, message: { role: 'user', text } })
    setTeamTyping(p => ({ ...p, [tid]: true }))
    teamAnswer(tid, text)
  }
  const teamAnswer = (tid, text) => later(() => {
    setTeamTyping(p => { const n = { ...p }; delete n[tid]; return n })
    const s = getState(), jobs = jobsOf(s, tid)
    if (!jobs.length) return
    const viaSkill = teammateSkill(text, TEAMMATE[tid]?.name)
    if (viaSkill) { dispatch({ type: 'teamSay', id: tid, message: viaSkill }); return }
    const r = teamReply(text, TEAMMATE[tid], jobs, s, { pending: pendingRef.current })
    if (r.jobId) return agentAsk(r.jobId, text, { quiet: true })
    dispatch({ type: 'teamSay', id: tid, message: clean({ role: 'agent', demo: true, intent: r.intent, text: r.reply, ask: r.ask, lines: r.lines?.length ? r.lines : undefined }) })
    track('agent_chat', { teammate: tid, intent: r.intent })
  }, AGENT_REPLY_MS)
  /* Team threads (Proposed, handoff.js). startThread: a goal (Home, the Team threads page, Loop in) becomes a thread; returns its id.
     The steps play on a 250 ms tick from each thread's saved nextAt, so a reload resumes from saved progress. A step that would start a
     teammate with no credits left stops the thread and shows the Add credits toast (blockedByCredits). */
  const startThread = (goal, opts = {}) => {
    const t = newThread(getState(), goal, opts)
    dispatch({ type: 'threadCreate', thread: t, from: opts.from })
    return t.id
  }
  const loopIn = (tid, ids, context) => startThread(`Loop in ${ids.map(id => nameOf(getState(), TEAMMATE[id])).join(' and ')}`, { members: [tid, ...ids], leadId: tid, context: { from: tid, ...context }, title: context?.title || `${nameOf(getState(), TEAMMATE[tid])} looped in the team`, from: 'loop_in' })
  const answerThread = (id, msgId, value) => {
    const m = threadById(getState(), id)?.messages.find(x => x.id === msgId)
    dispatch({ type: 'threadAnswer', id, msgId, value })
    if (m?.k === 'hire' && value === 'add') notify(s => `${nameOf(s, TEAMMATE[m.ask])} joined your team`)
  }
  const stepping = useRef({})
  const resumeThread = id => { if (blockedByCredits()) return; delete stepping.current[id]; dispatch({ type: 'threadResume', id }) }
  useEffect(() => {
    const tick = () => {
      const s = getState()
      for (const t of threadsOf(s)) {
        if (t.status !== 'working' || !t.nextAt || Date.parse(t.nextAt) > Date.now() || stepping.current[t.id] === t.step) continue
        stepping.current[t.id] = t.step
        const x = t.script[t.step]
        if (x?.spend && outOfCredits(s)) { dispatch({ type: 'threadStop', id: t.id, to: x.spend }); blockedByCredits(); continue }
        dispatch({ type: 'threadStep', id: t.id, step: t.step })
      }
    }
    const k = setInterval(tick, 250)
    return () => clearInterval(k)
  }, [])

  // A 'Which job?' chip: the line goes to that job, its reply lands tagged with the job.
  const pickJob = (tid, msgId, jobId) => {
    const s = getState()
    const m = (s.team?.[tid]?.thread || []).find(x => x.id === msgId)
    if (!m?.ask || m.pickedId || (restrictJobVisibility && !jobsOf(s, tid).some(job => job.id === jobId))) return
    dispatch({ type: 'teamMessageUpdate', id: tid, msgId, patch: { pickedId: jobId } })
    agentAsk(jobId, m.ask, { quiet: true })
  }

  /* Reminders (Proposed): Raya nudges with a toast at the due time while the app is open, and says where the nudge went.
     During quiet hours the toast says the Slack or Telegram message waits. Checked every 5s and once on load. */
  useEffect(() => {
    const tick = () => {
      const s = getState()
      if (!s.session) return
      const due = (s.reminders || []).filter(r => r.status === 'open' && !r.nudgedAt && Date.parse(r.dueAt) <= Date.now())
      if (!due.length) return
      const held = inQuietHours(s), ch = nudgeChannel(s)
      for (const r of due) dispatch({ type: 'reminderNudged', id: r.id, held })
      const r = due[0]
      notify(`Reminder: ${r.text}.${ch ? held ? ` Quiet hours: the ${ch} message waits until ${prefsOf(s).quiet.until}.` : ` Also sent on ${ch}. Sending is simulated.` : ''}`, { label: 'Done', onClick: () => dispatch({ type: 'reminderDone', id: r.id }) })
    }
    tick()
    const t = setInterval(tick, 5000)
    return () => clearInterval(t)
  }, [])

  // The calendar trigger for step-built jobs (workflow.js dueFires, 18 Oct 2026) left with the step builder on 10 Nov 2026: those jobs
  // are automations now, and an automation's meeting trigger lives in data/automations.js.

  // Sign in and out (Proposed). An invite starts a new account; a plain sign-in brings this browser's account back.
  // A plain sign-in lands on the page the last sign-out left (returnTo). An invite starts on Home.
  /* opts: { invite, inviter, fresh, next }. fresh: Start free, a new account. next: a deep link from the website (account.js safeNext),
     where the user lands; else a plain sign-in lands where the last sign-out left (returnTo), and a new account lands on Ask Raya (Home). */
  const signIn = (via, opts = {}) => {
    const { invite, inviter, fresh, workspace, useCurrentAccount } = opts, next = safeNext(opts.next)
    epoch.current++; const back = !invite && !fresh && getState().returnTo
    if (fresh || invite) { prompted.current = false; pendingRef.current = {}; approving.current = {}; toasted.current = {}; setAgentPending({}); setAgentTyping({}); setTeamTyping({}) }
    // Sign-in boot screen (8 Dec 2026, user): Home shows a short "getting your workspace ready" moment after every sign-in.
    try { sessionStorage.setItem('raya_boot', fresh ? 'new' : 'back') } catch {}
    dispatch({ type: 'signIn', via, invite, inviter, fresh, next, workspace, useCurrentAccount, modern: modernAuth })
    // A new account goes through Welcome first (22 Oct 2026), unless the website sent it somewhere (next) or it joins by invite.
    window.location.replace('#' + (next || (fresh && !invite && !modernOnboarding ? '/welcome' : back && !/^\/(signin|invite)/.test(back) ? back : '/home')))
    if (!modernAuth) notify(fresh ? 'Welcome to Raya. You are on the Starter plan, free to start.' : `Signed in with ${methodLabel(via)}`)
  }
  const signOut = () => {
    if (shellRouting) {
      try { clearUserRecovery(stateRef.current.user.Id) } catch {}
    }
    const here = window.location.hash.slice(1); dispatch({ type: 'signOut', returnTo: here && !/^\/(signin|invite)/.test(here) ? here : null }); go('/signin?mode=signin'); notify('Signed out') }
  // The Invite your team dialog opens from the sidebar and the mobile menu.
  const [inviteOpen, setInviteOpen] = useState(false)

  /* Growth loop (Proposed): after a new account's first approval (a draft, a batch, a CRM update or an outbound run), a quiet toast
     'Raya works better with your team. Invite a teammate.' once, after the approval's own toast. Home keeps 1 quiet line until dismissed. */
  const prompted = useRef(false)
  useEffect(() => {
    const s = getState()
    if (prompted.current || !s.session || s.stage !== 'new' || s.invitePrompt?.shownAt) return
    if (!current(s.analytics)?.events.some(e => APPROVAL_EVENTS.includes(e.name) && (!modernOnboarding || !e.sample))) return
    prompted.current = true
    later(() => {
      if (getState().invitePrompt?.shownAt) return
      dispatch({ type: 'invitePrompt', op: 'shown', from: 'first_approval' })
      if (!modernOnboarding) notify(INVITE_PROMPT, { label: 'Invite', onClick: () => { track('invite_prompt_clicked', { from: 'toast' }); setInviteOpen(true) } })
    }, 2400)
  }, [state.analytics?.length, state.session])

  // Start over as a new or repeat user. Timers from the old run are dropped, so nothing they do lands in the new one.
  const reset = kind => { prompted.current = false; epoch.current++; pendingRef.current = {}; approving.current = {}; toasted.current = {}; setAgentPending({}); setAgentTyping({}); setTeamTyping({}); dispatch({ type: 'reset', kind }) }

  // A reload inside the 1100 ms reply window leaves a user message with no reply. Answer it once, on load.
  // An outbound run a reload caught while working writes its drafts at its approval beat: now if that passed, else when it comes.
  // A sent run books at its reply beat the same way. Its toast is scheduled only while its time is still ahead, so a reload shows at most 1.
  const resumed = useRef(false)
  useEffect(() => {
    if (resumed.current) return
    resumed.current = true
    for (const c of getState().chats) {
      const m = c.messages.at(-1)
      if (m?.role !== 'user') continue
      dispatch({ type: 'chatPending', chatId: c.id, pending: true })
      reply(c.id, m.text)
    }
    // The same for an agent thread left on the user's line.
    for (const a of getState().agents) {
      const m = (a.thread || []).at(-1)
      if (m?.role !== 'user') continue
      setAgentTyping(p => ({ ...p, [a.id]: true }))
      agentAnswer(a.id, m.text)
    }
    // And a teammate chat left on the user's line.
    for (const [tid, t] of Object.entries(getState().team || {})) {
      if ((t?.thread || []).at(-1)?.role !== 'user' || !TEAMMATE[tid]) continue
      setTeamTyping(p => ({ ...p, [tid]: true }))
      teamAnswer(tid, t.thread.at(-1).text)
    }
    for (const r of outboundRuns(getState())) {
      if (r.status !== 'working') continue
      const left = Date.parse(r.startedAt) + RUN_BEATS.approval - Date.now()
      if (left > 0) later(() => dispatch({ type: 'outboundReady', id: r.id }), left)
      else dispatch({ type: 'outboundReady', id: r.id })
    }
    for (const r of outboundRuns(getState())) {
      if (!['sent', 'booked'].includes(r.status) || isEnroll(r)) continue
      const at = Date.parse(r.approvedAt)
      if (r.status === 'sent') {
        const left = at + POST_BEATS.reply - Date.now()
        if (left > 0) later(() => dispatch({ type: 'outboundBook', id: r.id }), left)
        else dispatch({ type: 'outboundBook', id: r.id })
      }
      const toastIn = at + POST_BEATS.booked - Date.now()
      if (toastIn > 0) later(() => toastIfHidden(r.id), toastIn)
    }
  }, [])

  return <Ctx.Provider value={{ state, dispatch, getState, route, go, navigation, persistenceIssue, reloadWorkspace, notify, toast, undoLast: undoStack.undoLast, send, runLoop, setLoop, newId, tempId, track, connectReq, openConnect, closeConnect, runJob, runOutbound, approveOutbound, removeFromBatch, skipBatch, restoreBatch, enrollIn, addToPlay, showRun, keep, agentPending, runAgent, agentAsk, agentTyping, teammateAsk, wouldAct, teamTyping, pickJob, startThread, loopIn, answerThread, resumeThread, startTemplate, connectThen, reset, later, signIn, signOut, inviteOpen, setInviteOpen, dismissToast, holdToast, command, confirmAsk, askFor, sendDrafts }}>{children}</Ctx.Provider>
}

// 'Open pipeline $9.1M across 7 deals.' from a longer headline, for the toast.
const firstSentence = t => (/^.*?\.(?=\s|$)/.exec(t || '') || [t || ''])[0]

function parseHash() {
  const h = window.location.hash.replace(/^#/, '') || ''
  // Split at the first '?' only, so ?next=/agents/explore?a=renewals keeps its own query.
  const i = h.indexOf('?'), path = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1)
  const parts = path.split('/').filter(Boolean)
  return { path: '/' + parts.join('/'), parts, query: Object.fromEntries(new URLSearchParams(qs || '')) }
}

export const useStore = () => useContext(Ctx)
