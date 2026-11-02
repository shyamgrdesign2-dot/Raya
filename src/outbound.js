// Outbound run model (Proposed), after the outbound SDR demo teardown: 1 prompt finds, qualifies and books.
// Every number on screen is a length of the run's snapshot, its drafts or its bookings, so the numbers chain.
// Imports data.js, model.js, time.js, connect.js, jobs.js and calendar.js. None of those import it, so the store and pages can.
// People are whoIds (Contact or Lead Ids, model.js personById). A run's leads are found by id with model.js runLead, never by name.
import { ACCOUNTS, CONTACTS, CURRENT_USER_ID, ICP, MATCHES, OUTBOUND_RUN, PITCH, PROSPECTS, SEED_CONN, USERS, seedOpps } from './data'
import {
  RUN_LEAD_IDS, accountById, accountName, agentById, companyOf, draftEmail, enrollmentLabel, newId, openStageOf, outboundRuns, personById, personView, runById,
  runLead, sequenceById, sequenceOf, signalsFor, tempId,
} from './model'
import { addWorkdays, atTime, fmtWeekdayClock, now } from './time'
import { appFor, has, holdsNeed } from './connect'
import { canApprove, gate, roleOf } from './admin'
import { batchDrafts } from './jobs'
import { busy, meetingRows } from './calendar'
// Signal-grounded drafts and the voice profile (Proposed, 18 Oct 2026, after Unify's drafts; see signals.js).
import { groundedEmail } from './signals'

const DAY = 864e5, MIN = 60e3

// '5 emails', '1 email'. plural for words that do not take an s.
export const n = (count, word, plural = word + 's') => `${count} ${count === 1 ? word : plural}`
// 'Dana, Marcus and Elena'
export const namesList = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1)

// Runs whose leads are not emailed again: waiting for approval, sent or booked.
const HOLD = ['awaiting', 'sent', 'booked']
const lower = e => String(e || '').toLowerCase()

/* 1 run, decided when it starts. Deals = the CRM's imported deals while the CRM is connected or expired (connect.js holdsNeed,
   the same rule as visibleAccounts), else the sample deals. Returns { prompt, matched, crm, sample, leads, skipped, postedAt }.
   leads: { found, fresh, qualified, low } as whoIds. fresh = the leads not skipped, by fit; qualified = fit >= ICP.fitMin; low = the rest.
   skipped: an open deal on the lead's account ({ whoId, why: 'deal', company, stage }), else the lead was in an earlier run that is
   awaiting, sent or booked ({ whoId, why: 'earlier', company, runId }), else the lead is already a contact: enrolled in 1 of the user's
   sequences (state.enrollments), has an upcoming meeting on a connected calendar, or has a step-1 email in an enroll batch or an
   agent's batch, matched by email (heldBy) ({ whoId, why: 'contact', company, sequenceName?, meetingTitle? }).
   postedAt: when each role was posted, counted back from startedAt, so 'Posted 3 days ago' stays true to the run. */
export function planRun(state, prompt = OUTBOUND_RUN.prompt, startedAt = now()) {
  const crm = holdsNeed(state, 'crm') ? appFor(state, 'crm') : null
  const deals = crm ? state.opps || [] : seedOpps()
  const openOn = acc => deals.find(o => o && o.AccountId === acc && !o.IsClosed)
  const runs = outboundRuns(state).filter(r => HOLD.includes(r.status))
  // A relationship the user already has: an enrollment in 1 of the user's sequences, or an upcoming meeting with that person on the
  // connected calendar. A teammate with taste does not cold-email them.
  const meets = has(state, 'calendar') ? meetingRows(state).filter(m => m.state !== 'done') : []
  const contactOf = whoId => {
    const e = (Array.isArray(state.enrollments) ? state.enrollments : []).find(x => x?.whoId === whoId && x.status !== 'removed' && sequenceById(state, x.sequenceId))
    if (e) return { sequenceName: sequenceById(state, e.sequenceId).name }
    const m = meets.find(x => (x.whoIds || []).includes(whoId))
    return m ? { meetingTitle: m.title } : null
  }
  // A person any batch holds, by email (an enroll batch or an agent's step-1 emails as well as runs): 1 person, both directions.
  const held = heldBy(state)
  const leads = RUN_LEAD_IDS.map(runLead).filter(Boolean), skipped = [], rest = []
  for (const l of leads) {
    const deal = l.accountId && openOn(l.accountId), h = held.get(lower(l.email))
    const earlier = !deal && (runs.find(r => (r.leads?.fresh || []).includes(l.whoId)) || (h?.runId ? { id: h.runId } : null))
    const contact = !deal && !earlier && (contactOf(l.whoId) || (h?.sequenceName ? { sequenceName: h.sequenceName } : null))
    if (deal) skipped.push({ whoId: l.whoId, why: 'deal', company: l.company, stage: openStageOf(deal) })
    else if (earlier) skipped.push({ whoId: l.whoId, why: 'earlier', company: l.company, runId: earlier.id })
    else if (contact) skipped.push({ whoId: l.whoId, why: 'contact', company: l.company, ...contact })
    else rest.push(l)
  }
  const fresh = rest.sort((x, y) => y.fit - x.fit).map(l => l.whoId)
  const fitOf = id => runLead(id)?.fit ?? 0
  const qualified = fresh.filter(id => fitOf(id) >= ICP.fitMin), low = fresh.filter(id => fitOf(id) < ICP.fitMin)
  const postedAt = Object.fromEntries(leads.map(l => [l.whoId, new Date(Date.parse(startedAt) - l.daysBeforeRun * DAY).toISOString()]))
  return { prompt, matched: OUTBOUND_RUN.match.test(prompt), crm, sample: !crm, leads: { found: leads.map(l => l.whoId), fresh, qualified, low }, skipped, postedAt }
}

// A run's bookings: run.eventIds read from state.bookings (Event records), in run order.
export const runBookings = (run, state) => !run ? [] : (Array.isArray(run.eventIds) ? run.eventIds : []).map(id => (state?.bookings || []).find(b => b?.Id === id)).filter(Boolean)

/* Every count of 1 run. batch = drafts pending or sent (Skip and Remove take a draft out). emailed = sent.
   written = emailed when run.dest is a CRM, saved = emailed when run.dest is 'Raya'. replied = run.replies (set when the replies land,
   store.jsx outboundBook), else 0: a sent batch has no replies yet. booked = the run's bookings (run.eventIds).
   #/demo passes a demo state that holds its drafts and bookings, so it reads the same way. */
export function runNumbers(run, state) {
  const L = run?.leads || {}, len = k => (L[k] || []).length, sk = Array.isArray(run?.skipped) ? run.skipped : []
  const drafts = batchDrafts(state || {}, run), sent = drafts.filter(d => d.status === 'sent')
  const replies = Array.isArray(run?.replies) ? run.replies : []
  const crmDest = !!run?.dest && run.dest !== 'Raya'
  return {
    found: len('found'), skipped: sk.length,
    skippedDeal: sk.filter(x => x.why === 'deal').length, skippedContact: sk.filter(x => x.why === 'contact').length,
    skippedEarlier: sk.filter(x => x.why === 'earlier').length,
    fresh: len('fresh'), qualified: len('qualified'), low: len('low'),
    batch: drafts.filter(d => d.status === 'pending' || d.status === 'sent').length, emailed: sent.length,
    written: crmDest ? sent.length : 0, saved: run?.dest === 'Raya' ? sent.length : 0,
    replied: replies.length, booked: runBookings(run, state).length,
  }
}

/* 1 draft per qualified lead, in the user's batch for this run: a Draft with origin 'run' and runId. The role is the signal without
   'Hiring a '. null for a person the run does not find. The store adds createdAt.
   Body (Proposed, 18 Oct 2026): signals.js groundedEmail opens with the strongest real signals (the posted role first) and stores
   which sentences are personalised on draft.grounding. */
export function leadDraft(whoId, state, runId) {
  const l = runLead(whoId)
  if (!l) return null
  const role = l.signal.replace(/^Hiring an? /, '')
  return {
    id: newId('drf'), ownerId: state.user?.Id || CURRENT_USER_ID, origin: 'run', runId, status: 'pending', step: 1,
    whoId, whatId: l.accountId || null, toAddress: l.email || '',
    subject: `Your open ${role} role`,
    ...groundedEmail(state, { whoId, accountId: l.accountId, lead: l, first: l.first }),
  }
}

/* 1 slot per lead with a reply, in the order given. Starts at reply.workdays after anchor, at reply.at.
   While it overlaps busy time (calendar.js: meetings, bookings, internal events) or a slot already given in this batch, it moves 30 min.
   A start past 16:30 moves to the next workday at 09:00. Stops after 32 moves. The reply text names the slot, so chat and calendar agree.
   Returns [{ whoId, at, text }]. */
const LATEST = 16 * 60 + 30
function bookSlots(anchorIso, whoIds, state) {
  const len = OUTBOUND_RUN.meetingMin * MIN, given = [], out = []
  for (const id of whoIds) {
    const l = runLead(id)
    if (!l?.reply) continue
    let at = atTime(addWorkdays(anchorIso, l.reply.workdays), l.reply.at)
    for (let step = 0; step < 32; step++) {
      const d = new Date(at)
      if (d.getHours() * 60 + d.getMinutes() > LATEST) { at = atTime(addWorkdays(at, 1), '09:00'); continue }
      const t = d.getTime()
      if (![...busy(state || {}, [at]), ...given].some(b => t < b.end && t + len > b.start)) break
      at = new Date(t + 30 * MIN).toISOString()
    }
    given.push({ start: Date.parse(at), end: Date.parse(at) + len })
    out.push({ whoId: id, at, text: l.reply.text.replace('{when}', fmtWeekdayClock(at)) })
  }
  return out
}

// 1 meeting a run booked, as an Event record (a temporary id until write-back). raya holds the run, its agent and the reply.
const bookingEvent = (l, at, ownerId, raya, createdAt) => clean({
  Id: tempId('Event'), Subject: `${l.company} intro`, StartDateTime: at, EndDateTime: new Date(Date.parse(at) + OUTBOUND_RUN.meetingMin * MIN).toISOString(),
  DurationInMinutes: OUTBOUND_RUN.meetingMin, IsAllDayEvent: false, ShowAs: 'Busy', WhoId: l.whoId, WhatId: l.accountId || null, OwnerId: ownerId,
  CreatedDate: createdAt, raya: clean(raya),
})
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))

/* The replies and bookings of 1 sent run (store.jsx outboundBook). Leads: qualified, in fit order, whose batch draft was sent
   and that have a seed reply. anchor: the later of approvedAt and at, so a run resumed days later never books into the past.
   replies: bookSlots output ({ whoId, at, text }). bookings: 1 Event per reply, the shape calendar.js meetingRows reads. */
export function runReplies(run, state, at = now()) {
  const anchor = Date.parse(run?.approvedAt) > Date.parse(at) ? run.approvedAt : at
  const sent = new Set(batchDrafts(state || {}, run).filter(d => d.status === 'sent').map(d => d.whoId))
  const leads = (run?.leads?.qualified || []).filter(id => sent.has(id) && runLead(id)?.reply)
  const replies = bookSlots(anchor, leads, state)
  const bookings = replies.map(x => bookingEvent(runLead(x.whoId), x.at, state?.user?.Id || CURRENT_USER_ID, { runId: run.id, agentId: run.agentId, reply: x.text, bookedAt: at }, at))
  return { replies, bookings }
}

// Where approved leads go: the CRM when it is connected with write-back on, else they stay in Raya.
export function leadsDest(state) {
  // Salesforce also needs the admin's Access (Lead writable), writes not paused, and a rule this user's role can approve (admin.js).
  const g = appFor(state, 'crm') === 'Salesforce' ? gate(state, 'Lead', 'LastName') : null
  const crm = appFor(state, 'crm'), write = has(state, 'crm') && !!state.conn?.[crm]?.writeBack && (!g || (g.ok && canApprove(roleOf(state), g.approver))), app = write ? crm : 'Raya'
  return {
    write, app,
    chip: k => write ? `${n(k, 'lead')} added to ${crm}` : `${n(k, 'lead')} saved in Raya`,
    line: k => k === 1 ? (write ? `adds this lead to ${crm}` : 'saves this lead in Raya') : (write ? `adds these ${k} leads to ${crm}` : `saves these ${k} leads in Raya`),
  }
}

// The 3 closing chips: [count, label]. Singular labels for 1.
export const outcomeChips = (run, nums) => [
  [nums.booked, nums.booked === 1 ? 'meeting booked' : 'meetings booked'],
  [nums.emailed, nums.emailed === 1 ? 'email sent' : 'emails sent'],
  [nums.emailed, (nums.emailed === 1 ? 'lead ' : 'leads ') + (run.dest === 'Raya' ? 'saved in Raya' : `added to ${run.dest}`)],
]

// The fresh leads of every sent or booked run, 1 entry per whoId, the latest run wins: [{ ...runLead(whoId), runId }].
function runLeads(state) {
  const runs = outboundRuns(state).filter(r => r.status === 'sent' || r.status === 'booked')
    .map((r, i) => ({ r, i })).sort((x, y) => (Date.parse(x.r.startedAt) || 0) - (Date.parse(y.r.startedAt) || 0) || x.i - y.i)
  const by = new Map()
  for (const { r } of runs) for (const id of r.leads?.fresh || []) { const l = runLead(id); if (l) { by.delete(id); by.set(id, { ...l, runId: r.id }) } }
  return [...by.values()]
}

/* 1 People row per runLeads entry (Records.jsx People), read from that lead's own run, so every row matches the chat run:
   model.js personView of the person, plus { fromRun: true, runId, status, inCrm, chatId, verified: true, why: 'fit · reason' }.
   The row id is the whoId. emailed = its batch draft was sent, replied = it is in run.replies, booked = it has 1 of the run's bookings.
   A lead that doesn't fit had no draft, so it reads 'Not enrolled'. inCrm: the CRM it was written to (run.dest), only once emailed.
   chatId: the run's chat while it exists, else null. A row opens the run (fromRun), not an account. */
export function leadPeople(state) {
  const chats = Array.isArray(state?.chats) ? state.chats : []
  return runLeads(state).flatMap(l => {
    const run = runById(state, l.runId)
    if (!run) return []
    const emailed = batchDrafts(state, run).some(d => d.whoId === l.whoId && d.status === 'sent')
    const replied = (Array.isArray(run.replies) ? run.replies : []).some(x => x?.whoId === l.whoId)
    const booked = runBookings(run, state).some(b => b.WhoId === l.whoId)
    return [{
      ...personView(l.person), fromRun: true, runId: run.id, verified: true, why: `${l.fit} · ${l.reason}`,
      status: booked ? 'Meeting booked' : replied ? 'Replied' : emailed ? 'Emailed' : 'Not enrolled',
      inCrm: emailed && run.dest && run.dest !== 'Raya' ? run.dest : null, chatId: chats.some(c => c?.id === run.chatId) ? run.chatId : null,
    }]
  })
}

/* Enroll in sequence from People (Proposed). 1 pick = 1 batch, kept in state.runs as a run of kind 'enroll', so Review,
   Approve, Remove from batch, Skip and Restore are the outbound run's own (store.jsx outboundApprove, outboundRemove, outboundSkip,
   outboundRestore). Enroll run: { id, kind: 'enroll', sequenceId, sequenceName, stepCount, startedAt, readyAt, status: 'awaiting' | 'sent' | 'skipped',
   draftIds, leftOut: { enrolled, unverified }, then from approval: approvedAt, via, from, edited, agentId }.
   Nothing books, so it never reaches 'booked'. People are matched by email: 1 Contact or Lead per email, both ways.
   planEnroll leaves out a person any batch holds, and planRun and outboundReady leave out a lead any batch holds (heldBy). */
export const isEnroll = r => r?.kind === 'enroll'
// A step-1 email an agent wrote outside a run: an outbound agent's batch (the seeded NY drafts, a wizard agent's first emails)
// or a wizard inbound agent's first emails. A run's drafts carry d.runId and are read with their run.
const isAgentFirst = d => !!d && !d.runId && d.origin === 'agent' && (d.step || 1) === 1

/* Who a batch holds, by email: Map email -> { runId } for an outbound run's draft, { sequenceName } for an enroll batch's or an agent's.
   Held: drafts not skipped in runs of any kind that wait, sent or booked, and agent step-1 emails pending or sent.
   except: a run id or a draft id to leave out. The first holder wins. */
function heldBy(state, except) {
  const out = new Map()
  for (const r of outboundRuns(state)) {
    if (r.id === except || !HOLD.includes(r.status)) continue
    for (const d of batchDrafts(state, r)) {
      const e = d.id !== except && d.status !== 'skipped' && draftEmail(d)
      if (e && !out.has(e)) out.set(e, isEnroll(r) ? { sequenceName: sequenceById(state, r.sequenceId)?.name || r.sequenceName || 'a sequence' } : { runId: r.id })
    }
  }
  for (const d of Array.isArray(state?.drafts) ? state.drafts : []) {
    if (!isAgentFirst(d) || d.id === except || (d.status !== 'pending' && d.status !== 'sent')) continue
    const e = draftEmail(d), g = agentById(state, d.agentId)
    if (e && !out.has(e)) out.set(e, { sequenceName: (g && (sequenceOf(state, g)?.name || g.name)) || 'a sequence' })
  }
  return out
}
export const heldEmails = (state, except) => new Set(heldBy(state, except).keys())
/* A skipped batch draft stays out while another batch holds that person (store.jsx draftRestore, outboundRestore, Review Restore):
   a run's or an enroll batch's draft, or an agent's step-1 email. Job drafts are not batches and restore as before. */
export function restoreHeld(state, d) {
  const e = draftEmail(d)
  if (!e || !(d.runId || isAgentFirst(d))) return false
  const r = d.runId && runById(state, d.runId)
  return heldEmails(state, r ? r.id : d.id).has(e)
}

// The step count shown on People: the sequence's own, else the count the batch was planned with.
const stepsOf = (state, r) => sequenceById(state, r.sequenceId)?.steps?.length || r.stepCount || 1
// The agent that runs a sequence, if any: an outbound or inbound agent whose sequence it is.
const seqAgent = (state, sequenceId) => (state?.agents || []).find(g => g && g.kind !== 'custom' && g.sequenceId === sequenceId) || null
const agentSteps = (state, id) => { const g = agentById(state, id); return g ? sequenceOf(state, g)?.steps?.length || 0 : 0 }
const newest = (x, y) => (Date.parse(y?.createdAt) || 0) - (Date.parse(x?.createdAt) || 0)
/* 'Waiting for approval' while the person's step 1 waits in an enroll batch or an agent's batch, 'Step 1 of {n}' once it was sent,
   else null. Enroll batches first, newest first, then agent emails, newest first. */
function enrollStatus(state, email) {
  const e = lower(email)
  if (!e) return null
  const runs = outboundRuns(state).filter(r => isEnroll(r) && (r.status === 'awaiting' || r.status === 'sent'))
  for (const r of [...runs].reverse()) {
    const d = batchDrafts(state, r).find(x => draftEmail(x) === e)
    if (r.status === 'awaiting' && d?.status === 'pending') return 'Waiting for approval'
    if (r.status === 'sent' && d?.status === 'sent') return `Step 1 of ${stepsOf(state, r)}`
  }
  const a = (Array.isArray(state?.drafts) ? state.drafts : []).filter(d => isAgentFirst(d) && (d.status === 'pending' || d.status === 'sent') && draftEmail(d) === e).sort(newest)[0]
  if (!a) return null
  if (a.status === 'pending') return 'Waiting for approval'
  const k = agentSteps(state, a.agentId)
  return k ? `Step 1 of ${k}` : 'Emailed'
}
/* 1 Sequence status per People row ({ whoId, email, fromRun?, status? }). A run lead row keeps its own run's status (leadPeople).
   Other rows read their enrollment (state.enrollments, model.js enrollmentLabel: only the repeat user has seeded ones).
   A row that reads 'Not enrolled' takes its enroll or agent batch's status, if any. */
export function personStatus(state, p) {
  const base = p.fromRun ? p.status : enrollmentLabel(state, (Array.isArray(state?.enrollments) ? state.enrollments : []).find(e => e?.whoId === p.whoId))
  return base !== 'Not enrolled' ? base : enrollStatus(state, p.email) || base
}
// The People rows for these whoIds: a Contact on the People page (model.js personView), else a run lead row. Never a row a page passed in.
export const peopleByIds = (state, ids = []) => ids.map(id => { const c = CONTACTS.find(x => x.Id === id); return c ? personView(c) : leadPeople(state).find(l => l.id === id) || (state?.importedContacts || []).find(x => x.id === id) }).filter(Boolean)
// A meeting an agent or a run booked with this person (calendar.js meetingRows: bookings and agent meetings).
const bookedWith = (state, p) => meetingRows(state).some(m => (m.runId || m.agentId) && (m.whoIds || []).includes(p.whoId))

// Why a sequence takes nobody now, or null: paused, no steps, or a first step that is not an email.
function enrollBlock(q) {
  if (!q) return 'That journey is gone.'
  if (!q.active) return `${q.name} is paused. Resume it in Journeys to add people.`
  if (!q.steps?.length) return `${q.name} has no steps yet.`
  if (q.steps[0].channel !== 'Email') return `${q.name} starts with a ${q.steps[0].channel === 'Call' ? 'call' : 'LinkedIn'} step, so I have no email to write.`
  return null
}
/* enrollBlock, or the agent that runs the sequence is paused (paused agents send nothing new). 1 rule for People's menu,
   Approve and Restore (store.jsx enrollStart, outboundApprove, outboundRestore), so a batch written before a pause never sends. */
export function enrollBlockIn(state, sequenceId) {
  const q = sequenceById(state, sequenceId), block = enrollBlock(q)
  if (block) return block
  const g = seqAgent(state, sequenceId)
  if (!g || g.status !== 'paused') return null
  return g.name === q.name ? `${g.name} is paused in Agents. Resume it to enroll people.` : `${q.name} runs on ${g.name}, which is paused. Resume it in Teammates to enroll people.`
}
/* Who goes in (People rows). Left out as already in a sequence: a Sequence status other than 'Not enrolled', a draft in any batch
   that waits, sent or booked (a run's, an enroll batch's or an agent's step-1 email, heldBy), or a meeting an agent or a run booked.
   Then left out: no verified email. add: the rest, 1 per email. */
// opts.unverified (Proposed, 18 Oct 2026, after Rox's pre-enroll review, LkZVpDM0QhQ @ 0:26.8): the user opted in people whose email
// is on file but not verified. Nobody without an email is ever added. groups: the people behind each count, for the review step.
export function planEnroll(state, people, opts = {}) {
  const held = heldEmails(state), add = [], seen = new Set(), leftOut = { enrolled: 0, unverified: 0, noEmail: 0 }, groups = { enrolled: [], unverified: [], noEmail: [], optedIn: [] }
  for (const p of people) {
    const e = lower(p.email)
    if (e && seen.has(e)) continue
    if (personStatus(state, p) !== 'Not enrolled' || (e && held.has(e)) || bookedWith(state, p)) { leftOut.enrolled++; groups.enrolled.push(p) }
    else if (!e) { leftOut.noEmail++; groups.noEmail.push(p) }
    else if (!p.verified && !opts.unverified) { leftOut.unverified++; groups.unverified.push(p) }
    else { add.push(p); seen.add(e); if (!p.verified) groups.optedIn.push(p) }
  }
  return { add, n: add.length, leftOut, groups, left: leftOut.enrolled + leftOut.unverified + leftOut.noEmail }
}
// '1 is already in a sequence and 2 have no verified email, so I left them out.' Empty when nobody was left out.
export function enrollLeftOut({ enrolled: e = 0, unverified: u = 0, noEmail: m = 0 } = {}) {
  const parts = [e && `${e} ${e === 1 ? 'is' : 'are'} already in a journey`, u && `${u} ${u === 1 ? 'has' : 'have'} no verified email`, m && `${m} ${m === 1 ? 'has' : 'have'} no email on file`].filter(Boolean)
  return parts.length ? `${namesList(parts)}, so I left them out.` : ''
}
/* What Raya says after a pick: who it left out and why, the batch it wrote, and who the step-1 subject may not fit (subjectFlag).
   Nobody left: 'Nobody new to enroll.' q: the sequence. */
export function enrollLine(plan, q) {
  const out = enrollLeftOut(plan.leftOut)
  if (!plan.n) return `Nobody new to enroll.${out ? ' ' + out : ''}`
  const name = q?.name || 'this journey'
  const wrote = plan.n === 1 ? `I wrote 1 email for ${name}. It waits in Review.` : `I wrote ${plan.n} emails for ${name}, 1 for each person. They wait in Review.`
  const swapped = plan.add.filter(p => subjectFlag(p, q)).map(p => p.name)
  const check = swapped.length ? ` For ${namesList(swapped)}, I used a plain subject because the journey's step 1 claims something the sample data does not show.` : ''
  return `${out ? out + ' ' : ''}${wrote}${check} Nothing sends until you approve.`
}

/* The step-1 subject is the sequence's own unless it claims something about the person that seed facts do not back:
   a company that is not theirs, or news their account or row does not have. Then enrollDraft swaps in the plain subject
   'Quick idea for {company}', which is always true, and says why. Returns the reason, or null.
   COMPANIES: every company name in the seed searches, to catch a subject that names someone else's company (text, not a join). */
const COMPANIES = [...new Set([...ACCOUNTS.map(a => a.Name), ...RUN_LEAD_IDS.map(id => runLead(id)?.company), ...[...PROSPECTS, ...MATCHES].map(x => companyOf(personById(x.whoId)))].filter(Boolean))]
const ROLE_NEWS = /\b(hired|promoted|new role|changed roles?|new \w+ leader)\b/i
const SERIES = /\bseries [a-z]\b/i
const CLAIMS = [
  { re: /\bnew role\b|\bpromot/i, ok: x => ROLE_NEWS.test(x.p.why || '') || x.p.stance === 'Changed role' || (x.sig?.type === 'Leadership change' && !!x.sig.whoId && x.sig.whoId === x.p.whoId),
    why: x => `Nothing in the sample data says ${x.first} is new in the role.` },
  { re: /\bseries [a-z]\b|\braise\b|\bfunding\b/i, ok: x => x.sig?.type === 'Funding' && (!SERIES.test(x.subject) || x.sig.text.toLowerCase().includes(SERIES.exec(x.subject)[0].toLowerCase())),
    why: x => `I found no funding news for ${x.co} that matches it.` },
  { re: /\bgrowing\b.*\bteam\b|\bheadcount\b/i, ok: x => x.sig?.type === 'Headcount', why: x => `I found no team growth at ${x.co} in the sample data.` },
  { re: /\bearnings\b/i, ok: x => x.sig?.type === 'Earnings', why: x => `I found no earnings call for ${x.co} in the sample data.` },
  { re: /\bopen\b.*\broles?\b|\bhiring\b/i, ok: x => x.sig?.type === 'Hiring' || !!x.lead, why: x => `I found no open roles at ${x.co} in the sample data.` },
  { re: /\bthanks for (reaching out|your interest|getting in touch)\b|\bdemo request\b/i, ok: () => false, why: x => `Nothing in the sample data says ${x.first} reached out.` },
]
function subjectFlag(p, q) {
  const subject = q?.steps?.[0]?.subject || ''
  if (!p?.name || !subject) return null
  const lead = p.fromRun ? runLead(p.whoId) : null, acc = lead?.accountId || p.accountId
  const co = lead?.company || accountName(p.accountId) || p.company || '', sig = acc ? signalsFor(acc)[0] || null : null
  const x = { p, lead, co, sig, subject, first: p.name.split(' ')[0] }
  const other = COMPANIES.find(c => c !== co && subject.toLowerCase().includes(c.toLowerCase()))
  const why = other ? `It names ${other}${co ? `, not ${co}` : ''}.` : CLAIMS.find(c => c.re.test(subject) && !c.ok(x))?.why(x)
  return why || null
}

/* Step 1 for 1 People row, pending in the batch: a Draft with origin 'enroll', runId and sequenceId. The subject is the sequence's
   step 1, or the plain 'Quick idea for {company}' when subjectFlag finds no fact behind it (swap: { from, to, text }; the card shows
   the reason while the subject is unchanged). The body is signals.js groundedEmail, like leadDraft: the strongest real signals for
   the person and account open it (a lead's posted role, account signals, job change, funding, a past meeting), the rest stay as
   context on draft.grounding, then the user's pitch line. No signal: the plain template. A signal about the person (its whoId)
   reads in the second person, so nobody reads their own news in the third person. The store adds createdAt. */
export function enrollDraft(p, seq, state, runId) {
  const lead = p.fromRun ? runLead(p.whoId) : null, a = lead ? null : accountById(p.accountId)
  const co = lead?.company || a?.Name || p.company || ''
  const step1 = seq.steps[0].subject, why = subjectFlag(p, seq)
  const subject = why ? `Quick idea for ${co || 'your team'}` : step1
  return {
    id: newId('drf'), ownerId: state.user?.Id || CURRENT_USER_ID, origin: 'enroll', runId, sequenceId: seq.id, status: 'pending', step: 1,
    whoId: p.whoId, whatId: a ? a.Id : lead?.accountId || null, toAddress: p.email || '',
    subject, ...(why ? { swap: { from: step1, to: subject, text: `Raya used this instead of "${step1}". ${why}` } } : {}),
    ...groundedEmail(state, { whoId: p.whoId, accountId: a ? a.Id : lead?.accountId || null, lead, first: p.name.split(' ')[0] }),
  }
}
// What happens after step 1, from the sequence's own step modes, for the approval note.
export function laterSteps(q) {
  const later = (q?.steps || []).slice(1), auto = later.filter(x => x.mode === 'auto').length
  if (!later.length) return ''
  if (!auto) return 'Later steps wait for your review.'
  if (auto === later.length) return later.length === 1 ? 'The later step sends on its own.' : `The ${later.length} later steps send on their own.`
  return `${auto} of the ${later.length} later steps ${auto === 1 ? 'sends' : 'send'} on ${auto === 1 ? 'its' : 'their'} own. The rest wait for your review.`
}

// Why a run left leads out (runNumbers skippedDeal, skippedContact, skippedEarlier): 'open deals', 'open deals or an earlier run', ...
export function leftOutWhy(k) {
  const d = k.skippedDeal || 0, c = k.skippedContact || 0, e = k.skippedEarlier || 0
  const parts = [d && (d === 1 && !c && !e ? 'an open deal' : 'open deals'), c && 'an existing contact', e && 'an earlier run'].filter(Boolean)
  return parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + ' or ' + parts.at(-1)
}
/* The left-out counts, 1 phrase each, the same split everywhere (the agent's run log, Activation metrics):
   ['1 with an open deal in Salesforce', '1 already a contact', '8 from an earlier run']. where: the CRM, or 'the sample data'. */
export function leftOutParts(k, where) {
  const d = k.skippedDeal || 0, c = k.skippedContact || 0, e = k.skippedEarlier || 0
  return [
    d && `${d} with ${d === 1 ? 'an open deal' : 'open deals'}${where ? ' in ' + where : ''}`,
    c && `${c} already ${c === 1 ? 'a contact' : 'contacts'}`,
    e && `${e} from an earlier run`,
  ].filter(Boolean)
}

/* Beats: ms timings for the run's reveal. 1 key set, the same type per key (number or array) in every map.
   *Step keys are gaps between items, not times: rows + i * rowStep, fit + i * fitStep, chips + i * chipStep.
   Rule in every map: credit = the last events beat + 300. */
// From startedAt.
export const RUN_BEATS = { ack: 300, tools: 700, toolDone: [1500, 2000, 2500], collapse: 2800, result: 3000, rows: 3300, rowStep: 200, footer: 4900, ch2: 5400, fit: 5600, fitStep: 175, highlight: 7100, verdict: 7300, ch3: 8300, wrote: 8300, approval: 8400 }
// From approvedAt.
export const POST_BEATS = { approved: 0, sending: 600, sent: 1200, reply: 1900, saidYes: 2200, book: 2800, cal: 2800, events: [3300, 3800, 4300], credit: 4600, booked: 4600, closing: 5000, chips: 5400, chipStep: 100 }
const isStep = k => k.endsWith('Step')
const shift = (v, by) => Array.isArray(v) ? v.map(x => x + by) : v + by
// RUN_BEATS, plus POST_BEATS moved by approvedAt - startedAt. Before approval every POST time is Infinity, so `t >= x` is false, never NaN.
export function runBeats(run) {
  const s = Date.parse(run?.startedAt), a = Date.parse(run?.approvedAt), by = Number.isFinite(s) && Number.isFinite(a) ? a - s : Infinity
  return { ...RUN_BEATS, ...Object.fromEntries(Object.entries(POST_BEATS).map(([k, v]) => [k, isStep(k) ? v : shift(v, by)])) }
}
// #/demo: the silent loop. Absolute ms in the loop. Holds every RUN and POST key plus demo-only keys. Without `bold` (the product) the closing line is bold at `closing`.
export const LOOP_MS = 25000
export const DEMO_BEATS = {
  type: [500, 3000], send: 3000, emptyOut: [3000, 3330], ack: 3800, tools: 4200, toolDone: [5000, 5500, 6000], collapse: 6300, result: 6700,
  rows: 7100, rowStep: 200, footer: 8700, ch2: 9000, fit: 9100, fitStep: 175, highlight: 10500, verdict: 10700, ch3: 12100, wrote: 12100, approval: 12200,
  cursorToApprove: [13200, 14000], approved: 14000, sending: 15000, sent: 15600, reply: 16300, saidYes: 16600, book: 16900, calIn: [17100, 17700], cal: 17100,
  events: [18000, 18500, 19000], credit: 19300, booked: 19300, calOut: [20200, 21600], closing: 20600, closingTypeEnd: 21300, bold: 21400, chips: 21500, chipStep: 100,
  reset: [24200, 25000],
}
// Chapter 1 before ch2, 2 before ch3, else 3.
export const chapterAt = (beats, t) => t < beats.ch2 ? 1 : t < beats.ch3 ? 2 : 3
// The next beat time after t, or null. counts.fresh expands rows and fit per row, counts.chips expands chips.
const REPEAT = { rows: ['rowStep', 'fresh'], fit: ['fitStep', 'fresh'], chips: ['chipStep', 'chips'] }
export function nextBeat(beats, t, counts = {}) {
  const times = Object.entries(beats).filter(([k]) => !isStep(k)).flatMap(([k, v]) => {
    const rep = REPEAT[k], many = rep && counts[rep[1]] > 1
    return many ? Array.from({ length: counts[rep[1]] }, (_, i) => v + i * beats[rep[0]]) : Array.isArray(v) ? v : [v]
  }).filter(x => Number.isFinite(x) && x > t)
  return times.length ? Math.min(...times) : null
}

/* #/demo state: the same values as a repeat user (data constants only), with no agents, bookings, runs, drafts or enrollments.
   With agents [] the seeded NY bookings never show and m3 is plain busy time. Its 3 slots equal a real repeat-user run on
   the same day: the NY slots (workday 2 10:00, workday 3 09:30) never touch 11:00, 14:00 or 15:30. */
const demoConn = SEED_CONN()
export const DEMO_STATE = {
  user: { ...USERS.find(u => u.Id === CURRENT_USER_ID), raya: { org: 'Raya' } }, stage: 'repeat', pitch: PITCH,
  conn: demoConn, connected: Object.fromEntries(Object.keys(demoConn).filter(k => demoConn[k].status === 'connected').map(k => [k, true])),
  opps: seedOpps(), agents: [], bookings: [], runs: [], drafts: [],
}
// The demo run's id. The demo never saves, so 1 id for the page's life.
const DEMO_RUN_ID = newId('run')
/* The demo's run, computed with the same functions as the product. drafts: the sent batch (Drafts). bookings: 1 Event per reply,
   credited to the run agent (raya.by). The run carries ids (draftIds, eventIds) and is read against a demo state holding its
   drafts and bookings, the way a stored run is read against state. */
export function demoRun(anchorIso = now()) {
  const s = DEMO_STATE, id = DEMO_RUN_ID, plan = planRun(s, OUTBOUND_RUN.prompt, anchorIso)
  const drafts = plan.leads.qualified.map(w => leadDraft(w, s, id)).filter(Boolean).map(d => ({ ...d, status: 'sent' }))
  const replies = bookSlots(anchorIso, drafts.map(d => d.whoId), s)
  const bookings = replies.map(r => bookingEvent(runLead(r.whoId), r.at, s.user.Id, { runId: id, by: OUTBOUND_RUN.agent }))
  const dest = leadsDest(s).app
  const run = { ...plan, id, dest, draftIds: drafts.map(d => d.id), eventIds: bookings.map(b => b.Id), replies }
  return { id, plan, drafts, replies, bookings, from: s.conn[appFor(s, 'email')]?.accountEmail || s.user.Email, via: appFor(s, 'email'), cal: appFor(s, 'calendar'), dest, nums: runNumbers(run, { ...s, drafts, bookings }) }
}
