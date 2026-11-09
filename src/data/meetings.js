/* Meetings demo data (Proposed, 22 Oct 2026). Lightfield parity: meeting recorder, prep brief, summary, action items, follow-up drafts.
   Raya does it better on trust: every brief line and summary bullet cites its source (email or transcript turn with a timestamp),
   record changes from a meeting wait in Approvals as suggestions, and internal meetings are never recorded unless turned on.
   Every name, quote, time and number here is demo data. Quotes that also appear in seedSuggestions (src/crm.js) are copied verbatim.
   Meeting = { id, title, accountId, company, at, mins, external, attendees: [{ name, role, us? }], prep?, summary?, transcript?,
     actions?, suggestions?: [{ seed: 'sug_xx', t } | { id, map?: { object, recordId, field }, record, field, current, value, quote, who, t, why }]
   map: queued as a real Approvals suggestion (store action crmSuggest). No map: the field does not exist yet (role on deal), decided here., followup? }
   Source = { kind: 'email' | 'meeting', from, at, title?, meetingId?, t?, quote }. t = seconds into the recording. */
import { useSyncExternalStore } from 'react'
import { ACCOUNT_IDS as A, CONTACT_IDS as C, MEETING_AT, SEED_IDS } from '../data'
import { hoursAgo, ymd } from '../time'

// Workspace default (Settings, Mail and calendar): record external meetings only. Demo constant.
const RECORD_DEFAULT = 'external'

const inHours = h => new Date(Date.now() + h * 3600e3).toISOString()
const dueIn = d => ymd(new Date(Date.now() + d * 864e5).toISOString())
// Today's meetings: later today when there is room, else 1 hour from now.
const todayAt = (h, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime() > Date.now() + 30 * 60e3 ? d.toISOString() : inHours(1) }

export const fmtT = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`

const ACME_KICKOFF_AT = hoursAgo(40)

export const MEETINGS = [
  {
    id: 'm1', title: 'Northstar pilot check-in', accountId: A.northstar, company: 'Northstar Bio', at: hoursAgo(50), mins: 30, external: true,
    attendees: [{ name: 'Maya Reeves', role: 'Chief Revenue Officer' }, { name: 'Jordan Blake', role: 'Account owner', us: true }, { name: 'Ben', role: 'Solutions', us: true }],
    summary: [
      { text: 'The pilot worked. 2 teams logged every call without anyone chasing them.', t: 41 },
      { text: 'Northstar has crossed 700 people across Boston and Basel. Basel adds 20 reps in Q1.', t: 322 },
      { text: 'Rollout plan: 1 pipeline, separate teams for Boston and Basel.', t: 571 },
      { text: 'Maya wants this in front of the CFO before the end of November.', t: 850 },
      { text: 'Calendar sync missed 3 Basel meetings because of the time zone. Ben owns the fix.', t: 1308 },
    ],
    transcript: [
      { t: 12, who: 'Jordan Blake', text: 'Thanks for making time, Maya. I want to hear how the pilot went and what you need from us next.' },
      { t: 41, who: 'Maya Reeves', text: 'Short version, it worked. The 2 pilot teams logged every call without anyone chasing them.' },
      { t: 118, who: 'Ben', text: 'That matches what we saw. Updates per rep went up in week 2. What did the reps say?' },
      { t: 150, who: 'Maya Reeves', text: 'They liked not typing notes. A few were nervous about Raya changing fields, so the approval step helped.' },
      { t: 314, who: 'Jordan Blake', text: 'Where are you on headcount now? Last time you mentioned hiring in Basel.' },
      { t: 322, who: 'Maya Reeves', text: 'We just crossed 700 people across Boston and Basel.' },
      { t: 340, who: 'Maya Reeves', text: 'Sales is about 90 of that, and Basel adds another 20 reps in Q1.' },
      { t: 545, who: 'Ben', text: 'For the full rollout, do you want the same setup for Basel or separate pipelines?' },
      { t: 571, who: 'Maya Reeves', text: 'Same pipeline, separate teams. I do not want 2 versions of the truth.' },
      { t: 850, who: 'Maya Reeves', text: 'The pilot did what we hoped. I want this in front of our CFO before the end of November.' },
      { t: 875, who: 'Jordan Blake', text: 'We can send pricing for the full rollout and a 1 page summary for the CFO.' },
      { t: 902, who: 'Maya Reeves', text: 'Send me the rollout pricing and I will set up the CFO meeting.' },
      { t: 1308, who: 'Maya Reeves', text: 'One thing to fix. Calendar sync missed 3 meetings in Basel because of the time zone.' },
      { t: 1330, who: 'Ben', text: 'That is on us. I will have a fix or a clear answer by Monday.' },
      { t: 1650, who: 'Jordan Blake', text: 'So next steps: pricing and the CFO summary from us, the Basel sync fix from Ben, and you set up the CFO meeting.' },
      { t: 1672, who: 'Maya Reeves', text: 'Yes. Let us talk again in 2 weeks.' },
    ],
    actions: [
      { id: 'm1a1', text: 'Send full-rollout pricing to Maya', owner: 'Jordan Blake', due: dueIn(2), t: 902 },
      { id: 'm1a2', text: 'Write a 1 page summary for the Northstar CFO', owner: 'Jordan Blake', due: dueIn(3), t: 875 },
      { id: 'm1a3', text: 'Fix Basel calendar sync, or explain why not', owner: 'Ben', due: dueIn(4), t: 1330 },
      { id: 'm1a4', text: 'Book a check-in with Maya in 2 weeks', owner: 'Jordan Blake', due: dueIn(12), t: 1672 },
    ],
    suggestions: [
      { seed: 'sug_08', t: 322 },
      { id: 'm1s2', map: { object: 'person', recordId: C.maya, field: 'raya.stance' }, record: 'Maya Reeves', field: 'Stance', current: 'Neutral', value: 'Champion', who: 'Maya Reeves', t: 850,
        quote: 'The pilot did what we hoped. I want this in front of our CFO before the end of November.', why: 'She offered to take it to her CFO.' },
    ],
    followup: { to: 'Maya Reeves', subject: 'Pilot check-in: next steps', body: 'Hi Maya,\n\nThanks for the time on the call. Here is what we agreed.\n\n1. We send full-rollout pricing and a 1 page summary for your CFO by Friday.\n2. Ben fixes the Basel calendar sync, or tells you why not, by Monday.\n3. You set up the CFO meeting before the end of November.\n\nLet us talk again in 2 weeks.\n\nJordan' },
  },
  {
    id: 'm2', title: 'Brightline renewal sync', accountId: A.brightline, company: 'Brightline Health', at: MEETING_AT.m4, mins: 45, external: true,
    attendees: [{ name: 'Ines Duarte', role: 'Head of RevOps' }, { name: 'Riley Parker', role: 'Account owner', us: true }, { name: 'Ben', role: 'Solutions', us: true }],
    summary: [
      { text: 'Scope grows. The 2 APAC teams take Brightline to about 720 seats.', t: 220 },
      { text: 'Finance will ask for a 2 year option at the same per seat price.', t: 270 },
      { text: 'EMEA still exports to spreadsheets every Friday. Ines wants that gone.', t: 552 },
      { text: 'Security signed off last week, so the renewal is not blocked.', t: 930 },
      { text: 'Ines now owns the budget. Sign-off is Ines, then the CFO.', t: 1340 },
    ],
    transcript: [
      { t: 20, who: 'Riley Parker', text: 'Ines, the renewal is coming up. I want to make sure nothing surprises either of us.' },
      { t: 65, who: 'Ines Duarte', text: 'Fair. The big news is scope. We are adding teams.' },
      { t: 220, who: 'Ines Duarte', text: 'If we add the 2 APAC teams, we are looking at about 720 seats.' },
      { t: 255, who: 'Riley Parker', text: 'Same per seat price as today?' },
      { t: 270, who: 'Ines Duarte', text: 'That is what I would expect at that volume. Finance will ask for a 2 year option.' },
      { t: 530, who: 'Ben', text: 'How is adoption in the current teams?' },
      { t: 552, who: 'Ines Duarte', text: 'Strong in the US. EMEA still exports to spreadsheets on Fridays. I want that gone.' },
      { t: 930, who: 'Ines Duarte', text: 'Security signed off last week, so the renewal is not blocked anymore.' },
      { t: 1325, who: 'Riley Parker', text: 'What does the sign-off path look like this time?' },
      { t: 1340, who: 'Ines Duarte', text: 'Me, then our CFO. Same as last year, but I now own the budget.' },
      { t: 1840, who: 'Ines Duarte', text: 'Can you run a session for EMEA on the weekly report? That would help.' },
      { t: 1860, who: 'Riley Parker', text: 'Yes. I will send 3 times this week.' },
      { t: 2410, who: 'Riley Parker', text: 'Next steps: a 2 year option at 720 seats, the EMEA session, and a renewal draft.' },
      { t: 2430, who: 'Ines Duarte', text: 'Good. Send the draft to me first, not procurement.' },
    ],
    actions: [
      { id: 'm2a1', text: 'Price a 2 year option at 720 seats', owner: 'Riley Parker', due: dueIn(2), t: 270 },
      { id: 'm2a2', text: 'Offer Ines 3 times for the EMEA session', owner: 'Riley Parker', due: dueIn(1), t: 1860 },
      { id: 'm2a3', text: 'Send the renewal draft to Ines first', owner: 'Riley Parker', due: dueIn(5), t: 2430 },
    ],
    suggestions: [
      { seed: 'sug_04', t: 220 },
      { id: 'm2s2', map: { object: 'company', recordId: A.brightline, field: 'raya.nextStep' }, record: 'Brightline Health', field: 'Next step', current: '', value: 'Send 2 year option at 720 seats, renewal draft to Ines first', who: 'Ines Duarte', t: 2430,
        quote: 'Good. Send the draft to me first, not procurement.', why: 'The buyer named the next action and who gets the draft.' },
      { id: 'm2s3', record: 'Ines Duarte', field: 'Role on deal', current: 'Influencer', value: 'Economic Buyer', who: 'Ines Duarte', t: 1340,
        quote: 'Me, then our CFO. Same as last year, but I now own the budget.', why: 'She said she owns the budget.' },
    ],
    followup: { to: 'Ines Duarte', subject: 'Renewal: 720 seats and next steps', body: 'Hi Ines,\n\nThanks for the time on the call. Here is what we agreed.\n\n1. I send a 2 year option at about 720 seats, same per seat price, by Friday.\n2. I send 3 times this week for the EMEA session on the weekly report.\n3. The renewal draft comes to you first, not procurement.\n\nRiley' },
  },
  {
    id: 'm6', title: 'Acme security review kickoff', accountId: A.acme, company: 'Acme Corp', at: ACME_KICKOFF_AT, mins: 30, external: true,
    attendees: [{ name: 'Priya Natarajan', role: 'VP Sales Operations' }, { name: 'Alex Morgan', role: 'Account owner', us: true }],
    summary: [
      { text: 'Priya will take the deal to Dan herself and push for this quarter.', t: 1210 },
      { text: 'She needs the SOC 2 report and a clear answer on where data lives.', t: 640 },
    ],
    transcript: [
      { t: 30, who: 'Alex Morgan', text: 'Thanks, Priya. Let us use this to plan the security review.' },
      { t: 640, who: 'Priya Natarajan', text: 'Can you send the SOC 2 report and say where our data lives? Security will ask first thing.' },
      { t: 700, who: 'Alex Morgan', text: 'Yes. I will send both before the review.' },
      { t: 1210, who: 'Priya Natarajan', text: 'I will take this to Dan myself and push for this quarter.' },
      { t: 1500, who: 'Alex Morgan', text: 'Then let us meet before the review and walk through the pack together.' },
    ],
    actions: [
      { id: 'm6a1', text: 'Send SOC 2 report and data residency answer to Priya', owner: 'Alex Morgan', due: dueIn(0), t: 700 },
      { id: 'm6a2', text: 'Book a prep call before the security review', owner: 'Alex Morgan', due: dueIn(0), t: 1500 },
    ],
    suggestions: [{ seed: 'sug_06', t: 1210 }],
    followup: { to: 'Priya Natarajan', subject: 'Security review pack', body: 'Hi Priya,\n\nThanks for the time. Attached are the SOC 2 report and a 1 page note on where your data lives.\n\nI have booked a short prep call before the review.\n\nAlex' },
  },
  {
    id: 'm3', title: 'Acme security review prep', accountId: A.acme, company: 'Acme Corp', at: MEETING_AT.m1, mins: 30, external: true,
    attendees: [{ name: 'Priya Natarajan', role: 'VP Sales Operations' }, { name: 'Ron Blankfield', role: 'Chief Revenue Officer' }, { name: 'Alex Morgan', role: 'Account owner', us: true }],
    prep: {
      people: [
        { name: 'Priya Natarajan', role: 'VP Sales Operations', stance: 'Champion, waiting for your approval', last: 'Security review kickoff',
          src: { kind: 'meeting', from: 'Priya Natarajan', at: ACME_KICKOFF_AT, title: 'Acme security review kickoff', meetingId: 'm6', t: 1210, quote: 'I will take this to Dan myself and push for this quarter.' } },
        { name: 'Ron Blankfield', role: 'Chief Revenue Officer', stance: 'Supporter', last: 'Email about procurement',
          src: { kind: 'email', from: 'Ron Blankfield', at: hoursAgo(16), quote: 'Procurement needs 2 more weeks after the security review.' } },
        { name: 'Dan Okafor', role: 'CFO, not invited', stance: 'Not engaged', last: 'No reply to the security pack',
          src: { kind: 'email', from: 'Alex Morgan', at: hoursAgo(19 * 24), quote: 'Dan, sharing the security pack ahead of the review. Happy to walk you through it.' } },
      ],
      deal: [
        { text: 'The deal is in security review. Procurement adds 2 weeks after it, so the close date likely moves.',
          src: { kind: 'email', from: 'Ron Blankfield', at: hoursAgo(16), quote: 'Procurement needs 2 more weeks after the security review.' } },
        { text: 'Priya wants to close this quarter and will sell it to Dan herself.',
          src: { kind: 'meeting', from: 'Priya Natarajan', at: ACME_KICKOFF_AT, title: 'Acme security review kickoff', meetingId: 'm6', t: 1210, quote: 'I will take this to Dan myself and push for this quarter.' } },
      ],
      asks: [
        { text: 'Priya asked for the SOC 2 report and where Acme data lives.',
          src: { kind: 'meeting', from: 'Priya Natarajan', at: ACME_KICKOFF_AT, title: 'Acme security review kickoff', meetingId: 'm6', t: 640, quote: 'Can you send the SOC 2 report and say where our data lives? Security will ask first thing.' } },
      ],
      risks: [
        { text: 'Close date slips 2 weeks if procurement starts after the review.',
          src: { kind: 'email', from: 'Ron Blankfield', at: hoursAgo(16), quote: 'Procurement needs 2 more weeks after the security review.' } },
        { text: 'Dan signs the budget and has not replied in 19 days.',
          src: { kind: 'email', from: 'Alex Morgan', at: hoursAgo(19 * 24), quote: 'Dan, sharing the security pack ahead of the review. Happy to walk you through it.' } },
      ],
      agenda: ['Walk through the SOC 2 report and data residency, 10 minutes', 'Confirm who signs after security, and when Dan joins', 'Agree procurement dates so the close date holds', 'Name 1 owner for each next step'],
    },
  },
  {
    id: 'm5', title: 'Weekly pipeline review', accountId: null, company: 'Internal', at: todayAt(17, 30), mins: 30, external: false,
    attendees: [{ name: 'Alex Morgan', role: 'Account executive', us: true }, { name: 'Taylor Reed', role: 'Account executive', us: true }, { name: 'Jordan Blake', role: 'Account executive', us: true }],
  },
  {
    id: 'm4', title: 'Limon budget call', accountId: A.limon, company: 'Limon Industries', at: MEETING_AT.m2, mins: 30, external: true,
    attendees: [{ name: 'Lena Morris', role: 'Chief Revenue Officer' }, { name: 'Taylor Reed', role: 'Account owner', us: true }],
    prep: {
      people: [
        { name: 'Lena Morris', role: 'Chief Revenue Officer', stance: 'Supporter', last: 'Email about the board',
          src: { kind: 'email', from: 'Lena Morris', at: hoursAgo(8), quote: 'The board meets on the 4th. I will know about budget after that.' } },
      ],
      deal: [
        { text: 'Budget waits on the board meeting on 4 Nov. Lena confirms after that.',
          src: { kind: 'email', from: 'Lena Morris', at: hoursAgo(8), quote: 'The board meets on the 4th. I will know about budget after that.' } },
      ],
      asks: [
        { text: 'Lena asked for the cost split by team for the board.',
          src: { kind: 'email', from: 'Lena Morris', at: hoursAgo(8), quote: 'Can you split the cost by team? The board will ask.' } },
      ],
      risks: [
        { text: '3 emails went unanswered before her reply. Keep the call short and specific.',
          src: { kind: 'email', from: 'Taylor Reed', at: hoursAgo(23 * 24), quote: 'Lena, checking in on timing for Q4.' } },
      ],
      agenda: ['Walk through the cost split by team', 'Ask what the board needs to say yes', 'Agree a call for 5 Nov, the day after the board'],
    },
  },
]
/* A calendar Event id (Today, the sidebar card, the brief) to the meeting on this page it is. 9 Nov 2026: this used to match by seed
   key, and the keys mean different meetings (calendar m1 is the Acme prep, this page's m1 is Northstar), so Open brief opened the
   wrong meeting. Helix (calendar m3) has no page here. */
const EVENT_TO_MEETING = { [SEED_IDS.event.m1]: 'm3', [SEED_IDS.event.m2]: 'm4', [SEED_IDS.event.m4]: 'm2' }
export const meetingOf = id => MEETINGS.find(m => m.id === id || m.id === EVENT_TO_MEETING[id]) || null

/* UI state for this page (demo, in memory): record toggles, brief emails, created tasks, local suggestion decisions, follow-up drafts.
   Lives here so the list and the meeting page agree after navigation. */
// The Record switches are kept across reloads (8 Nov 2026, tests/modules/meetings-events-signals.test.mjs): the rest stays in memory.
const REC = 'raya_meet_record'
const savedRecord = () => { try { return JSON.parse(localStorage.getItem(REC)) || {} } catch { return {} } }
let ui = { record: savedRecord(), brief: {}, tasks: {}, local: {}, drafts: {}, queued: false }
const subs = new Set()
export const setMeetUi = fn => { const was = ui.record; ui = fn(ui); if (ui.record !== was) try { localStorage.setItem(REC, JSON.stringify(ui.record)) } catch {} subs.forEach(f => f()) }
const subscribe = f => { subs.add(f); return () => subs.delete(f) }
export const useMeetUi = () => useSyncExternalStore(subscribe, () => ui)
export const meetUi = () => ui

export const isPast = m => Date.parse(m.at) + m.mins * 60e3 < Date.now()
// Recorder state. External meetings record by default (RECORD_DEFAULT); internal ones only when turned on for that meeting.
export function recorderOf(m, u) {
  if (isPast(m)) return m.transcript ? 'recorded' : m.external ? 'off' : 'internal'
  const on = u.record[m.id] ?? (RECORD_DEFAULT === 'external' ? m.external : true)
  return on ? 'will' : m.external ? 'off' : 'internal'
}
export const RECORDER_LABEL = { will: 'Will record', recorded: 'Recorded', internal: 'Not recording: internal', off: 'Not recording' }
