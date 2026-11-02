/* Loops (22 Oct 2026, Mothi: "these are agentic chats, some can loop recurringly like Codex"). Any chat can repeat its request on a
   schedule. Each run lands in the same chat as 'Run 3 · Wed 8:00' with what changed since the last run, so the chat becomes the
   history of that job. Pure helpers here; the scheduler and runs live in store.jsx (loopTick, runLoop).

   Loop on a Chat: { prompt, every: 'hour' | 'day' | 'weekday' | 'week', at: 'HH:MM', until: { kind: 'never' | 'runs' | 'date', value },
                     notify: 'change' | 'every', status: 'on' | 'paused' | 'done', runs, nextAt, lastRunAt, startedAt, credits }
   Rules: 1 run per slot (a run that is due fires once, then the next slot is set from now, so missed runs while the app was closed
   catch up once, not many times). 'hour' runs on weekdays from 9:00 to 18:00. A loop stops by itself at its until, and pauses when
   credits run out. Nothing a loop drafts is sent without approval: drafts go to Approvals as usual. */
import { fmtClock } from './time'

export const EVERY = { hour: 'Every hour', day: 'Every day', weekday: 'Every weekday', week: 'Every Monday' }
export const TIMES = ['7:00', '8:00', '9:00', '10:00', '12:00', '14:00', '16:00', '18:00']
// Runs a month per schedule, for the credit estimate. 'hour': 9 runs a weekday.
const PER_MONTH = { hour: 198, day: 30, weekday: 22, week: 4 }

const hm = at => { const [h, m] = String(at || '8:00').split(':').map(Number); return [h || 0, m || 0] }
const isWeekday = d => d.getDay() > 0 && d.getDay() < 6

// The next time this loop runs, strictly after from.
export function nextRun(loop, from = new Date()) {
  const f = new Date(from), d = new Date(from)
  if (loop.every === 'hour') {
    d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1)
    for (let i = 0; i < 24 * 8; i++) { if (isWeekday(d) && d.getHours() >= 9 && d.getHours() <= 18 && d > f) return d.toISOString(); d.setHours(d.getHours() + 1) }
    return d.toISOString()
  }
  const [h, m] = hm(loop.at)
  d.setHours(h, m, 0, 0)
  for (let i = 0; i < 9; i++) {
    const ok = d > f && (loop.every === 'day' || (loop.every === 'weekday' && isWeekday(d)) || (loop.every === 'week' && d.getDay() === 1))
    if (ok) return d.toISOString()
    d.setDate(d.getDate() + 1)
  }
  return d.toISOString()
}

export const loopWords = l => l.every === 'hour' ? 'Every hour, 9:00 to 18:00 on weekdays' : `${EVERY[l.every]} at ${l.at}`
export const untilWords = u => !u || u.kind === 'never' ? 'Until you stop it' : u.kind === 'runs' ? `Stops after ${u.value} ${u.value === 1 ? 'run' : 'runs'}` : `Stops on ${new Date(u.value + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
export const perMonth = l => PER_MONTH[l.every] || 22
const dayWord = iso => { const d = new Date(iso), t = new Date(); const diff = Math.round((new Date(d.toDateString()) - new Date(t.toDateString())) / 864e5)
  return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }
export const whenWords = iso => iso ? `${dayWord(iso)} ${fmtClock(iso)}` : ''

// True when the loop has reached its until after `runs` runs at time now.
export const finished = (l, now = new Date()) => l.until?.kind === 'runs' ? l.runs >= Number(l.until.value) : l.until?.kind === 'date' ? now.toISOString().slice(0, 10) > l.until.value : false

/* 'Do this every weekday at 8', 'every morning', 'check Acme every Monday', 'every hour'. Returns { every, at, prompt } where prompt is
   the request without the schedule words (empty when the line only sets a schedule, as in 'do this every morning'), or null. */
export function parseLoopAsk(text) {
  const t = String(text || '')
  const m = /\b(?:every|each)\s+(hour|day|weekday|week ?day|morning|evening|monday|week)\b(?:\s+(?:at|by)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?/i.exec(t)
  if (!m) return null
  const w = m[1].toLowerCase().replace(' ', '')
  const every = w === 'hour' ? 'hour' : w === 'weekday' ? 'weekday' : w === 'monday' || w === 'week' ? 'week' : 'day'
  let at = w === 'evening' ? '18:00' : '8:00'
  if (m[2]) { let h = Number(m[2]); const ap = (m[4] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; at = `${h}:${m[3] || '00'}` }
  const prompt = t.replace(m[0], '').replace(/\b(?:do|run|repeat|keep doing)\s+(?:this|that|it)\b/i, '').replace(/\s{2,}/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
  return { every, at, prompt: prompt.split(/\s+/).length >= 3 ? prompt : '' }
}

// What changed between 2 runs of the same answer: lines in this run that were not in the last. Returns { added: [text], same }.
export function changesSince(prevBlocks, blocks) {
  const lines = bs => (bs || []).flatMap(b => b.items.map(it => `${b.h}: ${it.t}`))
  const before = new Set(lines(prevBlocks)), now = lines(blocks)
  const added = now.filter(x => !before.has(x))
  return { added, same: prevBlocks ? added.length === 0 : false }
}
