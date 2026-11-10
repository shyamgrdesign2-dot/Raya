/* Automations data and engine (Proposed, 22 Oct 2026). Demo data only: every count, credit figure and run below is made up.
   Matches Lightfield's Automations (plain-language steps, triggers, run-as user, Run now, Pause, emails go to review) and Workflows
   (webhook trigger, HTTP, code and agent steps), plus Twenty's versioned workflows (the live version is immutable, edits go to a draft,
   every publish is a new version, run history per run).
   Better: a dry run with a credit preview is required before Publish, every record change is a suggestion in Approvals unless that
   field is set to Auto, guardrails per automation (runs per day, credits per month, allowed fields), and a workspace kill switch.

   Model
   Automation = { id, name, object, status: 'live' | 'paused' | 'draft', runAs, versions: [Version], liveV, draft: Def | null,
                  guardrails: { maxPerDay, maxCredits, fields: [fieldKey], emailApproval: true }, lastRunAt, runsWeek, waiting, testedKey }
   Version    = { v, at, by, note, def: Def }  (read-only once published)
   Def        = { trigger: { kind, ...fields }, steps: [Step] }
   Step       = { id, type, text, ...typed fields }
   A module store (not the app store): state survives moving between #/automations and #/automations/<id> in 1 session. */
import { useSyncExternalStore } from 'react'
import { USER_IDS } from '../data'
import { hoursAgo, daysAgo } from '../time'

/* ---------- Catalog ---------- */
export const TRIGGERS = {
  meeting: { label: 'Meeting ends', icon: 'meet', sum: t => `When a meeting ends${t.external ? ' with an external guest' : ''}` },
  schedule: { label: 'Schedule', icon: 'clock', sum: t => `${t.every || 'Every day'} at ${t.at || '8:00'}` },
  record: { label: 'Record changes', icon: 'record', sum: t => `When a ${t.object || 'deal'} ${t.change || 'is updated'}` },
  stage: { label: 'Stage changes', icon: 'opps', sum: t => `When a deal moves to ${t.to || 'any stage'}` },
  webhook: { label: 'Webhook', icon: 'webhook', sum: () => 'When a webhook is received' },
  manual: { label: 'Manual', icon: 'play', sum: () => 'When someone clicks Run now' },
}
// credits: per step per run (demo pricing).
export const STEPS = {
  agent: { label: 'AI step', icon: 'spark', credits: 4, blurb: 'Reads emails, meetings and notes, then answers in plain words.' },
  update: { label: 'Update record', icon: 'edit', credits: 1, blurb: 'Suggests a field change. It waits in Approvals unless the field is Auto.' },
  email: { label: 'Draft email', icon: 'mail', credits: 2, blurb: 'Writes a draft. It always waits for your approval.' },
  create: { label: 'Create record', icon: 'plus', credits: 1, blurb: 'Suggests a new deal, company or person.' },
  task: { label: 'Create task', icon: 'task', credits: 0, blurb: 'Adds a task to the owner’s Tasks.' },
  branch: { label: 'If / else', icon: 'filter', credits: 0, blurb: 'Continues only when a condition holds.' },
  wait: { label: 'Wait', icon: 'hourglass', credits: 0, blurb: 'Pauses before the next step.' },
  http: { label: 'HTTP request', icon: 'webhook', credits: 1, blurb: 'Calls another tool’s API.' },
  code: { label: 'Code', icon: 'code', credits: 1, blurb: 'Runs Python in a sandbox on the record’s data.' },
}
export const STEP_ORDER = ['agent', 'update', 'email', 'create', 'task', 'branch', 'wait', 'http', 'code']
export const OPS = ['is', 'is not', 'is empty', 'is within days', 'was more than days ago']
// How many times a trigger fires a month, for the credit preview (demo estimates).
export const RUNS_PER_MONTH = { meeting: 60, schedule: 22, record: 40, stage: 12, webhook: 30, manual: 4 }

export const creditsPerRun = def => def.steps.reduce((n, s) => n + (STEPS[s.type]?.credits || 0), 0)
export const triggerSummary = t => (TRIGGERS[t.kind] || TRIGGERS.manual).sum(t)
const sid = () => 's' + Math.random().toString(36).slice(2, 8)
const step = (type, text, extra = {}) => ({ id: sid(), type, text, ...extra })

/* ---------- Templates: Lightfield's defaults, made better ---------- */
export const TEMPLATES = [
  { key: 'followup', name: 'Follow-up draft after external meetings', object: 'deal', why: 'A draft with the next step, ready when you leave the call.',
    def: () => ({ trigger: { kind: 'meeting', external: true }, steps: [
      step('agent', 'Read the transcript. List what we promised, what they asked, and the next step with a date.', { inputs: ['meetings', 'emails'] }),
      step('update', 'Suggest the deal’s next step from what was agreed.', { field: 'NextStep', from: 'agent' }),
      step('email', 'Draft a short follow-up to the main contact with the promises and the next step.', { to: 'Main contact', subject: 'Following up on today', tone: 'Plain and short' }),
      step('task', 'Add a task for each promise we made, due when we said.', { title: 'Send what we promised', due: 2 }),
    ] }) },
  { key: 'createdeal', name: 'Suggest a deal when a booked meeting has no open deal', object: 'company', why: 'Lightfield creates the deal. Raya suggests it, so your pipeline stays yours.',
    def: () => ({ trigger: { kind: 'record', object: 'meeting', change: 'is booked' }, steps: [
      step('branch', 'Continue only if the company has no open deal.', { field: 'openDeals', op: 'is empty', value: '' }),
      step('create', 'Suggest a new deal named after the company, owned by the meeting host.', { target: 'deal', name: '{Company}, New deal' }),
    ] }) },
  { key: 'atrisk', name: 'At-risk flag', object: 'deal', why: 'Closing in 30 days and no contact in 14. You see it before the forecast call.',
    def: () => ({ trigger: { kind: 'schedule', every: 'Every weekday', at: '8:00' }, steps: [
      step('branch', 'Continue only if the deal closes within 30 days.', { field: 'CloseDate', op: 'is within days', value: '30' }),
      step('branch', 'Continue only if no one has heard from the buyer in 14 days.', { field: 'lastContact', op: 'was more than days ago', value: '14' }),
      step('agent', 'Explain in 2 sentences why this deal is at risk, with the last thing the buyer said.', { inputs: ['emails', 'meetings'] }),
      step('task', 'Add a task for the owner to re-engage the buyer today.', { title: 'Re-engage the buyer', due: 0 }),
    ] }) },
  { key: 'closedlost', name: 'Closed-lost nudge at 60 days', object: 'deal', why: 'A reason to reach out again, drafted from why they said no.',
    def: () => ({ trigger: { kind: 'schedule', every: 'Every Monday', at: '9:00' }, steps: [
      step('branch', 'Continue only if the deal was lost more than 60 days ago.', { field: 'closedAt', op: 'was more than days ago', value: '60' }),
      step('agent', 'Find why they said no and anything that has changed since, like a new hire or funding.', { inputs: ['emails', 'meetings', 'web'] }),
      step('email', 'Draft a check-in that speaks to the reason they said no.', { to: 'Main contact', subject: 'Worth another look?', tone: 'Warm and brief' }),
    ] }) },
  { key: 'renewal', name: 'Renewal reminders at 120, 90 and 60 days', object: 'company', why: 'Lightfield has no renewal workflow. Raya treats renewals as first class.',
    def: () => ({ trigger: { kind: 'schedule', every: 'Every day', at: '8:00' }, steps: [
      step('branch', 'Continue only if the renewal date is 120, 90 or 60 days away.', { field: 'renewalDate', op: 'is within days', value: '120' }),
      step('agent', 'Summarise company health: usage, open issues, champion changes, and contract value.', { inputs: ['emails', 'meetings', 'notes'] }),
      step('update', 'Suggest the next step for the renewal.', { field: 'raya.nextStep', from: 'agent' }),
      step('email', 'Draft a renewal check-in to the champion.', { to: 'Champion', subject: 'Planning your renewal', tone: 'Plain and short' }),
    ] }) },
]
const templateOf = key => TEMPLATES.find(t => t.key === key)

/* ---------- Seed (demo) ---------- */
const BEN = USER_IDS.ben, TAYLOR = USER_IDS.taylor
const guard = (fields, extra = {}) => ({ maxPerDay: 50, maxCredits: 1500, fields, emailApproval: true, ...extra })
function seed() {
  const fu = templateOf('followup').def(), ar = templateOf('atrisk').def()
  const fuV2 = { ...fu, steps: fu.steps.slice(0, 3) }
  const fuV1 = { ...fu, steps: [fu.steps[2]] }
  const fuDraft = { trigger: fu.trigger, steps: [...fu.steps, step('wait', 'Wait 3 days for a reply.', { amount: 3, unit: 'days' }),
    step('branch', 'Continue only if they have not replied.', { field: 'replied', op: 'is not', value: 'yes' }),
    step('email', 'Draft a gentle nudge that repeats the next step.', { to: 'Main contact', subject: 'Re: Following up on today', tone: 'Plain and short' })] }
  return [
    { id: 'a1', name: 'Follow-up draft after external meetings', object: 'deal', status: 'live', runAs: BEN, liveV: 3, testedKey: null,
      versions: [
        { v: 1, at: daysAgo(40), by: BEN, note: 'First version: email only', def: fuV1 },
        { v: 2, at: daysAgo(21), by: BEN, note: 'Added the AI summary and next step', def: fuV2 },
        { v: 3, at: daysAgo(6), by: TAYLOR, note: 'Added tasks for each promise', def: fu },
      ], draft: fuDraft, guardrails: guard(['NextStep', 'CloseDate']), lastRunAt: hoursAgo(2), runsWeek: 14, waiting: 3 },
    { id: 'a2', name: 'At-risk flag', object: 'deal', status: 'live', runAs: BEN, liveV: 2, testedKey: null,
      versions: [
        { v: 1, at: daysAgo(30), by: BEN, note: 'Close in 30, no contact in 21', def: ar },
        { v: 2, at: daysAgo(9), by: BEN, note: 'No contact window down to 14 days', def: ar },
      ], draft: null, guardrails: guard(['NextStep'], { maxPerDay: 25, maxCredits: 800 }), lastRunAt: hoursAgo(5), runsWeek: 5, waiting: 1 },
    { id: 'a3', name: 'Weekly pipeline hygiene', object: 'deal', status: 'paused', runAs: TAYLOR, liveV: 1, testedKey: null,
      versions: [{ v: 1, at: daysAgo(18), by: TAYLOR, note: 'First version', def: { trigger: { kind: 'schedule', every: 'Every Friday', at: '16:00' }, steps: [
        step('agent', 'Check each open deal for a missing close date, amount or next step, and find the answer in recent emails.', { inputs: ['emails', 'meetings'] }),
        step('update', 'Suggest the missing close date from the buyer’s own words.', { field: 'CloseDate', from: 'agent' }),
        step('update', 'Suggest the missing amount from the latest proposal.', { field: 'Amount', from: 'agent' }),
      ] } }], draft: null, guardrails: guard(['CloseDate', 'Amount', 'NextStep'], { maxCredits: 600 }), lastRunAt: daysAgo(4, 16), runsWeek: 0, waiting: 0 },
    { id: 'a4', name: 'Trial signups to the CRM', object: 'company', status: 'draft', runAs: BEN, liveV: null, testedKey: null, versions: [],
      draft: { trigger: { kind: 'webhook' }, steps: [
        step('code', 'Pull the company domain and plan from the signup payload.', { code: "domain = payload['email'].split('@')[1]\nplan = payload.get('plan', 'trial')\nreturn {'domain': domain, 'plan': plan}" }),
        step('create', 'Suggest a company for the domain if it is not in the CRM yet.', { target: 'company', name: '{domain}' }),
        step('http', 'Tell the product team in their tool.', { method: 'POST', url: 'https://hooks.example.com/trials', body: '{ "company": "{Company}", "plan": "{plan}" }' }),
      ] }, guardrails: guard(['Industry', 'NumberOfEmployees'], { maxPerDay: 100, maxCredits: 400 }), lastRunAt: null, runsWeek: 0, waiting: 0 },
  ]
}

/* ---------- Store ---------- */
// Kept across reloads (8 Nov 2026, tests/modules/agents-team.test.mjs): new automations and Pause all were lost on reload. Same pattern as data/skills.js.
const KEY = 'raya.automations.v1'
let S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.autos)) return { runs: {}, pausedAll: false, ...v } } catch { /* storage blocked */ } return { autos: seed(), pausedAll: false, runs: {} } })()
const subs = new Set()
const set = fn => { S = fn(S); try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* storage blocked */ } subs.forEach(f => f()) }
export const useAutos = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => S)
export const autoOf = id => S.autos.find(a => a.id === id)
export const patch = (id, fn) => set(s => ({ ...s, autos: s.autos.map(a => a.id === id ? { ...a, ...fn(a) } : a) }))
export const setPausedAll = on => set(s => ({ ...s, pausedAll: on }))
export function addAuto({ name, object, def }) {
  const id = 'a' + Date.now().toString(36)
  set(s => ({ ...s, autos: [...s.autos, { id, name, object, status: 'draft', runAs: BEN, liveV: null, versions: [], draft: def, testedKey: null,
    guardrails: guard(object === 'deal' ? ['NextStep'] : object === 'company' ? ['raya.nextStep'] : ['Title']), lastRunAt: null, runsWeek: 0, waiting: 0 }] }))
  return id
}
export const removeAuto = id => set(s => ({ ...s, autos: s.autos.filter(a => a.id !== id) }))
export const addRun = (id, run) => set(s => ({ ...s, runs: { ...s.runs, [id]: [run, ...(s.runs[id] || [])] } }))
export const updateRun = (id, runId, fn) => set(s => ({ ...s, runs: { ...s.runs, [id]: (s.runs[id] || []).map(r => r.id === runId ? { ...r, ...fn(r) } : r) } }))
export const liveDef = a => a.versions.find(v => v.v === a.liveV)?.def || null
export const defKey = def => JSON.stringify(def)

/* ---------- Plain-language drafting (fake, keyword match) ---------- */
// What starts it, read from plain words (22 Oct 2026): a stage move, a meeting, a sign-up, a schedule, else Run now.
function triggerFromText(t) {
  const stage = /moves? to ([a-z ]+?)(,|$| stage)/.exec(t)
  if (stage) return { kind: 'stage', to: stage[1].trim().replace(/^\w/, c => c.toUpperCase()) }
  if (/meeting (ends|is over)|after (a |an |the )?(external )?(meeting|call)/.test(t)) return { kind: 'meeting', external: /external/.test(t) }
  if (/signs? up|sign-?up|webhook|form is submitted/.test(t)) return { kind: 'webhook' }
  if (/every|daily|weekly|monday|friday|morning/.test(t)) return { kind: 'schedule', every: /weekday/.test(t) ? 'Every weekday' : /monday/.test(t) ? 'Every Monday' : /friday/.test(t) ? 'Every Friday' : 'Every day', at: '8:00' }
  return { kind: 'manual' }
}
export function draftFromText(text) {
  const t = text.toLowerCase()
  const pick = /renew/.test(t) ? 'renewal' : /lost/.test(t) ? 'closedlost' : /risk|stale|quiet|no contact/.test(t) ? 'atrisk'
    : /(booked|no open deal|create a deal|new deal)/.test(t) ? 'createdeal' : /follow|after (a |the )?(meeting|call)/.test(t) ? 'followup' : null
  if (pick) { const tp = templateOf(pick); return { name: tp.name, object: tp.object, def: tp.def() } }
  // Up to 60 characters, cut at a word, never mid-word.
  const full = text.trim().replace(/\.$/, ''), name = (full.length > 60 ? full.slice(0, 60).replace(/[\s,]+\S*$/, '').replace(/(\s+(the|a|an|for|to|of|and|with|on|in))+$/i, '') : full) || 'New automation'
  return { name: name[0].toUpperCase() + name.slice(1), object: 'deal', def: { trigger: triggerFromText(t), steps: [
    step('agent', text.trim() || 'Read the deal’s recent emails and meetings.', { inputs: ['emails', 'meetings'] }),
    step('update', 'Suggest the deal’s next step from what the AI step found.', { field: 'NextStep', from: 'agent' }),
  ] } }
}
