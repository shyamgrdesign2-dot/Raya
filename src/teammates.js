// Teammates (Proposed): 12 named AI teammates, drawn as people (components/Face.jsx). Ported from
// ../mavis/tessy-ai-teammate-humans.html TEAM (draft v2). Faces are original drawings, not any real person's likeness.
// A teammate is a person who owns jobs. A job is an Agent record (state.agents), unchanged. Agent.teammateId names the owner.
// Pure module: imports data.js, connect.js, jobs.js, outbound.js and model.js only, never the store or a page.
import { flags } from './app/flags'
import { canAccessJob, visibleJobs } from './features/agents-pilot/job-access'
import { NEEDS, RUN_COST, START_CREDITS, TEMPLATES } from './data'
import { missingNeeds } from './connect'
import { runBatches } from './jobs'
import { isEnroll } from './outbound'
import { agentRunLog } from './model'

// x: the 4 expressions for the 3 adjectives and the feeling ({ eyes, brows, mouth, dir?, blush? }), as in the design's sheets.
const X = (eyes, brows, mouth, o = {}) => ({ eyes, brows, mouth, ...o })

/* id is the slug, fixed: it is saved on every Agent (teammateId) and in #/team/<id>. Never rename an id.
   intro: the first line in the teammate's chat, in their own talk style. No name in it: the header shows the name. Personas, adjectives and lines are drafts (Demo). */
export const TEAM = [
  { id: 'gagan', name: 'Deal Manager', role: 'Account Manager', job: 'Deal management', skin: 'var(--face-skin-tan)', hair: 'short', hc: 'var(--face-hair-brown)', beard: 'short',
    persona: 'The account manager who never lets a deal go quiet.', adj: ['Attentive', 'Persistent', 'Warm'], feel: 'Steady care',
    x: [X('wide', 'up', 'smile'), X('narrow', 'focus', 'smirk'), X('happy', 'neutral', 'smile', { blush: 1 }), X('half', 'neutral', 'small')],
    talk: 'Short and specific. Names the deal and the next step.', never: 'Pushy, needy, loses a thread',
    line: 'Acme has gone quiet for 9 days. I drafted a check-in. Send it?', intro: "I watch your deals and companies, so none go quiet." },
  { id: 'neel', name: 'Meeting Coordinator', role: 'Sales Coordinator', job: 'Meetings and follow-ups', skin: 'var(--face-neel-skin)', hair: 'neat', hc: 'var(--face-ink)', glasses: true,
    persona: 'The coordinator who finds the slot that works for everyone.', adj: ['Punctual', 'Organised', 'Cheerful'], feel: 'Cheerful order',
    x: [X('open', 'neutral', 'small', { dir: 'up-left' }), X('narrow', 'neutral', 'flat'), X('wink', 'up', 'grin'), X('happy', 'neutral', 'smile')],
    talk: 'Times, dates and confirmations. Nothing extra.', never: 'Late, vague, double-books',
    line: 'Booked Priya for Thursday, 4 PM. Invite sent, reminder set.', intro: "I prep your meetings and send the follow-ups." },
  { id: 'tara', name: 'Inbound Responder', role: 'Inbound SDR', job: 'Inbound enquiries', skin: 'var(--face-tara-skin)', hair: 'ponytail', hc: 'var(--face-tara-hair)',
    persona: 'The first voice a new buyer hears. Quick, bright and welcoming.', adj: ['Quick', 'Welcoming', 'Curious'], feel: 'Bright and eager',
    x: [X('open', 'up', 'small', { dir: 'right' }), X('happy', 'up', 'grin', { blush: 1 }), X('wide', 'one', 'o'), X('star', 'up', 'grin')],
    talk: 'Warm and fast. Always offers the next slot.', never: 'Slow, robotic, makes a buyer wait',
    line: 'New enquiry from the website. I replied in 2 minutes and offered 3 slots.', intro: "I answer every new lead fast, so none go cold." },
  { id: 'sachin', name: 'Outbound Prospector', role: 'SDR', job: 'Outbound', skin: 'var(--face-sachin-skin)', hair: 'curly', hc: 'var(--face-ink)', beard: 'stubble',
    persona: 'The outbound rep who does the homework before the first hello.', adj: ['Bold', 'Resourceful', 'Respectful'], feel: 'Confident drive',
    x: [X('narrow', 'focus', 'smirk'), X('open', 'one', 'small', { dir: 'up-right' }), X('half', 'worried', 'small'), X('open', 'focus', 'grin')],
    talk: 'Researched and to the point. Asks, never assumes.', never: 'Spammy, generic, ignores a no',
    line: 'Found 12 buyers who fit your list. 5 drafts are ready for your yes.', intro: "I find buyers who fit and write the first email. You approve before anything sends." },
  { id: 'vad', name: 'Chief of Staff', role: 'CRO', job: 'Team view', lead: true, badge: 'Team lead', lead1: 'Routes each ask to the right agent.',
    skin: 'var(--face-skin-tan)', hair: 'neat', hc: 'var(--face-grey)', glasses: true, beard: 'short', bc: 'var(--face-grey)',
    persona: 'The revenue head who sees the whole team and knows who needs help.', adj: ['Calm', 'Clear', 'Decisive'], feel: 'Calm command',
    x: [X('half', 'neutral', 'smile'), X('open', 'neutral', 'flat'), X('narrow', 'focus', 'flat'), X('half', 'focus', 'small')],
    talk: 'The team in 1 line, then who needs help.', never: 'Micromanaging, alarmist, vague',
    line: '2 reps need help this week. Deal Manager has 6 deals waiting on replies.', intro: "I run the revenue review and keep the big picture straight." },
  { id: 'isha', name: 'Renewals Manager', role: 'Customer Success Manager', job: 'Renewals and churn risk', skin: 'var(--face-skin-light)', hair: 'long', hc: 'var(--face-isha-hair)',
    persona: 'The account lead who notices a customer drifting before they say a word.', adj: ['Caring', 'Proactive', 'Patient'], feel: 'Quiet attention',
    x: [X('happy', 'worried', 'smile', { blush: 1 }), X('wide', 'up', 'small', { dir: 'right' }), X('half', 'neutral', 'smile'), X('open', 'neutral', 'small')],
    talk: 'Warm, specific, always ties back to the customer goal.', never: 'Clingy, salesy, ignores bad news',
    line: 'Bluebird logins dropped 40% this month. I drafted a check-in before renewal. Send it?', intro: "I look after your customers." },
  { id: 'kabir', name: 'Deal Desk Analyst', role: 'Deal Desk', job: 'Quotes and pricing approvals', skin: 'var(--face-skin-tan)', hair: 'turban', hc: 'var(--face-kabir-hair)', beard: 'full',
    persona: 'The deal desk that keeps every quote fair and every margin safe.', adj: ['Fair', 'Firm', 'Exact'], feel: 'Calm guard',
    x: [X('open', 'neutral', 'small'), X('narrow', 'focus', 'flat'), X('narrow', 'neutral', 'flat', { dir: 'down' }), X('half', 'focus', 'flat')],
    talk: 'Numbers first, then the rule behind them.', never: 'Rigid, slow, hides the reason',
    line: 'This quote is 18% off list. Policy caps at 15%. Approve the exception?', intro: "I check every quote against your pricing rules." },
  { id: 'meera', name: 'Demo Engineer', role: 'Sales Engineer', job: 'Demos and competitive answers', skin: 'var(--face-meera-skin)', hair: 'bun', hc: 'var(--face-hair-brown)', glasses: true,
    persona: 'The engineer with the answer, and the demo to prove it.', adj: ['Curious', 'Clear', 'Inventive'], feel: 'Lit up',
    x: [X('wide', 'one', 'o'), X('open', 'neutral', 'smile'), X('star', 'up', 'grin', { dir: 'up-right' }), X('wide', 'up', 'grin')],
    talk: 'Plain answers to technical questions. Links the proof.', never: 'Jargon-heavy, vague, overpromising',
    line: 'Answered 38 of 42 RFP questions from past wins. 4 need your input.', intro: "I plan demos and keep tabs on what buyers and rivals say." },
  { id: 'arjun', name: 'Forecast Analyst', role: 'RevOps Analyst', job: 'Forecast and CRM hygiene', lead: true, badge: 'RevOps lead', lead1: 'Sets the rules every agent follows.',
    skin: 'var(--face-arjun-skin)', hair: 'bald', hc: 'var(--face-ink)', beard: 'short',
    persona: "The analyst who tells you this quarter's number before it happens.", adj: ['Precise', 'Calm', 'Forward-looking'], feel: 'Bright certainty',
    x: [X('narrow', 'neutral', 'flat'), X('half', 'neutral', 'smile'), X('open', 'up', 'small', { dir: 'up' }), X('happy', 'up', 'grin')],
    talk: 'The number, the change, the reason. In that order.', never: 'Guessing, alarmist, buried in charts',
    line: 'Forecast is 92% of target. 3 deals slipped to next quarter. Here is why.', intro: "I keep the forecast honest and the CRM clean." },
  { id: 'zoya', name: 'Collections Manager', role: 'Collections', job: 'Invoice follow-ups', skin: 'var(--face-skin-light)', hair: 'hijab', hc: 'var(--gray-600)',
    persona: 'The polite reminder that gets invoices paid on time.', adj: ['Polite', 'Persistent', 'Fair'], feel: 'Gentle firmness',
    x: [X('happy', 'neutral', 'small'), X('narrow', 'focus', 'smile'), X('open', 'neutral', 'small'), X('half', 'focus', 'smile')],
    talk: 'Amount, due date, 1 easy way to pay.', never: 'Threatening, nagging, vague about the amount',
    line: '3 invoices are 15 days overdue. Reminders drafted, softest tone first. Send?', intro: "I follow up on invoices, politely." },
  { id: 'rohan', name: 'Content Scout', role: 'Call Coach', job: 'Content and social listening', skin: 'var(--face-skin-deep)', hair: 'afro', hc: 'var(--face-ink)',
    persona: 'The coach who listens to every call and tells you 1 thing to try next.', adj: ['Encouraging', 'Honest', 'Observant'], feel: 'Warm focus',
    x: [X('happy', 'up', 'grin', { blush: 1 }), X('open', 'neutral', 'flat'), X('narrow', 'one', 'small', { dir: 'left' }), X('open', 'focus', 'smile')],
    talk: '1 win, 1 fix, 1 line to try. Never a lecture.', never: 'Harsh, vague, nitpicking',
    line: 'Great discovery on the Acme call. Next time, ask about budget before the demo.', intro: "I turn your best calls into posts and find buyers talking online." },
  { id: 'naina', name: 'List Builder', role: 'Lead Scorer', job: 'Lead scoring and lists', skin: 'var(--face-naina-skin)', hair: 'bob', hc: 'var(--face-ink)',
    persona: 'The scorer that pulls the best leads to the top and routes them to the right rep.', adj: ['Sharp', 'Quick', 'Selective'], feel: 'Keen pull',
    x: [X('narrow', 'focus', 'smirk'), X('open', 'up', 'small', { dir: 'right' }), X('narrow', 'one', 'flat'), X('wide', 'focus', 'smirk')],
    talk: 'Score, reason, owner. 1 line each.', never: 'Noisy, biased, routes blindly',
    line: '6 new leads scored above 80. Routed 4 to Deal Manager, 2 to Outbound Prospector.', intro: "I score leads and build the lists worth working." },
]
export const TEAMMATE = Object.fromEntries(TEAM.map(t => [t.id, t]))
/* Lead teammates (Proposed, 18 Oct 2026): Chief of Staff (Team lead) and Forecast Analyst (RevOps lead), lead: true, with a badge and 1 line (lead1).
   The other 10 are specialists. A display tier only: ids, jobs and saved state are unchanged. */
export const LEADS = TEAM.filter(t => t.lead)
export const SPECIALISTS = TEAM.filter(t => !t.lead)
export const leadsFirst = list => [...list].sort((x, y) => (TEAMMATE[y.t?.id || y.id]?.lead ? 1 : 0) - (TEAMMATE[x.t?.id || x.id]?.lead ? 1 : 0))

/* What you call a teammate (Proposed, 16 Oct 2026): the alias you picked at the first meeting or in the side panel's Settings
   (state.team[id].profile.alias), else their own name. The id, the face and the role never change. withAlias: the TEAM entry with
   that name, for pages that read t.name. */
export const nameOf = (state, t) => (t && state?.team?.[t.id]?.profile?.alias) || t?.name || ''
export const withAlias = (state, t) => t && nameOf(state, t) !== t.name ? { ...t, name: nameOf(state, t), ownName: t.name } : t
// 2 other names a teammate offers at the first meeting. Fixed per teammate, never a TEAM name or a seeded user's name.
const ALT_NAMES = ['Asha', 'Kiran', 'Ravi', 'Noor', 'Dev', 'Mira', 'Leo', 'Ana', 'Ishan', 'Tanvi', 'Omar', 'Lina']
export const altNames = t => { const i = TEAM.findIndex(x => x.id === t.id); return [ALT_NAMES[(i * 2) % ALT_NAMES.length], ALT_NAMES[(i * 2 + 5) % ALT_NAMES.length]] }

/* Every Explore role (data.js TEMPLATES, 52) to the teammate who owns it, by job family. Explicit so a new role is a 1-line choice.
   outbound, prospecting, LinkedIn, closed-lost: Outbound Prospector. inbound, demo requests, waitlist, lead magnet: Inbound Responder.
   meeting prep, notes, follow-ups, exec assistant: Meeting Coordinator. account plans, deal strategy and risk, dark deals, news, account intel: Deal Manager.
   renewals, churn, expansion, QBR, onboarding: Renewals Manager. forecasts and every CRM admin: Forecast Analyst.
   demo plans, competitors, customer themes and research: Demo Engineer. content, founder brand, Reddit and X scouts: Content Scout.
   ICP lists, lead scoring, lookalikes, net-new and prioritization: List Builder. fundraising, design partners, revenue chief of staff, win/loss: Chief of Staff.
   Deal Desk Analyst (deal desk) and Collections Manager (collections) own no role yet. */
const ROLE_OWNER = {
  // 12 captured roles
  outbound: 'sachin', risk: 'gagan', churn: 'isha', prioritize: 'naina', themes: 'meera', lookalike: 'naina',
  competitor: 'meera', news: 'gagan', followup: 'neel', netnew: 'naina', movement: 'neel', forecast: 'arjun',
  // 40 roles from nex.ai
  fundraise: 'vad', 'outbound-sdr': 'sachin', 'founder-brand': 'rohan', 'design-partners': 'vad', 'social-seller': 'sachin',
  'account-plan': 'gagan', 'account-intel': 'gagan', expansion: 'isha', 'buying-committee': 'gagan', 'single-thread': 'gagan',
  discovery: 'meera', 'hubspot-admin': 'arjun', 'attio-admin': 'arjun', 'pipedrive-admin': 'arjun', 'salesforce-admin': 'arjun',
  'linkedin-leads': 'sachin', 'linkedin-visitors': 'sachin', 'meeting-content': 'rohan', 'icp-list': 'naina', 'lead-magnet': 'tara',
  'reddit-scout': 'rohan', 'x-scout': 'rohan', 'demo-requests': 'tara', notetaker: 'neel', waitlist: 'tara', qbr: 'isha',
  'demo-plan': 'meera', 'exec-assistant': 'neel', 'closed-lost': 'sachin', 'crm-hygiene': 'arjun', 'meeting-brief': 'neel',
  'dark-deals': 'gagan', 'lead-scoring': 'naina', 'rev-cos': 'vad', 'forecast-range': 'arjun', 'win-loss': 'vad',
  onboarding: 'isha', renewals: 'isha', 'churn-save': 'isha', compete: 'meera',
  // 7 from a design partner call (21 Oct 2026).
  'timing-scout': 'sachin', 'warm-intros': 'gagan', 'event-prospector': 'neel', 'event-followup': 'tara', multichannel: 'sachin', 'cycle-coach': 'arjun', 'outreach-results': 'arjun',
  // A job some flows create without a TEMPLATES row (Outputs.jsx 'Monday account briefs').
  briefs: 'gagan',
}
export const ownerOfRole = templateId => TEAMMATE[ROLE_OWNER[templateId]] || null

// A job with no role and no kind rule: its name and prompt, first match wins. Order matters: 'upsell report' is Renewals Manager, not Deal Manager.
const WORDS = [
  [/\b(renewal|churn|upsell|expansion|qbr|onboard\w*|customer success|health score)\b/, 'isha'],
  [/\b(forecast|crm (admin|hygiene|clean\w*)|dedupe|duplicates?|hygiene)\b/, 'arjun'],
  [/\b(rsvp|form|inbound|demo requests?|waitlist|enquir\w*|lead magnet)\b/, 'tara'],
  [/\b(meetings?|calendar|follow[- ]?ups?|notes?|notetaker|prep)\b/, 'neel'],
  [/\b(outbound|prospect\w*|linkedin|cold|sequence)\b/, 'sachin'],
  [/\b(lead scor\w*|icp|lookalikes?|prioriti\w*|net[- ]?new)\b/, 'naina'],
  [/\b(competit\w*|rivals?|demo plan|rfp|themes?)\b/, 'meera'],
  [/\b(posts?|content|reddit|social|brand)\b/, 'rohan'],
  [/\b(fundrais\w*|investors?|win\/?loss|board)\b/, 'vad'],
  [/\b(quotes?|pricing|discount)\b/, 'kabir'],
  [/\b(invoices?|collections?|overdue)\b/, 'zoya'],
]

/* The owner of a job: its saved teammateId, else its role, else its kind (outbound Outbound Prospector, inbound Inbound Responder),
   else keyword rules on its name and prompt, else Deal Manager. */
export function teammateIdFor(a) {
  if (!a) return 'gagan'
  if (TEAMMATE[a.teammateId]) return a.teammateId
  if (ROLE_OWNER[a.templateId]) return ROLE_OWNER[a.templateId]
  if (a.kind === 'outbound') return 'sachin'
  if (a.kind === 'inbound') return 'tara'
  const text = `${a.name || ''} ${a.prompt || ''}`.toLowerCase()
  return WORDS.find(([re]) => re.test(text))?.[1] || 'gagan'
}
export const teammateFor = a => TEAMMATE[teammateIdFor(a)]

/* Ask Raya routing (Proposed, 18 Oct 2026). Chief of Staff routes an ask from Home to the teammate whose job it matches, using the same chat
   rules that pick the job (jobs.js matchJob). Only asks that run 1 teammate's job are routed; anything else stays Raya's (null). */
const JOB_OWNER = { outbound: 'sachin', lookalike: 'naina', signals: 'gagan', pipeline_risk: 'gagan', brief_email: 'neel', upsell_brief: 'isha' }
// The teammate behind 1 chat reply, read from what actually ran: a job run (jobId), the outbound run or plan, or a company pick.
export function routedMate(m) {
  if (!m || m.role !== 'assistant') return null
  if (m.kind === 'outbound' || m.card?.kind === 'outbound') return TEAMMATE.sachin
  if ((m.kind === 'run' || m.kind === 'pick') && JOB_OWNER[m.jobId]) return TEAMMATE[JOB_OWNER[m.jobId]]
  return null
}
// The job's teammate under the name you gave them (nameOf). Use it for every line or toast that names a teammate.
export const mateOf = (state, a) => withAlias(state, teammateFor(a))
// Old saved blobs: every job gets its owner once, on load and on create (store.jsx).
export const withTeammateIds = agents => (agents || []).map(a => a && !TEAMMATE[a.teammateId] ? { ...a, teammateId: teammateIdFor(a) } : a)

// A job's name as people read it. Older names ended in 'agent' ('Outbound agent', 'Meeting Prep Agent'): the word goes.
export const jobName = a => (typeof a === 'string' ? a : a?.name || '').replace(/\s+agent$/i, '') || 'Job'
export const teamPath = id => '/team/' + id
// A job's page is its teammate's chat, focused on that job. Its settings stay at #/agents/a/<id>/settings.
export const jobPath = a => teamPath(teammateIdFor(a)) + '?job=' + a.id

/* ---------- State: shown as a face and a dot, never a text chip ---------- */
// 'waiting' needs you (yellow), 'working' right now (blue, pulsing), 'active' (green), 'done' just finished (green), 'paused' (grey).
export const STATE_WORDS = { waiting: 'needs you', working: 'working now', active: 'active', done: 'done', paused: 'paused', resting: 'active' }
const RANK = { waiting: 4, working: 3, done: 2, active: 2, paused: 1 }
const DONE_MS = 15 * 60e3

/* 1 job's state, with the words a tooltip or screen reader reads. pending: the store's agentPending (a run in flight).
   Drafts waiting for its approval count as needing you even while paused: they still wait in Review. */
export function jobStatus(state, a, pending = {}) {
  const drafts = (state.drafts || []).filter(d => d.status === 'pending' && !d.runId && d.origin === 'agent' && d.agentId === a.id).length
  const runs = runBatches(state).filter(r => isEnroll(r) ? a.kind !== 'custom' && !!a.sequenceId && a.sequenceId === r.sequenceId : !!a.fromRun).length
  if (drafts || runs) return { state: 'waiting', words: drafts + runs === 1 && runs ? 'needs your approval on a batch' : `needs your approval on ${drafts + runs} ${drafts + runs === 1 ? 'draft' : 'drafts'}`, short: 'Needs your approval' }
  if (a.status !== 'running') return { state: 'paused', words: 'paused', short: 'Paused' }
  const need = missingNeeds(state, a.needs)[0]
  if (need) return { state: 'waiting', words: `needs ${NEEDS[need].label}`, short: 'Needs ' + NEEDS[need].label, need }
  if (pending[a.id]) return { state: 'working', words: 'working now', short: 'Working now' }
  // Out of credits (Proposed, Demo credits): a job that runs on demand cannot start. Yellow: it needs you to add credits.
  if ((a.kind === 'custom' || a.fromRun) && (state.billing?.credits ?? state.user?.raya?.credits ?? START_CREDITS) < RUN_COST) return { state: 'waiting', words: 'out of credits', short: 'Out of credits', credits: true }
  const last = agentRunLog(state, a.id)[0]
  if (last && Date.now() - Date.parse(last.at) < DONE_MS) return { state: 'done', words: 'just finished a run', short: 'Done' }
  return { state: 'active', words: 'active', short: 'Active' }
}
// The worst of a set of states: needs you over working over active over paused.
export const worst = states => states.reduce((w, s) => (RANK[s] || 0) > (RANK[w] || 0) ? s : w, states[0] || 'active')

/* Hired teammates: 1 entry per teammate who owns at least 1 job. { t, jobs, status: { state, words } }.
   Needs you first, then working, active, paused. Ties: the newest job first. */
export const restrictJobVisibility = flags.shell && (flags.pages.agents || flags.pages.chat || flags.pages['job-settings'] || flags.pages.activity)
export const jobsVisibleToUser = state => restrictJobVisibility ? visibleJobs(state) : state.agents || []
export function canReadJobWork(state, entry) {
  if (!restrictJobVisibility || !entry?.agentId) return true
  const job = state.agents?.find(candidate => candidate.id === entry.agentId)
  return !job || canAccessJob(job, state.user?.Id)
}


export function teamOf(state, pending = {}) {
  const by = new Map()
  for (const a of jobsVisibleToUser(state)) {
    const id = teammateIdFor(a)
    if (!by.has(id)) by.set(id, [])
    by.get(id).push(a)
  }
  const out = [...by].map(([id, jobs]) => {
    const st = jobs.map(a => jobStatus(state, a, pending)), s = worst(st.map(x => x.state))
    const waiting = st.filter(x => x.state === 'waiting').length
    const words = s === 'waiting' ? (jobs.length > 1 && waiting > 1 ? `needs you on ${waiting} jobs` : st.find(x => x.state === 'waiting').words) : s === 'paused' && jobs.length > 1 ? 'all jobs paused' : STATE_WORDS[s]
    const newest = jobs.reduce((m, a) => (a.createdAt || '') > m ? a.createdAt || '' : m, '')
    return { t: withAlias(state, TEAMMATE[id]), jobs, statuses: st, status: { state: s, words }, newest }
  })
  return out.sort((x, y) => (RANK[y.status.state] || 0) - (RANK[x.status.state] || 0) || y.newest.localeCompare(x.newest))
}
export const jobsOf = (state, id) => jobsVisibleToUser(state).filter(a => teammateIdFor(a) === id)
export const isHired = (state, id) => jobsOf(state, id).length > 0

// '<Name>, needs you': the label every face and dot reads to a screen reader and in its tooltip.
export const faceLabel = (t, words) => words ? `${t.name}, ${words}` : `${t.name}, ${t.role}`
// Roles a teammate can take on, for Explore's 'Renewals Manager does this' and the empty teammate page.
export const rolesOf = id => TEMPLATES.filter(x => ROLE_OWNER[x.id] === id)
