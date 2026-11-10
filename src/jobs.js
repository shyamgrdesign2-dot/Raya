// First-run jobs (Proposed). Research is simulated: every step and output restates seed facts from data.js.
// A run stores its result on the chat message, and progress is worked out from message.startedAt, so a reload resumes it.
// Imports data.js, model.js, connect.js, time.js and calendar.js only, never a page or component module, so the store can import it.
// Records are found by id through model.js, never joined by name (DATA_MODEL section 3).
import {
  ACCOUNTS, CALL_NOTES, CONTACTS, CUSTOMERS, DESIGN_PARTNERS, ICP, INBOUND, INVESTORS, JOBS, MEETINGS, NEEDS, NEED_LABEL, ONBOARDING_PLAN, OPP_MOVES, OTHER_CONTACTS, PAST_OPPS,
  PROSPECTS, PROSPECT_SETS, SEED_ENROLLMENTS, SEED_REVIEW_ITEMS, SEQUENCES, SIGNALS, SOCIAL, STAGES, STALL_MIN_HISTORY, TEMPLATES, WAITLIST, seedOpps,
} from './data'
import {
  RUN_LEAD_IDS, accountById, accountIdOf, accountName, activityKind, activityText, activityTime, agentRunLog, attendeesOf, changeOf, companyOf,
  companyProfile, currentUserId, customerOf, displayName, draftById, draftEmail, emailVerified, employeesOf, firstName, fmtCount, isGoodFit, isOpenTask,
  meetingTasks, newId, oppStatus, openStageOf, outboundRuns, personById, recipientOf, reviewSource, reviewValue, roleOf, runLead, signalsFor, stageMeta,
  stanceOf, taskAssignee, userName, whoName, signalWhen,
} from './model'
import { appFor, has, holdsNeed, missingNeeds, visibleAccounts } from './connect'
import { atTime, dayDiff, dayMonth, fmtDate, fmtShortDay, fmtTime, isToday, isTomorrow, noonOf, now, ymd } from './time'
import { meetingRows } from './calendar'
// Signal-grounded drafts (Proposed, 18 Oct 2026, after Unify's drafts): prospectDraft's body. signals.js imports no page or store.
import { groundedEmail } from './signals'
import { fmtMoneyShort } from './locale'

export const STEP_MS = 800

const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`
// Same format as money in components/ui.jsx: $420K, $1.2M.
// Workspace currency (locale.js, 9 Nov 2026): $45K, ₹45K, €1.2M.
export const money = fmtMoneyShort
// Same rule as Opportunities: an open deal's unresolved risks.
const risksOf = o => !o.IsClosed ? (o.raya?.risks || []).filter(r => !r.resolved) : []
const fitScore = a => a?.raya?.fitScore ?? 0

// Verified Good Fit contacts at the account, revenue and tech leaders first.
const TOP = /Chief|CTO|CEO|CRO/
function bestContact(accountId) {
  const ps = CONTACTS.filter(p => p.AccountId === accountId && isGoodFit(p) && emailVerified(p))
  return ps.find(p => TOP.test(p.Title || '')) || ps[0] || null
}

// The subject follows the signal type. No signal: a neutral subject.
function subjectFor(sig, a) {
  if (!sig) return `Quick idea for ${a.Name}`
  if (sig.type === 'Funding') { const m = /Series [A-Z]/.exec(sig.text); return m ? `Congrats on the ${m[0]}` : 'Congrats on the raise' }
  return { 'Leadership change': 'Congrats on the new role', Headcount: 'Your growing sales team', Earnings: 'Your Q3 earnings call', Hiring: 'Your open RevOps roles' }[sig.type] || `Quick idea for ${a.Name}`
}

/* brief_email: input { whatId } (an Account Id). The draft quotes the seed signal and the user's pitch line, nothing else.
   Result: { kind, whatId, steps, brief: { industry, employees, website, signalId, contact: { whoId, why } | null }, draft: Draft | null }. */
function briefEmail({ whatId }, state) {
  const a = accountById(whatId), sig = signalsFor(a.Id)[0] || null, c = bestContact(a.Id)
  const pitch = state.pitch
  return {
    kind: 'brief_email', whatId: a.Id,
    steps: [
      `Read ${a.Website}: ${a.Industry}, ${fmtCount(a.NumberOfEmployees)} employees.`,
      sig ? `Checked news and funding: 1 signal. ${sig.text}` : 'Checked news and funding: no new signals in the sample data.',
      c ? `Found the best contact: ${displayName(c)}, ${c.Title}. ${c.raya?.fitReason}.` : `No verified contact at ${a.Name} in the sample data.`,
      c ? 'Drafted a first email.' : 'Saved the brief.',
    ],
    brief: { industry: a.Industry, employees: a.NumberOfEmployees, website: a.Website, signalId: sig?.id || null, contact: c && { whoId: c.Id, why: c.raya?.fitReason || '' } },
    draft: c && {
      id: newId('drf'), origin: 'job', jobId: 'brief_email', whoId: c.Id, whatId: a.Id, toAddress: c.Email || '', pitch,
      subject: subjectFor(sig, a),
      body: `Hi ${firstName(c)},\n\n${sig ? `I saw this about ${a.Name}: ${sig.text}\n\n` : ''}${pitch}\n\nWorth 30 minutes next week?\n\n${state.user?.Name || ''}`,
    },
  }
}

// lookalike: input { whatId }. ICP accounts (fit ICP.fitMin or above, the 1 ICP) closest in size (log scale), ties broken by fit. Seed facts only.
// Result: { kind: 'list', whatId, title, steps, rows: [{ whatId, reason }] }.
function lookalike({ whatId }) {
  const base = accountById(whatId), dist = a => Math.abs(Math.log(a.NumberOfEmployees) - Math.log(base.NumberOfEmployees))
  const pool = ACCOUNTS.filter(a => fitScore(a) >= ICP.fitMin && a.Id !== base.Id)
  const top = [...pool].sort((x, y) => dist(x) - dist(y) || fitScore(y) - fitScore(x)).slice(0, 5)
  return {
    kind: 'list', whatId: base.Id, title: `Companies like ${base.Name}`,
    steps: [`Read ${base.Website}: ${base.Industry}, ${fmtCount(base.NumberOfEmployees)} employees.`, `Compared ${pool.length} companies in the sample data on size and ICP fit.`, `Ranked the top ${top.length}.`],
    rows: top.map(a => ({ whatId: a.Id, reason: `${a.Industry} · ${fmtCount(a.NumberOfEmployees)} employees · ICP fit ${fitScore(a)}` })),
  }
}

// signals: no input. Every seed signal, with its next step. Rows name the signal and its account: { signalId, whatId }.
function signals() {
  return {
    kind: 'signals',
    steps: [`Checked news, funding and hiring for ${ACCOUNTS.length} companies.`, `Found ${plural(SIGNALS.length, 'signal')}.`, 'Matched a next step to each.'],
    rows: SIGNALS.map(s => ({ signalId: s.id, whatId: s.whatId })),
  }
}

// pipeline_risk: input { source: 'sample' | 'crm' }. Sample reads the seed deals and never counts as a first win.
// CRM reads state.opps, which connectResult imported when the CRM connected. The rows are a snapshot of this run.
function pipelineRisk({ source }, state) {
  const crm = source === 'crm', app = crm ? appFor(state, 'crm') : null
  // The CRM's sign-in expired: the run starts, and its 1st step (reading the deals) fails with the reason and the fix.
  if (crm && state.conn?.[app]?.status === 'expired') return { kind: 'risks', source: 'crm', crm: app, rows: [],
    steps: [`Read your open deals in ${app}.`, 'Checked the activity behind each deal.', 'Ranked the deals at risk.'],
    fail: { at: 0, reason: `${app} sign-in expired, so Raya could not read your deals.`, need: 'crm', app } }
  const deals = crm ? state.opps || [] : seedOpps(), open = deals.filter(o => !o.IsClosed)
  const risky = open.filter(o => risksOf(o).length), n = risky.reduce((t, o) => t + risksOf(o).length, 0)
  return {
    kind: 'risks', source: crm ? 'crm' : 'sample', crm: app,
    steps: [crm ? `Read ${plural(open.length, 'open deal')} in ${app}.` : `Read ${plural(deals.length, 'sample deal')}.`, 'Checked the activity behind each deal.', n ? `Found ${plural(n, 'risk')} on ${plural(risky.length, 'deal')}.` : 'Found no open risks.'],
    rows: risky.map(o => ({ opportunityId: o.Id, whatId: o.AccountId, name: o.Name, amount: o.Amount, risks: risksOf(o).map(r => ({ id: r.id, title: r.title, why: r.why, evidence: r.evidence })) })),
  }
}

// template: input { templateId }. Try a pre-built agent on sample data before connecting what it needs (Agents > Explore).
function templateRun({ templateId }, state) {
  const t = TEMPLATES.find(x => x.id === templateId)
  return { kind: 'template', templateId, title: t?.title || 'Job', steps: ['Read the sample data.', `Ran ${t?.title || 'the job'}.`], output: templateOutput(templateId, state, { sample: true }) }
}

/* upsell_brief (Proposed, 18 Oct 2026, after Rox's "Pre-Meeting Upsell Strategy" workflow and the brief it emails, lzdEAqML-u8 @ 0:06
   to 0:51.5). input { whatId } (a customer Account). The brief follows Rox's sections: anchor, evidence, business outcomes, a 2-phase
   expansion (prove it in 1 team, then expand), objections with responses, talking points with proof lines, a word-for-word ask,
   success metrics and a bottom line, plus a human-review line. Every claim reads the account's seed (usage, the open deal, signals,
   call notes, the champion, the contract dates). What the seed does not hold says "Not in your data" (contract value, plan goals).
   The gate is Rox's "Stop if false" (@ 0:06): with no team outside Raya, no upsell deal and no usage growth, it says so and stays quiet.
   Items: { text, src: [{ kind, label, to }] }. kind matches components/Insights.jsx Sources. Nothing is sent to the customer. */
const NOT_IN_DATA = 'Not in your data'
const UPSELL_JOB = { id: 'upsell_brief', icon: 'signal', title: 'Write an upsell strategy brief before a customer meeting', outcome: 'A meeting plan: evidence, a 2-phase expansion, objections and the ask.', chip: 'Customer data', input: 'company', inputLabel: 'Customer', suggest: CUSTOMERS }
function upsellBrief({ whatId }, state) {
  const a = accountById(whatId), name = a?.Name || 'this company', cu = customerOf(whatId)
  const crm = (state.opps || []).length > 0, deals = (crm ? state.opps : seedOpps()).filter(o => !o.IsClosed && o.AccountId === whatId)
  const o = byAmount(deals)[0] || null, risk = o ? risksOf(o)[0] : null
  const sigs = signalsFor(whatId), cs = CALL_NOTES.filter(c => c.WhatId === whatId).map(c => ({ ...c.raya, title: c.Subject, who: whoName(c.WhoId), whoId: c.WhoId }))
  const ms = meetingRows(state).filter(m => m.whatId === whatId).sort(byAt)
  const meet = ms.find(m => m.state !== 'done' && Date.parse(m.at) > Date.now()) || null, last = [...ms].reverse().find(m => m.state === 'done') || null
  const acctTo = ACCOUNTS.some(x => x.Id === whatId) ? '/accounts/' + whatId : '/accounts'
  const dealSrc = o && { kind: 'deal', label: `${o.Name} · ${crm ? appFor(state, 'crm') || 'CRM' : 'sample deal'}`, to: '/opportunities/' + o.Id }
  const useSrc = { kind: 'notes', label: `${name} usage · sample data`, to: acctTo }
  const sigSrc = s => ({ kind: 'signal', label: `${s.type}: ${s.text}`, to: acctTo })
  const callSrc = c => ({ kind: 'call', label: `${c.title} · ${c.who}`, to: acctTo })
  const [was, is] = cu?.active || [null, null], seats = cu?.seats ?? null, hasUse = is != null && seats != null
  const trend = !hasUse ? '' : is === was ? 'flat on last month' : `${is > was ? 'up' : 'down'} from ${was} last month`
  const teams = cu?.teamsNotOnRaya || [], first = teams[0] || null, rest = teams.slice(1)
  const champ = cu?.champion || null, champP = champ && personById(champ.whoId)
  const comp = cs.find(c => c.competitor) || null, quote = cs.find(c => c.quote) || null
  const growing = hasUse && is > was, upsellDeal = !!o && /upsell|expansion/i.test(o.Name)
  const gate = { pass: teams.length > 0 || upsellDeal || growing,
    why: teams.length || upsellDeal || growing ? [teams.length && `${plural(teams.length, 'team')} not on Raya yet`, upsellDeal && `an open upsell deal`, growing && 'usage is growing'].filter(Boolean).join(', ') + '.'
      : `No team outside Raya, no upsell deal and usage is not growing. Raya would stay quiet before this meeting.` }
  const item = (text, src = []) => ({ text, src: src.filter(Boolean) })
  const anchor = [
    hasUse ? item(`${name} has ${is} of ${seats} seats active this month, ${trend}.`, [useSrc]) : item(`Usage: ${NOT_IN_DATA}. No seat or activity numbers on record for ${name}.`),
    cu?.wonDate && item(`Customer since ${fmtDate(cu.wonDate)}. The contract renews ${fmtDate(cu.renewalDate)}.`, [useSrc]),
    o && item(`Open deal: ${o.Name}, ${openStageOf(o)}, ${money(o.Amount)}.`, [dealSrc]),
  ].filter(Boolean)
  const evidence = [
    hasUse && item(`${is} of ${seats} seats active, ${trend}.`, [useSrc]),
    teams.length ? item(`Teams not on Raya yet: ${and(teams)}.`, [useSrc]) : cu ? item('Every team on record already uses Raya.', [useSrc]) : item(`Teams not on Raya yet: ${NOT_IN_DATA}.`),
    ...sigs.map(s => item(`${s.type}: ${s.text} (${signalWhen(s)})`, [sigSrc(s)])),
    ...cs.filter(c => c.quote).map(c => item(`${c.who} on ${c.title}: “${c.quote}”`, [callSrc(c)])),
    cu?.escalations ? item(`${plural(cu.escalations, 'open escalation')}.`, [useSrc]) : null,
    champ && item(`Champion: ${champ.name}${champP?.Title ? `, ${champP.Title}` : ''}${champ.left ? ', has left' : champ.changedRole ? ', changed roles' : ''}.`, [useSrc]),
    o?.NextStep && item(`Next step in the CRM: ${noStop(o.NextStep)}.`, [dealSrc]),
  ].filter(Boolean)
  const outcomes = [
    ...sigs.map(s => item(`${s.type === 'Headcount' ? 'Faster ramp for a growing team' : `Act on: ${lowerFirst(s.type)}`}. ${s.text}`, [sigSrc(s)])),
    ...cs.filter(c => c.theme).map(c => item(`${c.theme}. ${c.who} raised it on ${c.title}.`, [callSrc(c)])),
    item(`Goals from their company plan: ${NOT_IN_DATA}. Ask what they committed to this year.`),
  ]
  const phases = [
    { title: 'Phase 1: prove it in 1 team', lines: first ? [item(`Start with ${first}. 30 days, 2 to 3 jobs, numbers agreed before you start.`, [useSrc]),
      item(hasUse && is < was ? `Fix adoption first: active seats fell from ${was} to ${is}.` : 'Use the current seats as the baseline.', hasUse ? [useSrc] : [])]
      : [cu ? item('No team outside Raya is on record. Ask which team feels the pain most.', [useSrc]) : item(`Which team: ${NOT_IN_DATA}. Ask which team feels the pain most.`)] },
    { title: 'Phase 2: expand', lines: [
      item(rest.length ? `Roll out to ${and(rest)} once phase 1 hits its numbers.` : first ? `Roll out to the rest of ${name} once ${first} hits its numbers.` : 'Expand once phase 1 hits its numbers.', [useSrc]),
      cu?.renewalDate && item(`Fold it into the renewal on ${fmtDate(cu.renewalDate)}.`, [useSrc]),
      comp && item(`Replace ${comp.competitor} where it overlaps. It came up on ${comp.title}.`, [callSrc(comp)]),
    ].filter(Boolean) },
  ]
  const objections = [
    hasUse && is < was && { q: 'Usage is falling. Why add more?', a: `Agree. Phase 1 brings ${first || 'the pilot team'} up first. No new seats until the numbers move.`, src: [useSrc] },
    cu?.escalations && { q: `We still have ${plural(cu.escalations, 'open escalation')}.`, a: 'Name the owner and the date for each in the meeting. Close them before the expansion starts.', src: [useSrc] },
    champ && (champ.changedRole || champ.left) && { q: 'Who owns the budget now?', a: `Ask ${champ.name} directly.${o?.NextStep ? ` The deal's next step says the same: ${lowerFirst(noStop(o.NextStep))}.` : ''}`, src: [useSrc, dealSrc] },
    comp && { q: `“${comp.objection}”`, a: `Do not fight ${comp.competitor} today. Show the overlap in phase 2, with the cost side by side.`, src: [callSrc(comp)] },
    risk && { q: risk.title, a: `Raise it before they do. ${risk.why}`, src: [dealSrc] },
    { q: 'Will it send emails on its own?', a: 'No. A person reads and approves every draft before it goes out.', src: [] },
  ].filter(Boolean).map(x => ({ ...x, src: x.src.filter(Boolean) }))
  const points = [
    hasUse && { t: 'Lead with what they already use.', proof: `${is} of ${seats} seats active this month.`, src: [useSrc] },
    sigs[0] && { t: 'Tie it to what is changing at the company.', proof: sigs[0].text, src: [sigSrc(sigs[0])] },
    quote && { t: 'Use their own words.', proof: `“${quote.quote}” ${quote.who}.`, src: [callSrc(quote)] },
    first && { t: `${and(teams)} ${teams.length === 1 ? 'is' : 'are'} the next step, not a new product.`, proof: `${plural(teams.length, 'team')} not on Raya yet.`, src: [useSrc] },
    { t: 'Grow from the current contract.', proof: o ? `Contract value: ${NOT_IN_DATA}. The open deal, ${money(o.Amount)}, is the base you have.` : `Contract value: ${NOT_IN_DATA}.`, src: [dealSrc] },
  ].filter(Boolean).slice(0, 5).map(x => ({ ...x, src: x.src.filter(Boolean) }))
  const to = champ && !champ.left ? champ.name.split(' ')[0] : (meet || last) ? whoName((meet || last).whoIds?.[0]).split(' ')[0] : null
  const ask = first
    ? `${to ? to + ', can' : 'Can'} we pick 1 team, ${first}, for 30 days? We set up 2 to 3 jobs with them and agree the numbers today. If they hit them, we plan ${rest.length ? and(rest) : 'the rest of the company'}${cu?.renewalDate ? ' with the renewal' : ''}.`
    : `${to ? to + ', which' : 'Which'} team feels this most? If we pick 1 team for 30 days and agree the numbers today, would you back it?`
  const metrics = [
    hasUse && item(`Active seats: ${is} of ${seats} today.`, [useSrc]),
    first && item(`Active users in ${first}: 0 today.`, [useSrc]),
    cu && item(`Open escalations: ${cu.escalations} today.`, [useSrc]),
    quote?.theme && item(`${quote.theme}: ${NOT_IN_DATA}. Ask for today's number.`, [callSrc(quote)]),
    item('Drafts approved by the pilot team each week.'),
    cu?.renewalDate && item(`Renewal signed by ${fmtDate(cu.renewalDate)}.`, [useSrc]),
  ].filter(Boolean)
  const bottom = !gate.pass ? `No clear upsell for ${name} yet. ${hasUse && is < was ? 'Win back adoption first.' : 'Find the team with the pain first.'}`
    : `${hasUse ? `Lead with ${is} of ${seats} seats active.` : `Lead with the open deal.`} Ask for ${first || '1 team'} for 30 days.${cu?.escalations ? ' Close the escalations first.' : ''}`
  return {
    kind: 'upsell', whatId, sample: !crm, gate, meetingId: meet?.id || last?.id || null,
    meeting: meet ? { title: meet.title, at: meet.at, upcoming: true } : last ? { title: last.title, at: last.at, upcoming: false } : null,
    steps: [
      meet ? `Found the next meeting: ${meet.title}, ${fmtTime(meet.at)}.` : last ? `No meeting coming up. Last one: ${last.title}, ${fmtTime(last.at)}.` : `No meeting with ${name} on your calendar.`,
      hasUse ? `Read usage: ${is} of ${seats} seats active.` : `Usage for ${name}: not in your data.`,
      o ? `Read the deal: ${o.Name}, ${money(o.Amount)}.` : `No open deal at ${name}.`,
      `Read ${plural(cs.length, 'call note')} and ${plural(sigs.length, 'signal')}.`,
      gate.pass ? 'Wrote the brief. Nothing is sent.' : 'No clear upsell. Wrote what Raya found.',
    ],
    anchor, evidence, outcomes, phases, objections, points, ask, metrics, bottom,
    review: 'Raya wrote this from your data. Edit it before the meeting. Nothing goes to the customer.',
  }
}

/* Where a run is (8 Nov 2026, after OpenDots: every tool step inline, a failed step says why, a run can be stopped).
   A run is revealed from startedAt, 1 step per STEP_MS. It ends early when a step fails (result.fail = { at, reason, need, app })
   or when you stop it (message.stoppedAt). state: 'running' | 'done' | 'failed' | 'stopped'. done: steps completed. t: time into
   the run, held at its end. */
export function runStatus(m, nowMs = Date.now()) {
  const steps = m.result?.steps || [], k = steps.length, start = Date.parse(m.startedAt || 0), t = nowMs - start
  const fail = m.result?.fail, failT = fail ? (fail.at + 1) * STEP_MS : Infinity
  const stopT = m.stoppedAt ? Date.parse(m.stoppedAt) - start : Infinity
  const endT = Math.min(k * STEP_MS, failT, stopT), over = t >= endT
  const state = !over ? 'running' : stopT <= Math.min(k * STEP_MS, failT) ? 'stopped' : fail ? 'failed' : 'done'
  const done = state === 'failed' ? fail.at : Math.min(k, Math.floor(Math.min(t, endT) / STEP_MS))
  return { k, t: Math.min(t, endT), done, state, endT }
}

const RUN = { brief_email: briefEmail, lookalike, signals, pipeline_risk: pipelineRisk, template: templateRun, upsell_brief: upsellBrief }

// { steps, kind, ...output }, or null for an unknown job.
export const jobResult = (jobId, input, state) => RUN[jobId] ? RUN[jobId](input || {}, state) : null

// The upsell brief is a job of this module (Proposed), not a Home starter: jobFor finds it, JOBS (data.js) does not list it.
export const jobFor = id => JOBS.find(j => j.id === id) || (id === UPSELL_JOB.id ? UPSELL_JOB : undefined)

export function titleFor(jobId, input = {}) {
  if (jobId === 'brief_email') return `${accountName(input.whatId) || 'Company'}: brief and first email`
  if (jobId === 'lookalike') return `${accountName(input.whatId) || 'Company'}: lookalike companies`
  if (jobId === 'signals') return 'Buying signals on target companies'
  if (jobId === 'pipeline_risk') return input.source === 'crm' ? 'Deals likely to slip' : 'Sample deals likely to slip'
  if (jobId === 'upsell_brief') return `${accountName(input.whatId) || 'Customer'}: upsell strategy brief`
  if (jobId === 'template') return `${TEMPLATES.find(t => t.id === input.templateId)?.title || 'Job'} on sample data`
  return jobFor(jobId)?.title || 'New chat'
}

// The ConnectSheet request for the CRM job. Used by the JobGrid card, the sample banner and the chat reply.
// The deals arrive with the connection (connectResult), so onDone only runs the job. chatId keeps the run in that chat.
export const crmReq = (runJob, chatId) => ({
  need: 'crm', reason: 'Connect your CRM so Raya checks your real deals for risk.', job: 'pipeline_risk', doneLabel: 'Show risks on my deals',
  onDone: () => runJob('pipeline_risk', { source: 'crm' }, { chatId }),
  fallback: { label: 'Run on sample deals while you wait', onClick: () => runJob('pipeline_risk', { source: 'sample' }, { chatId }) },
})

// Chat routing (Proposed). Rules run in this order on lowercased text; the first hit wins.
const RULES = [
  [/every|weekly|daily|monday|schedule/, { agent: true }],
  // The outbound run: find or qualify, then book meetings, in 1 prompt. 'Find CTOs of AI startups in NYC' has no 'book', so it stays the agent plan.
  [/\b(find|qualif\w*)\b.*\bbook\b.*\bmeetings?\b/, { job: 'outbound' }],
  [/prospect|\bcto|\bceo|outbound|sequence|decision maker/, { outbound: true }],
  // The pre-meeting upsell brief (Proposed, lzdEAqML-u8). Before the brief and meeting rules: 'upsell brief for my meeting' is this job.
  [/\b(upsell|expansion)\b/, { job: 'upsell_brief' }],
  // Morning brief (P10). 'brief' alone still means the research job below.
  [/morning brief|my brief|what changed|since yesterday/, { brief: true }],
  [/lookalike|similar|look like|like my/, { job: 'lookalike' }],
  [/signal|funding|raise|hiring|headcount|news/, { job: 'signals' }],
  [/risk|slip|pipeline|stalled|forecast/, { job: 'pipeline_risk' }],
  [/meeting|calendar|today/, { meetings: true }],
  [/enrich|score|icp|column/, { enrich: true }],
  [/research|brief|draft|email|write|reach out/, { job: 'brief_email' }],
]

// The Account Id of the first seed account whose name or website appears in the text, else null.
export const accountIn = text => { const t = text.toLowerCase(); return ACCOUNTS.find(a => t.includes(a.Name.toLowerCase()) || (a.Website && t.includes(a.Website)))?.Id || null }

// { job, whatId }, { agent | outbound | brief | meetings | enrich: true, whatId }, or null.
export function matchJob(text) {
  const t = text.toLowerCase(), hit = RULES.find(([re]) => re.test(t))
  return hit ? { ...hit[1], whatId: accountIn(t) } : null
}

// Every job a text could mean, in rule order. Home suggests the first 2 as the user types.
export const jobsIn = text => { const t = text.toLowerCase(); return [...new Set(RULES.filter(([re, r]) => r.job && re.test(t)).map(([, r]) => r.job))] }

/* Agent output (Proposed). templateOutput(templateId, state, {sample, n}) returns {headline, lines, demo, sample}.
   Every value is computed from seed data or state. sample reads the seed deals instead of state.opps.
   Outputs that read the Demo seed at the end of data.js (customers, calls, investors, social posts) return demo: true.
   An agent with no output of its own returns a labelled sample output (demo: true). */
const DEMO_OUT = { headline: 'Sample output. The prototype has no seed data for this job.', lines: [], demo: true }
const byFit = list => [...list].sort((x, y) => fitScore(y) - fitScore(x))
const names = list => list.map(a => a.Name).join(', ')
const openDeals = (state, sample) => (sample ? seedOpps() : state.opps || []).filter(o => !o.IsClosed)
const sumOf = list => list.reduce((t, o) => t + (o.Amount || 0), 0)

/* Helpers for the nex.ai agents, grouped by output shape: deals, customers, calls, people and social threads.
   Nothing an agent drafts goes out, so every draft line says it waits for approval. */
const HOLD = 'Nothing sends until you approve.', HOLD_POST = 'Nothing posts until you approve.'
const people = n => plural(n, 'person', 'people')
const and = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t
const byAmount = list => [...list].sort((x, y) => y.Amount - x.Amount)
const byAt = (a, b) => Date.parse(a.at) - Date.parse(b.at)
const job = (who, title, co) => `${who}, ${title}${co ? ` at ${co}` : ''}`
const step = o => noStop(o.NextStep) || 'none set'
// 1 meeting brief line (a calendar.js meetingRows row): when (fmtTime, day included), who, and the open deal at that account.
const meetLine = (m, deals) => { const o = m.whatId && deals.find(d => d.AccountId === m.whatId); return `${m.title}: ${fmtTime(m.at)} with ${(m.whoIds || []).map(whoName).join(', ')}.${o ? ` Deal: ${o.Name}, ${openStageOf(o)}, ${money(o.Amount)}.` : ''}` }

/* Seeded meetings (data.js MEETINGS, Event records). Done once their day has passed: the calendar.js rule. */
const meetDone = e => dayDiff(e.StartDateTime) > 0
const clockOf = iso => { const d = new Date(iso); return `${d.getHours()}:${d.getMinutes()}` }
// An action item's due time: its due date at the meeting's own clock, so items sort in the order the follow-up lists them.
const dueAt = (t, e) => atTime(noonOf(t.ActivityDate), clockOf(e.StartDateTime))
// Who an action item is on: 'you' for the user's own items, else the person or teammate it names (model.js taskAssignee).
const assignee = (state, t) => !t.raya?.assigneeWhoId && t.OwnerId === currentUserId(state) ? 'you' : taskAssignee(t)
// Open commitments, 1 list for Executive Assistant and Revenue Chief of Staff: action items of finished and today's meetings,
// then open tasks on open deals, deduped by text (m1's 'Send security pack' is the Acme deal's task too). Soonest due first. d: an ISO time.
const commitments = (state, sample) => {
  const xs = [...MEETINGS.filter(e => meetDone(e) || isToday(e.StartDateTime)).flatMap(e => meetingTasks(e.Id).map(t => ({ t: noStop(t.Subject), who: assignee(state, t), d: dueAt(t, e), on: e.Subject }))),
    ...openDeals(state, sample).flatMap(o => (o.activity || []).filter(isOpenTask).map(x => ({ t: noStop(activityText(x)), d: noonOf(x.ActivityDate), on: o.Name })))]
  return xs.filter((x, i) => xs.findIndex(y => y.t.toLowerCase() === x.t.toLowerCase()) === i).sort((x, y) => Date.parse(x.d) - Date.parse(y.d))
}
const commitLine = x => `${dayDiff(x.d) > 0 ? `Overdue since ${fmtShortDay(x.d)}` : dayDiff(x.d) ? `Due ${fmtShortDay(x.d)}` : 'Due today'}: ${x.t}, ${x.on}${x.who ? ` (${x.who})` : ''}.`
/* A company's facts (model.js companyProfile: its Account, else the Leads at the same Company). fit: ICP fit, null when not scored. */
const fits = prof => (prof?.fit ?? 0) >= ICP.fitMin
// No fit yet: a company's size still says whether it clears the ICP floor (Waitlist Manager reads the same record).
const fitText = prof => prof.fit != null ? `ICP fit ${prof.fit}` : prof.employees != null ? `${fmtCount(prof.employees)} employees, ${prof.employees < ICP.minSize ? `below the ICP floor of ${ICP.minSize}` : 'not scored yet'}` : 'company not in your data yet'
// A deal's contact roles with their Contact: [{ r, role, p }]. role: model.js roleOf ('Champion' is Raya-only).
const rolesOf = o => (o.contactRoles || []).map(r => ({ r, role: roleOf(r), p: personById(r.ContactId) })).filter(x => x.p)

// Deals. Same rules as brief.js lastTouch and stalls and Opportunities missing, which jobs.js cannot import (they read a page module).
const TOUCH = ['call', 'email', 'note', 'event']
const lastTouch = o => [o.LastStageChangeDate, ...(o.activity || []).filter(x => { const k = activityKind(x); return TOUCH.includes(k) || (k === 'task' && x.IsClosed) }).map(activityTime)]
  .filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0] || null
const usualDays = st => { const xs = PAST_OPPS.map(h => h.raya?.stageDays?.[st]).filter(d => d != null); return xs.length >= STALL_MIN_HISTORY ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null }
// Quiet: idle longer than the stage usually takes. ratio ranks the quietest first.
const quietOf = o => { const t = lastTouch(o), n = usualDays(openStageOf(o)); return t && n != null && dayDiff(t) > n ? { t, ratio: dayDiff(t) / n } : null }
const missingKeys = o => {
  const r = o.contactRoles || [], k = { nextStep: !!o.NextStep?.trim(), contact: r.length > 0, amount: o.Amount > 0, close: !!o.CloseDate, economic: r.some(x => roleOf(x) === 'Economic Buyer'), decision: r.some(x => roleOf(x) === 'Decision Maker') }
  return (stageMeta(openStageOf(o))?.raya?.need || []).filter(x => !k[x])
}

// CRM audit for the 4 CRM admins and CRM Admin: deals missing key fields, overdue tasks, contacts to check, accounts with no contacts.
const audit = need => (state, sample) => {
  const open = openDeals(state, sample), today = ymd(now()), where = sample ? 'the sample CRM' : appFor(state, need)
  const lines = [
    ...open.flatMap(o => missingKeys(o).map(k => `${o.Name}: missing ${lowerFirst(NEED_LABEL[k])}.`)),
    ...open.flatMap(o => (o.activity || []).filter(x => isOpenTask(x) && x.ActivityDate < today).map(x => `${o.Name}: task “${activityText(x)}” overdue since ${fmtDate(x.ActivityDate)}.`)),
    ...CONTACTS.filter(p => !emailVerified(p) || stanceOf(p) === 'Changed role').map(p => `${displayName(p)}, ${accountName(p.AccountId)}: ${[!emailVerified(p) && 'email not verified', stanceOf(p) === 'Changed role' && 'changed role, so the title may be stale'].filter(Boolean).join(', ')}.`),
  ]
  const bare = ACCOUNTS.filter(a => !CONTACTS.some(p => p.AccountId === a.Id))
  const dupes = CONTACTS.length - new Set(CONTACTS.map(p => p.Email)).size + ACCOUNTS.length - new Set(ACCOUNTS.map(a => a.Website)).size
  const n = lines.length + bare.length + dupes
  return {
    headline: n ? `Found ${plural(n, 'issue')} in ${where}. ${dupes ? plural(dupes, 'duplicate') : 'No duplicates'}. Each fix waits for your approval.` : `${cap(where)} is clean. No issues found.`,
    lines: [...lines, ...(bare.length ? [`${`${bare.length} ${bare.length === 1 ? 'company' : 'companies'}`} with no people: ${names(bare)}.`] : [])],
  }
}

// Customers (Demo seed, model.js customerOf). Risks: usage down, open escalations, a champion who changed roles or left.
// A renewal date alone is not a risk.
const customers = () => CUSTOMERS.map(customerOf).filter(Boolean)
const renewsOn = c => fmtDate(c.renewalDate)
const usage = c => { const [was, is] = c.active; return `${is} of ${c.seats} seats active, ${is === was ? 'flat on last month' : `${is < was ? 'down' : 'up'} from ${was}`}` }
const custRisks = c => [c.active[1] < c.active[0] && usage(c), c.escalations > 0 && plural(c.escalations, 'open escalation'),
  c.champion?.left ? `Champion ${c.champion.name} left` : c.champion?.changedRole && `Champion ${c.champion.name} changed roles`].filter(Boolean)
const playFor = c => c.champion?.left ? 'find and meet the new champion' : c.champion?.changedRole ? 'confirm the new budget owner' : c.active[1] < c.active[0] ? 'run a usage review with the team' : 'close the open escalations'
// Names the usage app once 1 is connected (Snowflake, Mixpanel or PostHog).
const usageFrom = state => has(state, 'data') ? [`Usage read from ${appFor(state, 'data')}.`] : []

// Recorded calls (Demo seed, Tasks with TaskSubtype 'Call'), as the call agents read them: Subject, who, company and raya facts.
const calls = () => CALL_NOTES.map(c => ({ ...c.raya, id: c.Id, title: c.Subject, who: whoName(c.WhoId), co: accountName(c.WhatId), whatId: c.WhatId }))
// Grouped by key in first-seen order: [[key, calls]].
const groupBy = (xs, k) => [...xs.reduce((m, x) => m.set(k(x), [...(m.get(k(x)) || []), x]), new Map())]
// A call's company outcome: its deal in Raya (open, won or lost), else its past deal, by Account Id. null: neither.
const outcomeOf = (c, deals) => { const o = deals.find(d => d.AccountId === c.whatId) || PAST_OPPS.find(h => h.AccountId === c.whatId); return !o ? null : oppStatus(o) === 'open' ? 'open deal' : oppStatus(o) }

// Inbound requests (Demo seed): the person, their company's facts, its account, open deal and owner.
const inboundRows = (state, sample) => {
  const deals = openDeals(state, sample)
  return INBOUND.map(whoId => { const p = personById(whoId), prof = companyProfile(p), a = accountById(prof.accountId); return { p, prof, a, fit: prof.fit, o: a && deals.find(d => d.AccountId === a.Id) } })
}
const known = x => x.prof.industry != null || x.prof.employees != null
const facts = x => known(x) ? `${x.prof.industry}, ${fmtCount(x.prof.employees)} employees` : 'Company not in your data yet'
const noFit = x => x.fit == null ? 'company not in your data yet' : x.prof.employees < ICP.minSize ? `${x.prof.employees} employees, below the ICP floor of ${ICP.minSize}` : `ICP fit below ${ICP.fitMin}`

/* Social threads (Demo seed, data.js SOCIAL). A post, comment or visitor as the scouts read it: who, title, company and the company's
   facts. A person on record reads from their record; an author with no record from the post. A person is saved when their company fits. */
const social = x => {
  const p = x.whoId ? personById(x.whoId) : null, au = x.author || {}
  return p ? { ...x, who: displayName(p), title: p.Title, co: companyOf(p), prof: companyProfile(p) }
    : { ...x, who: au.name, title: au.title, co: au.company || undefined, handle: au.handle, where: au.where, prof: companyProfile(au.company || '') }
}
const scout = on => () => {
  const posts = SOCIAL.posts.filter(p => p.channel === on).map(social), need = posts.filter(p => p.need), saved = need.filter(p => fits(p.prof))
  return {
    headline: `${plural(need.length, `${on} post`)} with a real need out of ${posts.length} read. ${plural(need.length, 'reply', 'replies')} drafted. ${HOLD_POST}`,
    lines: [...need.map(p => `${p.who ? job(p.who, p.title, p.co) : `${p.handle} in ${p.where}`}: “${p.text}”`), ...(saved.length ? [`Saved, fits your ICP: ${and(saved.map(p => `${p.who} at ${p.co}`))}.`] : [])],
    demo: true,
  }
}
// The design partner goal in the agent's own bullets (data.js TEMPLATES design-partners).
const PARTNER_GOAL = 10
// The seeded sequence a person is in (data.js SEED_ENROLLMENTS), for the Demo outputs that read the seed: its name, else null.
const seedSequence = whoId => { const e = SEED_ENROLLMENTS.find(x => x.whoId === whoId && x.status !== 'removed'); return e ? SEQUENCES.find(q => q.id === e.sequenceId)?.name || null : null }
// The outbound run's leads (model.js runLead), in seed order.
const runLeads = () => RUN_LEAD_IDS.map(runLead).filter(Boolean)

const OUT = {
  risk: (state, sample) => {
    const open = openDeals(state, sample), risky = open.filter(o => risksOf(o).length).sort((x, y) => y.Amount - x.Amount)
    if (!risky.length) return { headline: `No deals flagged across ${plural(open.length, 'open deal')}.`, lines: [] }
    const o = risky[0]
    return { headline: `${plural(risky.length, 'deal')} flagged. Biggest: ${o.Name} (${money(o.Amount)}). ${risksOf(o)[0].title}.`, lines: risky.map(x => `${x.Name}, ${money(x.Amount)}. ${risksOf(x)[0].title}.`) }
  },
  // Commit is the Negotiation stage, as on Opportunities.
  forecast: (state, sample) => {
    const open = openDeals(state, sample)
    return {
      headline: `Open pipeline ${money(sumOf(open))} across ${plural(open.length, 'deal')}. Commit ${money(sumOf(open.filter(o => o.StageName === 'Negotiation')))}.`,
      lines: STAGES.map(st => { const l = open.filter(o => o.StageName === st); return l.length ? `${st}: ${plural(l.length, 'deal')}, ${money(sumOf(l))}.` : null }).filter(Boolean),
    }
  },
  prioritize: () => {
    const top = byFit(ACCOUNTS).slice(0, 5)
    return { headline: `Top ${top.length} this week: ${names(top)}.`, lines: top.map(a => { const sig = signalsFor(a.Id)[0]; return `${a.Name}: ICP fit ${fitScore(a)}.${sig ? ` ${sig.type}: ${sig.text}` : ''}` }) }
  },
  netnew: (state, sample) => {
    const busy = new Set(openDeals(state, sample).map(o => o.AccountId)), list = byFit(ACCOUNTS.filter(a => !busy.has(a.Id))).slice(0, 5)
    if (!list.length) return { headline: 'Every company has an open deal.', lines: [] }
    return { headline: `Untouched companies with no open deal: ${names(list)}.`, lines: list.map(a => `${a.Name}: ${a.Industry}, ${fmtCount(a.NumberOfEmployees)} employees, ICP fit ${fitScore(a)}.`) }
  },
  news: (state, sample) => {
    const vis = new Set((sample ? ACCOUNTS : visibleAccounts(state)).map(a => a.Id)), sigs = SIGNALS.filter(x => vis.has(x.whatId))
    if (!sigs.length) return { headline: 'No news on your companies yet. Research a company or connect your CRM to add companies.', lines: [] }
    return { headline: `${sigs.length} news ${sigs.length === 1 ? 'item' : 'items'} on your companies.`, lines: sigs.map(x => `${accountName(x.whatId)}: ${x.text}`) }
  },
  // Tomorrow's meetings from the 1 calendar (calendar.js meetingRows), the meetings agents booked included.
  // Stored lines use absolute times (fmtTime), so a saved run never reads 'Tomorrow' on a later day.
  movement: (state, sample) => {
    const ms = meetingRows(state).filter(m => isTomorrow(m.at)).sort(byAt), deals = openDeals(state, sample)
    if (!ms.length) return { headline: 'No customer meetings tomorrow.', lines: [] }
    return { headline: `Brief ready for ${plural(ms.length, 'meeting')} tomorrow: ${ms.map(m => m.title).join('; ')}.`, lines: ms.map(m => meetLine(m, deals)) }
  },
  // Meeting Prep Agent ('Before every meeting'): today's meetings still to come, then tomorrow's.
  'meeting-brief': (state, sample) => {
    const ms = meetingRows(state).filter(m => (isToday(m.at) && m.state !== 'done') || isTomorrow(m.at)).sort(byAt), deals = openDeals(state, sample)
    if (!ms.length) return { headline: 'No customer meetings today or tomorrow.', lines: [] }
    return { headline: `Brief ready for ${plural(ms.length, 'meeting')}: ${ms.map(m => m.title).join('; ')}.`, lines: ms.map(m => meetLine(m, deals)) }
  },
  // Honest about the sample: the 5 lookalikes come from the sample accounts, so with a CRM connected they are already in it. Each
  // line says so. Finding companies outside the CRM needs a search provider, which the prototype does not have.
  lookalike: (state, sample) => {
    const r = lookalike({ whatId: byFit(ACCOUNTS)[0].Id }), inCrm = new Set(!sample && holdsNeed(state, 'crm') ? ACCOUNTS.map(a => a.Id) : []), k = r.rows.filter(x => inCrm.has(x.whatId)).length
    return {
      headline: `${r.title}: ${names(r.rows.map(x => accountById(x.whatId)))}.${k ? ` ${k === r.rows.length ? `All ${k}` : `${k} of ${r.rows.length}`} are already in your CRM, marked below. New companies outside it need a search provider, not in this prototype.` : ''}`,
      lines: r.rows.map(x => `${accountName(x.whatId)}: ${x.reason}${inCrm.has(x.whatId) ? '. Already in your CRM.' : ''}`),
    }
  },
  followup: () => {
    const done = MEETINGS.filter(meetDone)
    if (!done.length) return { headline: 'No finished meetings to follow up.', lines: [] }
    return { headline: `Follow-up drafted for ${done.map(e => e.Subject).join('; ')}.`, lines: done.map(e => `${e.Subject}: ${fmtTime(e.StartDateTime)} with ${attendeesOf(e).map(whoName).join(', ')}.`) }
  },
  // Monday account briefs (the success strip agent): the next top-fit account the user has not researched yet.
  briefs: (state, sample, n = 0) => {
    const mine = state.user?.raya?.myAccountIds || [], pool = byFit(ACCOUNTS.filter(a => !mine.includes(a.Id) && bestContact(a.Id)))
    if (!pool.length) return { headline: 'No new target companies to research.', lines: [] }
    const a = pool[n % pool.length], c = bestContact(a.Id), sig = signalsFor(a.Id)[0]
    return { headline: `Brief and first email for ${a.Name}.`, lines: [`Best contact: ${displayName(c)}, ${c.Title}.`, `Subject: ${subjectFor(sig, a)}`] }
  },

  /* Customers (Demo seed). Churn Risk Monitor watches and ranks, nothing drafted. Churn Prevention Agent drafts the save journeys. */
  churn: state => {
    const cs = customers(), rows = cs.map(c => ({ c, r: custRisks(c) })).filter(x => x.r.length).sort((x, y) => x.c.renewIn - y.c.renewIn)
    if (!rows.length) return { headline: `No churn signals across ${plural(cs.length, 'customer')}.`, lines: usageFrom(state), demo: true }
    const soon = rows.filter(x => x.c.renewIn <= 90).length
    return {
      headline: `${plural(rows.length, 'customer')} at risk, ${soon} ${soon === 1 ? 'renews' : 'renew'} inside 90 days. First up: ${rows[0].c.name}.`,
      lines: [...rows.map(({ c, r }) => `${c.name}: ${r.join('. ')}. Renews ${renewsOn(c)}.`), ...usageFrom(state)], demo: true,
    }
  },
  'churn-save': state => {
    const cs = customers(), rows = cs.map(c => ({ c, r: custRisks(c) })).filter(x => x.r.length).sort((x, y) => y.r.length - x.r.length || x.c.renewIn - y.c.renewIn)
    if (!rows.length) return { headline: `No churn signals across ${plural(cs.length, 'customer')}.`, lines: usageFrom(state), demo: true }
    return {
      headline: `${plural(rows.length, 'save journey')} drafted. First: ${rows[0].c.name}. ${HOLD}`,
      lines: [...rows.map(({ c, r }) => `${c.name}: ${playFor(c)}. Why: ${r.join('. ')}. Renews ${renewsOn(c)}.`), ...usageFrom(state)], demo: true,
    }
  },
  expansion: state => {
    const rows = customers().map(c => ({ c, r: custRisks(c) })), grow = rows.filter(x => !x.r.length && x.c.teamsNotOnRaya.length), fix = rows.filter(x => x.r.length)
    return {
      headline: `${plural(grow.length, 'customer')} ready to grow${grow.length ? `: ${and(grow.map(x => x.c.name))}` : ''}. ${fix.length} ${fix.length === 1 ? 'needs' : 'need'} a save journey first.`,
      lines: [...grow.map(({ c }) => `${c.name}: ${usage(c)}. Teams not on Raya yet: ${and(c.teamsNotOnRaya)}.`), ...fix.map(({ c, r }) => `${c.name}, save first: ${r.join('. ')}.`), ...usageFrom(state)], demo: true,
    }
  },
  renewals: state => {
    const due = customers().filter(c => c.renewIn <= 120).sort((x, y) => x.renewIn - y.renewIn), ready = due.filter(c => !custRisks(c).length)
    if (!due.length) return { headline: 'No renewals in the next 120 days.', lines: [], demo: true }
    return {
      headline: `${plural(due.length, 'renewal')} in the next 120 days: ${ready.length} ready, ${due.length - ready.length} at risk. Renewal emails drafted. ${HOLD}`,
      lines: [...due.map(c => { const r = custRisks(c); return `${c.name} renews ${renewsOn(c)}. ${r.length ? `At risk: ${r.join('. ')}.` : `Ready: ${usage(c)}.`}` }), ...usageFrom(state)], demo: true,
    }
  },
  // 1 customer per run, soonest renewal first. Its open deal and last finished meeting, by Account Id.
  qbr: (state, sample, n = 0) => {
    const cs = customers().sort((x, y) => x.renewIn - y.renewIn), c = cs[n % cs.length], r = custRisks(c).filter(x => x !== usage(c))
    const deal = openDeals(state, sample).find(o => o.AccountId === c.accountId), last = MEETINGS.find(e => e.WhatId === c.accountId && meetDone(e))
    return {
      headline: `QBR pack and internal runbook ready for ${c.name}. Nothing is shared until you approve.`,
      lines: [`Usage: ${usage(c)}.`, `Renews ${renewsOn(c)}.`, ...(deal ? [`Open deal: ${deal.Name}, ${openStageOf(deal)}, ${money(deal.Amount)}.`] : []), r.length ? `Risks for the runbook: ${r.join('. ')}.` : 'No open risks.',
        ...(last ? meetingTasks(last.Id).map(t => `Open from ${last.Subject}: ${t.Subject} (${assignee(state, t)}).`) : []), ...usageFrom(state)],
      demo: true,
    }
  },
  // Customers inside the plan, and deals the user closed won in Raya (each gets a new plan).
  onboarding: (state, sample) => {
    const plan = ONBOARDING_PLAN, days = plan[plan.length - 1][1], fresh = customers().filter(c => c.wonDays < days), won = (sample ? [] : state.opps || []).filter(o => oppStatus(o) === 'won')
    const late = c => plan.filter(([, d]) => d <= c.wonDays).length > c.milestonesDone ? plan[c.milestonesDone] : null, stalled = fresh.filter(late)
    if (!fresh.length && !won.length) return { headline: 'No customers in onboarding.', lines: [], demo: true }
    return {
      headline: `${plural(fresh.length + won.length, 'customer')} in onboarding. ${stalled.length} stalled.`,
      lines: [...won.map(o => `${o.Name}: closed won. ${days}-day plan created, first step ${lowerFirst(plan[0][0])}.`),
        ...fresh.map(c => { const l = late(c); return `${c.name}: ${c.milestonesDone} of ${plan.length} milestones done. ${l ? `Stalled: ${l[0]} was due by day ${l[1]}.` : 'On track.'}` })],
      demo: true,
    }
  },

  /* Calls (Demo seed). Customer Researcher shares themes, Competitive Intel Analyst shares competitor. */
  themes: () => {
    const all = calls(), rows = groupBy(all, c => c.theme).sort((x, y) => y[1].length - x[1].length)
    return {
      headline: `${plural(rows.length, 'theme')} across ${plural(all.length, 'recorded call')}. Top: ${rows[0][0]}, ${plural(rows[0][1].length, 'call')}.`,
      lines: rows.map(([t, cs]) => `${t}, ${plural(cs.length, 'call')}: “${cs[0].quote}” ${cs[0].who}, ${cs[0].co}.`), demo: true,
    }
  },
  competitor: (state, sample) => {
    const all = calls(), hits = all.filter(c => c.competitor), rows = groupBy(hits, c => c.competitor), deals = sample ? seedOpps() : state.opps || []
    if (!rows.length) return { headline: 'No competitors came up in your calls.', lines: [], demo: true }
    return {
      headline: `${plural(rows.length, 'competitor')} came up in ${hits.length} of ${plural(all.length, 'call')}: ${rows.map(([k, cs]) => `${k} ${plural(cs.length, 'time')}`).join(', ')}.`,
      lines: rows.flatMap(([k, cs]) => [`${k}: ${cs.map(c => { const o = outcomeOf(c, deals); return o ? `${c.co} (${o})` : c.co }).join(', ')}.`, ...cs.map(c => `${k} objection at ${c.co}: “${c.objection}”`)]),
      demo: true,
    }
  },
  // Competitive Intel Analyst: a battlecard per competitor. Record from the deals it showed up in, top objection, card updated.
  compete: (state, sample) => {
    const deals = sample ? seedOpps() : state.opps || [], rows = groupBy(calls().filter(c => c.competitor), c => c.competitor)
    if (!rows.length) return { headline: 'No competitors in your deals yet.', lines: [], demo: true }
    const rec = cs => { const o = cs.map(c => outcomeOf(c, deals) || 'no deal'), n = k => o.filter(x => x === k).length
      return [n('won') && `${n('won')} won`, n('lost') && `${n('lost')} lost`, n('open deal') && `${n('open deal')} open`].filter(Boolean).join(', ') || 'no deal on record' }
    return {
      headline: `${plural(rows.length, 'battlecard')} updated: ${and(rows.map(([k]) => k))}.`,
      lines: rows.map(([k, cs]) => `${k}: in ${plural(cs.length, 'deal')} (${and(cs.map(c => c.co))}). Record: ${rec(cs)}. Top objection: “${cs[0].objection}”`), demo: true,
    }
  },
  // Customer Researcher: patterns backed by 2 or more interviews, each with its evidence, then what to test next. Single mentions stay hypotheses.
  discovery: () => {
    const all = calls(), rows = groupBy(all, c => c.theme).sort((x, y) => y[1].length - x[1].length), seen = rows.filter(([, cs]) => cs.length > 1), once = rows.filter(([, cs]) => cs.length === 1)
    return {
      headline: `${plural(seen.length, 'pattern')} across ${plural(all.length, 'interview')}${once.length ? `, ${plural(once.length, 'hypothesis', 'hypotheses')} to check` : ''}.`,
      lines: [...seen.map(([t, cs]) => `${t}, ${cs.length} of ${all.length} interviews. Evidence: “${cs[0].quote}” ${cs[0].who}, ${cs[0].co}. Next test: ask about it in your next 3 discovery calls.`),
        ...once.map(([t, [c]]) => `Not a pattern yet: ${t}, 1 interview (${c.co}).`)], demo: true,
    }
  },
  'meeting-content': () => {
    const all = calls(), m = all.filter(c => c.share), ok = m.filter(c => c.consent)
    return {
      headline: `${plural(m.length, 'moment')} worth sharing in ${plural(all.length, 'call')}. ${ok.length} cleared consent, so ${plural(ok.length, 'post')} drafted. ${HOLD_POST}`,
      lines: m.map(c => `${c.title}: “${c.quote}” ${c.consent ? 'Consent given. Post drafted.' : `Held back: no consent from ${c.who} yet.`}`), demo: true,
    }
  },
  // Finished meetings (MEETINGS seed): action items, the deal's open risk and the review items found in the meeting.
  notetaker: (state, sample) => {
    const done = MEETINGS.filter(meetDone), deals = openDeals(state, sample), ups = sample ? SEED_REVIEW_ITEMS : (state.reviewItems || []).filter(u => u.status === 'pending')
    if (!done.length) return { headline: 'No finished calls to take notes on.', lines: [] }
    const rows = done.map(e => { const o = deals.find(d => d.AccountId === e.WhatId); return { e, items: meetingTasks(e.Id), risk: o && risksOf(o)[0], ups: ups.filter(u => u.evidenceId === e.Id) } }), sum = f => rows.reduce((t, x) => t + f(x), 0)
    return {
      headline: `Notes ready for ${done.map(e => e.Subject).join('; ')}: ${plural(sum(x => x.items.length), 'commitment')}, ${plural(sum(x => x.risk ? 1 : 0), 'risk')}, ${plural(sum(x => x.ups.length), 'CRM update')} to approve.`,
      lines: rows.flatMap(({ e, items, risk, ups }) => [...items.map(t => `${e.Subject}: ${t.Subject}, due ${fmtShortDay(dueAt(t, e))} (${assignee(state, t)}).`), ...(risk ? [`${e.Subject}: risk, ${risk.title}.`] : []),
        ...ups.map(u => `${e.Subject}: ${updateLabel(u)}. This CRM update waits for your approval.`)]),
    }
  },

  /* Deals (state.opps, seed deals when sample). */
  'account-plan': (state, sample) => {
    const seen = new Set(), top = byAmount(openDeals(state, sample)).filter(o => !seen.has(o.AccountId) && seen.add(o.AccountId)).slice(0, 5)
    if (!top.length) return { headline: 'No open deals, so no key companies to plan.', lines: [] }
    return {
      headline: `Plans updated for ${plural(top.length, 'key company')}: ${and(top.map(o => accountName(o.AccountId) || o.Name))}.`,
      lines: top.map(o => { const sig = signalsFor(o.AccountId)[0], r = risksOf(o)[0]
        return `${accountName(o.AccountId) || o.Name}: ${openStageOf(o)}, ${money(o.Amount)}. ${people(CONTACTS.filter(p => p.AccountId === o.AccountId).length)} mapped.${sig ? ` Signal: ${sig.text}` : ''}${r ? ` Risk: ${r.title}.` : ''} Next: ${step(o)}.` }),
    }
  },
  'buying-committee': (state, sample) => {
    const open = byAmount(openDeals(state, sample)), noEB = open.filter(o => !rolesOf(o).some(x => x.role === 'Economic Buyer'))
    if (!open.length) return { headline: 'No open deals to map.', lines: [] }
    return {
      headline: `Mapped the buying committee on ${plural(open.length, 'open deal')}. ${noEB.length} ${noEB.length === 1 ? 'has' : 'have'} no Economic Buyer.`,
      lines: open.map(o => {
        const rs = rolesOf(o), gap = ['Economic Buyer', 'Decision Maker'].filter(k => !rs.some(x => x.role === k))
        const next = CONTACTS.filter(p => p.AccountId === o.AccountId && isGoodFit(p) && emailVerified(p) && !rs.some(x => x.p.Id === p.Id))
        return `${o.Name}: ${rs.length ? rs.map(x => `${displayName(x.p)}, ${x.role}, ${stanceOf(x.p)}`).join('. ') : 'nobody mapped yet'}.${gap.length ? ` No ${gap.join(' or ')}.` : ''}${next.length ? ` Engage next: ${next.map(p => `${displayName(p)}, ${p.Title}`).join('; ')}.` : ''}`
      }),
    }
  },
  'single-thread': (state, sample) => {
    const open = byAmount(openDeals(state, sample)), thin = open.filter(o => rolesOf(o).length <= 1)
    if (!thin.length) return { headline: `Every open deal has 2 or more people.`, lines: [] }
    return {
      headline: `${thin.length} of ${plural(open.length, 'open deal')} ${thin.length === 1 ? 'hangs' : 'hang'} on 1 contact or none. Biggest: ${thin[0].Name}, ${money(thin[0].Amount)}.`,
      lines: thin.map(o => { const x = rolesOf(o)[0], q = quietOf(o)
        return `${o.Name}, ${money(o.Amount)}: ${x ? `only ${displayName(x.p)}, ${x.role}` : 'no people'}.${rolesOf(o).some(y => TOP.test(y.p.Title || '')) ? '' : ' No executive on the deal.'}${q ? ` Quiet since ${dayMonth(q.t)}, longer than usual for ${openStageOf(o)}.` : ''}` }),
    }
  },
  // Pipeline Manager: deals going quiet, by the morning brief's stall rule.
  'dark-deals': (state, sample) => {
    const open = openDeals(state, sample), rows = open.map(o => ({ o, q: quietOf(o) })).filter(x => x.q).sort((x, y) => y.q.ratio - x.q.ratio)
    if (!rows.length) return { headline: `No deals going quiet across ${plural(open.length, 'open deal')}.`, lines: [] }
    return {
      headline: `${plural(rows.length, 'deal')} going quiet. Quietest: ${rows[0].o.Name}. Follow-ups drafted. ${HOLD}`,
      lines: rows.map(({ o, q }) => `${o.Name}, ${openStageOf(o)}, ${money(o.Amount)}: last touch ${dayMonth(q.t)}, longer than usual for ${openStageOf(o)}. Next step: ${step(o)}.`),
    }
  },
  // Low is commit, high adds best case (OPPORTUNITY_STAGES forecast categories, as on Opportunities).
  'forecast-range': (state, sample) => {
    const open = openDeals(state, sample)
    if (!open.length) return { headline: 'No open deals to forecast.', lines: [] }
    const cat = c => open.filter(o => stageMeta(o.StageName)?.ForecastCategoryName === c), commit = cat('Commit'), best = cat('Best Case'), shaky = commit.filter(o => risksOf(o).length)
    return {
      headline: `Forecast range ${money(sumOf(commit))} to ${money(sumOf(commit) + sumOf(best))}. ${shaky.length ? `At risk in commit: ${shaky.map(o => o.Name).join('; ')}.` : 'No commit deal at risk.'}`,
      lines: [`Low is commit only, ${plural(commit.length, 'deal')}. High adds best case, ${plural(best.length, 'deal')}.`, ...shaky.map(o => `${o.Name}: ${risksOf(o)[0].title}.`), ...OUT.forecast(state, sample).lines],
    }
  },
  'rev-cos': (state, sample) => {
    const deals = sample ? seedOpps() : state.opps || [], open = deals.filter(o => !o.IsClosed), since = Date.now() - 7 * 864e5
    const moves = deals.flatMap(o => (o.activity || []).filter(x => changeOf(x) && Date.parse(activityTime(x)) > since).map(x => `${o.Name}: ${noStop(activityText(x))}.`))
    const won = deals.filter(o => oppStatus(o) === 'won').length, lost = deals.filter(o => oppStatus(o) === 'lost').length
    return {
      headline: `Revenue review ready: ${money(sumOf(open))} open across ${plural(open.length, 'deal')}, ${plural(moves.length, 'change')} in the last 7 days. Board update drafted. Nothing is shared until you approve.`,
      lines: [...moves, ...(won || lost ? [`Closed: ${won} won, ${lost} lost.`] : []),
        ...commitments(state, sample).map(commitLine)],
    }
  },
  // Deals in Discovery or Evaluation, with the next meeting on 1 of them.
  'demo-plan': (state, sample) => {
    const deals = byAmount(openDeals(state, sample).filter(o => o.StageName === 'Discovery' || o.StageName === 'Evaluation'))
    if (!deals.length) return { headline: 'No deals in Discovery or Evaluation need a demo plan.', lines: [] }
    const next = meetingRows(state).filter(m => m.state !== 'done' && deals.some(o => o.AccountId === m.whatId)).sort(byAt)[0]
    return {
      headline: `Demo plans ready for ${plural(deals.length, 'deal')}.${next ? ` Next meeting: ${next.title}, ${fmtTime(next.at)}.` : ''}`,
      lines: deals.map(o => { const rs = rolesOf(o), sig = signalsFor(o.AccountId)[0], r = risksOf(o)[0]
        return `${o.Name}, ${o.StageName}: for ${rs.length ? rs.map(x => displayName(x.p)).join(', ') : 'no people yet'}.${sig ? ` Open with: ${sig.text}` : ''}${r ? ` Objection to plan for: ${r.title}.` : ''} Goal: ${noStop(o.NextStep) || noStop(stageMeta(o.StageName)?.raya?.guidance)}.` }),
    }
  },
  // Past deals (PAST_OPPS) and deals closed in Raya. The biggest stage gap between lost and won deals is the pattern.
  // Companies are the deal's Account (by AccountId), never read out of the deal name.
  'win-loss': (state, sample) => {
    const closed = [...PAST_OPPS, ...(sample ? [] : state.opps || []).filter(o => o.IsClosed)], won = closed.filter(x => oppStatus(x) === 'won'), lost = closed.filter(x => oppStatus(x) === 'lost')
    const co = x => accountName(x.AccountId), avg = (xs, st) => { const d = xs.map(x => x.raya?.stageDays?.[st]).filter(v => v != null); return d.length ? Math.round(d.reduce((a, b) => a + b, 0) / d.length) : null }
    const gap = STAGES.map(st => ({ st, w: avg(won, st), l: avg(lost, st) })).filter(x => x.l != null).sort((x, y) => (y.l - (y.w ?? 0)) - (x.l - (x.w ?? 0)))[0]
    const cs = calls().filter(c => c.competitor && closed.some(x => x.AccountId === c.whatId))
    return {
      headline: `Win/loss: ${won.length} won, ${lost.length} lost.${gap ? ` Lost deals spent ${gap.l} days on average in ${gap.st}${gap.w == null ? ', a stage no won deal went through' : `, won deals ${gap.w}`}.` : ''}`,
      lines: [...(won.length ? [`Won: ${won.map(co).join(', ')}.`] : []), ...(lost.length ? [`Lost: ${lost.map(x => `${co(x)} at ${openStageOf(x)}${x.raya?.lossReason ? ` (${lowerFirst(x.raya.lossReason)})` : ''}`).join(', ')}.`] : []),
        ...cs.map(c => `${c.competitor} came up at ${c.co}, ${oppStatus(closed.find(x => x.AccountId === c.whatId))}: “${c.objection}”`)],
      demo: cs.length > 0,
    }
  },
  // Worth another try: the deal reached a proposal before it was lost.
  'closed-lost': (state, sample) => {
    const lost = [...PAST_OPPS, ...(sample ? [] : state.opps || [])].filter(o => oppStatus(o) === 'lost').map(o => ({ name: o.Name, whatId: o.AccountId, stage: openStageOf(o), reason: o.raya?.lossReason }))
    const late = x => STAGES.indexOf(x.stage) >= STAGES.indexOf('Proposal'), retry = lost.filter(late), call = x => calls().find(c => c.competitor && c.whatId === x.whatId)
    if (!lost.length) return { headline: 'No closed-lost deals to review.', lines: [] }
    return {
      headline: `Reviewed ${plural(lost.length, 'closed-lost deal')}. ${retry.length} worth another try${retry.length ? `: ${and(retry.map(x => x.name))}. ${sample ? `On your data I would draft ${plural(retry.length, 'reconnection email')}.` : `${plural(retry.length, 'reconnection email')} drafted, waiting for your approval below.`} ${HOLD}` : '.'}`,
      // Real runs hand back the drafts. The store files them as pending agent drafts (agentRun), so they show in the teammate's chat and Review.
      drafts: sample ? undefined : retry.map(x => {
        const p = [...CONTACTS, ...OTHER_CONTACTS].find(c => c.AccountId === x.whatId), c = call(x), co = accountName(x.whatId)
        return p && { whoId: p.Id, whatId: x.whatId, toAddress: p.Email || '', subject: `Picking up with ${co}`,
          body: `Hi ${firstName(p)},\n\nWe last spoke when ${x.name} reached the ${lowerFirst(x.stage)} stage.${c ? ` You raised ${c.competitor}: “${c.objection}”` : ''} Is it worth 20 minutes to see if the timing is better now?\n\n${state.user?.Name || ''}` }
      }).filter(Boolean),
      lines: lost.map(x => { const c = call(x); return `${x.name}: lost at ${x.stage}.${x.reason ? ` Reason: ${x.reason}.` : ''}${c ? ` ${c.competitor} came up: “${c.objection}”` : ''} ${late(x) ? 'Worth another try: it reached a proposal.' : 'Left out: it never reached a proposal.'}` }),
      demo: lost.some(call),
    }
  },
  'hubspot-admin': audit('hubspot'),
  'salesforce-admin': audit('salesforce'),
  'pipedrive-admin': audit('pipedrive'),
  'attio-admin': audit('attio'),
  'crm-hygiene': audit('crm'),

  /* Accounts and meetings. */
  'account-intel': (state, sample) => {
    const vis = new Set((sample ? ACCOUNTS : visibleAccounts(state)).map(a => a.Id)), sigs = SIGNALS.filter(x => vis.has(x.whatId))
    if (!sigs.length) return { headline: 'No changes on your companies yet. Research a company or connect your CRM to add companies.', lines: [] }
    return { headline: `${plural(sigs.length, 'change')} on your companies, each tagged for its owner.`, lines: sigs.map(x => { const a = accountById(x.whatId); return `${a.Name}, ${lowerFirst(x.type)}: ${x.text} Owner: ${userName(a.OwnerId)}.` }) }
  },
  // Built from the seed accounts and the outbound run's leads, 1 entry per company: an Account by Id, else a Lead's Company.
  'icp-list': () => {
    const pool = [...ACCOUNTS.map(a => ({ key: a.Id, name: a.Name, industry: a.Industry, size: a.NumberOfEmployees, fit: fitScore(a) })),
      ...runLeads().map(l => ({ key: l.accountId || 'company:' + l.company, name: l.company, industry: l.industry, size: l.employees, fit: l.fit }))]
    const uniq = pool.filter((c, i) => pool.findIndex(x => x.key === c.key) === i), fit = uniq.filter(c => c.fit >= ICP.fitMin && c.size >= ICP.minSize).sort((x, y) => y.fit - x.fit), top = fit.slice(0, 5)
    return {
      headline: `List built: ${plural(fit.length, 'company', 'companies')} out of ${uniq.length} fit your ICP. Removed ${plural(pool.length - uniq.length, 'duplicate')}.`,
      lines: [...top.map(c => `${c.name}: ${c.industry}, ${fmtCount(c.size)} employees, ICP fit ${c.fit}.`), ...(fit.length > top.length ? [`${fit.length - top.length} more on the list.`] : [])],
    }
  },
  // Today's meetings from the 1 calendar, and the commitments due today or overdue (the same list as Revenue Chief of Staff).
  'exec-assistant': (state, sample) => {
    const ms = meetingRows(state).filter(m => isToday(m.at) && m.state !== 'done').sort(byAt)
    const due = commitments(state, sample).filter(x => dayDiff(x.d) >= 0)
    return {
      headline: `Today: ${plural(ms.length, 'meeting')} and ${plural(due.length, 'commitment')} due or overdue.${ms.length ? ' A brief is ready for each meeting.' : ''}`,
      lines: [...ms.map(m => `${fmtTime(m.at)}: ${m.title}${m.whoIds?.length ? ` with ${m.whoIds.map(whoName).join(', ')}` : ''}.`), ...due.map(commitLine)],
    }
  },

  /* People. */
  'outbound-sdr': () => {
    const leads = runLeads(), dup = leads.filter(l => seedSequence(l.whoId)), rest = leads.filter(l => !seedSequence(l.whoId))
    const ok = rest.filter(l => l.fit >= ICP.fitMin), out = rest.filter(l => l.fit < ICP.fitMin)
    return {
      headline: `Cleaned ${plural(leads.length, 'prospect')}: ${dup.length} already in a journey, ${out.length} outside your ICP. ${plural(ok.length, 'first email')} drafted. ${HOLD}`,
      lines: [...ok.map(l => `${job(l.name, l.title, l.company)}: ${l.reason}. ICP fit ${l.fit}.`), ...dup.map(l => `Left out ${l.name}: already in ${seedSequence(l.whoId)}.`),
        ...(out.length ? [`Left out, below ICP fit ${ICP.fitMin}: ${out.map(l => `${l.name} (${l.fit})`).join(', ')}.`] : [])],
    }
  },
  // The outbound run's leads (model.js runLead), so titles and cities match Review, People and Meetings. Fit is ICP fit, with its reason.
  // Not drafted again: a draft waiting in Review or already sent, a sequence, a meeting still to come, an open deal at the company.
  'linkedin-leads': (state, sample) => {
    const ds = (state.drafts || []).filter(d => d.status === 'pending' || d.status === 'sent'), deals = openDeals(state, sample)
    const met = new Set(meetingRows(state).filter(m => m.state !== 'done').flatMap(m => m.whoIds || []))
    const why = l => { const e = (l.email || '').toLowerCase(), d = ds.find(x => recipientOf(x).whoIds.includes(l.whoId) || (e && draftEmail(x) === e)), q = seedSequence(l.whoId), o = deals.find(x => l.accountId && x.AccountId === l.accountId)
      return d ? (d.status === 'pending' ? 'already waiting in Review' : 'already emailed') : q ? `already in ${q}` : met.has(l.whoId) ? 'a meeting is already booked' : o ? `open deal ${o.Name}` : null }
    const leads = runLeads(), ok = leads.filter(l => l.fit >= ICP.fitMin), low = leads.filter(l => l.fit < ICP.fitMin), fresh = ok.filter(l => !why(l)), out = ok.filter(why)
    return {
      headline: `Found ${people(leads.length)} on LinkedIn. ${ok.length} fit your ICP. ${plural(fresh.length, 'message')} drafted. ${HOLD}`,
      lines: [...fresh.map(l => `${job(l.name, l.title, l.company)}, ${l.place}. ICP fit ${l.fit}: ${lowerFirst(l.reason)}.`), ...out.map(l => `Left out ${l.name}: ${why(l)}.`),
        ...(low.length ? [`Left out, below ICP fit ${ICP.fitMin}: ${low.map(l => `${l.name} (${l.fit}, ${lowerFirst(l.reason)})`).join('; ')}.`] : [])],
    }
  },
  'demo-requests': (state, sample) => {
    const rows = inboundRows(state, sample), ok = rows.filter(x => (x.fit ?? 0) >= ICP.fitMin)
    return {
      headline: `${plural(rows.length, 'demo request')}. ${ok.length} qualify, ${ok.filter(x => x.o).length} already in an open deal. Outreach drafted. ${HOLD}`,
      lines: rows.map(x => `${job(displayName(x.p), x.p.Title, companyOf(x.p))}: ${cap(fitText(x.prof))}. ${(x.fit ?? 0) < ICP.fitMin ? `Does not qualify: ${noFit(x)}.`
        : x.o ? `Open deal ${x.o.Name}, owner ${userName(x.o.OwnerId)}. Goes to the owner.` : `No open deal${x.a ? `, company owner ${userName(x.a.OwnerId)}` : ''}. Outreach and demo path drafted.`}`),
      demo: true,
    }
  },
  'lead-scoring': (state, sample) => {
    const rows = inboundRows(state, sample).sort((x, y) => (y.fit ?? 0) - (x.fit ?? 0)), call = rows.filter(x => (x.fit ?? 0) >= ICP.fitMin)
    return {
      headline: `Scored ${plural(rows.length, 'inbound lead')}. ${plural(call.length, 'lead')} worth a call today${call.length ? `: ${and(call.map(x => `${displayName(x.p)} at ${companyOf(x.p)}`))}` : ''}.`,
      lines: rows.map(x => `${displayName(x.p)}, ${companyOf(x.p)}: ${x.fit == null ? 'not scored yet' : `ICP fit ${x.fit}`}. ${facts(x)}.${x.o ? ` Open deal, owner ${userName(x.o.OwnerId)}.` : ''}`), demo: true,
    }
  },
  'linkedin-visitors': (state, sample) => {
    const deals = openDeals(state, sample), rows = SOCIAL.visitors.map(social).map(v => ({ v, o: v.prof.accountId && deals.find(d => d.AccountId === v.prof.accountId) }))
    const ok = rows.filter(x => !x.o && fits(x.v.prof))
    return {
      headline: `${people(rows.length)} visited or followed your Page. ${ok.length} fit your ICP. ${plural(ok.length, 'note')} drafted. ${HOLD}`,
      lines: rows.map(({ v, o }) => `${job(v.who, v.title, v.co)} ${v.action} your Page. ${o ? `Open deal ${o.Name}. Flagged for ${userName(o.OwnerId)}.` : `${cap(fitText(v.prof))}.${fits(v.prof) ? ' Note drafted.' : ''}`}`), demo: true,
    }
  },
  fundraise: () => {
    const by = st => INVESTORS.filter(i => i.stage === st)
    return {
      headline: `${plural(INVESTORS.length, 'investor')} in your tracker. ${plural(by('Partner meeting').length, 'partner meeting')} to prep, ${plural(by('Intro to ask for').length, 'warm intro')} to ask for. Intro asks drafted. ${HOLD}`,
      lines: INVESTORS.map(i => { const v = i.viaWhoId && personById(i.viaWhoId)
        return `${i.firm}, ${i.who}: ${i.stage}.${i.stage === 'Partner meeting' ? ' Brief ready.' : ''}${v ? ` Intro via ${job(displayName(v), v.Title, companyOf(v))}.` : ''}${i.next ? ` ${i.next}.` : ''}` }),
      demo: true,
    }
  },
  'design-partners': () => {
    const by = st => DESIGN_PARTNERS.filter(p => p.status === st), fresh = by('New fit')
    return {
      headline: `${by('Active').length} of ${PARTNER_GOAL} design partners active. ${plural(by('Pilot agreed').length, 'pilot')} agreed. ${plural(fresh.length, 'new fit')} found, outreach drafted. ${HOLD}`,
      lines: DESIGN_PARTNERS.map(p => `${job(p.who, p.title, p.co)}: ${p.status}.${p.why ? ` ${p.why}.` : ''}`), demo: true,
    }
  },
  waitlist: () => {
    const all = WAITLIST.map(personById).filter(Boolean).map(p => ({ name: displayName(p), title: p.Title, co: companyOf(p), size: employeesOf(p) ?? 0 }))
    const ok = w => w.size >= ICP.minSize, rows = all.sort((x, y) => ok(y) - ok(x) || y.size - x.size), fit = rows.filter(ok)
    return {
      headline: `${plural(rows.length, 'new signup')} researched. ${fit.length} fit your ICP${fit.length ? `: ${and(fit.map(w => `${w.name} at ${w.co}`))}` : ''}. ${plural(fit.length, 'founder email')} drafted. ${HOLD}`,
      lines: rows.map(w => `${job(w.name, w.title, w.co)}: ${fmtCount(w.size)} employees. ${ok(w) ? 'Fits your ICP.' : `Below the ICP floor of ${ICP.minSize}.`}`), demo: true,
    }
  },

  /* Social threads (Demo seed). */
  'social-seller': scout('LinkedIn'),
  'x-scout': scout('X'),
  'reddit-scout': scout('Reddit'),
  // A post per platform the user connected, LinkedIn first.
  'founder-brand': state => {
    const on = ['LinkedIn', ...['x', 'reddit'].filter(n => has(state, n)).map(n => NEEDS[n].label)], all = SOCIAL.comments.map(social), buyers = all.filter(c => fits(c.prof))
    return {
      headline: `${plural(on.length, 'post')} drafted in your voice for ${and(on)}. ${HOLD_POST} ${buyers.length} of ${plural(all.length, 'commenter')} ${buyers.length === 1 ? 'looks like a buyer' : 'look like buyers'}.`,
      lines: buyers.map(c => `${job(c.who, c.title, c.co)}: ICP fit ${c.prof.fit}. “${c.text}”`), demo: true,
    }
  },
  'lead-magnet': () => {
    const kw = SOCIAL.comments.filter(c => c.text === SOCIAL.keyword).map(social), ok = kw.filter(c => fits(c.prof))
    return {
      headline: `${people(kw.length)} commented ${SOCIAL.keyword} on your last post. ${ok.length} ${ok.length === 1 ? 'fits' : 'fit'} your ICP. ${plural(kw.length, 'reply', 'replies')} with the ${SOCIAL.resource} drafted. ${HOLD}`,
      lines: [...kw.map(c => `${job(c.who, c.title, c.co)}: ${fitText(c.prof)}.${fits(c.prof) ? ' Saved.' : ''}`), `Next ${SOCIAL.keyword} post drafted. ${HOLD_POST}`], demo: true,
    }
  },
}

export function templateOutput(templateId, state, { sample = false, n = 0 } = {}) {
  const f = OUT[templateId]
  if (!f) return { ...DEMO_OUT }
  const o = { lines: [], ...f(state, sample, n) }
  // Lines are list keys in AgentOutput, so a repeated line shows once.
  return { ...o, lines: [...new Set(o.lines)], ...(sample ? { sample: true } : {}) }
}

// What 1 run of an agent produces. A template agent whose needs are missing reads sample data (labelled).
// n: the runs in its log (model.js agentRunLog), so 1-per-run outputs (QBR, account briefs) move on each run.
/* The 2 seeded custom jobs pinned to Home have seeded runs (store.jsx seedRuns). Run now gives the same report from the deals in
   state, so the card and a new run agree: Upsell lists the open deals named upsell, Deal Update the seeded changes. */
const SEED_OUT = {
  'a-upsell': state => {
    const ups = (state.opps || []).filter(o => !o.IsClosed && /upsell/i.test(o.Name)).sort((x, y) => y.Amount - x.Amount), top = ups[0]
    if (!top) return { headline: 'Report ready: no open upsell deals.', lines: [] }
    return {
      headline: ups.length === 1 ? `Report ready: 1 open upsell deal, ${top.Name}, ${money(top.Amount)}.` : `Report ready: ${ups.length} open upsell deals worth ${money(ups.reduce((t, o) => t + o.Amount, 0))}. Largest: ${top.Name}.`,
      lines: ups.map(o => `${o.Name}: ${openStageOf(o)}, ${money(o.Amount)}.${o.NextStep ? ` Next step: ${o.NextStep}.` : ''}`),
    }
  },
  'a-deal': state => {
    const moves = OPP_MOVES.filter(m => (state.opps || []).some(o => o.Id === m.opportunityId))
    if (!moves.length) return { headline: 'No changes on open deals since the last run.', lines: [] }
    return { headline: `${moves.length} changes on open deals: ${moves.map(m => m.short).join(', ')}.`, lines: moves.map(m => `${state.opps.find(o => o.Id === m.opportunityId).Name}: ${m.text}.`) }
  },
}
export function agentOutput(a, state) {
  if (!a.templateId && SEED_OUT[a.seed]) return SEED_OUT[a.seed](state)
  if (!a.templateId) return { headline: 'Sample output. The prototype has no seed data for this job.', lines: [], demo: true }
  const t = TEMPLATES.find(x => x.id === a.templateId)
  return templateOutput(a.templateId, state, { sample: !!t && missingNeeds(state, t.needs).length > 0, n: agentRunLog(state, a.id).length })
}

// Custom agent prompt to the template whose output it matches (keyword rules, first hit wins). null: no seed output.
const TPL_RULES = [
  [/churn/, 'churn'],
  // The nex.ai agents with 1 clear keyword, before the generic rules: 'renewals at risk' is renewals, 'stalled deals' is not risk.
  [/renewal/, 'renewals'],
  [/\bqbrs?\b|business review/, 'qbr'],
  [/win ?\/ ?loss|win-loss/, 'win-loss'],
  [/closed[- ]lost|lost deals/, 'closed-lost'],
  [/reddit|subreddit/, 'reddit-scout'],
  [/twitter|\btweets?\b/, 'x-scout'],
  [/investor|fundrais/, 'fundraise'],
  [/waitlist|wait list/, 'waitlist'],
  [/design partner/, 'design-partners'],
  [/hygiene|duplicates?\b|dedupe/, 'crm-hygiene'],
  [/single[- ]thread/, 'single-thread'],
  [/buying committee/, 'buying-committee'],
  [/onboarding/, 'onboarding'],
  [/expansion|upsell/, 'expansion'],
  [/demo requests?/, 'demo-requests'],
  [/inbound leads?|lead scor/, 'lead-scoring'],
  [/board update|revenue review/, 'rev-cos'],
  [/going quiet|gone quiet|stalled/, 'dark-deals'],
  [/no open (opp|deal)|untouched|net-new|no recent (outreach|activity)/, 'netnew'],
  [/risk|slip/, 'risk'],
  [/forecast/, 'forecast'],
  [/lookalike|similar|look like/, 'lookalike'],
  [/news/, 'news'],
  [/follow-up|follow up|after (every|each) meeting/, 'followup'],
  [/take notes|meeting notes|notetaker/, 'notetaker'],
  [/meeting|prep/, 'movement'],
  [/theme/, 'themes'],
  [/competitor|competitive|objection|battlecard/, 'competitor'],
  [/prioriti|focus on|top \d+ accounts/, 'prioritize'],
]
export const templateFor = text => TPL_RULES.find(([re]) => re.test((text || '').toLowerCase()))?.[1] || null

// A name for an agent from its prompt: 'Every Monday, find X. Then Y' gives 'Find X'.
// Breaks at a word, never mid-word (Nov 2026: "...identify accoun" in the header and the save toast).
export const titleFrom = p => { const t = (p || '').replace(/^every \w+( at [^,]+)?,?\s*/i, '').split(/[,.]/)[0].trim(); const cut = t.length > 42 ? t.slice(0, 42).replace(/\s+\S*$/, '') : t; return (cut[0] || 'A').toUpperCase() + cut.slice(1) }

/* The tuning brief restates the agent's own prompt, or its target and goal. Never the captured brief about other prospects.
   Lives here, not in a page, so the store can rewrite stale summaries on load (store.jsx refreshSeed). */
export const lowerFirst = t => /^[A-Z][a-z]/.test(t || '') ? t[0].toLowerCase() + t.slice(1) : t || ''
export const noStop = t => (t || '').trim().replace(/[.!?]+$/, '')
export function tuningSummary({ kind, prompt, target, goal }) {
  const what = kind === 'inbound' ? 'Inbound campaign' : 'Outbound campaign'
  const aim = `Goal: ${lowerFirst(noStop(goal) || 'Book a 30 minute intro')}.`
  return prompt ? `${what} from your prompt: “${noStop(prompt)}”. ${aim}` : `${what} for ${lowerFirst(noStop(target) || 'your prospects')}. ${aim}`
}

/* Outbound in review mode (Proposed). The prospect list follows the prompt's target role (Demo: search is simulated).
   rows: [{ whoId, ok, reason?, logo? }]; name, title, company and city come from model.js personById.
   matched: false when no set fits the prompt, so the review can say the list does not follow it. */
export function prospectSet(prompt) {
  const set = PROSPECT_SETS.find(x => x.match.test(prompt || ''))
  return set ? { rows: set.rows, matched: true } : { rows: PROSPECTS, matched: false }
}

/* Step 1 for 1 prospect row ({ whoId }), pending in Review: a Draft (origin 'agent'). The body is signals.js groundedEmail: the
   strongest real signals for the person and account open it, with draft.grounding saying which; none gives the plain template
   (the user's pitch line, no invented facts). toAddress is the person's own email, else the row's (data.js PROSPECTS), so Enroll in sequence and the outbound
   run see this draft as the same person (outbound.js heldBy). sequenceId: the agent's sequence, when it has 1. */
export function prospectDraft(row, agentId, state, sequenceId) {
  const p = personById(row?.whoId)
  return {
    id: newId('drf'), createdAt: now(), ownerId: state.user?.Id, origin: 'agent', agentId, ...(sequenceId ? { sequenceId } : {}),
    status: 'pending', step: 1, whoId: p?.Id || row?.whoId, whatId: accountIdOf(p), toAddress: p?.Email || row?.toAddress || '',
    subject: `Quick idea for ${companyOf(p)}`,
    ...groundedEmail(state, { whoId: p?.Id || row?.whoId, accountId: accountIdOf(p), lead: runLead(p?.Id || row?.whoId), first: firstName(p) }),
  }
}

export function updateLabel(u) {
  const v = reviewValue(u)
  if (u.field === 'StageName') return `Move to ${v}`
  if (u.field === 'Role') return `Set ${whoName(u.whoId) || 'this person'} as ${v}`
  return `Change close date to ${fmtDate(v)}`
}
// 'your email', 'your meetings' or 'your email and meetings', from source kinds ('email', 'meeting'). Falsy kinds are ignored.
export const sourcesText = kinds => { const k = new Set(kinds.filter(Boolean)); return k.has('email') && k.has('meeting') ? 'your email and meetings' : k.has('meeting') ? 'your meetings' : 'your email' }
// 'email from Ron Blankfield' or 'meeting Brightline Health, QBR' (model.js reviewSource).
export const sourceLabel = u => { const src = reviewSource(u); return src.kind === 'email' ? `email from ${src.who}` : `meeting ${src.title || 'notes'}` }

/* Confidence (Proposed, 18 Oct 2026, after Rox's per-answer confidence, 82KLSJ1IlEQ @ 2:14). A level from the evidence the item
   carries, never a model score or an invented percentage. high: someone said it in a quote (email or meeting). medium: Raya inferred
   it from a meeting note, nobody said it. low: no quote and no note. { level, label, why }. Review lists low first. */
export const CONFIDENCE_RANK = { low: 0, medium: 1, high: 2 }
export function confidenceOf(u) {
  const src = reviewSource(u), where = src.kind === 'email' ? 'an email' : 'a meeting'
  if (src.quote) return { level: 'high', label: 'High confidence', why: `${src.who || 'The customer'} said it in ${where}.` }
  if (src.note) return { level: 'medium', label: 'Medium confidence', why: `Inferred from ${where}.` }
  return { level: 'low', label: 'Low confidence', why: 'No quote or note backs this. Check it before you approve.' }
}

/* 1 approval grammar for all outbound email (Proposed). A batch is 1 card with 1 Approve:
   - a run batch: an outbound run or enroll batch waiting for approval (its drafts carry d.runId);
   - an agent batch: the pending step-1 drafts of 1 outbound agent (the seeded NY drafts, a wizard agent's first emails).
   Inbound drafts, later steps and job drafts still wait 1 by 1. */
const outboundAgent = (s, id) => (s.agents || []).find(a => a.id === id && a.kind === 'outbound')
export const inAgentBatch = (s, d) => !!d && !d.runId && d.origin === 'agent' && (d.step || 1) === 1 && !!outboundAgent(s, d.agentId)
// [{ agent, drafts }] in agent order, drafts in Review order. Only agents with a pending step-1 draft.
export function agentBatches(s) {
  const pending = (s.drafts || []).filter(d => d.status === 'pending' && inAgentBatch(s, d))
  return (s.agents || []).map(agent => ({ agent, drafts: pending.filter(d => d.agentId === agent.id) })).filter(b => b.drafts.length)
}
// A run's batch drafts in the run's own order (fit order): run.draftIds read from state.drafts.
export const batchDrafts = (s, r) => (Array.isArray(r?.draftIds) ? r.draftIds : []).map(id => draftById(s, id)).filter(Boolean)
// Runs waiting for approval, oldest first. Agent job runs are never batches.
export const runBatches = s => outboundRuns(s).filter(r => r?.status === 'awaiting').sort((x, y) => (Date.parse(x.startedAt) || 0) - (Date.parse(y.startedAt) || 0))

// What waits in Review: batches (runs and agents), other pending drafts and pending review items. total feeds every badge.
export function reviewCounts(s) {
  const drafts = (s.drafts || []).filter(d => d.status === 'pending' && !d.runId && !inAgentBatch(s, d)).length
  const batches = runBatches(s).length + agentBatches(s).length, updates = (s.reviewItems || []).filter(u => u.status === 'pending').length
  return { drafts, batches, updates, total: drafts + batches + updates }
}
