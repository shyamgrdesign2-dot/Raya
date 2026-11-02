/* Multi-step sequences and reply detection (Proposed, 19 Oct 2026, closing the gap in research/unify-capability-gap.md: "sends step 1
   only and never sees replies"). Pure: data.js and model.js. store.jsx calls these from its reducer.
   An Enrollment walks its sequence's steps in order. Each step is due on the enrolment day plus (step.day - 1) days, on the Raya clock:
   the real time plus state.cadence.offset (Prototype only: 'Move the clock 1 day' on a sequence adds a day so later steps can be seen).
   When a step is due:
   - Automatic email, with the sequence's automatic steps on: sends (simulated), unless the send check holds it.
   - Manual email: 1 pending draft (origin 'step') waits in Review. Approve sends it and moves the person on. Skip moves them on too.
   - Call or LinkedIn: a task for the rep on the sequence page. Done or Skip moves them on. There is no LinkedIn sending: it is a task.
   Replies: every tick reads the replies that landed since the last email. They come from REPLIES below (seed, keyed by person), since
   the prototype has no mailbox. classifyReply reads the text with keyword rules, so the label is worked out, not stored with the seed.
   A reply stops the sequence for that person and withdraws any waiting step draft. Out of office pauses until the date in the reply,
   then resumes. Unsubscribe removes the person and adds the address to state.cadence.suppress: Raya never emails it again.
   Enrollment: { id, sequenceId, whoId, ownerId, status: active | paused | replied | interested | booked | finished | removed,
     enrolledAt, currentStepId, nextAt, resumeAt?, due?: { stepId, kind: 'draft' | 'task', draftId?, since }, log: [{ stepId, at, status, draftId? }],
     reply?: { at, text, kind, afterStepId } }. */
import { personById, displayName, sequenceById, newId } from './model'
import { sendCheck } from './deliverability'

export const DAY = 86400000
export const clockOf = s => Date.now() + (s.cadence?.offset || 0)
export const clockIso = s => new Date(clockOf(s)).toISOString()
const T = iso => Date.parse(iso) || 0
const iso = ms => new Date(ms).toISOString()

/* ---------- Reply detection ---------- */
// Keyword rules, checked in this order. The first that matches wins. 'other' means a human should read it.
export const REPLY_KINDS = {
  unsubscribe: { label: 'Unsubscribe', tone: 'bad', stops: true, line: 'Removed. Never emailed again.' },
  ooo: { label: 'Out of office', tone: 'muted', stops: false, line: 'Paused until they are back.' },
  referral: { label: 'Referral', tone: 'warm', stops: true, line: 'Stopped. They named someone else.' },
  not_now: { label: 'Not now', tone: 'muted', stops: true, line: 'Stopped. Follow up when they said.' },
  interested: { label: 'Interested', tone: 'ok', stops: true, line: 'Stopped so you can reply.' },
  other: { label: 'Needs a read', tone: 'muted', stops: true, line: 'Stopped. Read it yourself.' },
}
const RULES = [
  ['unsubscribe', /\b(unsubscribe|take me off|remove me|stop emailing|do not contact)\b/i],
  ['ooo', /\b(out of (the )?office|on leave|on vacation|away until|back on)\b/i],
  ['referral', /\b(not the right person|talk to|reach out to|loop in|better person)\b/i],
  ['not_now', /\b(not (a )?priority|not now|next quarter|try me in|circle back|later this year)\b/i],
  ['interested', /\b(interested|free (next|this)|let'?s (talk|chat|meet)|send (me )?(a )?time|book|demo)\b/i],
]
function classifyReply(text) {
  for (const [kind, re] of RULES) if (re.test(text || '')) return kind
  return 'other'
}
// 'back on 24 Oct' or 'until 24 Oct' in an out-of-office reply. Falls back to 5 days after the reply.
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
function backOn(text, atMs) {
  const m = /(?:until|back on)\s+(\d{1,2})\s+([a-z]{3})/i.exec(text || '')
  if (m) { const d = new Date(atMs), mi = MONTHS.indexOf(m[2].toLowerCase()); if (mi >= 0) { const t = new Date(d.getFullYear(), mi, +m[1], 9).getTime(); if (t > atMs) return t } }
  return atMs + 5 * DAY
}

/* Seed replies (Demo). A person replies to their k-th email (1 or 2), 1 day after it was sent. Most people never reply.
   Picked by a hash of the person's id, so the same person always replies the same way. */
const SCRIPTS = [
  { after: 1, text: 'Sounds interesting. Are you free next week for 30 minutes?' },
  null,
  { after: 2, text: 'Not a priority this quarter. Try me in January.' },
  null,
  { after: 1, text: (back) => `I am out of the office until ${back}. I will reply when I am back.` },
  null,
  { after: 2, text: 'Please take me off your list.' },
  null,
  { after: 1, text: 'I am not the right person for this. Talk to our Head of RevOps.' },
  null,
  { after: 2, text: 'Happy to chat. Send me a time that works.' },
  null,
]
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
function scriptFor(whoId) { return SCRIPTS[hash(whoId) % SCRIPTS.length] }
const fmtBack = ms => { const d = new Date(ms); return `${d.getDate()} ${MONTHS[d.getMonth()][0].toUpperCase() + MONTHS[d.getMonth()].slice(1)}` }

/* ---------- Reading an enrolment ---------- */
const stepsOf = (s, e) => sequenceById(s, e.sequenceId)?.steps || []
const sentEmails = e => (e.log || []).filter(x => x.status === 'sent')
const isEmail = st => st?.channel === 'Email'
export const emailOf = whoId => personById(whoId)?.Email || ''

// 1 line per step for the person drawer: what happened, what waits, what is next.
export function timeline(s, e) {
  const steps = stepsOf(s, e), base = T(e.enrolledAt) || clockOf(s), cur = steps.findIndex(x => x.id === e.currentStepId)
  return steps.map((st, i) => {
    const done = (e.log || []).find(x => x.stepId === st.id)
    if (done) return { step: st, i, state: done.status, at: done.at }
    if (e.due?.stepId === st.id) return { step: st, i, state: 'due', at: e.due.since }
    if (['replied', 'interested', 'booked', 'removed'].includes(e.status) || (e.status === 'finished')) return { step: st, i, state: 'stopped' }
    // Later steps count from when the current step is due (or came due), so a late step pushes the rest back.
    if (cur >= 0 && i >= cur) { const c = steps[cur], anchor = e.due?.since ? T(e.due.since) : e.nextAt ? T(e.nextAt) : base + (c.day - 1) * DAY
      return { step: st, i, state: 'scheduled', at: iso(Math.max(base + (st.day - 1) * DAY, anchor + (st.day - c.day) * DAY)) } }
    return { step: st, i, state: 'scheduled' }
  })
}

// What waits for the rep on a sequence: step drafts in Review and Call or LinkedIn tasks.
export function dueOf(s, seqId) {
  return (s.enrollments || []).filter(e => e.sequenceId === seqId && e.due && e.status === 'active')
    .map(e => ({ e, step: stepsOf(s, e).find(x => x.id === e.due.stepId), name: displayName(personById(e.whoId)) || 'Someone' }))
}
export const repliesOf = (s, seqId) => (s.enrollments || []).filter(e => e.sequenceId === seqId && e.reply).sort((a, b) => T(b.reply.at) - T(a.reply.at))
const suppressed = (s, addr) => !!addr && (s.cadence?.suppress || []).includes(addr.toLowerCase())

/* ---------- Changing enrolments (called by the reducer) ---------- */
const mapEnr = (s, id, f) => ({ ...s, enrollments: (s.enrollments || []).map(e => e.id === id ? f(e) : e) })
const bumpSeq = (s, seqId, key) => ({ ...s, sequences: s.sequences.map(q => q.id === seqId ? { ...q, counts: { ...q.counts, [key]: (q.counts?.[key] || 0) + 1 } } : q) })

// New enrolments for the people an enroll batch just sent step 1 to. Called from outboundApprove.
export function enrollSent(s, seqId, drafts, at) {
  const q = sequenceById(s, seqId)
  if (!q) return s
  const have = new Set((s.enrollments || []).filter(e => e.sequenceId === seqId && e.status !== 'removed').map(e => e.whoId))
  const add = drafts.filter(d => d.whoId && !have.has(d.whoId)).map(d => {
    const next = q.steps[1], t0 = T(at)
    return { id: newId('enr'), sequenceId: seqId, whoId: d.whoId, ownerId: s.user.Id, createdAt: at, enrolledAt: at, status: next ? 'active' : 'finished', endedAt: next ? null : at,
      currentStepId: next?.id || null, nextAt: next ? iso(t0 + (next.day - q.steps[0].day) * DAY) : null, log: [{ stepId: q.steps[0].id, at, status: 'sent', draftId: d.id }] }
  })
  return add.length ? { ...s, enrollments: [...(s.enrollments || []), ...add] } : s
}

// Moves 1 enrolment past its current step: logs it, then schedules the next step or finishes.
function moveOn(s, e, status, at, extra = {}) {
  const steps = stepsOf(s, e), i = steps.findIndex(x => x.id === e.currentStepId), st = steps[i], next = steps[i + 1]
  const log = [...(e.log || []), { stepId: st?.id, at, status, ...extra }]
  if (!next) return { ...e, log, due: null, currentStepId: null, nextAt: null, status: 'finished', endedAt: at }
  const base = T(e.enrolledAt) || T(at)
  return { ...e, log, due: null, currentStepId: next.id, nextAt: iso(Math.max(T(at), base + (next.day - 1) * DAY)) }
}

// A step draft was approved and sent, or skipped, in Review.
export function stepDraftDone(s, d, status) {
  const e = (s.enrollments || []).find(x => x.id === d.enrollmentId)
  if (!e || e.due?.draftId !== d.id) return s
  return mapEnr(s, e.id, x => moveOn(s, x, status, d.sentAt || d.decidedAt || clockIso(s), { draftId: d.id }))
}

// A Call or LinkedIn task marked done or skipped on the sequence page.
export function taskDone(s, enrId, skip) {
  const e = (s.enrollments || []).find(x => x.id === enrId)
  if (!e?.due || e.due.kind !== 'task') return s
  return mapEnr(s, e.id, x => moveOn(s, x, skip ? 'skipped' : 'done', clockIso(s)))
}

function stepDraft(s, e, st, q, i) {
  const p = personById(e.whoId), first = (displayName(p) || 'there').split(' ')[0]
  return { id: newId('drf'), ownerId: s.user.Id, origin: 'step', sequenceId: q.id, enrollmentId: e.id, stepId: st.id, step: i + 1, status: 'pending', createdAt: clockIso(s),
    whoId: e.whoId, whatId: p?.AccountId || null, toAddress: p?.Email || '', subject: st.subject,
    body: `Hi ${first},\n\nFollowing up on my last note. ${st.subject}.\n\nWorth 15 minutes next week?\n\n${s.user.Name || ''}`.trim() }
}

/* The tick: replies first (a reply beats a due step), then due steps. Returns s itself when nothing changed, so the store does not
   save or re-render for nothing. Returns { s, events } so the store can log analytics. */
export function tick(s) {
  const now = clockOf(s), events = []
  let n = s, changed = false
  for (const e0 of s.enrollments || []) {
    let e = (n.enrollments || []).find(x => x.id === e0.id)
    if (!e || !e.log) continue // seeded enrolments from before this build have no log: shown, never walked
    const q = sequenceById(n, e.sequenceId)
    if (!q) continue
    // Resume after out of office.
    if (e.status === 'paused' && e.resumeAt && T(e.resumeAt) <= now) { n = mapEnr(n, e.id, x => ({ ...x, status: 'active', resumeAt: null, nextAt: iso(now) })); e = n.enrollments.find(x => x.id === e.id); changed = true }
    // A reply to an email already sent.
    const sc = scriptFor(e.whoId), sent = sentEmails(e).filter(x => isEmail(stepsOf(n, e).find(st => st.id === x.stepId)))
    if (sc && !e.reply && ['active', 'paused'].includes(e.status) && sent.length >= sc.after) {
      const to = sent[sc.after - 1], at = T(to.at) + DAY
      if (at <= now) {
        const back = at + 5 * DAY, text = typeof sc.text === 'function' ? sc.text(fmtBack(back)) : sc.text, kind = classifyReply(text)
        const reply = { at: iso(at), text, kind, afterStepId: to.stepId }
        const draftId = e.due?.kind === 'draft' ? e.due.draftId : null
        if (kind === 'ooo') n = mapEnr(n, e.id, x => ({ ...x, reply, status: 'paused', resumeAt: iso(backOn(text, at)) }))
        else {
          n = mapEnr(n, e.id, x => ({ ...x, reply, due: null, nextAt: null, status: kind === 'unsubscribe' ? 'removed' : kind === 'interested' ? 'interested' : 'replied', endedAt: iso(at) }))
          if (kind === 'unsubscribe') { const addr = emailOf(e.whoId).toLowerCase(); if (addr) n = { ...n, cadence: { ...(n.cadence || {}), suppress: [...new Set([...(n.cadence?.suppress || []), addr])] } } }
        }
        if (draftId) n = { ...n, drafts: n.drafts.map(d => d.id === draftId && d.status === 'pending' ? { ...d, status: 'skipped', decidedAt: iso(at), why: 'They replied, so this step was withdrawn.' } : d) }
        n = bumpSeq(n, q.id, 'replies')
        events.push(['reply_detected', { sequence: q.name, kind }])
        changed = true
        continue
      }
    }
    if (e.status !== 'active' || e.due || !e.currentStepId || T(e.nextAt) > now) continue
    // A step is due.
    const steps = q.steps, i = steps.findIndex(x => x.id === e.currentStepId), st = steps[i]
    if (!st) continue
    if (q.active === false || q.paused) continue
    const at = iso(Math.max(T(e.nextAt), now - 1)), autoOn = q.autoOn ?? !!q.active, live = st.mode === 'auto' && autoOn && q.stepOn?.[st.id] !== false
    if (isEmail(st) && suppressed(n, emailOf(e.whoId))) { n = mapEnr(n, e.id, x => ({ ...x, status: 'removed', due: null, endedAt: at })); changed = true; continue }
    if (isEmail(st) && live) {
      const held = sendCheck(n, { toAddress: emailOf(e.whoId), whoId: e.whoId })
      n = mapEnr(n, e.id, x => held ? moveOn(n, x, 'held', at, { note: held }) : moveOn(n, x, 'sent', at))
      events.push([held ? 'step_held' : 'step_sent', { sequence: q.name, step: i + 1 }])
    } else if (isEmail(st)) {
      const d = stepDraft(n, e, st, q, i)
      n = { ...mapEnr(n, e.id, x => ({ ...x, due: { stepId: st.id, kind: 'draft', draftId: d.id, since: at } })), drafts: [d, ...n.drafts] }
      events.push(['step_drafted', { sequence: q.name, step: i + 1 }])
    } else {
      n = mapEnr(n, e.id, x => ({ ...x, due: { stepId: st.id, kind: 'task', since: at } }))
      events.push(['step_task', { sequence: q.name, step: i + 1, channel: st.channel }])
    }
    changed = true
  }
  return { s: changed ? n : s, events }
}
