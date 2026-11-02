/* Chat helpers for the assistant jobs (Proposed, after the earlier live app, 14 Oct 2026): finding a time, booking it, reminding before
   it starts, answering from documents, and slash commands. Pure: keyword rules and parsing only, no state changes.
   Imports data.js, model.js and time.js only. */
import { APPS, CONTACTS, DOCS, LEADS } from './data'
import { atTime } from './time'

/* ---------- Calendar ---------- */
// 'find a time with Priya next week', 'when can I meet Ron', 'suggest slots with Maya'.
export const isFindTime = t => /\b(find|pick|suggest|propose|get)\b.*\b(time|times|slot|slots)\b|\bwhen can i meet\b/i.test(t || '')
// 'remind me before it starts', 'remind me before the meeting'.
export const isRemindBefore = t => /\bremind me\b.*\bbefore\b/i.test(t || '')
// The person a line names: a Contact first, then a Lead, by full name, then first name. Returns the record or null.
export function personIn(text) {
  const t = String(text || '').toLowerCase(), all = [...CONTACTS, ...LEADS]
  const word = w => new RegExp(`\\b${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t)
  return all.find(p => p.Name && word(p.Name)) || all.find(p => p.FirstName && word(p.FirstName)) || null
}
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
/* 'book Thursday 2pm', 'book thu at 14:30', 'book the Tuesday 10am slot'. A time with no am or pm before 8 reads as pm.
   days: the week the slots came from (00:00 each). Returns { at } on that week's day, or null when the line names no day and time. */
export function parseBook(text, days) {
  const m = /\bbook\b.*?\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b\D*?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i.exec(text || '')
  if (!m) return null
  let h = Number(m[2]); const min = Number(m[3] || 0), ap = (m[4] || '').toLowerCase()
  if (h > 23 || min > 59) return null
  if (ap === 'pm' && h < 12) h += 12
  if (ap === 'am' && h === 12) h = 0
  if (!ap && h < 8) h += 12
  const dow = DAYS.indexOf(m[1].toLowerCase().slice(0, 3)), day = (days || []).find(d => new Date(d).getDay() === dow)
  if (!day) return { at: null, dow }
  return { at: atTime(day, `${h}:${String(min).padStart(2, '0')}`), dow }
}
// 'Thursday 2pm', the label a slot chip sends back as 'book Thursday 2pm'.
export const slotWords = iso => {
  const d = new Date(iso), h = d.getHours(), m = d.getMinutes()
  return `${d.toLocaleDateString('en-GB', { weekday: 'long' })} ${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`
}

/* ---------- Documents ---------- */
// 'what does the security pack say about SSO?', 'does the pilot plan mention success criteria', 'according to the security pack ...'.
// A question, not an instruction: 'draft an email that mentions our plan' is not a document question.
export const isDocAsk = t => /\b(what|does|do|did)\b[^?]*\b(say|says|said|mention|mentions|cover|covers)\b|\baccording to\b/i.test(t || '') && /\b(pack|plan|doc|docs|document|file|sheet|pdf|deck)\b/i.test(t || '')
const words = t => String(t || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 1)
const STOP = new Set(['the', 'what', 'does', 'say', 'says', 'about', 'and', 'for', 'our', 'my', 'in', 'on', 'of', 'to', 'is', 'it', 'do', 'mention', 'cover', 'a', 'an', 'pdf', 'doc'])
/* The best page for a question: name words pick the document, key words pick the page. Returns { doc, page, searched } or
   { doc: null, searched } when no page shares a key word with the question. searched: how many files Raya looked in. */
export function answerDoc(text, pool = DOCS) {
  const q = words(text).filter(w => !STOP.has(w))
  let best = null
  for (const doc of pool) {
    const name = words(doc.name.replace(/\.[a-z0-9]+$/i, '')).filter(w => !STOP.has(w)), nameHits = q.filter(w => name.includes(w)).length
    // Words from the doc's name pick the doc. Only the other words pick the page, so 'Pricing FAQ ... discounts' lands on Discounts.
    const ask = q.filter(w => !name.includes(w))
    for (const page of doc.pages || []) {
      const keyHits = (ask.length ? ask : q).filter(w => page.keys.includes(w)).length
      const score = keyHits * 2 + nameHits
      if (keyHits && (!best || score > best.score)) best = { doc, page, score }
    }
  }
  return best ? { doc: best.doc, page: best.page, searched: pool.length } : { doc: null, searched: pool.length }
}
export const docById = (id, pool = DOCS) => pool.find(d => d.id === id) || null

/* ---------- Slash commands (any chat composer) ---------- */
// [command, what it does, takes an argument]. /help lists them.
export const COMMANDS = [
  ['/help', 'List what you can type here', false],
  ['/clear', 'Clear this chat', false],
  ['/disconnect', 'Disconnect an app, like /disconnect gmail', true],
  ['/delete_me', 'Delete your account and everything Raya knows', false],
]
// '/disconnect google workspace' -> { cmd: '/disconnect', arg: 'google workspace' }. Not a command: null.
export function parseCommand(text) {
  const m = /^\s*(\/[a-z_]+)\s*(.*)$/i.exec(text || '')
  return m ? { cmd: m[1].toLowerCase(), arg: m[2].trim() } : null
}
// The apps a /disconnect argument could mean: an exact name, else every name that starts with it, else every name that contains it.
// 1 match opens its confirm; more ('google': Google Calendar and Google Workspace) asks which.
export function appsByName(arg, names = APPS.map(a => a.name)) {
  const t = String(arg || '').trim().toLowerCase()
  if (!t) return []
  const exact = names.filter(n => n.toLowerCase() === t)
  if (exact.length) return exact
  const start = names.filter(n => n.toLowerCase().startsWith(t))
  return start.length ? start : names.filter(n => n.toLowerCase().includes(t))
}

/* Book-wide questions (Proposed, 15 Oct 2026, after the Rox platform tour). Answered by components/Insights.jsx from insights.js. */
export function insightAsk(t = '') {
  if (/\b(route|routing|assign)\b.*\b(inbound|leads?)\b|\binbound leads?\b/i.test(t)) return 'route'
  if (/\b(email|mail|send)\b.*\bteam\b/i.test(t)) return 'team'
  if (/\b(biggest|top|where|which|what|any)\b.*\b(risk|risks|exposed)\b|\bforecast risks?\b|\brisks? to (the|my|our) forecast\b/i.test(t)) return 'risk'
  if (/\bwhat\b.*\b(moved|happened)\b.*\btoday\b|\bmoved today\b/i.test(t)) return 'today'
  if (/\bwhat\b.*\b(changed|moved)\b|\bwhat should i do\b|\bacross my accounts\b|\bwhat'?s new (at|with)\b/i.test(t)) return 'changes'
  return null
}
export const INSIGHT_LEAD = {
  changes: 'What changed, most urgent first.',
  risk: 'Where the forecast is exposed.',
  today: 'Here is what moved.',
  team: 'A note for the team. Check it first.',
  route: 'Inbound Responder routed your inbound leads.',
}
