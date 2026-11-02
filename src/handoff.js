/* Team threads (Proposed, 16 Oct 2026, after x.ai/bot "Connect the Bots"): several teammates in 1 thread pass work between themselves.
   Raya's rule, on purpose different: hand-offs inside Raya happen on their own; anything that leaves Raya (an email, a CRM write) still
   waits for the user's approval and the admin write rules (admin.js). Copy: "Watch them hand off. You only approve what leaves Raya."
   Pure module: the plan for a goal, the scripted steps and their seed-derived lines. The store (store.jsx) plays the steps on timers
   (Demo, no model): every line comes from seed data or state, never a made-up number. Imports data, model, time, jobs and teammates only.

   TeamThread (thr_): { id, createdAt, ownerId, title, goal, playbook, memberIds, leadId, accountId, messages, script, step, status
   ('asking' | 'working' | 'stopped' | 'done'), nextAt, working: [tid], live: { from, to, what } | null, handoffs: [Handoff], asks: [tid] }.
   Handoff (hof_): { id, createdAt, from ('user' | tid), to, what, credits }. A step: { k, from, to?, text, lines?, working, wait, spend?,
   what?, outcome?, learn? }. Names in text are tokens ({@isha}) filled at render (fill), so a rename follows. */
import { CALL_NOTES, CONTACTS, EMAIL_MESSAGES, INBOUND, LEADS, MEETINGS, SEED_IDS, TEMPLATES, inDays, CLOSE_IN, DEFAULT_TOOLS, CAT_COLOR } from './data'
import { accountById, customerOf, displayName, firstName, newId, opportunityById, personById, roleOf, whoName, agentRunLog } from './model'
import { dayDiff, fmtDate, fmtShortDay, now, rel } from './time'
import { accountIn } from './jobs'
import { TEAM, TEAMMATE, isHired, jobsOf, nameOf, rolesOf, withAlias } from './teammates'

const A = SEED_IDS.account, P = SEED_IDS.person, O = SEED_IDS.opp
export const TAG = 'Watch them hand off. You only approve what leaves Raya.'
export const EXPLAIN = 'Agents pass work between themselves. You only approve what leaves Raya.'
const money = n => !n ? '$0' : n >= 1e6 ? '$' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : '$' + Math.round(n / 1e3) + 'K'
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const T = id => `{@${id}}`
// '{@isha} is asking {@gagan}…' with the names you call them (teammates.js nameOf).
export const fill = (s, text) => String(text || '').replace(/\{@(\w+)\}/g, (_, id) => nameOf(s, TEAMMATE[id]) || id)

/* ---------- Playbooks: 3 scripted goals (Demo) ---------- */
// lead first. match: a goal typed on Home or in the thread composer. hire: the role a teammate takes when added inline.
export const PLAYBOOKS = [
  { id: 'brightline', title: 'Save the Brightline renewal', members: ['isha', 'gagan', 'sachin'], accountId: A.brightline, sub: 'Renewals Manager leads, with Deal Manager and Outbound Prospector',
    match: /\bbrightline\b/i },
  { id: 'acme', title: 'Prep me for the Acme negotiation', members: ['gagan', 'meera', 'arjun'], accountId: A.acme, sub: 'Deal Manager leads, with Demo Engineer and Forecast Analyst',
    match: /\bacme\b.*\b(negotiat\w*|pricing|deal|prep)\b|\b(negotiat\w*|prep)\b.*\bacme\b/i },
  { id: 'pipeline', title: "Fill next week's pipeline", members: ['naina', 'tara', 'sachin'], accountId: null, sub: 'List Builder leads, with Inbound Responder and Outbound Prospector',
    match: /\b(fill|build|grow)\b.*\bpipeline\b|\bpipeline\b.*\bnext week\b/i },
]
export const playbookById = id => PLAYBOOKS.find(p => p.id === id) || null
// The job a teammate added inline takes: their first Explore role, else a custom job named for what they do.
const HIRE_ROLE = { naina: 'lead-scoring', meera: 'compete', kabir: null, zoya: null }

/* Freeform goals: teammates by keywords, in TEAM order. A goal that names an account but fits nobody starts with the account owner. */
const WORDS = {
  isha: /\b(renew\w*|churn|usage|customers?|expansion|upsell|qbr)\b/i,
  gagan: /\b(deals?|accounts?|negotiat\w*|stalled|quiet|win back|rescue|save|close)\b/i,
  arjun: /\b(forecast|crm|close date|quarter|hygiene)\b/i,
  sachin: /\b(outbound|prospect\w*|emails?|draft|reach out|pipeline)\b/i,
  tara: /\b(inbound|demo requests?|website|forms?)\b/i,
  naina: /\b(scor\w*|icp|lists?|leads?|lookalikes?)\b/i,
  meera: /\b(competit\w*|rivals?|rfp|objections?|security|technical|demo)\b/i,
  neel: /\b(meetings?|calendar|follow[- ]?ups?|schedul\w*|prep)\b/i,
  kabir: /\b(quotes?|pricing|discount|price)\b/i,
  zoya: /\b(invoices?|payments?|collect\w*|overdue)\b/i,
  rohan: /\b(posts?|content|linkedin|social|coach\w*)\b/i,
  vad: /\b(team|board|investors?|hiring plan)\b/i,
}
// Home routes a multi-step goal here: a playbook, or 'save/rescue/win back/prep me for' + an account.
export const isTeamGoal = text => !!playbookFor(text) || (/\b(save|rescue|win back|prep me for)\b/i.test(text) && !!accountIn(text))
const playbookFor = text => PLAYBOOKS.find(p => p.match.test(text || '')) || null

/* ---------- A new thread ---------- */
const msg = (m) => ({ id: newId('msg'), createdAt: now(), ...m })
// Who a goal needs, before checking who is hired. { playbook, title, needed, accountId }.
function planGoal(text) {
  const pb = playbookFor(text)
  if (pb) return { playbook: pb.id, title: pb.title, needed: pb.members, accountId: pb.accountId }
  const accountId = accountIn(text)
  const needed = TEAM.filter(t => WORDS[t.id]?.test(text)).map(t => t.id).slice(0, 3)
  return { playbook: 'free', title: text.trim().replace(/[.?]+$/, '').slice(0, 80), needed, accountId }
}
const hiredIn = (s, ids) => ids.filter(id => isHired(s, id))

/* newThread(state, goal, { members?, leadId?, context? }): the TeamThread to create. members (Loop in) skips the keyword pick.
   context: { from, text } seeds the thread with the line it was looped in from. Asks first: who to add (a needed teammate you have not
   hired: Add or Go on without), then who to loop in (a goal that fits fewer than 2). Then the script starts. */
export function newThread(s, goal, o = {}) {
  const p = o.members ? { playbook: 'free', title: o.title || goal, needed: o.members, accountId: accountIn(goal + ' ' + (o.context?.text || '')) } : planGoal(goal)
  // Nothing fits: the account's usual owner leads (Renewals Manager for a customer, else Deal Manager), or Deal Manager, or whoever you hired first. They ask who to loop in.
  if (!p.needed.length) { const pick = [p.accountId && customerOf(p.accountId)?.seats ? 'isha' : 'gagan', ...hiredAll(s)].find(id => isHired(s, id)); p.needed = pick ? [pick] : [] }
  const t = {
    id: newId('thr'), createdAt: now(), ownerId: s.user?.Id, title: p.title, goal, playbook: p.playbook, accountId: p.accountId || null,
    memberIds: [], leadId: o.leadId || p.needed[0] || null, leadWant: o.leadId || p.needed[0] || null, asks: p.needed.filter(id => !isHired(s, id)), want: p.needed,
    messages: [msg({ role: 'user', text: goal })], script: [], step: 0, status: 'asking', nextAt: null, working: [], live: null, handoffs: [],
  }
  if (o.context) t.messages = [msg({ role: 'mate', k: 'context', from: o.context.from, text: o.context.text ? `Here's where I am: ${o.context.text}` : `I'm on ${o.context.job || 'this'}. Looping in the team.` })]
  return advance(s, { ...t, memberIds: hiredIn(s, p.needed) })
}

// The next ask, or the script once nothing is left to ask. Called on create and after each answer.
export function advance(s, t) {
  const want = t.leadWant || t.leadId, lead = t.memberIds.includes(want) ? want : t.memberIds[0] || null
  t = { ...t, leadId: lead || want }
  if (t.asks.length) {
    const id = t.asks[0], who = TEAMMATE[id]
    const open = t.messages.some(m => m.k === 'hire' && m.ask === id && m.picked == null)
    if (open) return t
    return { ...t, messages: [...t.messages, msg({ role: 'mate', k: 'hire', from: lead && lead !== id ? lead : null, ask: id,
      text: `${T(id)} isn't on your team yet. ${who.role}: ${who.job.toLowerCase()}.`,
      options: [{ value: 'add', label: `Add ${T(id)}`, sub: `${T(id)} joins your team and this thread` }, { value: 'skip', label: `Go on without ${T(id)}` }] })] }
  }
  if (!t.memberIds.length) return { ...t, status: 'done', messages: [...t.messages, msg({ role: 'system', text: 'Nobody on your team can take this yet. Add a teammate from ⋯.' })] }
  // Fewer than 2: the lead asks who to loop in, from the teammates you have hired (lettered choices).
  if (t.memberIds.length < 2 && !t.messages.some(m => m.k === 'who')) {
    const others = (hiredAll(s)).filter(id => !t.memberIds.includes(id)).slice(0, 5)
    if (others.length) return { ...t, messages: [...t.messages, msg({ role: 'mate', k: 'who', from: lead,
      text: t.playbook === 'free' && !t.want.length ? "I'm not sure who else fits this. Who should I loop in?" : 'Who should I loop in on this?',
      options: others.map(id => ({ value: id, label: T(id), sub: TEAMMATE[id].role })) })] }
  }
  if (t.messages.some(m => (m.k === 'who' || m.k === 'hire') && m.picked == null)) return t
  const script = buildScript(s, t)
  return { ...t, status: 'working', script: [...t.script, ...script], nextAt: new Date(Date.now() + (script[0]?.wait || 600)).toISOString() }
}
export const hiredAll = s => TEAM.map(t => t.id).filter(id => isHired(s, id))

/* An answer to an ask. 'add': the teammate joins your team (a new job, quietly: no first meeting run) and the thread.
   'skip': the thread goes on without them. A teammate id ('who'): they join the thread. Returns { thread, hire? } for the store. */
export function answer(s, t, msgId, value) {
  const m = t.messages.find(x => x.id === msgId)
  if (!m || m.picked != null) return { thread: t }
  let n = { ...t, messages: t.messages.map(x => x.id === msgId ? { ...x, picked: value } : x) }
  let hire = null
  if (m.k === 'hire') {
    n = { ...n, asks: n.asks.filter(id => id !== m.ask) }
    if (value === 'add') { hire = hireJob(m.ask); n = { ...n, memberIds: [...new Set([...n.memberIds, m.ask])] } }
  } else if (m.k === 'who' && TEAMMATE[value]) n = { ...n, memberIds: [...new Set([...n.memberIds, value])] }
  // Members keep the goal's order (lead first), so an added teammate sits where the playbook puts them.
  const at = id => { const i = (n.want || []).indexOf(id); return i < 0 ? 99 : i }
  n = { ...n, memberIds: [...n.memberIds].sort((x, y) => at(x) - at(y)) }
  return { thread: n, hire }
}
// The Agent a teammate added inline gets: their first Explore role, else a custom job named for what they do.
function hireJob(tid) {
  const t = TEAMMATE[tid], role = TEMPLATES.find(x => x.id === (HIRE_ROLE[tid] ?? rolesOf(tid)[0]?.id))
  return { id: newId('agt'), agent: { kind: 'custom', name: role ? role.title : t.job, status: 'running', schedule: role?.schedule || 'On demand', prompt: role?.desc || t.persona,
    templateId: role?.id, teammateId: tid, needs: role?.needs || [], tools: DEFAULT_TOOLS, color: role ? CAT_COLOR[role.cat] : t.color, counts: { runs: 0 }, fromThread: true } }
}

/* ---------- The script ---------- */
// Pace (ms before a step lands): a status line reads quickly, a teammate's piece takes a moment of work.
const W = { plan: 900, status: 1300, also: 700, piece: 2600, quick: 1400, outcome: 2400, learn: 1700 }
const st = (from, to, text, what, working, o = {}) => ({ k: 'status', from, to, text, what, working, wait: o.wait || W.status, spend: o.spend, ...o })
const say = (from, text, lines, working, wait = W.piece, o = {}) => ({ k: 'piece', from, text, lines, working, wait, ...o })

function buildScript(s, t) {
  const has = id => t.memberIds.includes(id), L = t.leadId
  if (t.playbook === 'brightline') return brightline(s, t, has, L)
  if (t.playbook === 'acme') return acme(s, t, has, L)
  if (t.playbook === 'pipeline') return pipeline(s, t, has, L)
  return freeform(s, t, has, L)
}
const others = (t, L) => t.memberIds.filter(id => id !== L)
const andList = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1)
const me = s => s.user?.FirstName || (s.user?.Name || '').split(' ')[0] || 'Ben'
const stageDays = o => o?.LastStageChangeDate ? dayDiff(o.LastStageChangeDate) : null
const crmOf = s => ['Salesforce', 'HubSpot', 'Pipedrive', 'Attio'].find(n => s.connected?.[n]) || 'your CRM'

function plan(L, text, first) { return { k: 'plan', from: L, text, working: [L], wait: W.plan, spend: L, what: first } }
function learn(from, key, text) { return { k: 'learn', from, text: 'Noted for next time: ' + text, working: [], wait: W.learn, learn: { key, text } } }

// (a) Save the Brightline renewal: Renewals Manager leads, Deal Manager has the deal, Outbound Prospector drafts. Ends with a draft to Ines that waits for approval.
function brightline(s, t, has, L) {
  const c = customerOf(A.brightline), o = opportunityById(s, O.o5), ines = personById(P.p7)
  const out = [], drafter = has('sachin') ? 'sachin' : L
  const helpers = others(t, L).map(T)
  out.push(plan(L, `I'll take this.${helpers.length ? ` I'm looping in ${andList(helpers)}.` : ''} You approve anything that leaves Raya.`, 'Save the Brightline renewal'))
  if (has('gagan') && L !== 'gagan') out.push(st(L, 'gagan', `${T(L)} is asking ${T('gagan')} for the Brightline deal…`, 'Brightline deal', [L, 'gagan'], { spend: 'gagan' }))
  out.push(st(L, L, `${T(L)} is pulling Brightline's usage…`, 'Brightline usage', has('gagan') && L !== 'gagan' ? [L, 'gagan'] : [L], { wait: W.also }))
  const [was, nowA] = c.active
  out.push(say(L, `Brightline's usage is down.`, [`${nowA} of ${c.seats} seats were active this month, down from ${was} last month.`,
    `${plural(c.escalations, 'support case')} ${c.escalations === 1 ? 'is' : 'are'} escalated.`, `The renewal is on ${fmtDate(c.renewalDate)}, in ${plural(c.renewIn, 'day')}.`],
    has('gagan') && L !== 'gagan' ? ['gagan'] : []))
  if (has('gagan')) {
    const who = 'gagan', days = stageDays(o)
    out.push(say(who, o ? `The deal is ${o.Name}.` : `Your CRM is not connected, so I can't see the deal yet.`,
      o ? [`${o.StageName}, ${money(o.Amount)}${days != null ? `, ${plural(days, 'day')} in stage` : ''}.`, `${displayName(ines)}, the champion, moved to ${ines.Title}. The budget owner may have changed.`] : undefined, [], W.quick))
  }
  const by = has('gagan') ? 'gagan' : L
  if (drafter !== L) out.push(st(by, drafter, `${T(by)} is sending this to ${T(drafter)} to draft…`, 'Draft to Ines', [drafter], { spend: drafter }))
  const draft = { whoId: P.p7, whatId: A.brightline, toAddress: ines.Email, subject: 'Before your renewal',
    body: `Hi ${firstName(ines)},\n\nCongratulations on the move to ${ines.Title}.\n\nYour renewal is on ${fmtDate(c.renewalDate)}. Active seats went from ${was} to ${nowA} this month, and I'd like to help your newer reps get set up before then.\n\nWho owns the renewal budget now? Happy to set up a call with them and you.\n\n${me(s)}` }
  out.push({ k: 'outcome', from: drafter, text: `Drafted a check-in to ${firstName(ines)} on the seat dip and who owns the budget now. It waits for your approval.`, working: [], wait: W.outcome, outcome: { kind: 'draft', draft } })
  out.push(learn(L, 'thread:brightline:budget', `${displayName(ines)} leads RevOps at Brightline now, so the renewal budget may sit with her. I'll confirm it before the next renewal.`))
  return out
}

// (b) Prep me for the Acme negotiation: Deal Manager leads, Demo Engineer has the calls, Forecast Analyst the record. Ends with a CRM update that waits for approval.
function acme(s, t, has, L) {
  const o = opportunityById(s, O.o1), call = CALL_NOTES.find(c => c.WhatId === A.acme), mail = EMAIL_MESSAGES.find(m => m.RelatedToId === O.o1)
  const out = [], rec = has('arjun') ? 'arjun' : L, crm = crmOf(s)
  const helpers = others(t, L).map(T)
  out.push(plan(L, `I'll run point.${helpers.length ? ` I'm looping in ${andList(helpers)}.` : ''} Any change waits for your approval before it reaches ${crm}.`, 'Prep the Acme negotiation'))
  if (has('meera') && L !== 'meera') out.push(st(L, 'meera', `${T(L)} is asking ${T('meera')} what Acme pushed back on…`, 'Acme objections', ['meera'], { spend: 'meera' }))
  if (has('arjun') && L !== 'arjun') out.push(st(L, 'arjun', `${T(L)} is looping in ${T('arjun')} on the close date…`, 'Acme close date', has('meera') ? ['meera', 'arjun'] : ['arjun'], { spend: 'arjun', wait: W.also }))
  const term = o?.activity?.find(x => x.TaskSubtype === 'Call')?.Subject
  if (has('meera')) out.push(say('meera', 'Here is what Acme said on calls.', [term, call?.raya?.objection && `Their objection: "${call.raya.objection}"`, call?.raya?.quote && `${whoName(call.WhoId)}: "${call.raya.quote}"`].filter(Boolean), has('arjun') ? ['arjun'] : []))
  const days = stageDays(o)
  out.push(say(rec, o ? `${o.Name} is in ${o.StageName}.` : `Your CRM is not connected, so I can't see the deal yet.`, o ? [`${money(o.Amount)}${days != null ? `, ${plural(days, 'day')} in stage` : ''}, closing ${fmtDate(o.CloseDate)}.`,
    mail && `${whoName(personByEmailId(mail.FromAddress))} wrote ${rel(mail.MessageDate)}: "${mail.TextBody}"`, mail && `The close date won't hold.`].filter(Boolean) : undefined, [L], has('meera') ? W.quick : W.piece))
  const roles = (o?.contactRoles || []).map(r => `${whoName(r.ContactId)} (${personById(r.ContactId)?.Title || 'no title'}): ${(roleOf(r) || 'no role').toLowerCase()}.`)
  if (o) out.push(say(L, 'Who decides on their side:', [...roles, o.NextStep && `Next step: ${o.NextStep}.`].filter(Boolean), [], W.quick))
  const value = inDays(CLOSE_IN[O.o1] + 14)
  if (rec !== L) out.push(st(L, rec, `${T(L)} is asking ${T(rec)} to write up the change…`, 'CRM update', [rec], { wait: W.also }))
  out.push({ k: 'outcome', from: rec, text: `I'd move the close date by 2 weeks, to ${fmtDate(value)}. Nothing reaches ${crm} until you approve.`, working: [], wait: W.outcome,
    outcome: { kind: 'update', item: { field: 'CloseDate', value, whatId: O.o1, evidenceId: mail?.Id, quote: mail?.TextBody } } })
  out.push(learn(L, 'thread:acme:security', `Acme procurement will not move until security signs off, and ${whoName(P.p2)} owns the security pack.`))
  return out
}
const personByEmailId = email => [...CONTACTS, ...LEADS].find(p => (p.Email || '').toLowerCase() === (email || '').toLowerCase())?.Id || null

// (c) Fill next week's pipeline: List Builder leads and scores, Inbound Responder has the inbound, Outbound Prospector drafts. Ends with a draft that waits for approval.
function pipeline(s, t, has, L) {
  const out = [], drafter = has('sachin') ? 'sachin' : L
  const top = LEADS.filter(l => (l.raya?.fitScore || 0) >= 85).sort((a, b) => b.raya.fitScore - a.raya.fitScore)
  const web = INBOUND.map(personById).filter(p => p && p.Company)
  const helpers = others(t, L).map(T)
  out.push(plan(L, `I'll rank who fits best.${helpers.length ? ` I'm looping in ${andList(helpers)}.` : ''} You approve before anything sends.`, "Fill next week's pipeline"))
  if (has('tara') && L !== 'tara') out.push(st(L, 'tara', `${T(L)} is asking ${T('tara')} for the latest inbound…`, 'Inbound leads', [L, 'tara'], { spend: 'tara' }))
  out.push(st(L, L, `${T(L)} is scoring your leads…`, 'Lead scores', has('tara') && L !== 'tara' ? [L, 'tara'] : [L], { wait: W.also }))
  if (has('tara')) out.push(say('tara', `${plural(web.length, 'lead')} came in from the website.`, web.map(p => `${displayName(p)}, ${p.Title}, ${p.Company}.`), [L]))
  out.push(say(L, `${plural(top.length, 'lead')} score 85 or above.`, top.map(l => `${displayName(l)}, ${l.Company}: ${l.raya.fitScore}. ${l.raya.fitReason}.`), [], has('tara') ? W.quick : W.piece))
  const d = top[0]
  if (drafter !== L) out.push(st(L, drafter, `Sending ${firstName(d)} to ${T(drafter)} to draft…`, `Draft to ${firstName(d)}`, [drafter], { spend: drafter }))
  const why = d.raya.fitReason.replace(/^\w/, c => c.toLowerCase())
  const draft = { whoId: d.Id, toAddress: d.Email, subject: `${d.Company}: ${d.raya.fitReason}`,
    body: `Hi ${firstName(d)},\n\nSaw that ${d.Company} is making its ${why}.\n\n${s.pitch || ''}\n\nWorth a call next week?\n\n${me(s)}` }
  out.push({ k: 'outcome', from: drafter, text: `Drafted a first email to ${displayName(d)}, the top score. It waits for your approval.`, working: [], wait: W.outcome, outcome: { kind: 'draft', draft } })
  const twin = web.find(p => LEADS.some(l => l.Id !== p.Id && l.Company === p.Company && l.raya?.fitScore))
  const other = twin && LEADS.find(l => l.Id !== twin.Id && l.Company === twin.Company && l.raya?.fitScore)
  if (twin) out.push(learn(L, 'thread:pipeline:' + twin.Company, `${twin.Company} showed up twice. ${displayName(twin)} came in from the website and ${displayName(other)} is on your list at ${other.raya.fitScore}. I'll work them as 1 account.`))
  return out
}

/* Freeform: the lead plans, asks each teammate for their piece of the account (or their latest run), then 1 outcome: a draft to the
   account's first contact when the goal names an account, else nothing leaves Raya and nothing waits. */
function freeform(s, t, has, L) {
  const out = [], acc = t.accountId ? accountById(t.accountId) : null, mates = others(t, L)
  out.push(plan(L, `I'll take this.${mates.length ? ` I'm looping in ${andList(mates.map(T))}.` : ''} You approve anything that leaves Raya.`, t.title))
  mates.forEach((id, i) => out.push(st(L, id, `${T(L)} is asking ${T(id)} for ${topicOf(id, acc)}…`, topicOf(id, acc), i ? [mates[i - 1], id] : [L, id], { spend: id, wait: i ? W.also : W.status })))
  mates.forEach((id, i) => { const f = factFor(s, id, acc); out.push(say(id, f.text, f.lines, mates.slice(i + 1, i + 2), i ? W.quick : W.piece)) })
  const f = factFor(s, L, acc)
  out.push(say(L, f.text, f.lines, [], W.quick))
  const who = acc && CONTACTS.find(c => c.AccountId === acc.Id && c.Email)
  if (who) {
    const drafter = has('sachin') ? 'sachin' : L
    if (drafter !== L && !mates.includes('sachin')) out.push(st(L, drafter, `Sending this to ${T(drafter)} to draft…`, `Draft to ${firstName(who)}`, [drafter], { spend: drafter }))
    out.push({ k: 'outcome', from: drafter, text: `Drafted a note to ${displayName(who)}. It waits for your approval.`, working: [], wait: W.outcome,
      outcome: { kind: 'draft', draft: { whoId: who.Id, whatId: acc.Id, toAddress: who.Email, subject: `${acc.Name} and next steps`,
        body: `Hi ${firstName(who)},\n\nI want to make sure what we proposed still fits what ${acc.Name} needs.\n\nWould a short call next week help, or is there someone else I should talk to?\n\n${me(s)}` } } })
    const risk = riskOf((s.opps || []).find(o => o.AccountId === acc.Id && !o.IsClosed))
    const quote = CALL_NOTES.find(c => c.WhatId === acc.Id)?.raya?.quote
    if (risk || quote) out.push(learn(L, 'thread:free:' + acc.Id, risk ? `${acc.Name}: ${risk.title.replace(/^\w/, c => c.toLowerCase())}. ${risk.why}` : `${acc.Name}: "${quote}"`))
  } else out.push({ k: 'piece', from: L, text: "That's what we have. Nothing here needs your approval.", working: [], wait: W.quick })
  return out
}
// A deal's first open risk (state opps keep them on raya.risks).
const riskOf = o => (o?.raya?.risks || o?.risks || []).find(r => !r.resolved) || null
// 'Limon Industries' to "Limon Industries'", 'Acme Corp' to "Acme Corp's".
const poss = name => /s$/i.test(name) ? name + "'" : name + "'s"
const TOPIC = { isha: 'usage and renewal', gagan: 'the deal', arjun: 'the close date', sachin: 'the contacts', tara: 'inbound', naina: 'fit', meera: 'what they said on calls',
  neel: 'the next meeting', kabir: 'the price', zoya: 'invoices', rohan: 'call notes', vad: 'the big picture' }
const topicOf = (id, acc) => acc ? `${poss(acc.Name)} ${TOPIC[id].replace(/^the /, '')}` : 'their latest work'

// 1 teammate's piece about an account, from seed data and state. No account: their latest run's headline.
function factFor(s, id, acc) {
  if (!acc) {
    const run = jobsOf(s, id).flatMap(a => agentRunLog(s, a.id).slice(0, 1)).sort((x, y) => Date.parse(y.at) - Date.parse(x.at))[0]
    return { text: run?.output?.headline || "I have nothing on this in my jobs yet." }
  }
  const o = (s.opps || []).find(x => x.AccountId === acc.Id && !x.IsClosed), name = acc.Name
  const c = customerOf(acc.Id), call = CALL_NOTES.find(x => x.WhatId === acc.Id), people = CONTACTS.filter(x => x.AccountId === acc.Id)
  const meet = MEETINGS.filter(e => e.WhatId === acc.Id && Date.parse(e.StartDateTime) > Date.now()).sort((a, b) => Date.parse(a.StartDateTime) - Date.parse(b.StartDateTime))[0]
  switch (id) {
    case 'isha': return c?.seats ? { text: `${name} is a customer.`, lines: [`${c.active[1]} of ${c.seats} seats active this month, ${c.active[0]} last month.`, c.renewalDate && `Renews on ${fmtDate(c.renewalDate)}.`].filter(Boolean) } : { text: `${name} isn't a customer yet, so there's no usage to read.` }
    case 'gagan': return o ? { text: `${o.Name} is in ${o.StageName}, ${money(o.Amount)}.`, lines: [o.NextStep && `Next step: ${o.NextStep}.`, riskOf(o) && `Risk: ${riskOf(o).title}. ${riskOf(o).why}`].filter(Boolean) } : { text: `No open deal with ${name}.` }
    case 'arjun': return o ? { text: `${o.Name} closes ${fmtDate(o.CloseDate)}.`, lines: stageDays(o) != null ? [`${plural(stageDays(o), 'day')} in ${o.StageName}.`] : undefined } : { text: `Nothing on ${name} in the forecast.` }
    case 'sachin': return people.length ? { text: `${plural(people.length, 'contact')} at ${name}.`, lines: people.map(p => `${displayName(p)}, ${p.Title}.`) } : { text: `No contacts at ${name} yet.` }
    case 'meera': case 'rohan': return call ? { text: `From the ${call.Subject} call:`, lines: [call.raya.quote && `"${call.raya.quote}"`, call.raya.objection && `Objection: "${call.raya.objection}"`].filter(Boolean) } : { text: `No recorded calls with ${name}.` }
    case 'neel': return meet ? { text: `Next meeting: ${meet.Subject}, ${fmtShortDay(meet.StartDateTime)}.` } : { text: `No meeting with ${name} on the calendar.` }
    case 'tara': { const inb = INBOUND.map(personById).filter(p => p && (p.AccountId === acc.Id || p.raya?.accountId === acc.Id)); return inb.length ? { text: `Inbound from ${name}: ${inb.map(displayName).join(', ')}.` } : { text: `No inbound from ${name}.` } }
    case 'naina': return acc.raya?.fitScore ? { text: `${name} scores ${acc.raya.fitScore} on fit.` } : { text: `No fit score for ${name}.` }
    case 'kabir': return o ? { text: `${money(o.Amount)} on the table. No quote on file yet.` } : { text: `No quote for ${name}.` }
    case 'zoya': return { text: `No invoices for ${name} in your data.` }
    case 'vad': { const all = (s.opps || []).filter(x => x.AccountId === acc.Id && !x.IsClosed); return { text: `Open pipeline at ${name}: ${money(all.reduce((k, x) => k + (x.Amount || 0), 0))} across ${plural(all.length, 'deal')}.` } }
    default: return { text: `Nothing on ${name} yet.` }
  }
}

/* ---------- Reading a thread ---------- */
export const threadsOf = s => Array.isArray(s?.threads) ? s.threads : []
export const threadById = (s, id) => threadsOf(s).find(t => t.id === id) || null
// The outcome a thread waits on: its draft or CRM update, with whether it still waits.
export function outcomeOf(s, t) {
  const m = [...(t?.messages || [])].reverse().find(x => x.outcome?.id)
  if (!m) return null
  const rec = m.outcome.kind === 'draft' ? (s.drafts || []).find(d => d.id === m.outcome.id) : (s.reviewItems || []).find(u => u.id === m.outcome.id)
  return { ...m.outcome, msg: m, rec, waiting: !!rec && rec.status === 'pending' }
}
// A member's face state in a thread: working, waiting on your approval (the outcome's teammate), done, else resting.
function mateState(s, t, id) {
  if (t.status === 'working' && (t.working || []).includes(id)) return 'working'
  const o = outcomeOf(s, t)
  if (o?.waiting && o.msg.from === id) return 'waiting'
  return t.status === 'done' ? 'done' : 'resting'
}
// Every hand-off across threads, newest first, for Teammates > Runs: { h, t }.
export const allHandoffs = s => threadsOf(s).flatMap(t => (t.handoffs || []).map(h => ({ h, t }))).sort((x, y) => Date.parse(y.h.createdAt) - Date.parse(x.h.createdAt))
// A follow-up line in a finished thread: a new round with the same teammates.
export function nextRound(s, t, text) {
  const pb = playbookFor(text)
  const r = { ...t, playbook: pb?.id || 'free', accountId: pb?.accountId ?? accountIn(text) ?? t.accountId, title: t.title }
  const script = buildScript(s, r)
  return { ...t, playbook: r.playbook, accountId: r.accountId, status: 'working', script: [...t.script, ...script], nextAt: new Date(Date.now() + (script[0]?.wait || 600)).toISOString() }
}

// A thread's teammates and its 1 line in a list. Moved from pages/TeamThread.jsx (23 Oct 2026, performance pass): the sidebar uses them.
export const threadMateOf = (s, id) => withAlias(s, TEAMMATE[id])
// A thread's line in a list: who hands to whom right now, else what it waits on.
export function threadLine(s, t) {
  if (t.status === 'working' && t.live) return `${nameOf(s, TEAMMATE[t.live.from])} → ${nameOf(s, TEAMMATE[t.live.to])} · ${t.live.what}`
  if (t.status === 'working') return 'Working now'
  if (t.status === 'asking') return 'Asks you 1 thing'
  if (t.status === 'stopped') return 'Stopped: out of credits'
  return outcomeOf(s, t)?.waiting ? 'Waits for your approval' : 'Done'
}
export const threadMates = (s, t) => t.memberIds.map(id => ({ t: threadMateOf(s, id), state: mateState(s, t, id) }))
