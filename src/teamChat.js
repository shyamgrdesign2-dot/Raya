// Teammate chat (Proposed): 1 thread per teammate across all their jobs, at #/team/<id>. Replies are mocked: keyword rules, no model.
// Pure. Imports agentChat.js (the per-job intent router) and teammates.js only, never the store or a page.
// With 1 job the store sends every line to that job (agentChat.js agentReply). This file decides for a teammate with more than 1.
import { agentReply } from './agentChat'
import { jobName } from './teammates'
import { n } from './outbound'

// Words in a job name that do not tell 2 jobs apart, so 'pause the weekly report' never picks a job by 'weekly' alone.
const STOP = new Set(['agent', 'weekly', 'daily', 'report', 'manager', 'analyst', 'monitor', 'tracker', 'every', 'your', 'with', 'from', 'demo', 'the', 'and'])
const wordsOf = a => jobName(a).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !STOP.has(w))

// The 1 job a line names ('pause deal update'), else null. 2 jobs named, or none: null.
function namedJob(text, jobs) {
  const t = text.toLowerCase(), hit = jobs.filter(a => wordsOf(a).some(w => new RegExp('\\b' + w + '\\b').test(t)))
  return hit.length === 1 ? hit[0] : null
}

const join = list => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1)

/* (text, teammate, jobs, state, { pending }) to { jobId } (send the line to that job) or { intent, reply, ask?, lines? }.
   ask: the line waiting for 'Which job?', saved on the question so a chip can send it to the job picked.
   A line that names 1 job goes to it. A question ('what did you find?') is answered for every job, 1 line each.
   Pause, resume, run, a schedule or a new rule asks 'Which job?', unless only 1 job can take it (1 running job to pause). */
export function teamReply(text, t, jobs, state, { pending = {} } = {}) {
  const named = namedJob(text, jobs)
  if (named) return { jobId: named.id }
  const intents = jobs.map(a => agentReply(text, a, state, { pending: !!pending[a.id] }))
  const intent = intents[0]?.intent
  if (intent === 'question' || intent === 'status') {
    return { intent, reply: t.id === 'isha' ? 'Here is where each job stands.' : `${n(jobs.length, 'job')}. Here is each one.`, lines: jobs.map((a, i) => `${jobName(a)}: ${intents[i].reply.replace(/ Want me to run now\?$/, '')}`) }
  }
  if (intent === 'help') return { intent, reply: `I do ${n(jobs.length, 'job')} for you: ${join(jobs.map(jobName))}. Ask what I found, or to run, pause or change one.` }
  if (intent === 'cancel') return { intent, reply: "Got it. I won't." }
  // Only 1 job can take the action: no need to ask.
  const can = intent === 'pause' ? jobs.filter(a => a.status === 'running') : intent === 'resume' ? jobs.filter(a => a.status !== 'running') : jobs
  if (can.length === 1) return { jobId: can[0].id }
  if (!can.length) return { intent, reply: intent === 'pause' ? "All my jobs are paused already." : "All my jobs are on already." }
  return { intent, reply: 'Which job?', ask: text }
}
