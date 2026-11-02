/* The first meeting with a teammate (Proposed, 16 Oct 2026, after Grok's in-chat bot onboarding). Pure: imports data.js, model.js,
   connect.js, inbox.js, agentChat.js, teammates.js and time.js, never the store or a page.
   Saved per teammate at state.team[id].meet: { at, jobId, step: 'name' | 'met', named?, offer?: 'suggest' | 'else' | 'dismissed',
   task?: { text, source, sample }, taskDone? }. The alias itself sits on state.team[id].profile.alias. Shown once: the record
   stays, so the thread keeps the meeting and a later open never starts it again. */
import { MEETINGS, NEEDS, TEMPLATES, seedOpps } from './data'
import { isClosedStage } from './model'
import { has, missingNeeds } from './connect'
import { inboxThreads } from './inbox'
import { firstPerson } from './agentChat'
import { altNames } from './teammates'
import { fmtShortDay } from './time'

export const meetOf = (state, id) => state?.team?.[id]?.meet || null

// The rename question: 2 other names, then keep. Value '' keeps the name they came with.
export const nameOptions = t => [...altNames(t).map(x => ({ value: x, label: x })), { value: '', label: `Keep ${t.ownName || t.name}` }]

// 'Inspects every open deal' to 'Inspect every open deal'. A job with no template says what any job can do.
const doLine = d => { const f = firstPerson(d); return f.startsWith('I ') ? f[2].toUpperCase() + f.slice(3) : d }
const tplOf = a => TEMPLATES.find(x => x.id === a?.templateId) || (a?.kind === 'outbound' ? TEMPLATES.find(x => x.id === 'outbound') : null)
export function canDo(a) {
  const t = tplOf(a)
  if (t) return t.does.slice(0, 4).map(doLine)
  if (a?.kind === 'inbound') return ['Answer every new lead fast', 'Qualify each one against your ICP', 'Offer times that work for you', 'Hold every reply for your approval']
  return ['Run this job when you ask, or on its schedule', 'Tell you what I found and why', 'Take a new rule in plain words']
}

// What the first-task offer reads: the calendar for a meetings job, the inbox for an email-only job, else your open deals.
export function sourceOf(a, tid) {
  const needs = [...(a?.needs || []), ...(tplOf(a)?.needs || [])]
  if (tid === 'neel' || needs.includes('calendar') && !needs.includes('crm')) return 'calendar'
  if (needs.includes('email') && !needs.includes('crm')) return 'email'
  return 'deals'
}
export const SOURCE_WORDS = { deals: 'open deals', email: 'recent emails', calendar: 'calendar' }
const SOURCE_NEED = { deals: 'crm', email: 'email', calendar: 'calendar' }

/* 1 concrete first task from the data on hand, read only. sample: the app behind it is not connected, so it reads seed data and the
   card says so. Nothing is written or sent here: the task's button starts the job, whose drafts wait for approval as usual. */
export function firstTask(state, a, source) {
  const sample = !has(state, SOURCE_NEED[source])
  if (source === 'email') {
    const t = inboxThreads().find(x => x.incoming)
    if (t) return { source, sample, text: `${t.from} wrote about “${t.subject}”. I can draft a reply for your approval.` }
  }
  if (source === 'calendar') {
    const m = [...MEETINGS].sort((x, y) => Date.parse(x.StartDateTime) - Date.parse(y.StartDateTime)).find(x => Date.parse(x.StartDateTime) >= Date.now()) || MEETINGS[0]
    if (m) return { source, sample, text: `Prep for “${m.Subject}” on ${fmtShortDay(m.StartDateTime)}: who is coming, what they care about and 1 question to ask.` }
  }
  // Days in stage, from the deal's LastStageChangeDate. The deal that has sat longest goes first.
  const days = o => o.LastStageChangeDate ? Math.floor((Date.now() - Date.parse(o.LastStageChangeDate)) / 864e5) : 0
  const opps = ((state.opps || []).length ? state.opps : seedOpps()).filter(o => !isClosedStage(o.StageName) && days(o) > 0)
  const o = [...opps].sort((x, y) => days(y) - days(x))[0]
  if (o) return { source: 'deals', sample: sample || !(state.opps || []).length, text: `${o.Name} has sat in ${o.StageName} for ${days(o)} ${days(o) === 1 ? 'day' : 'days'}.${o.NextStep ? ` Next step on file: ${o.NextStep}.` : ''} I can work out what moves it.` }
  return { source, sample: false, text: 'Run my job once, so you see what I hand back.' }
}

// The connected line: the first need the job is missing, else the app behind its first need.
export function readyLine(state, a, appName) {
  const need = missingNeeds(state, a?.needs)[0]
  if (need) return { need, text: `I need ${NEEDS[need].label} before I can start.` }
  const first = (a?.needs || [])[0]
  return { text: first ? `${appName(first)} is connected. I'm ready.` : "I'm ready." }
}
