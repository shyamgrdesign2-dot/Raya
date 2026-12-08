/* Raya data model helpers (DATA_MODEL.md): ids, key prefixes, resolvers and display helpers.
   Readers find records by id here and never join by name. Imports data.js and time.js only, so every module can import it.
   CRM records: Salesforce API field names, Raya-only attributes under `raya`. Raya objects: camelCase, prefixed ids. */
import {
  ACCOUNTS, ACCOUNT_CONTACT_RELATIONS, AGENT_BOOKINGS, CASES, CONTACTS, CONTRACTS, EMAIL_MESSAGES, EVENT_RELATIONS, ICP, LEADS, LEAD_SIGNALS,
  MEETINGS, MEETING_TASKS, OPPORTUNITY_STAGES, OTHER_ACCOUNTS, OTHER_CONTACTS, PAST_OPPS, RAYA_ONLY_ROLES, RUN_LEADS, SEED_AT, SEED_IDS, SEED_REPLIES, SIGNALS, USERS,
} from './data'
import { dayDiff, daysUntil, fmtAgo, fmtMonth, noonOf, now, ymd } from './time'

/* ---------- Ids ---------- */
// ULID: 10 characters of time (ms) + 16 random, Crockford base 32. Time-sortable. Ids made in the same ms count up.
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
let lastMs = -1, lastRand = null
const randomDigits = n => {
  const a = new Uint8Array(n)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(a)
  else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256)
  return Array.from(a, x => x % 32)
}
export function ulid(ms = Date.now()) {
  if (ms === lastMs && lastRand) {
    let i = lastRand.length - 1
    while (i >= 0 && lastRand[i] === 31) lastRand[i--] = 0
    if (i >= 0) lastRand[i]++
  } else { lastMs = ms; lastRand = randomDigits(16) }
  let t = ms, time = ''
  for (let i = 0; i < 10; i++) { time = B32[t % 32] + time; t = Math.floor(t / 32) }
  return time + lastRand.map(d => B32[d]).join('')
}
// A Raya object id: prefix + '_' + ULID. newId('drf') and newId('drf_') both give 'drf_01J...'. Replaces every uid() copy.
export const newId = prefix => String(prefix || 'id').replace(/_+$/, '') + '_' + ulid()

// Salesforce key prefixes confirmed in DATA_MODEL section 2. Code reads only the prefix, never meaning past it.
const KEY_PREFIX = {
  Account: '001', Contact: '003', Lead: '00Q', Opportunity: '006', OpportunityContactRole: '00K', User: '005',
  EmailMessage: '02s', EventRelation: '0RE', Case: '500', Contract: '800', Campaign: '701',
}
// PLACEHOLDERS, not Salesforce prefixes: DATA_MODEL marks these <TBD: verify> (open question 1, run describeGlobal on a dev org).
// '~' is outside base 62, so a placeholder can never equal a real prefix. Seed and temporary ids use them until verified.
const PLACEHOLDER_PREFIX = {
  Task: '~TK', Event: '~EV', Note: '~NT', OpportunityFieldHistory: '~FH', OpportunityHistory: '~OH', OpportunityStage: '~OS',
  AccountContactRelation: '~AR', EmailMessageRelation: '~ER', TaskRelation: '~TR', CampaignMember: '~CM',
}
// Raya object prefixes (DATA_MODEL sections 4 and 5). rsk_, stp_, chg_, inv_, dpt_, ses_, ivt_, rem_ and mem_ are Proposed here.
// inv_ is taken by Investor, so an invite link is ivt_.
const RAYA_PREFIX = {
  Agent: 'agt', Run: 'run', Draft: 'drf', ReviewItem: 'rvw', Signal: 'sig', Brief: 'brf', Chat: 'cht', Message: 'msg', Connection: 'cxn',
  Keep: 'kep', Column: 'col', Sequence: 'seq', Enrollment: 'enr', Risk: 'rsk', Step: 'stp', Change: 'chg', Investor: 'inv', DesignPartner: 'dpt',
  Session: 'ses', Invite: 'ivt', Reminder: 'rem', MemoryItem: 'mem',
}
const TYPE_BY_PREFIX = Object.fromEntries([...Object.entries(KEY_PREFIX), ...Object.entries(PLACEHOLDER_PREFIX)].map(([t, p]) => [p, t]))
const TYPE_BY_RAYA = Object.fromEntries(Object.entries(RAYA_PREFIX).map(([t, p]) => [p, t]))
const prefixOf = type => KEY_PREFIX[type] || PLACEHOLDER_PREFIX[type] || null

/* A temporary id for a CRM record Raya creates before write-back (a deal, a task, a note, a contact role, a booked meeting):
   'tmp' + the object's prefix + '_' + ULID, e.g. 'tmp006_01J...'. Never 15 or 18 characters, so never taken for a Salesforce id.
   After sync the record takes the Id Salesforce assigns and every reference is remapped (lead decision on open question 2). */
export function tempId(type) {
  const p = prefixOf(type)
  if (!p) throw new Error('tempId: not a CRM object: ' + type)
  return 'tmp' + p + '_' + ulid()
}
// A fixed seed id from data.js. Seed ids never go to Salesforce.
const isSeedId = id => typeof id === 'string' && (/^.{3}RAYA\d{8}/.test(id) || /^[a-z]+_0000000000RAYASEED/.test(id))

// The object type of any id: 'Account', 'Lead', 'Task', 'Draft', ... or null. Temporary ids read the prefix after 'tmp'.
export function typeOf(id) {
  if (typeof id !== 'string' || !id) return null
  if (id.startsWith('tmp')) return TYPE_BY_PREFIX[id.slice(3, 6)] || null
  const raya = /^([a-z]+)_/.exec(id)
  if (raya) return TYPE_BY_RAYA[raya[1]] || null
  return TYPE_BY_PREFIX[id.slice(0, 3)] || null
}

/* ---------- Resolvers ---------- */
const byId = list => new Map(list.map(x => [x.Id, x]))
const ACCOUNT = byId([...ACCOUNTS, ...OTHER_ACCOUNTS])
const PERSON = byId([...CONTACTS, ...OTHER_CONTACTS, ...LEADS])
const USER = byId(USERS)
const EMAIL = new Map([...CONTACTS, ...OTHER_CONTACTS, ...LEADS].filter(p => p.Email).map(p => [p.Email.toLowerCase(), p]))

export const accountById = id => ACCOUNT.get(id) || null
export const accountName = id => ACCOUNT.get(id)?.Name || ''
// A Contact or a Lead.
export const personById = id => PERSON.get(id) || null
export const isContact = p => !!p && typeOf(p.Id) === 'Contact'
const isLead = p => !!p && typeOf(p.Id) === 'Lead'
// The Contact or Lead with this email, lowercased. 1 person per email.
export const personByEmail = email => EMAIL.get(String(email || '').toLowerCase()) || null
export const userName = id => USER.get(id)?.Name || ''
// The signed-in user's id. Compare owners with it, never with a name.
export const currentUserId = state => state?.user?.Id || null
// A deal in state.opps, else a closed past deal (PAST_OPPS).
export const opportunityById = (state, id) => (state?.opps || []).find(o => o?.Id === id) || PAST_OPPS.find(o => o.Id === id) || null
export const agentById = (state, id) => (state?.agents || []).find(a => a?.id === id) || null
export const runById = (state, id) => (state?.runs || []).find(r => r?.id === id) || null
export const sequenceById = (state, id) => (state?.sequences || []).find(q => q?.id === id) || null
export const draftById = (state, id) => (state?.drafts || []).find(d => d?.id === id) || null

/* ---------- People ---------- */
export const displayName = p => p ? p.Name || [p.FirstName, p.LastName].filter(Boolean).join(' ') : ''
export const firstName = p => p ? p.FirstName || displayName(p).split(' ')[0] : ''
// 'Ron Blankfield' for an id, '' when unknown.
export const whoName = id => displayName(PERSON.get(id))
// A Contact's Account name, a Lead's Company.
export const companyOf = p => !p ? '' : isLead(p) ? p.Company || '' : accountName(p.AccountId)
// A Contact's AccountId, a Lead's matched account (raya.accountId), else null.
export const accountIdOf = p => !p ? null : isLead(p) ? p.raya?.accountId || null : p.AccountId || null
// 'Chicago, Illinois', 'San Francisco Bay Area'.
export const placeOf = p => !p ? '' : (isLead(p) ? [p.City, p.State] : [p.MailingCity, p.MailingState]).filter(Boolean).join(', ')
// The company's ICP fit, 0 to 100: a Lead's own raya.fitScore, else its account's. null when unknown.
export const icpFitOf = p => p?.raya?.fitScore ?? accountById(accountIdOf(p))?.raya?.fitScore ?? null
export const industryOf = p => p?.Industry ?? accountById(accountIdOf(p))?.Industry ?? null
export const employeesOf = p => p?.NumberOfEmployees ?? accountById(accountIdOf(p))?.NumberOfEmployees ?? null
// People fit: a Contact's raya.fit; a Lead fits when its ICP fit is ICP.fitMin or above.
export const isGoodFit = p => !p ? false : isContact(p) ? !!p.raya?.fit : (icpFitOf(p) ?? 0) >= ICP.fitMin
const fitLabel = p => isGoodFit(p) ? 'Good Fit' : 'Not a Fit'
export const stanceOf = p => p?.raya?.stance || 'Neutral'
export const emailVerified = p => !!p?.raya?.emailVerified
/* 1 People row for a Contact (the People page and an account's Contacts): { id, whoId, name, title, company, accountId, place, fit,
   email, verified, stance, why }. id is the whoId, so a row id is a record id. Sequence status is added by outbound.js personStatus. */
export const personView = p => !p ? null : {
  id: p.Id, whoId: p.Id, name: displayName(p), title: p.Title || '', company: companyOf(p), accountId: accountIdOf(p), place: placeOf(p),
  fit: fitLabel(p), email: p.Email || '', verified: emailVerified(p), stance: stanceOf(p), why: p.raya?.fitReason || '',
}
/* A company's facts: { accountId, name, industry, employees, fit }. From a person: their Account (a Contact's, or a Lead's matched
   account), else the Leads at the same Company that carry facts (DATA_MODEL: non-accounts join on Lead.Company). From a company
   named only in text (a social author with no record): an Account with that Name, else a Lead with that Company. Unknown: nulls. */
export function companyProfile(x) {
  const p = x && typeof x === 'object' ? x : null, name = p ? companyOf(p) : String(x || '')
  const a = accountById(accountIdOf(p)) || (!p && name ? ACCOUNTS.find(y => y.Name === name) || OTHER_ACCOUNTS.find(y => y.Name === name) : null)
  if (a) return { accountId: a.Id, name: a.Name, industry: a.Industry ?? null, employees: a.NumberOfEmployees ?? null, fit: a.raya?.fitScore ?? null }
  const own = p && (p.raya?.fitScore != null || p.NumberOfEmployees != null) ? p : null
  const l = own || (name ? LEADS.find(y => y.Company === name && (y.raya?.fitScore != null || y.NumberOfEmployees != null)) : null)
  return { accountId: null, name, industry: l?.Industry ?? null, employees: l?.NumberOfEmployees ?? null, fit: l?.raya?.fitScore ?? null }
}

/* ---------- Accounts ---------- */
// '1,200': a whole number as the screen shows it. '' for null.
export const fmtCount = n => n == null || n === '' ? '' : Number(n).toLocaleString('en-US')
// Account signals, seed order.
export const signalsFor = accountId => SIGNALS.filter(s => s.whatId === accountId)
export const signalById = id => SIGNALS.find(s => s.id === id) || LEAD_SIGNALS.find(s => s.id === id) || null
// 'in February' (precision month), '4h ago', '1d ago'. Worked out at render, never saved as text. A seeded signal's age is read at
// page load (data.js SEED_AT), so it reads the same all session. A live signal's age is read now.
export const signalWhen = sig => !sig?.detectedAt ? '' : sig.precision === 'month' ? 'in ' + fmtMonth(sig.detectedAt) : fmtAgo(sig.detectedAt, isSeedId(sig.id) ? SEED_AT : Date.now())

/* ---------- Opportunities ---------- */
export const stageMeta = name => OPPORTUNITY_STAGES.find(s => s.MasterLabel === name || s.ApiName === name) || null
export const isClosedStage = name => !!stageMeta(name)?.IsClosed
const isWonStage = name => !!stageMeta(name)?.IsWon
// IsClosed and IsWon follow StageName. Spread into a record whenever StageName changes.
export const stageFlags = name => ({ IsClosed: isClosedStage(name), IsWon: isWonStage(name) })
export const isOpenOpp = o => !!o && !o.IsClosed
// 'open' | 'won' | 'lost', for code that branched on the old status.
export const oppStatus = o => !o?.IsClosed ? 'open' : o.IsWon ? 'won' : 'lost'
// The stage a deal sits in or last sat in while open (a closed deal reopens there).
export const openStageOf = o => !o ? null : o.IsClosed ? o.raya?.lastOpenStage || null : o.StageName

// An OpportunityContactRole's role: 'Champion' is Raya-only (raya.role), the rest are Salesforce Role values.
export const roleOf = r => r?.raya?.role || r?.Role || null
export function withRole(r, role) {
  const { role: _old, ...rest } = r?.raya || {}
  if (RAYA_ONLY_ROLES.includes(role)) return { ...r, Role: null, raya: { ...rest, role } }
  return { ...r, Role: role, ...(Object.keys(rest).length ? { raya: rest } : { raya: undefined }) }
}
export const newContactRole = (opportunityId, contactId, role, isPrimary = false) =>
  withRole({ Id: tempId('OpportunityContactRole'), OpportunityId: opportunityId, ContactId: contactId, Role: null, IsPrimary: !!isPrimary }, role)

/* Activity on a deal (opp.activity): Task, Event and Note records, the CRM's OpportunityFieldHistory rows (read-only, read from the
   CRM: the seeded OPP_MOVES) and Raya's own logged changes (Change, below). */
export const activityId = x => x?.Id || x?.id || null
const activityType = x => typeOf(activityId(x))
/* A logged change Raya makes on a deal (Raya-owned, prefix chg_, never written back): { id, createdAt, ownerId (who made it),
   whatId (the Opportunity), field (an Opportunity field API name, 'created', or null for roles, risks and notes), oldValue,
   newValue, text, change }. OpportunityFieldHistory is read-only: Salesforce writes its own rows, and Raya reads them after a sync. */
export const newChange = ({ whatId, ownerId, field = null, oldValue = null, newValue = null, text = '', change, at = now() }) =>
  ({ id: newId('chg'), createdAt: at, ownerId, whatId, field, oldValue, newValue, text, ...(change ? { change } : {}) })
// The field a logged change names: OpportunityFieldHistory.Field or Change.field.
export const changedField = x => x?.Field ?? x?.field ?? null
// 'call' | 'email' | 'task' | 'event' | 'note' | 'system', the old kind, for icons and labels.
export function activityKind(x) {
  const t = activityType(x)
  if (t === 'Task') return x.TaskSubtype === 'Call' ? 'call' : x.TaskSubtype === 'Email' ? 'email' : 'task'
  if (t === 'Event') return 'event'
  if (t === 'Note') return 'note'
  return 'system'
}
export function activityText(x) {
  const t = activityType(x)
  if (t === 'Task' || t === 'Event') return x.Subject || ''
  if (t === 'Note') return x.Title || ''
  return x?.raya?.text || x?.text || ''
}
export const isOpenTask = x => activityKind(x) === 'task' && !x.IsClosed
// When it happened, ISO. An open task has no time (it has a due date, ActivityDate).
export function activityTime(x) {
  if (!x || isOpenTask(x)) return null
  return x.CompletedDateTime || x.StartDateTime || x.CreatedDate || x.createdAt || noonOf(x.ActivityDate) || null
}
// Its local 'YYYY-MM-DD', as the timeline shows it.
export const activityDate = x => { const t = activityTime(x); return t ? ymd(t) : null }
// Who did it: a User id.
export const activityBy = x => x?.OwnerId || x?.CreatedById || x?.ownerId || null
// A logged change's typed change ({ type: 'stage' | 'created' | 'amount' | 'won' | 'lost', from, to, amount, reason }), else null.
export const changeOf = x => x?.raya?.change || x?.change || null

/* ---------- Meetings ---------- */
const RELATIONS = EVENT_RELATIONS.reduce((m, r) => m.set(r.EventId, [...(m.get(r.EventId) || []), r.RelationId]), new Map())
// Everyone in a meeting, as person ids: its EventRelation rows, else its WhoId.
export const attendeesOf = e => !e ? [] : RELATIONS.get(e.Id) || [e.WhoId].filter(Boolean)
// A seeded meeting's action items (was follow.items), in seed order: Tasks with raya.eventId.
export const meetingTasks = eventId => MEETING_TASKS.filter(t => t.raya?.eventId === eventId)
// Who an action item is on: the person it names (raya.assigneeWhoId, e.g. the customer), else its owner, a User. A name.
export const taskAssignee = t => t?.raya?.assigneeWhoId ? whoName(t.raya.assigneeWhoId) : userName(t?.OwnerId)

/* ---------- Review items ---------- */
/* Where a review item came from, for its card: { kind: 'email' | 'meeting', who, at, title, quote, note }. who: the email's sender
   (by FromAddress) or, for a meeting, the person the item is about. at: evidenceAt (when the email came or the meeting happened).
   title: the meeting's Subject. */
export function reviewSource(u) {
  const mail = EMAIL_MESSAGES.find(m => m.Id === u?.evidenceId), kind = typeOf(u?.evidenceId) === 'EmailMessage' ? 'email' : 'meeting'
  const ev = kind === 'meeting' ? MEETINGS.find(e => e.Id === u?.evidenceId) || AGENT_BOOKINGS.find(e => e.Id === u?.evidenceId) : null
  // A recorded call (recordings.js) names its speaker and its title with the recorder and timestamp.
  return { kind, who: mail ? displayName(personByEmail(mail.FromAddress)) : u?.speaker || whoName(u?.whoId), at: u?.evidenceAt || mail?.MessageDate || ev?.StartDateTime || null,
    title: u?.evidenceTitle || ev?.Subject || '', quote: u?.quote || '', note: u?.note || '' }
}
// The value a review item shows: the applied one once approved.
export const reviewValue = u => u?.appliedValue ?? u?.value

/* ---------- Drafts ---------- */
/* Who a draft goes to, for display. whoIds: every recipient (a meeting follow-up has several). name: the first one. names: all.
   company: the person's company, else the draft's account. email: draft.toAddress, else the person's email. */
export function recipientOf(d) {
  const whoIds = d?.whoIds?.length ? d.whoIds : [d?.whoId].filter(Boolean)
  const people = whoIds.map(personById).filter(Boolean), p = people[0] || null
  const name = p ? displayName(p) : d?.toName || ''
  return {
    whoIds, whoId: whoIds[0] || null, person: p, name, first: p ? firstName(p) : name.split(' ')[0],
    names: people.length ? people.map(displayName).join(', ') : name,
    title: p?.Title || '', company: companyOf(p) || accountName(d?.whatId), email: d?.toAddress || p?.Email || '',
    accountId: d?.whatId && typeOf(d.whatId) === 'Account' ? d.whatId : accountIdOf(p),
  }
}
// The lowercased address a draft goes to, for 'who does a batch hold' checks. '' when none.
export const draftEmail = d => recipientOf(d).email.toLowerCase()

/* ---------- Customers ---------- */
/* 1 view per customer Account (data.js CUSTOMERS): usage, open escalations, renewal, onboarding, champion.
   renewIn: days until the Contract's EndDate. wonDays: days since its StartDate. */
export function customerOf(accountId) {
  const a = accountById(accountId)
  if (!a) return null
  const c = CONTRACTS.find(x => x.AccountId === accountId) || null, u = a.raya?.usage || {}
  const champ = ACCOUNT_CONTACT_RELATIONS.find(r => r.AccountId === accountId && r.raya?.role === 'Champion') || null
  return {
    account: a, accountId, name: a.Name, seats: u.seats ?? null, active: [u.activeLastMonth ?? null, u.activeThisMonth ?? null],
    escalations: CASES.filter(x => x.AccountId === accountId && !x.IsClosed && x.IsEscalated).length,
    renewalDate: c?.EndDate || null, renewIn: daysUntil(c?.EndDate), wonDate: c?.StartDate || null, wonDays: c?.StartDate ? dayDiff(noonOf(c.StartDate)) : null,
    milestonesDone: a.raya?.onboarding?.milestonesDone ?? 0, teamsNotOnRaya: a.raya?.teamsNotOnRaya || [],
    champion: champ && { whoId: champ.ContactId, name: whoName(champ.ContactId), changedRole: !!champ.raya?.changedRole, left: !champ.IsActive },
  }
}

/* ---------- The outbound run's leads ---------- */
export const RUN_LEAD_IDS = RUN_LEADS.map(r => r.whoId)
/* 1 run lead as the run shows it: the person record, its company facts (a Contact's or matched Lead's from the Account), the run's
   3-word reason, the hiring signal and the seed reply. null for a person the run does not find. */
export function runLead(whoId) {
  const row = RUN_LEADS.find(r => r.whoId === whoId)
  const p = row && personById(whoId)
  if (!p) return null
  const sig = signalById(row.signalId), reply = SEED_REPLIES.find(r => r.whoId === whoId) || null
  return {
    whoId, person: p, name: displayName(p), first: firstName(p), title: p.Title || '', email: p.Email || '',
    company: companyOf(p), accountId: accountIdOf(p), place: placeOf(p), industry: industryOf(p), employees: employeesOf(p), fit: icpFitOf(p),
    reason: row.reason, signal: sig?.text || '', signalId: row.signalId, daysBeforeRun: sig?.daysBeforeRun ?? 0,
    reply: reply && { workdays: reply.workdays, at: reply.at, text: reply.text },
  }
}

/* ---------- Sequences ---------- */
// Steps made at runtime get ids. Seeded steps already have them.
export const withStepIds = steps => (steps || []).map(s => s?.id ? s : { ...s, id: newId('stp') })
// The sequence an outbound or inbound agent runs.
export const sequenceOf = (state, agent) => agent?.sequenceId ? sequenceById(state, agent.sequenceId) : null
// A seeded enrollment as People shows it: 'Replied', 'Meeting booked', 'Step 2 of 3'.
export function enrollmentLabel(state, e) {
  if (!e) return 'Not enrolled'
  if (e.status === 'replied') return 'Replied'
  if (e.status === 'booked') return 'Meeting booked'
  if (e.status === 'interested') return 'Interested'
  if (e.status === 'finished') return 'Finished'
  if (e.status === 'removed') return e.reply?.kind === 'unsubscribe' ? 'Unsubscribed' : 'Not enrolled'
  if (e.status === 'paused' && e.resumeAt) return 'Paused, out of office'
  const steps = sequenceById(state, e.sequenceId)?.steps || [], i = steps.findIndex(s => s.id === e.currentStepId)
  if (e.status === 'paused') return 'Paused'
  return steps.length ? `Step ${i < 0 ? 1 : i + 1} of ${steps.length}${e.due ? ', waiting for you' : ''}` : 'Enrolled'
}

/* ---------- Agents and runs ---------- */
export const RUN_LOG_CAP = 50
// Outbound runs and enroll batches (state.runs without the agent job runs).
export const outboundRuns = state => (state?.runs || []).filter(r => r && r.kind !== 'job')
/* An agent's run log, newest first, at most RUN_LOG_CAP: its job runs and the outbound runs it booked from.
   Entries keep the old runLog shape: { id, at, output, sample, seeded }. */
export const agentRunLog = (state, agentId) => (state?.runs || [])
  .filter(r => r && r.agentId === agentId && r.output && (r.kind === 'job' || r.bookedAt))
  .map(r => ({ id: r.id, at: r.kind === 'job' ? r.startedAt : r.bookedAt, output: r.output, sample: r.sample, seeded: r.seeded, revertedAt: r.revertedAt }))
  .sort((x, y) => (Date.parse(y.at) || 0) - (Date.parse(x.at) || 0)).slice(0, RUN_LOG_CAP)

/* ---------- Browser storage ---------- */
// The state blob and column picks. Old keys are read once, copied to the new key, then removed (readKey).
export const STORAGE_KEY = 'raya_state_v1'
export const colsKey = tableId => 'raya_cols_' + tableId
// Keys an older build wrote. Read only to migrate.
export const LEGACY_KEYS = { state: 'rox_clone_state_v2', statePrefix: 'rox_clone_state_', cols: 'rox_cols_' }
// The value under newKey. Missing: the value under oldKey, copied to newKey; oldKey is removed only after the copy reads back. null: neither.
export function readKey(newKey, oldKey) {
  try {
    const v = localStorage.getItem(newKey)
    if (v != null || !oldKey) return v
    const old = localStorage.getItem(oldKey)
    if (old == null) return null
    localStorage.setItem(newKey, old)
    if (localStorage.getItem(newKey) === old) localStorage.removeItem(oldKey)
    return old
  } catch { return null }
}

/* ---------- Old ids in old analytics ---------- */
// A remap table's own string value for key, else null. Inherited keys ('constructor', 'toString') never resolve.
export const pickId = (table, key) => { const v = table && key != null && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null; return typeof v === 'string' ? v : null }
// Analytics events logged before the migration keep their old ids (DATA_MODEL section 7, Routes and idRemap). Compare through liveId:
// ns is the kind of id ('message', 'chat', 'run', 'agent', 'draft', 'account', 'opp', 'event', 'sequence'). An id that is not old comes back as is.
// Example: firstWin(seg).msgId === m.id becomes liveId(state, 'message', firstWin(seg).msgId) === m.id.
export const liveId = (state, ns, id) => (id && (pickId(SEED_IDS[ns], id) || pickId(state?.idRemap?.[ns], id))) || id

/* ---------- Old routes ---------- */
// Which part of a route names which kind of id. Query keys: ?o= (an opportunity), ?run= (a run).
const ROUTE_NS = { accounts: 'account', opportunities: 'opp', sequences: 'sequence', chat: 'chat' }
const lookup = (ns, old, state) => pickId(SEED_IDS[ns], old) || pickId(state?.idRemap?.[ns], old)
/* An old hash route with old ids, rewritten through the remap table (data.js SEED_IDS, then state.idRemap from migrate).
   path: the hash without '#', e.g. '/opportunities?o=o1' or '/agents/a/a-ny/settings'. Returns the new path, or null when nothing
   changed. App.jsx calls it on every route change and navigates when it returns a path. */
export function remapRoute(path, state) {
  const [p, qs] = String(path || '').split('?')
  const parts = p.split('/').filter(Boolean)
  let changed = false
  const swap = (i, ns) => { const to = parts[i] && lookup(ns, parts[i], state); if (to && to !== parts[i]) { parts[i] = to; changed = true } }
  if (parts[0] === 'agents' && parts[1] === 'a') swap(2, 'agent')
  else if (ROUTE_NS[parts[0]]) swap(1, ROUTE_NS[parts[0]])
  let query = qs
  if (qs) {
    const q = new URLSearchParams(qs)
    let qChanged = false
    for (const [key, ns] of [['o', 'opp'], ['run', 'run']]) {
      const to = q.get(key) && lookup(ns, q.get(key), state)
      if (to && to !== q.get(key)) { q.set(key, to); qChanged = true }
    }
    if (qChanged) { query = q.toString(); changed = true }
  }
  return changed ? '/' + parts.join('/') + (query ? '?' + query : '') : null
}
