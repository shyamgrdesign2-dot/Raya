// 1 calendar for all of Raya: seeded meetings, meetings teammates booked, and the user's own internal events. All are Event records.
// Imports data.js, model.js and time.js only, so the store, jobs.js, brief.js, outbound.js and pages can all import it without a cycle.
// Every time is relative to now (Demo seed), so no weekday or date is hard-coded.
import { AGENT_BOOKINGS, CAL_EVENTS, MEETINGS, OUTBOUND_RUN } from './data'
import { accountName, attendeesOf, companyOf, personById } from './model'
import { atTime, dayDiff, workdays, ymd } from './time'

const MIN = 60e3
const agentOf = (s, id) => id ? (s?.agents || []).find(a => a.id === id) || null : null
// Who booked it: the job's teammate (a teammate's name is its id, capitalised: teammates.js TEAM), else the job's name. Not imported from
// teammates.js, which reads jobs.js, which reads this file. A booking saved as 'Outbound agent' reads as the run's teammate.
const byOf = g => g?.teammateId ? g.teammateId[0].toUpperCase() + g.teammateId.slice(1) : g?.name
const byText = by => by === 'Outbound agent' ? OUTBOUND_RUN.agent : by
/* A meeting's state, derived and never stored. Done once its day has passed, like a booking. Live all day on its
   own day when the seed marks it raya.live (Demo: the call Raya is on). Else upcoming. So a meeting today is still in Home Today, the
   'meetings today' reply and the morning brief at every hour of the day, and the 3 counts agree. */
const stateOf = (at, live) => dayDiff(at) > 0 ? 'done' : live && dayDiff(at) === 0 ? 'live' : 'upcoming'
// The company line: the Account the meeting is about, else the first attendee's company.
const companyFor = (whatId, whoIds) => accountName(whatId) || companyOf(personById(whoIds[0])) || ''

/* Every meeting as 1 view row: { id, kind: 'meeting' | 'booking', title, at, min, whoIds, whatId, company, agentId?, by?, runId?,
   reply?, bookedAt?, state, event }. id is the Event Id; event is the Event record (raya.followUp lives there).
   MEETINGS: agentId only while that agent is in state.agents (a new user has no NY agent, so m3 is a plain meeting).
   AGENT_BOOKINGS: only while their agent is in state.agents.
   state.bookings: Event records an outbound run booked (raya.runId, raya.agentId, raya.reply, raya.bookedAt, raya.by in #/demo).
   A stored booking is fixed, and seeded rows move with today. So on a later day a seeded row can land on a stored booking's slot:
   that seeded row yields (Demo seed), and no green event ever overlaps a grey one. */
export function meetingRows(s) {
  // A run's booking keeps 'Outbound agent' as its author after that agent is deleted. A booking with no author reads 'Booked'.
  const booked = (Array.isArray(s?.bookings) ? s.bookings : []).filter(e => e && e.StartDateTime && Number.isFinite(Date.parse(e.StartDateTime))).map(e => {
    const min = e.DurationInMinutes || 30, r = e.raya || {}, g = agentOf(s, r.agentId), whoIds = attendeesOf(e)
    return clean({ id: e.Id, kind: 'booking', title: e.Subject || 'Meeting', at: e.StartDateTime, min, whoIds, whatId: e.WhatId || null, company: companyFor(e.WhatId, whoIds),
      agentId: r.agentId, by: byText(r.by) || byOf(g) || (r.runId ? OUTBOUND_RUN.agent : undefined), runId: r.runId, reply: r.reply, bookedAt: r.bookedAt, state: stateOf(e.StartDateTime), event: e })
  })
  const taken = booked.map(b => span(b.at, b.min)), free = r => { const x = span(r.at, r.min); return !taken.some(b => x.start < b.end && b.start < x.end) }
  const meet = MEETINGS.map(e => {
    const g = agentOf(s, e.raya?.bookedByAgentId), whoIds = attendeesOf(e)
    return { id: e.Id, kind: 'meeting', title: e.Subject, at: e.StartDateTime, min: e.DurationInMinutes || 30, whoIds, whatId: e.WhatId || null, company: companyFor(e.WhatId, whoIds),
      ...(g ? { agentId: g.id, by: byOf(g) } : {}), state: stateOf(e.StartDateTime, e.raya?.live), event: e }
  })
  const seeded = AGENT_BOOKINGS.filter(e => agentOf(s, e.raya?.bookedByAgentId)).map(e => {
    const g = agentOf(s, e.raya.bookedByAgentId), whoIds = attendeesOf(e)
    return { id: e.Id, kind: 'booking', title: e.Subject, at: e.StartDateTime, min: e.DurationInMinutes || 30, whoIds, whatId: e.WhatId || null, company: companyFor(e.WhatId, whoIds),
      agentId: g.id, by: byOf(g), state: stateOf(e.StartDateTime), event: e }
  })
  return [...meet.filter(free), ...seeded.filter(free), ...booked]
}

const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))
function span(at, min) { const start = Date.parse(at); return { start, end: start + min * MIN } }
const onDay = (iso, day) => ymd(iso) === ymd(day)
// The user's weekly internal events on that day's weekday, at that day's date: { id, title, at, min }.
const internal = day => CAL_EVENTS.filter(e => e.raya?.weekday === new Date(day).getDay()).map(e => ({ id: e.Id, title: e.Subject, at: atTime(day, e.raya.time), min: e.DurationInMinutes }))

// Busy time on the given days (any time on each day works): [{ id, start, end }] in ms, from meetingRows and CAL_EVENTS.
export function busy(s, days) {
  const rows = meetingRows(s)
  return days.flatMap(day => [
    ...rows.filter(r => onDay(r.at, day)).map(r => ({ id: r.id, ...span(r.at, r.min) })),
    ...internal(day).map(e => ({ id: e.id, ...span(e.at, e.min) })),
  ])
}

// What a week view draws: [{ id, title, at, min, kind: 'busy' | 'booked', to, by? }], by time.
// CAL_EVENTS and meetings with no agent are busy. Bookings and agent meetings are booked (green).
// An internal event's id is its Event Id plus the day, a React key only: never parse it.
export function calendarEvents(s, days) {
  const rows = meetingRows(s)
  return days.flatMap(day => [
    ...rows.filter(r => onDay(r.at, day)).map(r => ({ id: r.id, title: r.title, at: r.at, min: r.min, kind: r.kind === 'booking' || r.agentId ? 'booked' : 'busy', ...(r.by ? { by: r.by } : {}) })),
    ...internal(day).map(e => ({ id: e.id + '-' + ymd(day), title: e.title, at: e.at, min: e.min, kind: 'busy', to: null })),
  ]).sort((x, y) => Date.parse(x.at) - Date.parse(y.at))
}

/* Finding a time (Proposed, after the earlier live app: "Finds a slot that works, books it, reminds you before it starts").
   Only the user's own calendar is read: the other person's calendar is not shared with Raya, and the chat says so. */
// Monday to Friday of next week, at 00:00.
export function nextWeek(base = new Date()) {
  const d = new Date(base); d.setHours(0, 0, 0, 0)
  do d.setDate(d.getDate() + 1); while (d.getDay() !== 1)
  return workdays(d.toISOString(), 5)
}
// Preferred start times, in order. Work hours are 9:00 to 17:00 (Proposed, <TBD: source> for a user setting).
const PREFER = ['10:00', '14:00', '11:00', '15:00', '9:30', '13:30', '16:00', '9:00', '11:30', '14:30', '15:30', '16:30']
// Free on the user's calendar: no meeting, booking or internal event overlaps [at, at + min).
export const isFree = (s, at, min = 30) => { const x = span(at, min); return !busy(s, [at]).some(b => x.start < b.end && b.start < x.end) }
// Up to count free slots, 1 per day, earliest day first: [iso]. Each day takes its first free preferred time.
export function freeSlots(s, days, { min = 30, count = 3 } = {}) {
  const out = []
  for (const day of days) {
    const at = PREFER.map(hm => atTime(day, hm)).find(t => Date.parse(t) > Date.now() && isFree(s, t, min))
    if (at) out.push(at)
    if (out.length >= count) break
  }
  return out
}
// What is busy at that time, for 'Thursday 2pm is busy: Forecast call'.
export function busyTitle(s, at, min = 30) {
  const x = span(at, min), ev = calendarEvents(s, [at]).find(e => { const y = span(e.at, e.min); return x.start < y.end && y.start < x.end })
  return ev?.title || null
}

/* The meeting the sidebar card shows (Nov 2026): the first meeting with people in it that is on now or starts within `ahead` minutes.
   now is passed in, so the card can re-check on a timer. A meeting runs from its start for its length. */
export function nextMeeting(s, now = Date.now(), ahead = 60) {
  return meetingRows(s).filter(r => r.whoIds?.length && Date.parse(r.at) + r.min * MIN > now && Date.parse(r.at) <= now + ahead * MIN)
    .sort((x, y) => Date.parse(x.at) - Date.parse(y.at))[0] || null
}
