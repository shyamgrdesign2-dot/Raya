/* Signal plays (Proposed, 18 Oct 2026). Capability reference: a competitor's signal-triggered Plays, briefed by the main session.
   No Rox video shows this, so there is no video id or timestamp. Raya's words and look.
   A signal play starts from 1 buyer signal on sample data, keeps the accounts that pass its conditions, then runs a chain of steps:
   Enrich, Find people, Qualify, Enroll in a sequence, Slack alert. Each step can be off. Enrolling always lands in Review: the
   page calls the store's enrollIn, which writes pending step-1 drafts in 1 batch, and nothing sends until approval.
   Nothing here calls a model. Qualify reads the plain-language rule for the clauses it knows (size, warehouse, funding, ICP,
   new CRO, customer, open deal) and checks each against the sample fields. A rule with no clause it knows passes every account
   and says so. Slack is simulated: Raya shows the message it would post.
   SignalPlay (state.signalPlays): { id (spl_), name, createdAt, ownerId, trigger, conditions: { fitMin, ownerId }, steps: { enrich: { on },
   people: { on, titles }, qualify: { on, rule }, enroll: { on, sequenceId }, slack: { on, channel } }, runs: [{ id, at, results, leftOut,
   batchRunId?, line? }] }. Drafts the play wrote carry draft.signal = { playId, accountId, type, text }. */
import { ACCOUNTS, CONTACTS, USERS } from './data'
import { WEB_VISITS, USAGE_CHANGES, JOB_CHANGES, CRM_EVENTS } from './data/signalPlays'
import { meetingRows } from './calendar'

export const TRIGGERS = [
  { id: 'web', label: 'Website visit', icon: 'globe', desc: 'Someone at the company visits a page you pick.' },
  { id: 'usage', label: 'Product usage change', icon: 'metrics', desc: 'Seats or invites move up or down.' },
  { id: 'job', label: 'Job change', icon: 'role', desc: 'A known contact starts a new role.' },
  { id: 'crm', label: 'CRM event', icon: 'record', desc: 'A deal changes stage or a contact role is added.' },
]
export const STEP_KEYS = ['enrich', 'people', 'qualify', 'enroll', 'slack']
export const STEP_LABEL = { enrich: 'Enrich', people: 'Find people', qualify: 'Qualify', enroll: 'Add to a journey', slack: 'Slack alert' }
export const STEP_ICON = { enrich: 'spark', people: 'people', qualify: 'checklist', enroll: 'mail', slack: 'bell' }

export const blankPlay = (seqId = '') => ({
  name: '', trigger: { type: 'web', page: '/pricing', minVisits: 3 }, conditions: { fitMin: 75, ownerId: 'any' },
  steps: { enrich: { on: true }, people: { on: true, titles: 'Revenue, Sales, RevOps, CTO' }, qualify: { on: true, rule: 'Qualify if they have 200 people or more and run Snowflake or BigQuery.' },
    enroll: { on: true, sequenceId: seqId }, slack: { on: true, channel: '#signals' } },
})
export const samplePlay = seqId => ({ ...blankPlay(seqId), name: 'Pricing page visitors' })

const pct = (a, b) => a ? Math.round(Math.abs(b - a) / a * 100) : 100
const first = name => String(name || '').split(' ')[0]
const contact = id => CONTACTS.find(c => c.Id === id) || null
const account = id => ACCOUNTS.find(a => a.Id === id) || null
export const ownerName = id => USERS.find(u => u.Id === id)?.Name || 'Unassigned'
const fmtN = x => Number(x || 0).toLocaleString('en-US')

/* 1 trigger: every sample signal it matches, as { accountId, sig: { type, at, why, line(recipient) } }.
   why: why the account matched, in 1 sentence with the threshold. line: the sentence that goes into step 1 for that recipient. */
export function signalsFor(trigger) {
  const t = trigger || {}
  if (t.type === 'web') return WEB_VISITS.filter(v => (t.page === 'any' || v.page === t.page) && v.visits >= (+t.minVisits || 1)).map(v => ({ accountId: v.accountId, sig: {
    id: v.id, type: 'Website visit', at: v.lastAt, why: `${fmtN(v.visits)} visits to ${v.page} this week (needs ${t.minVisits || 1} or more).`,
    line: () => `Teams at ${account(v.accountId)?.Name} have been reading our ${v.page.slice(1).replace('-', ' ')} page this week, so I thought a short note might help.` } }))
  if (t.type === 'usage') return USAGE_CHANGES.filter(u => (t.metric === 'any' || u.metric === t.metric) && (t.direction === 'any' || (t.direction === 'drop' ? u.to < u.from : u.to > u.from)) && pct(u.from, u.to) >= (+t.minPct || 0)).map(u => {
    const down = u.to < u.from, co = account(u.accountId)?.Name
    return { accountId: u.accountId, sig: { id: u.id, type: 'Product usage', at: u.at,
      why: `${u.metric} ${down ? 'dropped' : 'rose'} from ${u.from} to ${u.to}, ${pct(u.from, u.to)}% (needs ${t.minPct || 0}% or more).`,
      line: () => down ? `I saw ${u.metric.toLowerCase()} at ${co} went from ${u.from} to ${u.to} this month, and wanted to help the team get back on track.` : `I saw ${co} went from ${u.from} to ${u.to} ${u.metric.toLowerCase()}, so more of the team is coming on board.` } }
  })
  if (t.type === 'job') { const words = keywords(t.titles); return JOB_CHANGES.filter(j => !words.length || words.some(w => j.title.toLowerCase().includes(w))).map(j => {
    const p = contact(j.whoId)
    return { accountId: j.accountId, whoId: j.whoId, sig: { id: j.id, type: 'Job change', at: j.at, why: `${p?.Name} ${j.text}${words.length ? ` (title matches ${t.titles})` : ''}.`,
      line: who => who === j.whoId ? 'Congrats on the new role.' : `I saw ${first(p?.Name)} ${j.text}.` } }
  }) }
  if (t.type === 'crm') return CRM_EVENTS.filter(e => e.kind === (t.kind || 'stage') && (e.kind !== 'stage' || t.stage === 'any' || e.stage === t.stage)).map(e => {
    const p = e.whoId ? contact(e.whoId) : null
    return { accountId: e.accountId, whoId: e.whoId, sig: { id: e.id, type: 'CRM event', at: e.at, why: `${e.text}.`,
      line: who => e.kind === 'stage' ? `As our conversation moves to ${e.stage.toLowerCase()}, here is a short note on next steps.` : who === e.whoId ? `Thanks for joining the conversation as ${e.role.toLowerCase()}.` : `I saw ${first(p?.Name)} joined the deal as ${e.role.toLowerCase()}.` } }
  })
  return []
}
const keywords = s => String(s || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean)
export const triggerLine = t => t.type === 'web' ? `${t.page === 'any' ? 'Any page' : t.page}, ${t.minVisits} visits or more`
  : t.type === 'usage' ? `${t.metric === 'any' ? 'Seats or invites' : t.metric} ${t.direction === 'any' ? 'move' : t.direction === 'drop' ? 'drop' : 'rise'} ${t.minPct}% or more`
  : t.type === 'job' ? `A known contact starts a new role${keywords(t.titles).length ? ` (${t.titles})` : ''}`
  : t.kind === 'role' ? 'A contact role is added on a deal' : `A deal moves to ${t.stage === 'any' ? 'any stage' : t.stage}`

/* Qualify: the clauses Raya can check in the rule text, each against sample fields. Returns { verdict, reason }.
   verdict null: no clause Raya knows, so the account passes and the reason says so. */
const WAREHOUSES = ['Snowflake', 'BigQuery', 'Redshift', 'Databricks', 'Postgres']
function qualify(rule, a, state) {
  const t = String(rule || ''), checks = []
  const min = /(\d[\d,]*)\s*(people|employees)\s*or more/i.exec(t), max = /(under|fewer than|less than)\s*(\d[\d,]*)\s*(people|employees)/i.exec(t)
  if (min) { const n = +min[1].replace(/,/g, ''); checks.push([a.NumberOfEmployees >= n, `${fmtN(a.NumberOfEmployees)} people (needs ${fmtN(n)} or more)`]) }
  if (max) { const n = +max[2].replace(/,/g, ''); checks.push([a.NumberOfEmployees < n, `${fmtN(a.NumberOfEmployees)} people (needs under ${fmtN(n)})`]) }
  const wh = WAREHOUSES.filter(w => new RegExp('\\b' + w + '\\b', 'i').test(t))
  if (wh.length) checks.push([wh.includes(a.raya.warehouse), `runs ${a.raya.warehouse || 'an unknown warehouse'} (needs ${wh.join(' or ')})`])
  if (/\b(funded|funding|raised)\b/i.test(t)) checks.push([!!a.raya.lastFunding, a.raya.lastFunding ? `raised ${a.raya.lastFunding}` : 'no known round'])
  if (/\bicp\b/i.test(t)) checks.push([!!a.raya.icp, a.raya.icp ? 'fits the ICP' : 'does not fit the ICP'])
  if (/\bnew cro\b/i.test(t)) checks.push([/^yes/i.test(a.raya.cro || ''), /^yes/i.test(a.raya.cro || '') ? 'has a new CRO' : 'no new CRO'])
  if (/\bnot a customer\b|\bnon.customer/i.test(t)) checks.push([a.Type !== 'Customer', a.Type === 'Customer' ? 'is already a customer' : 'is not a customer'])
  else if (/\bcustomer\b/i.test(t)) checks.push([a.Type === 'Customer', a.Type === 'Customer' ? 'is a customer' : 'is not a customer'])
  if (/\bno open deal|without an open deal/i.test(t)) { const open = (state.opps || []).some(o => o && o.AccountId === a.Id && !o.IsClosed); checks.push([!open, open ? 'has an open deal' : 'no open deal']) }
  if (!checks.length) return { verdict: null, reason: 'Raya found nothing it can check in this rule, so the company passes.' }
  const bad = checks.filter(c => !c[0]), list = xs => xs.map(c => c[1]).join(', ')
  return bad.length ? { verdict: false, reason: `Not qualified: ${list(bad)}.` } : { verdict: true, reason: `Qualified: ${list(checks)}.` }
}

const enrichLine = a => [a.Industry, `${fmtN(a.NumberOfEmployees)} people`, a.raya.warehouse && `${a.raya.warehouse} warehouse`, a.raya.lastFunding].filter(Boolean).join(', ')

/* 1 run on sample data. Pure: the page then enrolls the qualified people (enrollIds) through the store and saves the run.
   results: 1 per matched account { accountId, name, sig: { type, why, at, id }, steps: { [key]: { on, text, tone? } }, verdict, people, enrollIds }.
   leftOut: accounts with the signal that failed the conditions, with why. */
export function runPlay(state, play) {
  const sigs = signalsFor(play.trigger), byAcc = new Map()
  for (const x of sigs) if (!byAcc.has(x.accountId)) byAcc.set(x.accountId, x); else if (x.whoId) byAcc.get(x.accountId).more = [...(byAcc.get(x.accountId).more || []), x.whoId]
  const c = play.conditions || {}, S = play.steps, results = [], leftOut = []
  for (const [accountId, x] of byAcc) {
    const a = account(accountId)
    if (!a) continue
    const fit = a.raya.fitScore || 0
    if (fit < (+c.fitMin || 0)) { leftOut.push({ accountId, name: a.Name, why: `ICP fit ${fit}, below ${c.fitMin}` }); continue }
    if (c.ownerId && c.ownerId !== 'any' && a.OwnerId !== c.ownerId) { leftOut.push({ accountId, name: a.Name, why: `owned by ${ownerName(a.OwnerId)}` }); continue }
    const steps = {}
    steps.enrich = S.enrich.on ? { on: true, text: `Added ${enrichLine(a)}.` } : { on: false, text: 'Off' }
    const own = [x.whoId, ...(x.more || [])].filter(Boolean), words = keywords(S.people.titles)
    const found = S.people.on ? CONTACTS.filter(p => p.AccountId === accountId && (own.includes(p.Id) || words.some(w => String(p.Title || '').toLowerCase().includes(w)))) : CONTACTS.filter(p => own.includes(p.Id))
    steps.people = S.people.on ? { on: true, text: found.length ? `Found ${found.map(p => `${p.Name}, ${p.Title}`).join('; ')}.` : `No contact at ${a.Name} matches ${S.people.titles || 'those titles'}.`, tone: found.length ? '' : 'warn' }
      : { on: false, text: found.length ? `Off. Kept ${found.map(p => p.Name).join(', ')} from the signal.` : 'Off' }
    const q = S.qualify.on ? qualify(S.qualify.rule, a, state) : { verdict: null, reason: '' }
    steps.qualify = S.qualify.on ? { on: true, text: q.reason, tone: q.verdict === false ? 'bad' : q.verdict ? 'ok' : '' } : { on: false, text: 'Off. Every company goes on.' }
    const go = q.verdict !== false, enrollIds = go && S.enroll.on && S.enroll.sequenceId ? found.map(p => p.Id) : []
    steps.enroll = !S.enroll.on ? { on: false, text: 'Off' } : !go ? { on: true, text: 'Skipped: not qualified.' } : !found.length ? { on: true, text: 'Nobody to enroll.', tone: 'warn' } : { on: true, text: '' }
    steps.slack = !S.slack.on ? { on: false, text: 'Off' } : { on: true, text: `${S.slack.channel || '#signals'}: ${a.Name}. ${x.sig.why} ${go ? (q.verdict ? 'Qualified.' : '') : 'Not qualified.'}`.replace(/\s+/g, ' ').trim() }
    results.push({ accountId, name: a.Name, owner: ownerName(a.OwnerId), fit, sig: { id: x.sig.id, type: x.sig.type, why: x.sig.why, at: x.sig.at }, steps, verdict: q.verdict, people: found.map(p => p.Id), enrollIds })
  }
  return { results, leftOut }
}

/* The step-1 body with the signal line in it: right after the greeting, so the first thing the reader sees is why Raya wrote. */
export function withSignal(body, line) {
  if (!line) return body
  const i = String(body).indexOf('\n\n')
  return i < 0 ? `${line}\n\n${body}` : `${body.slice(0, i + 2)}${line} ${body.slice(i + 2)}`
}
// The signal line for 1 recipient of 1 matched account, from the journey's trigger (same rule as runPlay).
export function lineFor(play, accountId, whoId) {
  const x = signalsFor(play.trigger).find(s => s.accountId === accountId && (!s.whoId || s.whoId === whoId)) || signalsFor(play.trigger).find(s => s.accountId === accountId)
  return x ? x.sig.line(whoId) : ''
}

/* Pipeline credit, all from state, first touch. A touch is a step-1 email a signal play wrote that was approved (status 'sent').
   The first approved touch at an account owns that account: its replies, meetings and deals go to that play and its signal, never
   to a later one. Replies: an enrollment of a touched person that replied or booked after the touch. Meetings: a booking with a
   touched person after the touch. Deals: an opportunity at the account created after the first touch. 0 when nothing happened. */
const created = o => o?.CreatedDate || (o?.activity || []).find(x => x?.change?.type === 'created')?.createdAt || null
export function creditFor(state, play) {
  const mine = (state.drafts || []).filter(d => d?.signal?.playId === play.id)
  const touches = (state.drafts || []).filter(d => d?.signal && d.status === 'sent' && d.sentAt).sort((a, b) => a.sentAt < b.sentAt ? -1 : 1)
  const firstAt = new Map(), owner = new Map()
  for (const d of touches) if (!owner.has(d.signal.accountId)) { owner.set(d.signal.accountId, d); firstAt.set(d.signal.accountId, d.sentAt) }
  const sent = mine.filter(d => d.status === 'sent'), sentWho = new Map(sent.map(d => [d.whoId, d.sentAt]))
  const replies = (state.enrollments || []).filter(e => e && sentWho.has(e.whoId) && ['replied', 'booked', 'interested'].includes(e.status) && e.enrolledAt && e.enrolledAt >= sentWho.get(e.whoId)).length
    + (state.runs || []).flatMap(r => r?.replies || []).filter(x => sentWho.has(x.whoId) && x.at >= sentWho.get(x.whoId)).length
  let meetings = 0
  try { meetings = meetingRows(state).filter(m => m.bookedAt && (m.whoIds || []).some(w => sentWho.has(w) && m.bookedAt >= sentWho.get(w))).length } catch { meetings = 0 }
  const deals = (state.opps || []).filter(o => { const d = owner.get(o?.AccountId), at = created(o); return d && d.signal.playId === play.id && at && at >= firstAt.get(o.AccountId) })
    .map(o => ({ id: o.Id, name: o.Name, amount: o.Amount || 0, accountId: o.AccountId, signal: owner.get(o.AccountId).signal }))
  const triggered = new Set((play.runs || []).flatMap(r => (r.results || []).map(x => x.accountId)))
  return { triggered: triggered.size, enrolled: new Set(mine.filter(d => d.status !== 'skipped').map(d => d.whoId)).size, approved: sent.length, replies, meetings, deals }
}
