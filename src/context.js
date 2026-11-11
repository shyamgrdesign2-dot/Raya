/* Context (11 Nov 2026, Mothi: "look at dreamteam product screenshots is raya that much contextual?" then "Yes, build it").
   The deal page already says why: Raya's read, the buyer's quote, the source. Home and Review did not carry it forward.
   This module is the 1 place that works out "why is this on my screen" for a task, a meeting, an email draft and the Review queue.
   Rule: every line is read from a record Raya holds (a deal, a risk, an email, a sequence step). Nothing is written by a model, and
   nothing is scored. Where there is no record, the line is left out.
   Pure: no store, no page. Imports data, model, deals, jobs, inbox, access, time and locale only. */
import { NEED_LABEL, STAGES } from './data'
import { activityDate, agentById, openStageOf, recipientOf, reviewSource, taskAssignee } from './model'
import { meetingRows } from './calendar'
import { holdsNeed } from './connect'
import { missing, openRisks } from './deals'
import { agentBatches, batchDrafts, inAgentBatch, runBatches } from './jobs'
import { filterVisible } from './access'
import { dayDiff, now, ymd } from './time'
import { fmtMoneyShort } from './locale'

const days = k => `${k} ${k === 1 ? 'day' : 'days'}`
const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`

/* Raya's read of 1 deal, next to the CRM stage. Rule-based from evidence Raya holds, never a model score.
   ahead: a stage move a buyer stated, waiting in Review; stalled: no activity in STALL_DAYS; risk: an open risk flag; gaps: key fields
   missing to leave the stage; match: none of these. { tone, label, why }. */
const STALL_DAYS = 14
export function dealRead(state, o) {
  const move = (state.reviewItems || []).find(u => u.status === 'pending' && u.field === 'StageName' && u.whatId === o.Id && STAGES.indexOf(u.value) > STAGES.indexOf(o.StageName))
  if (move) { const src = reviewSource(move); return { tone: 'ahead', label: `Should be ${move.value}`, why: `${src.who || 'The buyer'} said so in ${src.kind === 'email' ? 'an email' : 'a meeting'}${src.quote ? `: "${src.quote}"` : '.'}` } }
  const last = (o.activity || []).map(x => activityDate(x) || '').sort().pop(), quiet = last ? dayDiff(last) : null
  if (quiet != null && quiet >= STALL_DAYS) return { tone: 'stalled', label: 'Stalled', why: `No activity in ${quiet} days. The CRM still says ${o.StageName}.` }
  const r = openRisks(o)[0]
  if (r) return { tone: 'risk', label: 'At risk', why: r.title + (r.why ? `. ${r.why}` : '') }
  const miss = missing(o, state.qualifyModes)
  if (miss.length) return { tone: 'gaps', label: 'Not ready to move', why: `Missing ${miss.map(k => NEED_LABEL[k].toLowerCase()).join(', ')} before the next stage.` }
  return { tone: 'match', label: 'Matches CRM', why: 'Recent activity, no open risks, key fields in.' }
}

// The deals this person may see. Signed out (tests, the demo picture): all of them.
const dealsOf = state => state?.user?.Id ? filterVisible(state, state.opps || []) : state?.opps || []
const dealFacts = o => [openStageOf(o), o.Amount ? fmtMoneyShort(o.Amount) : ''].filter(Boolean).join(', ')

/* Why 1 task is here, and how soon. { priority: 'high' | 'medium' | 'low', label, tone, why }.
   high: it is late, or its deal is at risk, stalled or waiting on a stage move. medium: due today, or the deal has gaps. low: the rest.
   tone is a read-chip tone, so the chip speaks with the same dot as Raya's read on the deal. */
const PRIORITY = { high: ['High', 'risk'], medium: ['Medium', 'gaps'], low: ['Low', 'match'] }
function taskContext(state, t) {
  const today = ymd(now()), late = t.ActivityDate && t.ActivityDate < today ? dayDiff(t.ActivityDate) : 0
  const r = t.deal && !t.deal.IsClosed ? dealRead(state, t.deal) : null
  const hot = !!r && ['risk', 'stalled', 'ahead'].includes(r.tone)
  const priority = late || hot ? 'high' : t.ActivityDate === today || r?.tone === 'gaps' ? 'medium' : 'low'
  const about = !r ? '' : r.tone === 'match' ? `${dealFacts(t.deal)}. No open risks.` : `${r.label}. ${r.why}`
  return { priority, label: PRIORITY[priority][0], tone: PRIORITY[priority][1], why: [late ? `${days(late)} late.` : '', about].filter(Boolean).join(' ') }
}

/* Why 1 meeting matters: its open deal, where the deal stands, and Raya's read. '' when the meeting has no open deal Raya can see. */
function meetingContext(state, m) {
  const open = dealsOf(state).filter(o => !o.IsClosed)
  const o = open.find(x => x.Id === m.whatId) || open.find(x => x.AccountId === m.whatId)
  if (!o) return ''
  const r = dealRead(state, o)
  return `${dealFacts(o)}. ${r.tone === 'match' ? 'No open risks.' : `${r.label}. ${r.why}`}`
}

/* What waits for you, 1 line per teammate who prepared it (Home). Each row: { key, agent?, kind, title?, line, count }.
   kind: 'batch' (1 agent's emails, 1 approval), 'run' (an outbound run's batch), 'drafts' (single emails). Record changes are 1 more
   row, added by Home (it needs components/Suggestion.jsx updatesOf, which this pure module does not import).
   The line says what it is for and what to check first. Counts are the same ones Review shows. */
export function waitingByTeammate(state) {
  const names = list => { const all = [...new Set(list.filter(Boolean))]; return all.slice(0, 2).join(', ') + (all.length > 2 ? ` and ${all.length - 2} more` : '') }
  const rows = []
  agentBatches(state).forEach(b => rows.push({ key: 'batch:' + b.agent.id, kind: 'batch', agent: b.agent, count: b.drafts.length,
    line: `I drafted ${plural(b.drafts.length, 'first email')} to ${names(b.drafts.map(d => recipientOf(d).name))}. 1 approval sends them.` }))
  runBatches(state).forEach(r => { const list = batchDrafts(state, r).filter(d => d.status === 'pending'); if (list.length) rows.push({ key: 'run:' + r.id, kind: 'run', agent: agentById(state, r.agentId), count: list.length,
    line: `I wrote ${plural(list.length, 'email')} to ${names(list.map(d => recipientOf(d).company || recipientOf(d).name))}. 1 approval sends them.` }) })
  const single = (state.drafts || []).filter(d => d.status === 'pending' && !d.runId && !inAgentBatch(state, d))
  if (single.length) rows.push({ key: 'drafts', kind: 'drafts', count: single.length, title: 'Replies and follow-ups',
    line: `${plural(single.length, 'email')} to ${names(single.map(d => recipientOf(d).name))}. Each waits for its own approval.` })
  return rows
}

/* Everything on your plate today as 1 ranked list (Home, "Prioritized for you"): today's meetings that are not over, and open tasks.
   What waits for approval is not repeated here: it has its own rows, 1 per teammate (waitingByTeammate).
   Each item: { id, kind: 'meeting' | 'task', tag, title, why, priority, label, tone, assignee, by, at, open }.
   Rank, stated so it can be checked: Urgent (a meeting on now or within 30 minutes; a late task on a deal at risk), then High, Medium,
   Low, and inside a rank the earliest first. by: who put it there. A task with no creator on record says "your CRM", never a guess. */
const RANK = { urgent: 0, high: 1, medium: 2, low: 3 }
const CHIP = { urgent: ['Urgent', 'risk'], high: ['High', 'gaps'], medium: ['Medium', 'ahead'], low: ['Low', 'match'] }
const TASK_TAG = { Call: 'Call', Email: 'Email follow-up' }
export function workItems(state) {
  const at = Date.parse(now()), today = ymd(now()), cal = holdsNeed(state, 'calendar'), mine = new Set(dealsOf(state).map(o => o.Id)), me = state.user?.Name
  const who = name => !name || name === me ? 'you' : name
  const meetings = meetingRows(state).filter(m => ymd(m.at) === today && (cal || m.kind === 'booking') && Date.parse(m.at) + m.min * 60e3 > at).map(m => {
    const mins = Math.round((Date.parse(m.at) - at) / 60e3), why = meetingContext(state, m), hot = /At risk|Stalled|Should be/.test(why)
    const priority = mins <= 30 ? 'urgent' : hot ? 'high' : 'medium'
    return { id: 'm:' + m.id, kind: 'meeting', tag: mins <= 0 ? 'Meeting now' : mins <= 60 ? `Meeting in ${mins}m` : 'Meeting', title: m.title, why: [m.company, why].filter(Boolean).join(' · '), priority,
      assignee: 'you', by: m.by || 'your calendar', at: m.at, open: '/meetings/' + m.id, meeting: m }
  })
  const tasks = (state.opps || []).filter(o => mine.has(o.Id)).flatMap(o => (o.activity || []).filter(x => x.Status === 'Not Started' && !x.IsClosed).map(t => ({ ...t, deal: o }))).map(t => {
    const c = taskContext(state, t), late = t.ActivityDate && t.ActivityDate < today, hot = c.priority === 'high' && !t.deal.IsClosed && ['risk', 'stalled'].includes(dealRead(state, t.deal).tone)
    return { id: 't:' + t.Id, kind: 'task', tag: TASK_TAG[t.TaskSubtype] || 'Task', title: t.Subject || 'Task', why: [t.deal.Name, c.why].filter(Boolean).join(' · '), priority: late && hot ? 'urgent' : c.priority,
      assignee: who(taskAssignee(t)), by: t.raya?.by || (t.CreatedDate ? 'you' : 'your CRM'), at: t.ActivityDate || null, late: !!late, task: t }
  })
  return [...meetings, ...tasks].map(x => ({ ...x, label: CHIP[x.priority][0], tone: CHIP[x.priority][1] }))
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || String(a.at || '9').localeCompare(String(b.at || '9')))
}
