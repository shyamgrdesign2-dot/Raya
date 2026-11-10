/* Job workflows (Proposed, 18 Oct 2026). A custom job is a vertical flow: 1 trigger on top, then numbered steps. Pure functions only:
   no store, no React. Sources, all Rox videos read 18 Oct 2026:
   - Vertical flow, If/Else box, For each loop, Static or mapped per field: yRh52t8_a0E @ 0:49, 0:43 (re-cut), 1:30; KPLTVjuo5bQ @ 50.1s.
   - Human approval inside a loop: yRh52t8_a0E @ 0:07 (re-cut) "Review this email draft and approve or reject with feedback".
   - Triggers and their help lines: yRh52t8_a0E @ 0:58 to 1:04 (re-cut); webhook URL and output schema: zkX9cK7HI3c @ 8.3s, yRh52t8_a0E @ 1:04.
   - Staged changes with New and Modified: 7-J8iw8O0wE @ 0:27, yRh52t8_a0E @ 1:47.
   - Failed test run and Autofix (fixes 1 of 2 issues): 7-J8iw8O0wE @ 0:46 to 1:00 (re-cut).
   - Before a meeting, then Stop if false: lzdEAqML-u8 @ 0:06.
   Every run here is simulated on seed or sample data. Nothing is sent. */
import { meetingRows } from './calendar'
import { accountName, whoName } from './model'
import { fmtWhen } from './time'
import { money } from './jobs'

const MIN = 60e3
export const TRIGGERS = [
  { id: 'manual', label: 'On demand', help: 'Runs when you press Run now.' },
  { id: 'schedule', label: 'On a schedule', help: 'Runs at a recurring time.' },
  { id: 'meeting', label: 'Before/after a meeting', help: 'Runs at a set time before or after a meeting.' },
  { id: 'transcript', label: 'On transcript completion', help: 'Runs when a meeting transcript is processed.' },
  { id: 'deal', label: 'On deal activity', help: 'Runs when a deal is created, updated or changes stage.' },
  { id: 'webhook', label: 'On webhook call', help: 'Runs when a webhook is called.' },
  { id: 'column', label: 'On research column answer', help: 'Runs when a research column fills a cell.' },
]
export const trigMeta = id => TRIGGERS.find(t => t.id === id) || TRIGGERS[0]
export const LEADS = [[15, '15 minutes'], [30, '30 minutes'], [120, '2 hours'], [1440, '24 hours']]
export const DEAL_EVENTS = [['stage', 'changes stage'], ['created', 'is created'], ['noreply', 'has no reply for 2 weeks']]
export const SCHEDULES = ['Every day at 9:00', 'Every Monday at 9:00', 'Every Sunday at 9:00']
export const LOOP_OVER = ['each company', 'each attendee', 'each next step', 'each open deal']
const leadWords = m => (LEADS.find(([v]) => v === m) || [m, m + ' minutes'])[1]

// 1 line for the job's trigger. Saved as agent.schedule, so the Jobs table and Settings read the same words.
export function triggerLine(t = {}) {
  switch (t.type) {
    case 'schedule': return t.schedule || SCHEDULES[0]
    case 'meeting': return `${leadWords(t.leadMin || 30)} ${t.when === 'after' ? 'after' : 'before'} each meeting`
    case 'transcript': return 'When a meeting transcript is ready'
    case 'deal': return 'When a deal ' + (DEAL_EVENTS.find(([v]) => v === t.event) || DEAL_EVENTS[0])[1]
    case 'webhook': return 'When the webhook is called'
    case 'column': return t.column ? `When ${t.column} gets an answer` : 'When any research column gets an answer'
    default: return 'On demand'
  }
}

export const KINDS = {
  ai: { label: 'AI step', icon: 'spark' },
  gate: { label: 'Stop if false', icon: 'flag' },
  branch: { label: 'If / Else', icon: 'chain' },
  loop: { label: 'For each', icon: 'refresh' },
  approval: { label: 'Human approval', icon: 'checkCircle' },
  wait: { label: 'Wait', icon: 'hourglass' },
  action: { label: 'Action', icon: 'bolt' },
}
// What an action does. external: it reaches someone outside Raya, so it drafts for approval. need: the app it needs.
export const ACTS = {
  notify: { label: 'Notify me in Raya', external: false },
  fetch: { label: 'Get records from Raya', external: false },
  email: { label: 'Draft an email', external: true, need: 'email' },
  slack: { label: 'Send a Slack message', external: true, need: 'chat' },
  list: { label: 'Add to a list', external: false },
  crm: { label: 'Update the CRM', external: true, need: 'crm' },
  sequence: { label: 'Add to a journey', external: true },
  http: { label: 'Call a webhook', external: true },
}

let seq = 0
const keyOf = title => (title || 'step').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'step'
// A step's id is readable and unique ('check_icp_fit_k3x1'). An AI step's output reads {{ id.output }}.
const nid = (base = 'step') => keyOf(base) + '_' + Date.now().toString(36).slice(-3) + (seq++).toString(36)
const field = (label, mode, value) => ({ key: keyOf(label), label, mode, value })
const ai = (title, prompt, fields = []) => { const id = nid(title); return { id, kind: 'ai', key: id, title, prompt, fields } }
const gate = (text, path, op = 'exists') => ({ id: nid('stop_if_false'), kind: 'gate', title: 'Stop if false', cond: { text, path, op } })
const branch = (text, path, op, then, els) => ({ id: nid('if_else'), kind: 'branch', title: 'If / Else', cond: { text, path, op }, then, else: els })
const wait = (duration = '1 hours') => ({ id: nid('wait'), kind: 'wait', title: 'Wait', duration })
const loop = (over, body) => ({ id: nid('for_each'), kind: 'loop', title: 'For each', over, body })
const approval = () => ({ id: nid('human_approval'), kind: 'approval', title: 'Human approval', text: 'Review this draft and approve or reject with feedback' })
const action = (act, title, fields = []) => ({ id: nid(title || act), kind: 'action', act, title: title || ACTS[act].label, fields })

// A blank step of each kind, for + Add step.
export function blank(kind, wf) {
  const g = gateFor(wf?.trigger?.type)
  if (kind === 'ai') return ai('New AI step', 'Describe what this step writes. Insert variables with the + button.')
  if (kind === 'gate') return gate(g.text, g.path)
  if (kind === 'branch') return branch(g.text, g.path, 'exists', [], [])
  if (kind === 'loop') return loop(LOOP_OVER[0], [])
  if (kind === 'approval') return approval()
  if (kind === 'wait') return wait()
  if (kind === 'action:http') return action('http', null, [field('Url', 'static', 'https://example.com/hook')])
  return action(kind.replace('action:', '') in ACTS ? kind.replace('action:', '') : 'notify')
}
// The natural gate for a trigger, written out.
function gateFor(type) {
  if (type === 'meeting' || type === 'transcript') return { text: "The meeting's company has an open deal", path: 'trigger.deal.stage' }
  if (type === 'webhook') return { text: 'The lead has an email', path: 'trigger.payload.email' }
  if (type === 'deal') return { text: 'The deal is still open', path: 'trigger.deal.stage' }
  if (type === 'column') return { text: 'The cell has an answer', path: 'trigger.cell.value' }
  return { text: 'There is at least 1 company to check', path: 'workflow.accounts' }
}
export const condCode = c => `{{ ${c.path} }} ${c.op === 'true' ? '== true' : c.op === 'false' ? '== false' : 'is not empty'}`

/* The first draft from the prompt (the builder's 'Here's what I built'). The trigger is guessed from the prompt's words, or given. */
export function guessTrigger(prompt = '') {
  const p = prompt.toLowerCase()
  if (/webhook|form|demo request|inbound lead|contact us/.test(p)) return { type: 'webhook' }
  if (/transcript/.test(p)) return { type: 'transcript' }
  if (/(before|ahead of|prior to|prep for|pre-meeting|prepare for) .*meeting|meeting brief|pre-meeting/.test(p)) return { type: 'meeting', when: 'before', leadMin: /24 hours|a day before|day before/.test(p) ? 1440 : /2 hours/.test(p) ? 120 : 30 }
  if (/after (a|the|each|every|my)? ?(meeting|call)/.test(p)) return { type: 'meeting', when: 'after', leadMin: 30 }
  if (/research column|column/.test(p)) return { type: 'column', column: '' }
  if (/no reply|gone dark|went dark|quiet|silent/.test(p)) return { type: 'deal', event: 'noreply' }
  if (/stage|deal (changes|moves|is updated)/.test(p)) return { type: 'deal', event: 'stage' }
  if (/sunday/.test(p)) return { type: 'schedule', schedule: 'Every Sunday at 9:00' }
  if (/monday|weekly/.test(p)) return { type: 'schedule', schedule: 'Every Monday at 9:00' }
  if (/every|daily/.test(p)) return { type: 'schedule', schedule: 'Every day at 9:00' }
  return { type: 'manual' }
}
export function buildFrom(prompt = '', trigger = guessTrigger(prompt)) {
  const t = { ...trigger }
  if (t.type === 'webhook') t.url = t.url || ''
  let steps
  switch (t.type) {
    case 'meeting': steps = t.when === 'after'
      ? [ai('Write the follow-up', 'Write a follow-up for {{ trigger.meeting.title }} with {{ trigger.meeting.attendees }}. Use only what the meeting notes say.', [field('Account', 'mapped', '{{ trigger.meeting.account }}')]), approval(), action('email', 'Draft the follow-up email')]
      : [gate("The meeting's company has an open deal", 'trigger.deal.stage'),
        ai('Write the pre-meeting brief', 'You are preparing me for {{ trigger.meeting.title }} at {{ trigger.meeting.start }}. The company is {{ trigger.meeting.account }}, the open deal is at {{ trigger.deal.stage }} for {{ trigger.deal.amount }}. Give me 3 talking points, the likely objection and the ask. Keep it scannable.', [field('Account', 'mapped', '{{ trigger.meeting.account }}'), field('Tone', 'static', 'Short and direct')]),
        action('notify', 'Send the brief to me')]
      break
    case 'transcript': { const find = ai('Find the next steps', 'Read {{ trigger.transcript.text }} from {{ trigger.meeting.title }}. List each next step, who owns it and the date said out loud. Do not guess.')
      steps = [find, loop('each next step', [ai('Draft the follow-up', 'Draft a short follow-up for this next step. Quote the customer where you can.'), approval()]), action('crm', 'Update the deal next step', [field('Next step', 'mapped', `{{ ${find.id}.output }}`)])]
      break }
    case 'webhook': { const fit = ai('Check ICP fit', 'Is {{ trigger.payload.company_name }} a fit for our ICP? {{ trigger.payload.name }} is {{ trigger.payload.job_title }}. Answer is_fit true or false with 1 reason.')
      steps = [
      // The Rox demo's broken field (7-J8iw8O0wE @ 0:53 re-cut): the step reads email_address, the payload sends email.
      action('list', 'Add the lead to a list', [field('List', 'static', 'Inbound demo requests'), field('Email', 'mapped', '{{ trigger.payload.email_address }}')]),
      fit,
      branch('The lead fits your ICP', fit.id + '.output.is_fit', 'true', [action('sequence', 'Add to the Inbound demo leads sequence')], [action('notify', 'Notify me with the reason')])]
      break }
    case 'deal': steps = [gate('The deal is still open', 'trigger.deal.stage'), ai('Draft the nudge', 'Write a 3-line note to the buyer on {{ trigger.deal.name }}. It is at {{ trigger.deal.stage }}. Ask 1 clear question.'), approval(), action('email', 'Draft the email')]
      break
    case 'column': steps = [gate('The cell has an answer', 'trigger.cell.value'), ai('Summarise the answer', 'Summarise {{ trigger.cell.value }} for {{ trigger.account.name }} in 2 lines.'), action('notify')]
      break
    default: steps = [action('fetch', 'Get my companies', [field('Owner', 'static', 'Me')]),
      loop('each company', [ai('Write the draft', prompt ? 'Do this for {{ item.name }}: ' + prompt.slice(0, 180) : 'Write a short note for {{ item.name }}.'), approval()]),
      action('notify', 'Send me a summary')]
  }
  return { trigger: t, steps }
}
export const BLANK = { trigger: { type: 'manual' }, steps: [] }

/* ---------- Walking the tree ---------- */
const kids = n => n.kind === 'loop' ? [['body', n.body]] : n.kind === 'branch' ? [['then', n.then], ['else', n.else]] : []
export function flat(list, out = []) { for (const n of list || []) { out.push(n); for (const [, c] of kids(n)) flat(c, out) } return out }
// A copy of the steps with fn applied to every list (top, loop bodies, branch lanes).
function mapLists(list, fn) {
  return fn(list.map(n => n.kind === 'loop' ? { ...n, body: mapLists(n.body, fn) } : n.kind === 'branch' ? { ...n, then: mapLists(n.then, fn), else: mapLists(n.else, fn) } : n))
}
export const updateNode = (wf, id, patch) => ({ ...wf, steps: mapLists(wf.steps, l => l.map(n => n.id === id ? { ...n, ...patch } : n)) })
export const removeNode = (wf, id) => ({ ...wf, steps: mapLists(wf.steps, l => l.filter(n => n.id !== id)) })
// Add to a list: where null is the top level, else { id, lane } for a loop body or a branch lane. at: the index to insert at (end if unset).
const put = (l, node, at) => at == null ? [...l, node] : [...l.slice(0, at), node, ...l.slice(at)]
export function addNode(wf, node, where, at) {
  if (!where) return { ...wf, steps: put(wf.steps, node, at) }
  return { ...wf, steps: mapLists(wf.steps, l => l.map(n => n.id === where.id ? { ...n, [where.lane]: put(n[where.lane], node, at) } : n)) }
}
// Step numbers: 1, 2, 3 on top; 2.1 inside a loop; 3.1.1 on a branch's If lane and 3.2.1 on its Else lane (as Rox's 'Step 2.1.5').
export function numbers(list, pre = '', out = {}) {
  list.forEach((n, i) => {
    const k = pre ? `${pre}.${i + 1}` : String(i + 1); out[n.id] = k
    if (n.kind === 'loop') numbers(n.body, k, out)
    if (n.kind === 'branch') { numbers(n.then, k + '.1', out); numbers(n.else, k + '.2', out) }
  })
  return out
}

/* ---------- Staged changes ---------- */
const own = n => { const { then, else: e, body, ...rest } = n; return JSON.stringify(rest) }
// { badges: { [id]: 'new' | 'modified' }, trigger: bool, removed, count }. A container whose own fields are equal stays unbadged.
export function diff(saved, draft) {
  const was = new Map(flat(saved?.steps).map(n => [n.id, own(n)])), now = flat(draft?.steps)
  const badges = {}
  for (const n of now) if (!was.has(n.id)) badges[n.id] = 'new'; else if (was.get(n.id) !== own(n)) badges[n.id] = 'modified'
  const ids = new Set(now.map(n => n.id)), removed = [...was.keys()].filter(id => !ids.has(id)).length
  const trigger = JSON.stringify(saved?.trigger || {}) !== JSON.stringify(draft?.trigger || {})
  // Order changed with nothing else: count it as 1 change.
  const moved = !Object.keys(badges).length && !removed && flat(saved?.steps).map(n => n.id).join() !== now.map(n => n.id).join()
  return { badges, trigger, removed, count: Object.keys(badges).length + removed + (trigger ? 1 : 0) + (moved ? 1 : 0) }
}
export const changeLine = d => `${d.count} new ${d.count === 1 ? 'change' : 'changes'}${d.trigger ? ' including the trigger' : ''}. Save or revert.`

/* ---------- Trigger data ---------- */
const openDeal = (s, accountId) => accountId ? (s?.opps || []).find(o => o.AccountId === accountId && !o.IsClosed) || null : null
// The meeting a calendar trigger reads: its row, attendees, account and the account's open deal, all from seed data.
function meetingData(s, r) {
  const o = openDeal(s, r.whatId)
  return { meeting: { id: r.id, title: r.title, start: fmtWhen(r.at), minutes: r.min, account: accountName(r.whatId) || r.company || '', attendees: r.whoIds.map(whoName).filter(Boolean).join(', ') },
    deal: o ? { name: o.Name, stage: o.StageName, amount: money(o.Amount), next_step: o.NextStep || '' } : null }
}
const upcoming = s => meetingRows(s).filter(r => r.state !== 'done' && Date.parse(r.at) > Date.now()).sort((x, y) => Date.parse(x.at) - Date.parse(y.at))
/* What a test run reads, by trigger: { data, note }. A calendar trigger uses your next real seed meeting. The rest is labelled sample
   data. When nothing fits, data is null and the note says so (the builder never fakes a run's input). */
export function sampleData(s, t = {}) {
  switch (t.type) {
    case 'meeting': { const r = t.when === 'after' ? meetingRows(s).filter(x => x.state === 'done').sort((x, y) => Date.parse(y.at) - Date.parse(x.at))[0] : upcoming(s)[0]
      return r ? { data: meetingData(s, r), note: `Your ${t.when === 'after' ? 'last' : 'next'} meeting in the seed calendar.` } : { data: null, note: 'No meeting in your calendar to test on. It fires when one comes up.' } }
    case 'transcript': { const r = meetingRows(s).filter(x => x.state === 'done')[0]
      return r ? { data: { ...meetingData(s, r), transcript: { text: 'Sample transcript. They asked for the security pack and a 30 minute call to confirm SSO.' } }, note: 'Your last meeting, with a sample transcript.' } : { data: null, note: 'No past meeting to test on.' } }
    case 'webhook': return { data: { payload: { name: 'Dana Ortiz', email: 'dana@northwind.example', company_name: 'Northwind', job_title: 'VP Sales' } }, note: 'Sample payload. Not a real lead.' }
    case 'deal': { const o = (s?.opps || []).find(x => !x.IsClosed)
      return o ? { data: { deal: { name: o.Name, stage: o.StageName, amount: money(o.Amount), owner: 'You' } }, note: 'Your first open deal.' } : { data: null, note: 'No open deal to test on. Connect a CRM first.' } }
    case 'column': return { data: { account: { name: 'Acme Corp' }, cell: { value: 'Sample answer: they use 2 tools for forecasting.' } }, note: 'Sample cell. Not a real answer.' }
    case 'schedule': return { data: null, note: 'No trigger data required.' }
    default: return { data: null, note: 'No trigger data required.' }
  }
}
export const fieldCount = d => !d ? 0 : Object.values(d).reduce((n, v) => n + (v && typeof v === 'object' ? Object.keys(v).length : 1), 0)
// Variables a step can insert: the trigger's fields, then the outputs of AI steps (shown as key.output).
export function varsFor(wf, s) {
  const d = sampleData(s, wf.trigger).data
  const base = {
    meeting: ['meeting.title', 'meeting.start', 'meeting.account', 'meeting.attendees', 'deal.stage', 'deal.amount'],
    transcript: ['meeting.title', 'transcript.text'], webhook: ['payload.name', 'payload.email', 'payload.company_name', 'payload.job_title'],
    deal: ['deal.name', 'deal.stage', 'deal.amount', 'deal.owner'], column: ['account.name', 'cell.value'],
  }[wf.trigger.type] || (d ? Object.keys(d) : ['run.date'])
  return [...base.map(p => 'trigger.' + p), ...flat(wf.steps).filter(n => n.kind === 'ai').map(n => n.key + '.output')]
}
const pathsIn = txt => [...String(txt || '').matchAll(/\{\{\s*([\w.]+)[^}]*\}\}/g)].map(m => m[1])
function read(data, path) {
  if (!path.startsWith('trigger.')) return { ok: true, v: true } // step outputs and loop items: simulated, present
  let v = data
  for (const k of path.slice(8).split('.')) { if (v == null || typeof v !== 'object' || !(k in v)) return { ok: false, missing: k, parent: v }; v = v[k] }
  return { ok: true, v }
}
const truthy = (c, data) => { const r = read(data || {}, c.path); if (!r.ok) return false; return c.op === 'true' ? r.v === true || (r.v !== false && !c.path.startsWith('trigger.')) : c.op === 'false' ? r.v === false : !(r.v == null || r.v === '' || (Array.isArray(r.v) && !r.v.length)) }

/* ---------- Test runs ---------- */
/* 1 simulated run over the trigger data: { id, at, status: 'passed' | 'failed' | 'stopped', order, steps: { [id]: { st, note } }, failedId,
   cause }. st: done, failed, stopped (a gate that was false), skipped (after a stop, or the branch lane not taken), unreached (after a
   failure: dimmed). A mapped field that reads a trigger field the data does not have fails. An app the action needs fails when it is
   not connected (connected(need) answers). Approval steps do not wait in a test. Nothing sends. */
export function testRun(wf, data, connected = () => true) {
  const steps = {}, order = [], ctx = { halt: null, failedId: null, cause: null }
  const mark = (n, st, note) => { steps[n.id] = { st, note }; order.push(n.id) }
  const skipAll = (list, st) => flat(list).forEach(n => mark(n, st, st === 'unreached' ? 'Not reached.' : 'Skipped.'))
  const walk = list => {
    for (const n of list) {
      if (ctx.halt) { skipAll([n], ctx.halt === 'fail' ? 'unreached' : 'skipped'); continue }
      if (n.kind === 'ai' || n.kind === 'action') {
        const bad = (n.fields || []).filter(f => f.mode === 'mapped').flatMap(f => pathsIn(f.value).map(p => ({ f, p, r: read(data || {}, p) }))).find(x => !x.r.ok)
        const need = n.kind === 'action' && ACTS[n.act]?.need
        if (bad) { mark(n, 'failed', `Could not read {{ ${bad.p} }}. The trigger data has no field "${bad.r.missing}".`); Object.assign(ctx, { halt: 'fail', failedId: n.id, cause: { type: 'field', id: n.id, key: bad.f.key, path: bad.p, missing: bad.r.missing, parent: bad.r.parent } }); continue }
        if (need && !connected(need)) { mark(n, 'failed', `${ACTS[n.act].label} needs ${need === 'chat' ? 'Slack' : need === 'crm' ? 'a CRM' : 'email'}, and it is not connected.`); Object.assign(ctx, { halt: 'fail', failedId: n.id, cause: { type: 'app', id: n.id, need } }); continue }
        mark(n, 'done', n.kind === 'ai' ? 'Wrote a sample response.' : ACTS[n.act]?.external ? 'Drafted for your approval. Simulated, nothing sent.' : 'Done in Raya. Simulated.')
      } else if (n.kind === 'gate') {
        if (truthy(n.cond, data)) mark(n, 'done', 'True. The run goes on.')
        else { mark(n, 'stopped', 'False. The run stops here, quietly.'); ctx.halt = 'stop' }
      } else if (n.kind === 'branch') {
        const yes = truthy(n.cond, data)
        mark(n, 'done', yes ? 'True: took the If path.' : 'False: took the Else path.')
        if (yes) { walk(n.then); skipAll(n.else, 'skipped') } else { skipAll(n.then, 'skipped'); walk(n.else) }
      } else if (n.kind === 'loop') {
        mark(n, 'done', `Sample: 3 items in ${n.over}. The test runs the first.`)
        walk(n.body)
      } else if (n.kind === 'approval') mark(n, 'done', 'Would wait for your approval. A test run does not wait.')
      else if (n.kind === 'wait') mark(n, 'done', `Would wait ${waitLabel(n.duration)}. A test run does not wait.`)
    }
  }
  walk(wf.steps)
  return { id: 'tst_' + Date.now().toString(36), at: new Date().toISOString(), status: ctx.failedId ? 'failed' : ctx.halt === 'stop' ? 'stopped' : 'passed', order, steps, failedId: ctx.failedId, cause: ctx.cause }
}

/* Autofix (7-J8iw8O0wE @ 0:52 to 1:00, re-cut): reads the failed run, lists every issue it finds as a numbered root cause, fixes the ones
   it can and stages the fix. It says plainly what it left alone. { issues: [{ text, fixed }], wf, fixed } */
export function autofix(wf, run, data) {
  const issues = []; let next = wf
  const c = run?.cause
  if (c?.type === 'field') {
    const keys = c.parent && typeof c.parent === 'object' ? Object.keys(c.parent) : []
    const stem = c.missing.split('_')[0], alt = keys.find(k => k === stem) || keys.find(k => k.startsWith(stem) || c.missing.startsWith(k))
    const node = flat(wf.steps).find(n => n.id === c.id), f = node?.fields.find(x => x.key === c.key)
    if (alt && f) {
      const path = c.path.split('.').slice(0, -1).concat(alt).join('.')
      next = updateNode(next, c.id, { fields: node.fields.map(x => x === f ? { ...x, value: f.value.replace(c.path, path) } : x) })
      issues.push({ fixed: true, text: `Wrong field name. "${node.title}" reads {{ ${c.path} }}, and the trigger data sends ${alt}. I changed it to {{ ${path} }}.` })
    } else issues.push({ fixed: false, text: `"${node?.title || 'A step'}" reads {{ ${c.path} }}, and the trigger data has no field like it. I did not guess one. Map the field yourself.` })
  }
  if (c?.type === 'app') issues.push({ fixed: false, text: `${c.need === 'chat' ? 'Slack' : c.need === 'crm' ? 'Your CRM' : 'Email'} is not connected. I cannot connect apps for you. Connect it in Settings, then test again.` })
  // Checks across the whole job, failed step or not.
  if (wf.trigger.type === 'webhook' && !String(wf.trigger.schema || '').trim()) issues.push({ fixed: false, text: 'The webhook has no output schema, so a bad payload fails late. I did not add one: only you know your form\'s fields.' })
  const ext = flat(next.steps).filter(n => n.kind === 'action' && ACTS[n.act]?.external)
  if (ext.length && !flat(next.steps).some(n => n.kind === 'approval') && !ext.every(n => n.act === 'sequence' || n.act === 'crm')) {
    const first = ext[0]
    next = { ...next, steps: mapLists(next.steps, l => l.flatMap(n => n.id === first.id ? [approval(), n] : [n])) }
    issues.push({ fixed: true, text: `"${first.title}" reaches someone outside Raya with no approval step before it. I added Human approval in front of it.` })
  }
  if (!issues.length) issues.push({ fixed: false, text: 'I found no cause I can fix in the job itself. Check the trigger data.' })
  return { issues, wf: next, fixed: issues.filter(i => i.fixed).length }
}

/* ---------- Builder chat (keyword rules, Demo) ---------- */
// { reply, lines, wf }. wf unchanged when nothing matched. Each change is staged, never saved.
export function chatEdit(text, wf) {
  const p = text.toLowerCase(), lines = []; let w = wf
  const has = k => flat(w.steps).some(n => n.kind === k)
  if (/24 hours|day before/.test(p)) { w = { ...w, trigger: { type: 'meeting', when: 'before', leadMin: 1440 } }; lines.push('Trigger: 24 hours before each meeting.') }
  else if (/before (each|every|a|the|my)? ?meeting|pre-meeting/.test(p)) { w = { ...w, trigger: { type: 'meeting', when: 'before', leadMin: w.trigger.leadMin || 30 } }; lines.push(`Trigger: ${triggerLine(w.trigger)}.`) }
  else if (/after (each|every|a|the|my)? ?meeting/.test(p)) { w = { ...w, trigger: { type: 'meeting', when: 'after', leadMin: 30 } }; lines.push('Trigger: 30 minutes after each meeting.') }
  if (/webhook|form/.test(p)) {
    w = { ...w, trigger: { type: 'webhook', url: w.trigger.url || '', schema: w.trigger.schema || '' } }; lines.push('Trigger: on webhook call.')
    if (!flat(w.steps).some(n => n.act === 'list')) { w = { ...w, steps: [action('list', 'Add the lead to a list', [field('List', 'static', 'Inbound demo requests'), field('Email', 'mapped', '{{ trigger.payload.email_address }}')]), ...w.steps] }; lines.push('New step 1: Add the lead to a list.') }
  }
  if (/stop if|gate|only if|only when|only run|skip if/.test(p) && !has('gate')) { const g = gateFor(w.trigger.type); w = { ...w, steps: [gate(g.text, g.path), ...w.steps] }; lines.push(`New step 1: Stop if false. ${g.text}.`) }
  if (/for each|loop|each account|each attendee/.test(p) && !has('loop')) {
    const over = /attendee/.test(p) ? 'each attendee' : 'each company', i = w.steps.findIndex(n => n.kind === 'ai')
    if (i >= 0) { const body = w.steps.slice(i, i + 1); w = { ...w, steps: [...w.steps.slice(0, i), loop(over, body), ...w.steps.slice(i + 1)] }; lines.push(`"${body[0].title}" now runs for ${over}.`) }
    else { w = { ...w, steps: [...w.steps, loop(over, [ai('Write the draft', 'Write a short note for {{ item.name }}.')])] }; lines.push(`New loop: for ${over}.`) }
  }
  if (/approv|review/.test(p)) {
    const lp = w.steps.find(n => n.kind === 'loop')
    if (lp && !lp.body.some(n => n.kind === 'approval')) { w = updateNode(w, lp.id, { body: [...lp.body, approval()] }); lines.push('New step inside the loop: Human approval.') }
    else if (!lp) { const i = w.steps.findIndex(n => n.kind === 'action' && ACTS[n.act]?.external); const ap = approval(); w = { ...w, steps: i >= 0 ? [...w.steps.slice(0, i), ap, ...w.steps.slice(i)] : [...w.steps, ap] }; lines.push('New step: Human approval, before anything sends.') }
  }
  if (/if.*else|branch/.test(p) && !has('branch')) { const g = gateFor(w.trigger.type); w = { ...w, steps: [...w.steps, branch(g.text, g.path, 'exists', [action('notify', 'Notify me')], [])] }; lines.push(`New If / Else: ${g.text}.`) }
  if (/slack/.test(p)) { w = { ...w, steps: [...w.steps, action('slack', 'Send a Slack message', [field('Channel', 'static', '#sales'), field('Message', 'mapped', '{{ ' + (flat(w.steps).filter(n => n.kind === 'ai').at(-1)?.key || 'step') + '.output }}')])] }; lines.push('New step: Send a Slack message. It drafts for your approval.') }
  if (!lines.length) return { reply: 'I can add Human approval, a Stop if false gate, a For each loop, an If / Else branch or a Slack message, or change the trigger. Try 1 of the chips.', lines: [], wf }
  return { reply: `Here's what I changed. ${lines.length === 1 ? 'It is' : 'They are'} staged: Save or revert.`, lines, wf: w }
}
// The builder's plain-words recap of a workflow, 1 line per top-level step.
export function recap(wf) {
  const n = numbers(wf.steps)
  return [`Trigger: ${triggerLine(wf.trigger)}.`, ...wf.steps.map(x => `${n[x.id]}. ${x.kind === 'gate' ? 'Stop if false: ' + x.cond.text : x.kind === 'branch' ? 'If ' + x.cond.text[0].toLowerCase() + x.cond.text.slice(1) + ', else the other path' : x.kind === 'loop' ? `For ${x.over}: ${x.body.map(b => b.title).join(', ') || 'no steps yet'}` : x.title}.`)]
}

/* ---------- The calendar trigger that fires (lzdEAqML-u8 @ 0:06) ---------- */
/* Jobs with a Before/after a meeting trigger that are live (status running). A meeting fires once per job: before, from lead time
   ahead until it starts; after, from lead time after its end, for up to 12 hours. The top-level Stop if false gates are checked on the
   meeting's data: a false gate skips the run. Returns [{ agentId, row, pass, why, output }]. Checked while the app is open (store.jsx),
   so a meeting while the app is closed fires on the next load if it is still in its window. Simulated: no calendar is read. */
export function dueFires(s, t = Date.now()) {
  const out = []
  for (const a of s?.agents || []) {
    const wf = editable(a.workflow), tr = wf?.trigger
    if (!wf || a.status !== 'running' || tr?.type !== 'meeting') continue
    const lead = (tr.leadMin || 30) * MIN
    for (const r of meetingRows(s)) {
      if (wf.fired?.[r.id]) continue
      const start = Date.parse(r.at), end = start + r.min * MIN
      const due = tr.when === 'after' ? t >= end + lead && t < end + lead + 12 * 60 * MIN : t >= start - lead && t < start
      if (!due) continue
      out.push(fireFor(s, a, r))
    }
  }
  return out
}
function fireFor(s, a, r) {
  const data = meetingData(s, r), g = (editable(a.workflow)?.steps || []).find(n => n.kind === 'gate' && !truthy(n.cond, data))
  if (g) return { agentId: a.id, row: r, pass: false, why: `Skipped ${r.title}. Stop if false: “${g.cond.text}” is false${data.meeting.account ? ` for ${data.meeting.account}` : ''}.` }
  return { agentId: a.id, row: r, pass: true, output: briefFor(data, r) }
}
// The brief: seed facts only, and it says it was simulated.
export function briefFor(d, r) {
  const m = d.meeting, o = d.deal
  return { headline: `Brief for ${m.title}, ${m.start}.`, lines: [
    `${m.minutes} minutes${m.attendees ? ' with ' + m.attendees : ''}.`,
    ...(m.account ? [`Company: ${m.account}.`] : []),
    ...(o ? [`Open deal: ${o.name}, ${o.stage}, ${o.amount}.`, ...(o.next_step ? [`Next step on file: ${o.next_step}.`] : [])] : ['No open deal on file.']),
    'Fired by the calendar trigger while Raya was open. Simulated, from the seed calendar.'] }
}
// The next meeting a calendar trigger would fire for, and when: { row, at } or null.
export function nextFire(s, tr, fired = {}) {
  if (tr?.type !== 'meeting') return null
  const lead = (tr.leadMin || 30) * MIN
  const rows = meetingRows(s).filter(r => !fired[r.id]).map(r => { const st = Date.parse(r.at), at = tr.when === 'after' ? st + r.min * MIN + lead : st - lead; return { row: r, at, end: tr.when === 'after' ? at + 12 * 60 * MIN : st } })
    .filter(x => x.end > Date.now()).sort((x, y) => x.at - y.at)
  return rows[0] || null
}
// A Run now for a calendar job: the brief for the next meeting, gate or not (Run now is your call).
export function workflowOutput(a, s) {
  if (a?.workflow?.trigger?.type !== 'meeting') return null
  const r = upcoming(s)[0]
  if (!r) return { headline: 'No upcoming meeting in your calendar to brief you on.', lines: [] }
  const o = briefFor(meetingData(s, r), r)
  return { ...o, lines: [...o.lines.slice(0, -1), 'Run now, not the trigger. Simulated, from the seed calendar.'] }
}

// What the builder edits, from a job's stored workflow ({ trigger, steps, fired, savedAt }).
const editable = w => !w ? null : { trigger: w.trigger || { type: 'manual' }, steps: w.steps || [], fired: w.fired || {} }
export const WAITS = [['30 minutes', '30 minutes'], ['1 hours', '1 hour'], ['24 hours', '1 day']]
export const waitLabel = d => (WAITS.find(([v]) => v === d) || [d, d])[1]
