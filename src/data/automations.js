/* Automations data and engine (Proposed, 22 Oct 2026). Demo data only: every count, credit figure and run below is made up.
   Matches Lightfield's Automations (plain-language steps, triggers, run-as user, Run now, Pause, emails go to review) and Workflows
   (webhook trigger, HTTP, code and agent steps), plus Twenty's versioned workflows (the live version is immutable, edits go to a draft,
   every publish is a new version, run history per run).
   Better: a dry run with a credit preview is required before Publish, every record change is a suggestion in Approvals unless that
   field is set to Auto, guardrails per automation (runs per day, credits per month, allowed fields), and a workspace kill switch.

   Model
   Automation = { id, name, object, status: 'live' | 'paused' | 'draft', runAs, versions: [Version], liveV, draft: Def | null,
                  guardrails: { maxPerDay, maxCredits, fields: [fieldKey], emailApproval: true, minConfidence: 'high' | 'medium' | 'never' }, lastRunAt, runsWeek, waiting, testedKey }
   Version    = { v, at, by, note, def: Def }  (read-only once published)
   Def        = { trigger: { kind, ...fields }, steps: [Step], entry?, goal?, exits?: [string] }  (entry, goal, exits: optional on any automation; with a goal it is what people call a journey)
   Step       = { id, type, text, ...typed fields, paths?: [Path] }  (paths on split, abtest and waitFor only)
   Path       = { id, label, rule?, share?, timeout?, other?, steps: [Step] }  rule: { kind: 'event', event, days } | { kind: 'field', field, op, value }  (a tree: paths never join. Helpers: data/journey.js)
   A module store (not the app store): state survives moving between #/automations and #/automations/<id> in 1 session. */
import { useSyncExternalStore } from 'react'
import { USER_IDS, ICP, AGENT_IDS } from '../data'
import { hoursAgo, daysAgo } from '../time'
import { flatten, newPaths } from './journey'

/* ---------- Catalog ---------- */
export const TRIGGERS = {
  meeting: { label: 'Meeting ends', icon: 'meet', sum: t => `When a meeting ends${t.external ? ' with an external guest' : ''}` },
  schedule: { label: 'Schedule', icon: 'clock', sum: t => `${t.every || 'Every day'} at ${t.at || '8:00'}` },
  record: { label: 'Record changes', icon: 'record', sum: t => `When a ${t.object || 'deal'} ${t.change || 'is updated'}` },
  stage: { label: 'Stage changes', icon: 'opps', sum: t => `When a deal moves to ${t.to || 'any stage'}` },
  webhook: { label: 'Webhook', icon: 'webhook', sum: () => 'When a webhook is received' },
  // From the old step builder (10 Nov 2026, IA step 2): 1 trigger list for every automation.
  transcript: { label: 'Transcript ready', icon: 'notes', sum: () => 'When a meeting transcript is ready' },
  form: { label: 'Form submitted', icon: 'record', sum: t => `When ${t.form ? 'the ' + t.form + ' form' : 'a form'} is submitted` },
  manual: { label: 'Manual', icon: 'play', sum: () => 'When someone clicks Run now' },
  // Journeys (10 Nov 2026): a buying signal starts most GTM journeys.
  signal: { label: 'Signal fires', icon: 'signals', sum: t => `When ${(t.signal || 'any signal').toLowerCase()} fires for a company` },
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
  // Journey steps (10 Nov 2026, src/data/journey.js). split, abtest and waitFor branch: the run goes down 1 of their paths.
  waitFor: { label: 'Wait until', icon: 'alarm', credits: 0, blurb: 'Waits for something to happen, up to a time limit. Each outcome has its own path.' },
  split: { label: 'Split', icon: 'column', credits: 0, blurb: 'Sends each record down the first path whose rule it meets.' },
  abtest: { label: 'A/B split', icon: 'tune', credits: 0, blurb: 'Sends a share of records down each path, to compare them.' },
  assign: { label: 'Assign to agent', icon: 'agents', credits: 0, blurb: 'Hands the record to an agent, who works it toward the goal.' },
  call: { label: 'Call task', icon: 'call', credits: 0, blurb: 'Adds a call to the owner’s Tasks, with talking points.' },
  app: { label: 'App action', icon: 'apps', credits: 1, blurb: 'Calls any connected app: Slack, LinkedIn, your CRM, Apollo and more. What it may do follows that app’s consent.' },
  linkedin: { label: 'LinkedIn task', icon: 'linkedin', credits: 0, blurb: 'Adds a LinkedIn step to the owner’s Tasks. Raya never posts or sends on LinkedIn.' },
}
export const STEP_ORDER = ['agent', 'update', 'email', 'create', 'task', 'branch', 'wait', 'http', 'code']
// What a journey's add menu offers, in the order a GTM person reaches for them.
export const JOURNEY_ORDER = ['email', 'waitFor', 'split', 'abtest', 'app', 'call', 'linkedin', 'task', 'assign', 'agent', 'update', 'create', 'wait']
export const OPS = ['is', 'is not', 'is empty', 'is within days', 'was more than days ago']
// How many times a trigger fires a month, for the credit preview (demo estimates).
export const RUNS_PER_MONTH = { meeting: 60, schedule: 22, record: 40, stage: 12, webhook: 30, manual: 4, signal: 30, transcript: 50, form: 30 }

// A journey counts every step on every path: the most a run could cost.
export const creditsPerRun = def => flatten(def.steps).reduce((n, s) => n + (STEPS[s.type]?.credits || 0), 0)
export const triggerSummary = t => (TRIGGERS[t.kind] || TRIGGERS.manual).sum(t)
const sid = () => 's' + Math.random().toString(36).slice(2, 8)
const step = (type, text, extra = {}) => ({ id: sid(), type, text, ...extra })
// The signal play chain as steps: enrich, find people, qualify, continue only on a yes, hand to the SDR agent, alert the team.
const signalChain = firstEmail => [
  step('agent', 'Enrich the company: size, stack, funding and recent news.', { inputs: ['web'] }),
  step('agent', 'Find the people to reach: Revenue, Sales, RevOps and CTO. Add the ones missing.', { inputs: ['web', 'emails'] }),
  step('agent', 'Qualify: 200 people or more and runs Snowflake or BigQuery. Say yes or no, with the reason.', { inputs: ['web', 'notes'] }),
  step('branch', 'Continue only if it qualified.', { field: 'qualified', op: 'is', value: 'yes' }),
  step('assign', `Hand the company to the SDR agent. ${firstEmail} It waits for approval.`, { agent: 'sachin' }),
  step('app', 'Signal matched at {Company}. Sachin is on it.', { app: 'Slack', action: 'post', channel: '#signals' }),
]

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
  // 10 Nov 2026: a journey is an automation with a goal, not a second kind of thing to build. This is the ready-made way to start 1
  // (it replaced "Build a journey" in the New automation menu).
  { key: 'signaljourney', name: 'Funding signal to meeting', object: 'company', why: 'A funding signal starts it. It emails, waits for a reply, and stops when a meeting is booked.', def: () => journeyDef() },
  // Signal-based outbound (10 Nov 2026, Mothi: "move all signal based outbound as templates in automations"). These were signal plays
  // (#/plays?tab=signal): 4 triggers and 1 chain, enrich, find people, qualify, hand to an agent, alert. Same chain, as steps you can edit.
  { key: 'sigweb', name: 'Pricing page visitors', object: 'company', why: 'Someone at a target company keeps visiting pricing. Raya qualifies it and hands it to an agent.',
    def: () => ({ trigger: { kind: 'signal', signal: 'Pricing page visit' }, entry: 'Once only', goal: 'Meeting booked', exits: ['Deal is closed'], steps: signalChain('Draft a first email that speaks to what they looked at on pricing.') }) },
  { key: 'sigjob', name: 'Champion changed jobs', object: 'company', why: 'A contact you know starts a new role. Raya opens the door at the new company.',
    def: () => ({ trigger: { kind: 'signal', signal: 'Job change' }, entry: 'Once only', goal: 'Meeting booked', exits: ['Deal is closed'], steps: signalChain('Draft a note to the champion in their new role, with what worked last time.') }) },
  { key: 'sigusage', name: 'Product usage change', object: 'company', why: 'Seats or invites jump or drop. Raya works out why and tells the owner.',
    def: () => ({ trigger: { kind: 'signal', signal: 'Product usage change' }, steps: [
      step('agent', 'Say what changed in usage, by how much, and the likely reason from recent emails and meetings.', { inputs: ['emails', 'meetings', 'notes'] }),
      step('task', 'Add a task for the owner: expansion if usage rose, a check-in if it fell.', { title: 'Follow up on the usage change', due: 1 }),
      step('app', 'Usage changed at {Company}. The reason and next step are on the record.', { app: 'Slack', action: 'post', channel: '#signals' }),
    ] }) },
  { key: 'sigcrm', name: 'Stage change follow-through', object: 'deal', why: 'A deal moves stage. Raya finds who else to bring in and sets the next step.',
    def: () => ({ trigger: { kind: 'stage', to: 'any stage' }, steps: [
      step('agent', 'List who on the buying side is missing for this stage, by role, from the people on the company.', { inputs: ['emails', 'meetings', 'web'] }),
      step('update', 'Suggest the deal’s next step for the new stage.', { field: 'NextStep', from: 'agent' }),
      step('task', 'Add a task for the owner to reach the missing people.', { title: 'Bring in the missing roles', due: 2 }),
    ] }) },
]
const templateOf = key => TEMPLATES.find(t => t.key === key)
// A definition from plain data (11 Nov 2026, Build your CRM): a template's key, or a trigger and steps as [type, text, extra].
export const defFrom = a => a.template ? templateOf(a.template).def() : { trigger: a.trigger, steps: a.steps.map(([type, text, extra]) => step(type, text, extra)) }

/* ---------- Seed (demo) ---------- */
const BEN = USER_IDS.ben, TAYLOR = USER_IDS.taylor
// minConfidence (10 Nov 2026, record.js): the level an AI step must reach before an Auto field is written without a person.
const guard = (fields, extra = {}) => ({ maxPerDay: 50, maxCredits: 1500, fields, emailApproval: true, minConfidence: 'high', ...extra })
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
    journeySeed(),
    ...JOB_SEEDS(),
  ]
}
// A GTM journey (10 Nov 2026): a signal starts it, an email waits for approval, then it waits for a reply and splits on what happened.
function journeyDef() {
  const wait = step('waitFor', 'Wait for a reply to the first email.', { event: 'Reply', days: 3 })
  const [replied, none] = newPaths('waitFor', wait)
  const intent = step('split', 'Split by what they did instead of replying.')
  const [opened, other] = newPaths('split')
  const visit = { ...opened, label: 'Visited pricing', rule: { kind: 'event', event: 'Pricing page visit', days: 7 } }
  const ab = step('abtest', 'Test 2 nudges on everyone else.')
  const [pa, pb] = newPaths('abtest')
  replied.steps = [step('app', 'Funding reply from {Company}. Sachin is on it.', { app: 'Slack', action: 'post', channel: '#sales' }), step('assign', 'Hand the reply to the SDR agent to book a meeting.', { agent: 'sachin' })]
  visit.steps = [step('call', 'Call within a day. Lead with the pricing question.', { due: 1 })]
  pa.steps = [step('email', 'Short nudge with 1 customer story from their industry.', { to: 'Main contact', subject: 'Re: {Company} and Raya' })]
  pb.steps = [step('linkedin', 'Connect with the champion and like their last post.', {})]
  ab.paths = [{ ...pa, label: 'A: email' }, { ...pb, label: 'B: LinkedIn' }]
  other.steps = [ab]
  intent.paths = [visit, other]
  none.steps = [intent]
  wait.paths = [replied, none]
  const def = { trigger: { kind: 'signal', signal: 'Funding' }, entry: 'Once only', goal: 'Meeting booked', exits: ['Deal is closed', `ICP fit below ${ICP.fitMin}`], steps: [
    step('agent', 'Read the funding news and the company’s site. Write 1 line on why now.', { inputs: ['web', 'emails'] }),
    step('email', 'Draft a first email to the likely buyer, with the why-now line.', { to: 'Main contact', subject: 'Congrats on the round' }),
    wait] }
  return def
}
function journeySeed() {
  const def = journeyDef()
  return { id: 'a5', name: 'Funding signal to meeting', object: 'company', status: 'draft', runAs: BEN, liveV: null, testedKey: null, versions: [],
    draft: def, guardrails: guard(['NextStep'], { maxPerDay: 40, maxCredits: 1200 }), lastRunAt: null, runsWeek: 0, waiting: 0 }
}

/* ---------- Step jobs, moved in (10 Nov 2026, IA step 2: docs/ia-agents-automations-2026-11-10.md) ----------
   A job built with steps is an automation. It keeps its id, so old #/agents/a/<id> links land on #/automations/<id>.
   A job hired from the Library (templateId, no steps) stays an agent job. isStepJob is the 1 test, used by the store's load and here. */
export const isStepJob = a => !!a && a.kind === 'custom' && (!!a.workflow || !a.templateId)
// 'Every Monday at 8:00' to { every, at }. Words that are not a clock time fall back to a daily 8:00.
function scheduleOf(line = '') {
  const m = /^(Every [^@]+?) at (\d{1,2}:\d{2})$/.exec(line.trim())
  return m ? { kind: 'schedule', every: m[1], at: m[2] } : { kind: 'schedule', every: 'Every day', at: '8:00' }
}
function triggerOfJob(j) {
  const t = j.workflow?.trigger
  if (t) {
    if (t.type === 'schedule') return scheduleOf(t.schedule)
    if (t.type === 'meeting') return { kind: 'meeting', external: false }
    if (t.type === 'transcript') return { kind: 'transcript' }
    if (t.type === 'deal') return t.event === 'stage' ? { kind: 'stage' } : { kind: 'record', object: 'deal', change: t.event === 'created' ? 'is created' : 'is updated' }
    if (t.type === 'webhook') return { kind: 'webhook' }
    if (t.type === 'column') return { kind: 'record', object: 'company', change: 'gets a research answer' }
    return { kind: 'manual' }
  }
  const line = j.schedule || ''
  if (/form/i.test(line)) return { kind: 'form' }
  if (/^Every /.test(line)) return scheduleOf(line)
  if (/meeting/i.test(line)) return { kind: 'meeting', external: false }
  return { kind: 'manual' }
}
// The old step kinds, mapped onto the 1 step list. Approval steps drop out: drafts and record changes always wait in Approvals.
// A For each loop runs once per record already, so its body moves up a level.
function stepsOfFlow(nodes = []) {
  const out = []
  for (const n of nodes) {
    if (n.kind === 'ai') out.push(step('agent', n.prompt || n.title, { inputs: ['emails', 'meetings'] }))
    else if (n.kind === 'gate') out.push(step('branch', 'Continue only if ' + (n.cond?.text || 'the condition holds').replace(/^\w/, c => c.toLowerCase()) + '.', { field: 'NextStep', op: 'is not', value: '' }))
    else if (n.kind === 'branch') { const [yes, other] = newPaths('split'); out.push({ ...step('split', n.cond?.text || 'Split'), paths: [{ ...yes, label: n.cond?.text || 'Yes', steps: stepsOfFlow(n.then) }, { ...other, steps: stepsOfFlow(n.else) }] }) }
    else if (n.kind === 'loop') out.push(...stepsOfFlow(n.body))
    else if (n.kind === 'wait') { const [amount, unit] = String(n.duration || '1 hours').split(' '); out.push(step('wait', 'Wait ' + (n.duration || '1 hour') + '.', { amount: Number(amount) || 1, unit: unit || 'hours' })) }
    else if (n.kind === 'action') {
      if (n.act === 'email') out.push(step('email', n.title, { to: 'Main contact', subject: n.title }))
      else if (n.act === 'slack') out.push(step('app', n.title, { app: 'Slack', action: 'post', channel: '#sales' }))
      else if (n.act === 'crm') out.push(step('update', n.title, { field: 'NextStep', from: 'agent' }))
      else if (n.act === 'sequence') out.push(step('assign', n.title, { agent: 'sachin' }))
      else if (n.act === 'http') out.push(step('http', n.title, { method: 'POST', url: n.fields?.find(f => f.key === 'url')?.value || 'https://example.com/hook', body: '' }))
      else if (n.act !== 'fetch') out.push(step('task', n.title, { title: n.title, due: 0 }))
    }
  }
  return out
}
// A job saved before workflows has only its instructions: 1 AI step that reads them.
const defOfJob = j => ({ trigger: triggerOfJob(j), steps: j.workflow?.steps?.length ? stepsOfFlow(j.workflow.steps) : [step('agent', j.prompt || j.name, { inputs: ['emails', 'meetings'] })] })
function fromJob(j, def = defOfJob(j)) {
  const at = j.workflow?.savedAt || j.createdAt || new Date().toISOString(), runAs = j.ownerId || BEN
  const published = j.status === 'running' || (j.counts?.runs || 0) > 0
  return { id: j.id, name: j.name, object: j.object || 'deal', status: j.status === 'running' ? 'live' : published ? 'paused' : 'draft', runAs,
    liveV: published ? 1 : null, testedKey: null, versions: published ? [{ v: 1, at, by: runAs, note: 'Moved from Jobs', def }] : [], draft: published ? null : def,
    guardrails: guard(['NextStep']), lastRunAt: j.lastRunAt || null, runsWeek: Math.min(7, j.counts?.runs || 0), waiting: 0, onHome: !!j.onHome, movedFrom: 'job' }
}
// The 4 seeded step jobs, written in the 1 step list. Same ids, names, owners and schedules as the old seed (store.jsx SEED_AGENTS).
const JOB_SEEDS = () => [
  fromJob({ id: AGENT_IDS.org, name: 'Update Org Chart', object: 'person', status: 'running', ownerId: BEN, createdAt: daysAgo(41), counts: { runs: 6 } },
    { trigger: { kind: 'schedule', every: 'Every Monday', at: '8:00' }, steps: [
      step('agent', 'Find new hires and role changes at my top companies, from the web and recent emails.', { inputs: ['web', 'emails'] }),
      step('update', 'Suggest each person’s new title from the role change.', { field: 'Title', from: 'agent' })] }),
  fromJob({ id: AGENT_IDS.rsvp, name: 'CRO Summit RSVP Form Intake', object: 'person', status: 'running', ownerId: BEN, createdAt: daysAgo(38), counts: { runs: 41 } },
    { trigger: { kind: 'form', form: 'CRO Summit RSVP' }, steps: [
      step('create', 'Suggest a person for the RSVP if they are not in the CRM yet.', { target: 'person', name: '{Name}' }),
      step('agent', 'Match the person to a company and name its owner.', { inputs: ['emails'] }),
      step('task', 'Tell the company owner who RSVPd.', { title: 'New CRO Summit RSVP', due: 0 })] }),
  { ...fromJob({ id: AGENT_IDS.deal, name: 'Deal Update', object: 'deal', status: 'running', ownerId: BEN, createdAt: daysAgo(35), counts: { runs: 23 }, onHome: true },
    { trigger: { kind: 'schedule', every: 'Every day', at: '7:00' }, steps: [
      step('agent', 'Summarise what changed on this open deal since the last run.', { inputs: ['emails', 'meetings', 'notes'] })] }), lastRunAt: hoursAgo(3) },
  fromJob({ id: AGENT_IDS.upsell, name: 'Upsell Deal Demo Report', object: 'deal', status: 'running', ownerId: TAYLOR, createdAt: daysAgo(31), counts: { runs: 4 }, onHome: true },
    { trigger: { kind: 'schedule', every: 'Every Friday', at: '16:00' }, steps: [
      step('agent', 'Read the deal, its usage and its last meetings. Say in 2 lines whether it has upsell potential and why.', { inputs: ['emails', 'meetings'] }),
      step('update', 'Suggest the next step for the upsell.', { field: 'NextStep', from: 'agent' })] }),
]

/* ---------- Store ---------- */
// Kept across reloads (8 Nov 2026, tests/modules/agents-team.test.mjs): new automations and Pause all were lost on reload. Same pattern as data/skills.js.
const KEY = 'raya.automations.v1'
let S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.autos)) { const seen = v.seenSeeds || []; const add = seen.includes('a5') || v.autos.some(a => a.id === 'a5') ? [] : [journeySeed()]
      // a5v2 (10 Nov 2026): split rules and exits now read the CRM. An a5 still unpublished from before is swapped for the bound one.
      // a5v3 (10 Nov 2026): the seed gained a Slack app action.
      const autos = [...v.autos, ...add].map(a => a.id === 'a5' && !seen.includes('a5v3') && !a.versions.length ? journeySeed() : a)
      return { runs: {}, pausedAll: false, ...v, autos, seenSeeds: [...new Set([...seen, 'a5', 'a5v2', 'a5v3'])] } } } catch { /* storage blocked */ } return { autos: seed(), pausedAll: false, runs: {} } })()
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
// The store's load hands over step jobs still in state.agents (workspaces saved before 10 Nov 2026). Each is kept raw under BACKUP
// first, then added once. A seeded job gets its hand-written steps; the name and status stay the user's.
const BACKUP_KEY = 'raya.backup.stepJobs.v1'
export function importJobs(jobs) {
  const have = new Set(S.autos.map(a => a.id)), fresh = (jobs || []).filter(j => isStepJob(j) && !have.has(j.id))
  if (!fresh.length) return 0
  try { const old = JSON.parse(localStorage.getItem(BACKUP_KEY) || '[]'); localStorage.setItem(BACKUP_KEY, JSON.stringify([...old, ...fresh])) } catch { /* storage blocked */ }
  const seeds = JOB_SEEDS()
  const add = fresh.map(j => { const sd = seeds.find(x => x.id === j.id), base = sd || fromJob(j)
    return sd ? { ...base, name: j.name, status: j.status === 'running' ? 'live' : 'paused', onHome: !!j.onHome } : base })
  set(s => ({ ...s, autos: [...s.autos, ...add] }))
  return add.length
}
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
