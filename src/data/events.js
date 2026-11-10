import { ACCOUNTS, CONTACTS, EMAIL_MESSAGES, LEADS } from '../data'
import { accountById, emailVerified, personByEmail, personById, userName } from '../model'
import { meetingRows } from '../calendar'
import { guessField } from '../contactImport'
import { placesOf } from '../locale'
import { crmOf, isTrashed, localRecords, recordOf, recordsOf, registerBase } from '../crm'

/* Events, the whole lifecycle (25 Oct 2026; roadmap rows 1, 2, 5 to 9, 11, 12; docs/clarify-ux-by-roadmap.md M4).
   Before: the event is a record (city, date, audience, cost, booth team), and the invite list ranks CRM people in its region.
   At: booth leads come in from a scanner export or CSV; the column mapping is saved per scanner; each lead is matched to a person
   or account already in Raya. After: the shortlist ranks booth leads, follow-ups are drafted from the booth note and wait in
   Approvals, a call task follows 2 days after a follow-up with no reply, and Results add replies, meetings and pipeline per event.
   Demo: the events and the Austin booth leads are invented; Chicago and Boston invite lists are the seed CRM people. Nothing is sent. */

const DAY = 864e5
const ymdIn = days => new Date(Date.now() + days * DAY).toISOString().slice(0, 10)
const isoAgo = days => new Date(Date.now() - days * DAY).toISOString()
const todayYmd = () => new Date().toISOString().slice(0, 10)

/* Region: the places a rep can reach for a booth meeting. 9 Nov 2026: an admin sets them in Settings > Workspace (locale.js
   regionsOf); a new workspace starts with the seed's 4 US regions, where the seed people live. */


const SEED_EVENTS = [
  { id: 'ev-chicago', name: 'RevOps Summit Chicago', city: 'Chicago, Illinois', region: 'Midwest', date: ymdIn(18), days: 2,
    audience: 'RevOps and sales leaders at B2B software companies, 200 to 2,000 people', cost: 12000, booth: 'Ben, Alex Morgan', boothNo: 'B14',
    goal: '10 booth meetings with companies already in the CRM' },
  { id: 'ev-boston', name: 'Pipeline Week Boston', city: 'Boston, Massachusetts', region: 'Northeast', date: ymdIn(39), days: 1,
    audience: 'Sales and RevOps leaders, Series B and later', cost: 7500, booth: 'Ben', boothNo: 'Table 6', goal: '6 booth meetings, 2 with open deals' },
  { id: 'ev-austin', name: 'SaaS Sales Week Austin', city: 'Austin, Texas', region: 'South', date: ymdIn(-12), days: 2,
    audience: 'Founders and sales leaders at seed to Series B companies', cost: 9000, booth: 'Alex Morgan, Taylor Reed', boothNo: 'C3', goal: 'Collect 40 booth leads' },
]

// Events live in state.events once 1 is added or edited; until then the seed.
const savedEvents = s => s?.events || SEED_EVENTS
/* 1 list of events (9 Nov 2026, data model step 2): the ones planned here, then any made from the grid or Form view in Records
   (crm.js local records), with safe defaults so dates and phases always work. The planned copy wins when both exist.
   An event trashed from the grid leaves this list, so the Events page drops it too; the toast's Undo brings it back (Settings > Trash lists only leads, companies, people and deals yet). */
export const eventsOf = s => { const saved = savedEvents(s), ids = new Set(saved.map(e => e.id))
  return [...saved, ...localRecords('event').filter(r => !ids.has(r.Id)).map(r => ({ days: 1, date: todayYmd(), city: '', region: '', cost: 0, ...r, id: r.Id, name: r.name || 'Untitled event' }))].filter(e => !isTrashed(e.id)) }
// The data model reads planned events from here (crm.js OBJECTS.event): Id is the event id. Grid-made ones come from the local store.
registerBase('event', s => savedEvents(s).map(e => ({ ...e, Id: e.id })))
export const eventOf = (s, id) => eventsOf(s).find(e => e.id === id) || null
export const phaseOf = e => { const t = todayYmd(), end = new Date(Date.parse(e.date) + (e.days - 1) * DAY).toISOString().slice(0, 10)
  return t < e.date ? 'before' : t <= end ? 'at' : 'after' }
export const daysTo = e => Math.round((Date.parse(e.date + 'T00:00') - Date.parse(todayYmd() + 'T00:00')) / DAY)

const cityOf = p => p.MailingCity || p.City || null
const SENIOR = /\b(chief|cro|cfo|ceo|coo|cto|vp|vice president|head|director|founder)\b/i
const INTENT = /\b(pricing|price|demo|budget|trial|pilot|quarter|q[1-4]|switch|replace|evaluat|rfp|buy)\w*/i

/* Invite list (before): everyone in the CRM who lives in the event's region, best first.
   Points: an open deal at their company (3), a good fit (2, or fit score 80+), a verified email (1, else the draft is held at send).
   High is 5 points or more, Medium 3 or 4, Low below 3. Why lists the reasons in the order the points were given. */
export function inviteList(state, e) {
  const towns = placesOf(state, e.region).map(x => x.trim().toLowerCase())
  const open = (state.opps || []).filter(o => !o.IsClosed)
  return [...CONTACTS, ...LEADS].filter(p => p.Email && towns.includes(String(cityOf(p) || '').trim().toLowerCase())).map(p => {
    const acctId = p.AccountId || p.raya?.accountId || null
    const deal = acctId ? open.find(o => o.AccountId === acctId) : null
    const fit = p.raya?.fit === true || (p.raya?.fitScore || 0) >= 80
    const verified = emailVerified(p)
    const points = (deal ? 3 : 0) + (fit ? 2 : 0) + (verified ? 1 : 0)
    const why = [deal && `Open deal: ${deal.Name}, ${deal.StageName}`, fit && (p.raya?.fitReason || 'Good fit'), !verified && 'Email not verified'].filter(Boolean).join('. ')
    return { id: p.Id, name: p.Name, first: p.FirstName || p.Name, title: p.Title || '', company: p.Company || accountById(acctId)?.Name || '',
      city: cityOf(p), email: p.Email, deal, points, score: score(points), why: why || 'In the region, no deal yet' }
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
}
const score = pts => pts >= 5 ? 'High' : pts >= 3 ? 'Medium' : 'Low'

/* Warm Intros (row 4): who on the team already knows this person, from what Raya already reads. In order: a meeting with them, email
   with them, then the owner of an open deal at their company. Each line names the teammate and the evidence. No LinkedIn yet. */
export function warmPath(state, p) {
  const email = String(p.email || '').toLowerCase(), me = state.user?.Name || 'You'
  const day = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), now = new Date().toISOString()
  const all = meetingRows(state).filter(m => (m.whoIds || []).includes(p.personId || p.id))
  const met = all.filter(m => m.at < now).sort((a, b) => b.at.localeCompare(a.at)), next = all.filter(m => m.at >= now).sort((a, b) => a.at.localeCompare(b.at))[0]
  if (met.length) return `${me} met them ${met.length === 1 ? 'once' : met.length + ' times'}, last on ${day(met[0].at)}`
  if (next) return `${me} meets them on ${day(next.at)}`
  const mails = EMAIL_MESSAGES.filter(m => [m.FromAddress, m.ToAddress].some(a => String(a || '').toLowerCase() === email))
  if (mails.length) return `${me} has ${mails.length} ${mails.length === 1 ? 'email' : 'emails'} with them`
  const deal = p.deal || (p.accountId && (state.opps || []).find(o => !o.IsClosed && o.AccountId === p.accountId))
  const owner = deal?.OwnerId && userName(deal.OwnerId)
  if (owner) return `${owner} owns ${deal.Name}`
  return ''
}

/* Channel by Region (row 10): email, WhatsApp or a call, by country and time zone. US and Canada: email, sent at 9:00 in their zone.
   Where buyers expect WhatsApp (Gulf, India, Brazil, Spain), WhatsApp; Raya has no WhatsApp connection yet, so those go to the call
   queue with the reason. No email at all: a call. */
const ZONE = { Chicago: 'CT', Detroit: 'ET', Boston: 'ET', 'New York': 'ET', Austin: 'CT', Dallas: 'CT', Denver: 'MT', Seattle: 'PT', Portland: 'PT', 'Los Angeles': 'PT', 'San Francisco Bay Area': 'PT',
  Dubai: 'GST', 'Abu Dhabi': 'GST', Riyadh: 'AST', Mumbai: 'IST', Bengaluru: 'IST', Delhi: 'IST', 'São Paulo': 'BRT', Madrid: 'CET', London: 'GMT' }
const WHATSAPP = ['United Arab Emirates', 'UAE', 'Saudi Arabia', 'India', 'Brazil', 'Spain']
export function channelFor(p, e) {
  const town = String(p.city || e?.city || '').split(',')[0].trim(), zone = ZONE[town] || ''
  if (WHATSAPP.includes(String(p.country || '').trim())) return { kind: 'whatsapp', label: 'WhatsApp', why: `${p.country}: buyers expect WhatsApp. Not connected yet, so a call.`, zone }
  if (!p.email) return { kind: 'call', label: 'Call', why: 'No email on file', zone }
  return { kind: 'email', label: 'Email', why: zone ? `9:00 ${zone}, their morning` : 'Their morning', zone }
}

/* Match and Merge (at): a booth lead is matched by email to a person in Raya, else by company name to an account, else it is new.
   Free mail never matches an account. */
const FREE = /@(gmail|yahoo|outlook|hotmail|icloud|proton)\./i
export function matchLead(row) {
  const p = personByEmail(row.email)
  if (p) { const acctId = p.AccountId || p.raya?.accountId || null; return { match: 'person', personId: p.Id, accountId: acctId, company: row.company || p.Company || accountById(acctId)?.Name || '', title: row.title || p.Title || '' } }
  const co = String(row.company || '').trim().toLowerCase()
  const dom = !FREE.test(row.email || '') && String(row.email || '').split('@')[1]
  const a = co && ACCOUNTS.find(x => x.Name.toLowerCase() === co) || dom && ACCOUNTS.find(x => String(x.Website || '').toLowerCase().includes(dom))
  return a ? { match: 'account', personId: null, accountId: a.Id, company: a.Name, title: row.title || '' } : { match: 'new', personId: null, accountId: null, company: row.company || '', title: row.title || '' }
}

/* Booth shortlist (after): rank booth leads so the rep works the best 20 first.
   Points: an open deal at their account (3), any account match (1), buying words in the booth note (2), a senior title (1). */
export function rankLeads(state, leads) {
  const open = (state.opps || []).filter(o => !o.IsClosed)
  return leads.map(l => {
    const deal = l.accountId ? open.find(o => o.AccountId === l.accountId) : null
    const intent = INTENT.test(l.note || ''), senior = SENIOR.test(l.title || '')
    const points = (deal ? 3 : 0) + (l.accountId ? 1 : 0) + (intent ? 2 : 0) + (senior ? 1 : 0)
    const why = [deal && `Open deal: ${deal.Name}`, !deal && l.accountId && 'Company in Raya', intent && 'Asked about buying', senior && 'Senior title'].filter(Boolean).join('. ')
    return { ...l, deal, points, score: score(points), why: why || 'New to Raya' }
  }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
}

/* Tracking: a booth lead's state from its follow-up draft and what was logged.
   new, waiting (draft in Approvals), sent, replied, meeting, closed (not interested). A call is due 2 days after a sent follow-up with
   no reply, and again 2 days after a call with no answer. */
export const CALL_AFTER_DAYS = 2
export function leadState(state, l) {
  if (l.outcome === 'meeting') return 'meeting'
  if (l.outcome === 'replied') return 'replied'
  if (l.outcome === 'closed') return 'closed'
  const d = l.draftId && (state.drafts || []).find(x => x.id === l.draftId)
  const sentAt = d?.sentAt || l.sentAt
  if (d?.status === 'pending') return 'waiting'
  if (sentAt) return 'sent'
  return 'new'
}
export const sentAtOf = (state, l) => (l.draftId && (state.drafts || []).find(x => x.id === l.draftId)?.sentAt) || l.sentAt || null
export function callDue(state, l) {
  if (leadState(state, l) !== 'sent') return null
  const last = [sentAtOf(state, l), ...(l.calls || []).map(c => c.at)].filter(Boolean).sort().at(-1)
  return last ? new Date(Date.parse(last) + CALL_AFTER_DAYS * DAY).toISOString() : null
}

/* Event ROI (row 12): within 90 days of the event's first day, at the accounts met at the booth (matched leads).
   Pipeline: open deals there created by the end of the window (a deal with no created date counts). Won: deals there closed won inside
   the window. Cost per meeting and pipeline per dollar spent show only when there is a meeting or pipeline. */
export const WINDOW_DAYS = 90
/* Sourced by event, suggested (9 Nov 2026, data model step 4). A deal is a candidate when it is open, names no event yet, sits at an
   account whose booth lead replied or booked a meeting after a past event, and was not created before that event. Raya proposes the
   event; a person approves it in Approvals. A suggestion already made for that deal and event (any status) is not made again. */
export function sourcedSuggestions(state) {
  const out = [], made = (state?.crm?.suggestions || []).filter(u => u.field === 'SourceEventId')
  for (const e of eventsOf(state)) {
    if (!e.date || e.date > todayYmd()) continue
    for (const l of boothLeadsOf(state, e.id)) {
      if (!l.accountId || !['meeting', 'replied'].includes(l.outcome)) continue
      for (const o of (state?.opps || []).filter(o => o.AccountId === l.accountId && !o.IsClosed && !o.SourceEventId && (!o.CreatedDate || String(o.CreatedDate).slice(0, 10) >= e.date))) {
        if (out.some(x => x.recordId === o.Id) || made.some(u => u.recordId === o.Id && u.value === e.id)) continue
        out.push({ object: 'deal', recordId: o.Id, field: 'SourceEventId', value: e.id, origin: 'events',
          quote: [l.note, `${l.name}, ${l.title}`].filter(Boolean).join('. '),
          source: { kind: 'event', from: l.name, at: l.sentAt || e.date + 'T12:00:00Z', title: e.name },
          why: `${l.name} from ${l.company} ${l.outcome === 'meeting' ? 'booked a meeting' : 'replied'} after ${e.name}, and this deal is at ${l.company}.` })
      }
    }
  }
  return out
}

export function results(state, e) {
  const leads = liveBoothLeads(state, e.id)
  const st = leads.map(l => leadState(state, l))
  const n = k => st.filter(x => x === k).length
  const touched = leads.filter((l, i) => st[i] !== 'new' && st[i] !== 'waiting').length
  const accts = [...new Set(leads.map(l => l.accountId).filter(Boolean))]
  const start = e.date, end = new Date(Date.parse(e.date) + WINDOW_DAYS * DAY).toISOString().slice(0, 10)
  const at = (state.opps || []).filter(o => accts.includes(o.AccountId))
  const deals = at.filter(o => !o.IsClosed && (!o.CreatedDate || String(o.CreatedDate).slice(0, 10) <= end))
  const won = at.filter(o => o.IsWon && o.CloseDate && o.CloseDate >= start && o.CloseDate <= end)
  const pipeline = deals.reduce((a, o) => a + (o.Amount || 0), 0), wonAmount = won.reduce((a, o) => a + (o.Amount || 0), 0)
  const meetings = n('meeting'), replies = n('replied') + meetings
  // Sourced (9 Nov 2026, data model step 4): deals whose Sourced by event names this event, any date. Influenced stays the 90-day
  // account match above. A deal can be both; the 2 numbers are shown apart and never added together.
  const sourcedDeals = (state.opps || []).filter(o => o.SourceEventId === e.id && !(o.IsClosed && !o.IsWon))
  const sourced = sourcedDeals.reduce((a, o) => a + (o.Amount || 0), 0)
  return { sourcedDeals, sourced, leads: leads.length, matched: leads.filter(l => l.match !== 'new').length, followed: touched, replies, meetings, deals, pipeline, won, wonAmount, windowEnd: end,
    costPerMeeting: meetings ? Math.round(e.cost / meetings) : null, perDollar: pipeline && e.cost ? Math.round(pipeline / e.cost) : null }
}

// Scanner presets. A preset knows its export's column names; a mapping the rep confirms is saved per scanner (state.scannerMaps).
export const SCANNERS = ['Popl', 'iCapture', 'Captello', 'CSV or spreadsheet']
// Badge scanners read the email the attendee registered with; their follow-ups pass the send check (deliverability.js).
export const BADGE_SCANNERS = ['Popl', 'iCapture', 'Captello']
export const LEAD_FIELDS = [['name', 'Name'], ['first', 'First name'], ['last', 'Last name'], ['email', 'Email'], ['phone', 'Phone'], ['company', 'Company'], ['title', 'Title'], ['city', 'City'], ['country', 'Country'], ['note', 'Booth note'], ['', 'Skip']]
export const guessLeadField = h => /note|comment|remark|qualif|interest/i.test(h) ? 'note' : /badge|scan id|lead id/i.test(h) ? '' : /country/i.test(h) ? 'country' : /^city|town/i.test(h) ? 'city' : guessField(h) === 'place' ? 'city' : guessField(h)

// The sample Popl export (Demo), for trying the import without a file. People are invented except the first 2, who are in the CRM.
export const SAMPLE_EXPORT = `First Name,Last Name,Email,Company,Job Title,City,Country,Notes,Badge ID
Priya,Natarajan,priya.n@acme.com,Acme Corp,VP Sales Operations,Chicago,United States,Wants pricing for 40 seats before Q1,BX-1042
Elena,Vasquez,elena@wrenfield.com,Wrenfield Analytics,Head of Sales,Chicago,United States,Forecasts in spreadsheets. Asked for a demo,BX-1043
Marco,Ruiz,marco@tidepool.io,Tidepool,VP Revenue,Chicago,United States,Evaluating CRMs this quarter,BX-1044
Jenna,Cole,jenna@brightloop.co,Brightloop,Sales Manager,Detroit,United States,Picked up stickers,BX-1045
Omar,Said,omar.said@gmail.com,,Founder,Dubai,United Arab Emirates,Building a sales team next year,BX-1046`

// Seeded booth leads for the past Austin event (Demo), in every state, so its follow-ups, calls and results have something to show.
export const SEED_BOOTH_LEADS = {
  'ev-austin': [
    { name: 'Kai Lindqvist', email: 'kai@quarrylabs.com', company: 'Quarry Labs', title: 'VP Engineering', note: 'Wants a pilot for 12 reps in Q1', outcome: 'meeting', sentAt: isoAgo(10) },
    { name: 'Dana Whitfield', email: 'dana@fernhill.io', company: 'Fernhill Software', title: 'VP Revenue', note: 'First RevOps hire, asked about pricing', outcome: 'replied', sentAt: isoAgo(10) },
    { name: 'Rachel Ortiz', email: 'rachel@ironbridge.com', company: 'Ironbridge Group', title: 'CRO', note: 'Busy, said follow up next week', sentAt: isoAgo(9) },
    { name: 'Ravi Menon', email: 'ravi@stackwise.dev', company: 'Stackwise', title: 'CTO', note: 'Curious about the API', sentAt: isoAgo(8), calls: [{ at: isoAgo(5), outcome: 'No answer' }] },
    { name: 'Lucia Park', email: 'lucia@northbeam.ai', company: 'Northbeam AI', title: 'Head of Sales', note: 'Replacing their CRM this year, wants a demo' },
    { name: 'Tom Becker', email: 'tom@corbel.media', company: 'Corbel Media', title: 'Account Executive', note: 'Picked up a T-shirt' },
    { name: 'Hana Ito', email: 'hana@fieldnote.app', company: 'Fieldnote', title: 'Founder', note: 'Budget opens in Q2', outcome: 'closed', sentAt: isoAgo(9) },
  ].map((l, i) => ({ id: 'bl-austin-' + (i + 1), scanner: 'Popl', first: l.name.split(' ')[0], ...l, ...matchLead(l), company: l.company, title: l.title })),
}
export const boothLeadsOf = (state, id) => (state?.boothLeads || SEED_BOOTH_LEADS)[id] || []
/* Booth leads as the event counts them (10 Nov 2026, UX research P0-3 and P0-4). Each booth lead is also an Attendance row
   (att_<event>_<index>), and a person can change that row in the Attendance grid. The event reads it back, so there is 1 truth:
     - a trashed row leaves the event's lists and Results;
     - status Met, or Meeting booked, counts as a meeting; No-show leaves Results (they were not met).
   The rows' ids stay the booth lead ids, so follow-ups and calls keep working. */
export function liveBoothLeads(state, id) {
  const edits = crmOf(state || {}).edits.attendance || {}
  return boothLeadsOf(state, id).flatMap((l, i) => {
    const aid = `att_${id}_${i}`, e = edits[aid] || {}
    if (isTrashed(aid) || e.status === 'No-show') return []
    return [e.status === 'Met' || e.meetingBooked === true ? { ...l, outcome: 'meeting', attendanceId: aid } : { ...l, attendanceId: aid }]
  })
}

/* Attendance (9 Nov 2026, data model step 3): 1 row per person per event, read from what Events already holds. An invite draft is
   Invite drafted, then Invited once sent. A booth lead Attended, or Met when a meeting came of it. Ids are stable, so an edit in the
   grid (crm.js edits) stays on the right row. */
function attendanceOf(s) {
  const rows = []
  for (const e of eventsOf(s)) {
    for (const d of (s?.drafts || []).filter(x => x.origin === 'event' && x.eventId === e.id)) {
      const p = d.whoId && personById(d.whoId)
      rows.push({ Id: 'att_' + d.id, name: `${p?.Name || d.toAddress || 'Invitee'} at ${e.name}`, person: d.whoId || null, event: e.id,
        status: d.status === 'sent' ? 'Invited' : 'Invite drafted', source: 'Invite list', meetingBooked: false, company: p ? accountById(p.AccountId)?.Name || '' : '', email: p?.Email || d.toAddress || '' })
    }
    boothLeadsOf(s, e.id).forEach((l, i) => {
      const m = l.personId !== undefined ? { personId: l.personId } : matchLead(l)
      if (m.personId && !recordOf(s, 'person', m.personId)) m.personId = null // a match to a lead is not a person yet
      rows.push({ Id: `att_${e.id}_${i}`, name: `${l.name} at ${e.name}`, person: m.personId || null, event: e.id,
        status: l.outcome === 'meeting' ? 'Met' : 'Attended', source: 'Booth scan', meetingBooked: l.outcome === 'meeting', company: l.company || '', email: l.email || '' })
    })
  }
  return rows
}
registerBase('attendance', attendanceOf)
/* Everyone on 1 event's list: the rows read from invites and booth leads, plus the ones made by hand in Records > Attendance
   (9 Nov 2026). A hand row with no source says By hand. Trashed rows are left out. */
export const attendeesOf = (s, eventId) => [...recordsOf(s, 'attendance'), ...localRecords('attendance').map(r => ({ ...r, source: r.source || 'By hand' }))]
  .filter(r => r.event === eventId && !isTrashed(r.Id))

// Invites and follow-ups: the rep's words. {first_name}, {company}, {event}, {date}, {booth}, {note} fill per person.
export const INVITE_STEPS = [
  { label: 'Invite', wait: null, subject: 'Meet at {event}?',
    body: 'Hi {first_name},\n\nWe will be at {event} on {date}, at booth {booth}. I would like 20 minutes with you and the {company} team, on how teams like yours keep pipeline moving after a show.\n\nWould a time on the first day work?\n\nBen' },
  { label: 'Reminder', wait: 3, subject: 'Re: Meet at {event}?', body: 'Hi {first_name}, a few slots at booth {booth} are still open on {date}. Shall I hold one for you?\n\nBen' },
]
export const FOLLOWUP_STEPS = [
  { label: 'Follow-up', wait: null, subject: 'Good to meet you at {event}',
    body: 'Hi {first_name},\n\nThanks for stopping by booth {booth} at {event}. From my notes: {note}.\n\nCould we find 20 minutes next week to pick that up? I can bring a short plan for {company}.\n\nBen' },
]

export function fill(text, person, e) {
  const date = new Date(e.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
  const note = String(person.note || 'what you are working on').replace(/[.!?\s]+$/, '')
  return text.replace(/\{first_name\}/g, person.first || person.name?.split(' ')[0] || 'there').replace(/\{company\}/g, person.company || 'your team')
    .replace(/\{event\}/g, e.name).replace(/\{date\}/g, date).replace(/\{booth\}/g, e.boothNo || '').replace(/\{note\}/g, note.charAt(0).toLowerCase() + note.slice(1))
}

// "invite people near Chicago to the summit", "follow up with the Austin booth leads": the event the ask names, by name or city.
export function eventInAsk(text, events = SEED_EVENTS) {
  const t = text.toLowerCase()
  if (!/\b(invite|invites|booth|event|summit|conference|show|week|follow.?up|leads)\b/.test(t)) return null
  return events.find(e => t.includes(e.name.toLowerCase()) || t.includes(e.city.split(',')[0].toLowerCase()) || e.name.toLowerCase().split(' ').some(w => w.length > 5 && t.includes(w))) || null
}
export const isFollowupAsk = text => /\b(follow.?up|booth leads|after the (event|show))\b/i.test(text)
