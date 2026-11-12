// Agent chat (Proposed): 1 thread per agent at #/agents/a/:id, like Grok's agent threads. Replies are mocked: keyword rules, no model.
// Pure functions. Imports data.js, model.js, connect.js, jobs.js, outbound.js, billing.js and time.js only, never the store or a page, so it is easy to test.
// An agent reads its template (templateId), its counts (counts.*) and its run log (model.js agentRunLog).
import { TEMPLATES } from './data'
import { outOfCredits } from './billing'
import { agentRunLog } from './model'
import { missingNeeds, needWord } from './connect'
import { lowerFirst, noStop } from './jobs'
import { n } from './outbound'
import { fmtShortDay, isToday, isTomorrow } from './time'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_KEY = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }
const DAY_RE = /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)s?\b/
export const settingsPath = a => '/agents/a/' + a.id + '/settings'

// 'Finds the deals…' to 'I find the deals…'. Every TEMPLATES card line starts with a verb in the 3rd person, and some have a 2nd
// after ', ' or ' and ' ('…and drafts replies'). Only the verbs the card lines use, so nouns like 'risks' stay as they are.
const base = v => v.replace(/^(.{2,})ies$/, '$1y').replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1')
const THEN = /(, | and )(says|spots|tracks|drafts|fixes|saves|preps|takes|flags|chases|gives)\b/g
export function firstPerson(desc) {
  const [w, ...rest] = (desc || '').trim().split(' ')
  if (!/^[A-Z][a-z]+s$/.test(w || '')) return desc || ''
  return ['I', base(w).toLowerCase(), ...rest].join(' ').replace(THEN, (_, j, v) => j + base(v))
}

// 'today at 7:00', 'tomorrow at 7:00', 'Fri 16 Oct at 9:00': the schedule's own clock. Worked out when the line shows, never saved as text.
export const nextWords = iso => { const d = new Date(iso); return `${isToday(iso) ? 'today' : isTomorrow(iso) ? 'tomorrow' : fmtShortDay(iso)} at ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` }

// 'every Monday at 8:00', 'after every meeting', 'when you ask'. Schedules are the TEMPLATES strings ('Every Friday at 16:00').
const runWords = s => !s || s === 'On demand' ? 'when you ask' : lowerFirst(s)

// When a fixed-clock schedule next fires after `from`. null for 'On demand', 'After every meeting' and the like.
function nextRun(s, from = Date.now()) {
  const m = /^Every (day|weekday|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday) at (\d{1,2}):(\d{2})$/.exec(s || '')
  if (!m) return null
  const d = new Date(from); d.setHours(+m[2], +m[3], 0, 0)
  const ok = x => m[1] === 'day' || (m[1] === 'weekday' ? x.getDay() % 6 !== 0 : DAYS[x.getDay()] === m[1])
  while (d.getTime() <= from || !ok(d)) d.setDate(d.getDate() + 1)
  return d.toISOString()
}

/* 'every friday at 9', 'daily at 8', 'weekdays at 7:30', 'Monday at 16:00'. Returns { schedule } in the house format, or
   { ask, chips, keep } when the day or the time is missing. `current` keeps the cadence when only a time is given ('run at 9').
   keep is the half already given ('Monday', 'at 10:00'): the agent saves it with its question, so a bare '9am' or 'fridays' answers it. */
function timeIn(t) {
  if (/\b(noon|midday)\b/.test(t)) return '12:00'
  const m = /\bat\s+(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b/.exec(t) || /\b(\d{1,2})[:.](\d{2})\s*(am|pm)?\b/.exec(t) || /\b(\d{1,2})()\s*(am|pm)\b/.exec(t)
  if (!m) return null
  let h = +m[1]; const min = +(m[2] || 0)
  if (m[3] === 'pm' && h < 12) h += 12
  if (m[3] === 'am' && h === 12) h = 0
  return h > 23 || min > 59 ? null : `${h}:${String(min).padStart(2, '0')}`
}
function cadenceIn(t) {
  if (/\b(weekdays?|workdays?|monday to friday|mon-fri)\b/.test(t)) return 'weekday'
  const d = DAY_RE.exec(t)
  if (d) return DAYS[DAY_KEY[d[1].slice(0, 3)]]
  if (/\b(daily|every ?day|each day|every (morning|evening|night))\b/.test(t)) return 'day'
  if (/\b(weekly|every week|once a week)\b/.test(t)) return 'week'
  return null
}
const every = c => c === 'day' ? 'Every day' : c === 'weekday' ? 'Every weekday' : 'Every ' + c
function parseSchedule(text, current = '') {
  const t = text.toLowerCase().replace(/\b([ap])\.m\.?/g, '$1m'), time = timeIn(t), cur = /^Every (\w+) at (\d{1,2}:\d{2})$/.exec(current || '')
  const c = cadenceIn(t) || (time && cur ? cur[1] : null), at = time || (cur ? cur[2] : '9:00')
  if (c && c !== 'week' && time) return { schedule: `${every(c)} at ${time}` }
  if (c === 'week') return { ask: time ? 'Which day?' : 'Which day and time?', chips: [`Every Monday at ${at}`, `Every Friday at ${at}`], keep: time ? 'at ' + time : undefined }
  if (c) return { ask: c === 'day' ? 'What time each day?' : c === 'weekday' ? 'What time on weekdays?' : `What time on ${c}?`, chips: [...new Set([at, '8:00', '9:00', '16:00'])].slice(0, 3).map(x => `${every(c)} at ${x}`), keep: c === 'day' ? 'daily' : c === 'weekday' ? 'weekdays' : c }
  if (time) return { ask: 'Which days?', chips: [`Every day at ${time}`, `Every weekday at ${time}`, `Every Monday at ${time}`], keep: 'at ' + time }
  return { ask: 'When should I run? Say a day and a time, like every Friday at 9.', chips: ['Every day at 8:00', 'Every weekday at 9:00', 'Every Friday at 16:00'] }
}

/* 'skip my accounts under 50 people' to 'I'll skip your accounts under 50 people.' Only the user's own words, pronouns swapped.
   'I want you to…' is dropped and 'I only care about…' reads 'Only…'. A rule that does not start with a verb is quoted back as said. */
const SWAP = { my: 'your', me: 'you', mine: 'yours', myself: 'yourself' }
const DO = /^((only|always|never|also) )?(skip|exclude|ignore|focus|prioriti[sz]e|avoid|leave|stop|include|add|keep|flag|email|send|use|check|look|mention|write|cc|call|contact|reach|target|drop|remove|filter|limit|rank|sort|cap|hold|follow|draft|book|tag|pick|put|start|wait|treat|count|report|alert|notify|post|tell|show|list|summari[sz]e|match)\b/i
const cleanRule = text => {
  const t = noStop(text.replace(/[‘’]/g, "'")).replace(/^(hey|hi|ok|okay)[,!]?\s+/i, '').replace(/^(can|could|would|will) you\s+/i, '').replace(/^(please|also|and|so)[,\s]+/i, '')
    .replace(/^i(?:'d| would)? (?:want|need|like) you to\s+/i, '').replace(/^(i only care about|i care only about|i'?m only interested in|i want only)\s+/i, 'only ')
  return t ? t[0].toUpperCase() + t.slice(1) : t
}
function restate(rule) {
  const r = noStop(rule)
  const t = r.replace(/\b[Ii] am\b/g, 'you are').replace(/\b(my|me|mine|myself)\b/gi, w => SWAP[w.toLowerCase()]).replace(/\b[Ii]('m|'ve|'ll)?\b/g, (_, x) => 'you' + ({ "'m": "'re" }[x] || x || ''))
  const m = /^(don'?t|do not)\s+(.+)$/i.exec(t)
  if (m && DO.test(m[2])) return `I won't ${m[2]}.`
  return DO.test(t) ? `I'll ${lowerFirst(t)}.` : `“${r}.”`
}

// Rules match the text after polite openers ('can you', 'please'), so 'can you pause?' pauses. The command comes first in the line.
const PAUSE = w => /^(let'?s )?pause\b/.test(w) || /^(stop|stop running|turn off|switch off)( for now| now)?( please)?$/.test(w)
const RESUME = w => /^(let'?s )?(resume|unpause)\b/.test(w) || /^(start again|turn (back )?on|switch (back )?on|back on|restart|wake up)( please)?$/.test(w)
const RUN = w => /^(run|run it|run( it)? again|run once|go|go ahead|start|start a run|start now|do it|kick off a run|kick it off)( now)?( please)?$/.test(w) || /^run (it )?now\b/.test(w)
// 'yes' after the agent offered to run ('Want me to run now?').
const YES = /^(yes|yeah|yep|sure|ok|okay|please|do it|go ahead|go for it)\b/
// A negation in front of an action: "don't run now", 'never pause', 'I don't want you to run'. It never acts.
const NEG = /\b(don'?t|do not|never|not|didn'?t|won'?t|no need to)\s+(\w+\s+){0,3}?(run|running|pause|resume)\b/
const ASKS = /^(what|why|which|who|how|when|where|show|did|does|do you|any|tell|is|are|was|were|has|have|should)\b/
const ASK_SCHED = /^(what|when)\b.*\b(schedule|next run|do you run|will you run)\b/
const STATUS = /\b(paus\w*|resum\w*|stopped|running|active)\b/
const SCHED = /\b(schedule|daily|weekly|hourly|weekdays?|workdays?|every ?day|each day|every (morning|evening|night|week)|once a week|every \d+ hours?)\b/
const RULE = /\b(only|skip|exclude|ignore|focus on|prioriti[sz]e|always|never|don'?t|do not|avoid|leave out|stop \w+ing)\b/
const ADD_RULE = /^(add|give|new|set)( you)? (a )?(new )?rule$/
const HELP = /\b(help|what can you do|how do i|how does this work)\b/
const QUESTION = /\b(what|why|which|who|how many|how much|show|summary|summari[sz]e|find|found|results?|last run)\b/

/* The intent router. (text, agent, state, { pending, prev }) to { intent, reply, patch?, run?, chips?, lines?, runAt?, sample?, nextAt?,
   keep?, need?, action?, link? }. patch: agentUpdate fields. run: start runAgent. need: show the connect button. action 'outbound':
   start a run in chat. nextAt and runAt are ISO times the thread formats when it shows them. prev: the agent's line before this one.
   A question or a negation never acts: 'why did you pause?', "don't run now" and 'never pause' change nothing.
   An outbound or inbound agent (not the run agent) works through its sequence: it never runs on demand or on a clock.
   Order: pause, resume, run, a negated action, a question about status or the schedule, a schedule change, a new rule, a question, help. */
export function agentReply(text, a, state, { pending = false, prev = null } = {}) {
  const t = text.toLowerCase().replace(/[‘’]/g, "'").trim(), g = t.replace(/^(hey|hi|ok|okay)[,!]?\s+/, '')
  const w = g.replace(/[.!?]+$/, '').replace(/^(can|could|would|will) you\s+/, '').replace(/^please\s+/, '').trim()
  const need = missingNeeds(state, a.needs)[0], custom = a.kind === 'custom', seq = !custom && !a.fromRun, running = a.status === 'running'
  const s = a.schedule || TEMPLATES.find(x => x.id === a.templateId)?.schedule, nextAt = custom && nextRun(s) || undefined
  const ask = ASKS.test(w) || (t.endsWith('?') && !/^(can|could|would|will) you\b/.test(g) && !/^(run|pause|resume|go|start|stop)\b/.test(w))
  const neg = NEG.test(w), act = !ask && !neg
  const timeOnly = /^(at\s+)?\d{1,2}([:.]\d{2})?\s*(am|pm)?$/.test(w) || /^(at )?(noon|midday)$/.test(w)
  const sched = SCHED.test(w) || DAY_RE.test(w) || (/\b(run|every|each)\b/.test(w) && !!timeIn(w)) || timeOnly
  const onIt = custom ? (nextAt ? '' : ` I run ${runWords(s)}.`) : ''
  const noDemand = { intent: 'run', reply: "I don't run on demand. I work through my journey's rhythm, 1 step at a time.", link: { label: 'Open settings', to: settingsPath(a) } }
  if (act && PAUSE(w)) {
    if (!running) return { intent: 'pause', reply: "I'm already paused. Say resume when you want me back.", chips: ['Resume'] }
    return { intent: 'pause', patch: { status: 'paused' }, reply: custom ? "Paused. I won't run until you resume me." : "Paused. Nothing new sends. Replies still reach you." }
  }
  if (act && RESUME(w)) {
    const patch = running ? undefined : { status: 'running' }
    if (need) return { intent: 'resume', patch, reply: `${running ? "I'm on" : 'Back on'}, but I need your ${needWord(need)} before I can ${custom ? 'run' : 'send'}.`, need }
    return { intent: 'resume', patch, reply: running ? `I'm already on.${custom ? onIt : ' New sends go out as usual.'}` : `Back on.${custom ? onIt : ' New sends start again.'}`, nextAt }
  }
  if (act && (RUN(w) || (YES.test(w) && prev?.chips?.includes('Run now')))) {
    if (a.fromRun) return { intent: 'run', reply: 'I run in chat, from a prompt. Nothing sends until you approve.', action: 'outbound' }
    if (seq) return noDemand
    if (need) return { intent: 'run', reply: `I need your ${needWord(need)} to run.`, need }
    if (pending) return { intent: 'run', reply: "I'm running now. The output lands here." }
    if (outOfCredits(state)) return { intent: 'run', reply: "I can't start a run. You're out of credits.", link: { label: 'Add credits', to: '/settings/billing' } }
    return { intent: 'run', reply: 'On it. Running now.', run: true }
  }
  // 'never run on fridays' is about the schedule, below. "don't run now" and 'never pause' change nothing.
  if (!ask && neg && !(/\brun/.test(w) && sched)) return { intent: 'cancel', reply: "Got it. I won't." }
  if (ask && STATUS.test(w)) return running ? { intent: 'status', reply: `I'm on.${custom ? onIt : ' New sends go out as usual.'}`, nextAt } : { intent: 'status', reply: "I'm paused. Say resume when you want me back.", chips: ['Resume'] }
  if (ASK_SCHED.test(w)) return custom ? { intent: 'schedule', reply: `I run ${runWords(s)}.`, nextAt, chips: ['Change the schedule'] }
    : { intent: 'schedule', reply: "I don't run on a schedule. I work through my journey's rhythm, 1 step at a time.", link: { label: 'Open settings', to: settingsPath(a) } }
  const rule = RULE.test(w) && !ask && !/\b(run|runs|schedule)\b/.test(w)
  // 'what did you find on monday?' is a question, not a schedule change. A bare '9am' or 'fridays' answers the agent's own question.
  if (!rule && !ask && sched) {
    if (a.fromRun) return { intent: 'schedule', reply: "I don't run on a schedule. Each run starts from a prompt in chat.", action: 'outbound' }
    if (!custom) return { intent: 'schedule', reply: "I don't run on a schedule. I work through my journey's rhythm, 1 step at a time.", link: { label: 'Open settings', to: settingsPath(a) } }
    if (neg) return { intent: 'schedule', reply: "I can't skip a day yet. Tell me when to run instead.", chips: ['Every weekday at 9:00', 'Every day at 8:00', 'Every Monday at 9:00'] }
    const said = /^\d{1,2}$/.test(w) ? 'at ' + w : text, keep = prev?.intent === 'schedule' && prev.keep
    const p = parseSchedule(keep ? said + ' ' + keep : said, s)
    if (p.ask) return { intent: 'schedule', reply: p.ask, chips: p.chips, keep: p.keep }
    if (p.schedule === s) return { intent: 'schedule', reply: `I already run ${runWords(s)}.` }
    // An event agent ('When a form is submitted') says what the clock replaces.
    const was = s && s !== 'On demand' && !/^Every /.test(s) ? `, not ${runWords(s)}` : ''
    return { intent: 'schedule', patch: { schedule: p.schedule }, ...(running ? { reply: `Done. I'll run ${runWords(p.schedule)}${was}.`, nextAt: nextRun(p.schedule) || undefined } : { reply: `Done. I'll run ${runWords(p.schedule)}${was} once you resume me.`, chips: ['Resume'] }) }
  }
  if (ADD_RULE.test(w)) return { intent: 'help', reply: 'Tell me the rule in plain words, like skip companies under 50 people.' }
  if (rule) {
    const r = cleanRule(text), have = a.instructions || []
    if (have.some(x => x.toLowerCase() === r.toLowerCase())) return { intent: 'instruction', reply: `I have that rule already. ${restate(r)}` }
    return { intent: 'instruction', patch: { instructions: [...have, r] }, reply: `Got it. Saved as a rule: ${restate(r)}` }
  }
  if (!HELP.test(w) && (QUESTION.test(w) || ask)) {
    // An outbound or inbound agent answers from its counts (a.counts). Its run log holds only sample runs from before this rule.
    const c = a.counts || {}
    if (!custom) return { intent: 'question', reply: c.sent || c.prospects ? `So far: ${n(c.prospects || 0, 'prospect')}, ${n(c.sent || 0, 'touch', 'touches')} sent, ${n(c.replies || 0, 'reply', 'replies')} and ${n(c.meetings || 0, 'meeting')} booked.` : "I haven't sent anything yet." }
    const last = agentRunLog(state, a.id)[0]
    if (last) return { intent: 'question', reply: last.output?.headline || 'My last run has no headline.', lines: (last.output?.lines || []).slice(0, 3), runAt: last.at, sample: !!last.sample }
    if (c.runs) return { intent: 'question', reply: `I've run ${n(c.runs, 'time')}, but those outputs were not recorded. Want me to run now?`, chips: ['Run now'] }
    return { intent: 'question', reply: "I haven't run yet. Want me to run now?", chips: ['Run now'] }
  }
  return { intent: 'help', reply: custom ? 'I can run now, answer questions about my last run, change my schedule or take a new rule.'
    : a.fromRun ? 'I can start a run in chat, tell you what I found or take a new rule.' : `I can tell you what I've found, take a new rule or ${running ? 'pause' : 'resume'}.` }
}
