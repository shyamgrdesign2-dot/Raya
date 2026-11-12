/* Skills library data (Proposed, 22 Oct 2026). Matches Lightfield's Skills Bank: pre-built skills (Deal review, Call prep, Close plan,
   Account health score, Proposal, Case study) where a skill is a folder: SKILL.md plus framework files. Raya does it better on trust and
   cost: every skill states what it reads, what it costs per run before it runs, who can run it, and any field change it finds goes to
   Approvals as a suggestion with the quote, never written to the record.

   All skills, credits, run history, quotes and results below are Demo data. No real customers or metrics.
   Custom skills and runs live in a small module store (survives navigation, kept in this browser's localStorage when it is allowed).
   Skill = { id, name, group, line, description, reads[], output, credits, builtIn, who, on[], suggests, files[{ name, size }], knowledge[], md }
   description (22 Oct 2026, model-invoked skills, like Claude Code's SKILL.md): what the skill does and when to use it. Chat and teammates
   match a request against it (matchSkill) and run the skill on their own; the answer says which skill ran. Older skills saved a short
   when instead; descOf reads either. */
import { useSyncExternalStore } from 'react'
import { SEED_IDS, CONTACTS, ACCOUNTS } from '../data'

const A = SEED_IDS.account

export const GROUPS = [
  { id: 'deals', label: 'Deals' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'accounts', label: 'Companies and renewals' },
  { id: 'writing', label: 'Writing' },
  // Prospecting and events (22 Oct 2026): from a design partner call (an observability vendor whose only working channel is events).
  { id: 'prospecting', label: 'Prospecting and events' },
]
export const OUTPUTS = { doc: 'Doc', table: 'Table', email: 'Email draft', fields: 'Field suggestions' }
export const READS = { deals: 'Deals', emails: 'Emails', meetings: 'Meetings', companies: 'Companies', people: 'People', knowledge: 'Knowledge' }
export const ON = { deal: 'Deals', company: 'Companies', person: 'People' }

const md = (name, description, steps, out) => `---
name: ${name}
description: ${description}
---

# ${name}

## Steps
${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Output
${out}

## Rules
- Cite the email or meeting behind every claim. No source, no claim.
- Never write to a record. Field changes go to Approvals.
- If there is not enough to go on, say what is missing.`

// The description joins what it does (line) and when to use it, so 1 sentence carries both, as in Claude Code skills.
const describe = (line, when) => when ? `${line} Use it ${when.replace(/^\w/, c => c.toLowerCase()).replace(/\.$/, '')}.` : line
const S = (id, name, group, line, o) => { const description = o.description || describe(line, o.when); const { when, ...rest } = o
  return { id, name, group, line, description, builtIn: true, who: 'Everyone', suggests: false, files: [], knowledge: [], ...rest, md: o.md || md(name, description, o.steps || [], o.out || line) } }

// Demo data: credit estimates are illustrative, set from how much each skill reads.
const BUILT_IN = [
  S('deal-review', 'Deal review', 'deals', 'Where the deal really stands, with a source for every line.', {
    when: 'Before a pipeline review or a forecast call.', reads: ['deals', 'emails', 'meetings'], output: 'doc', credits: 4, on: ['deal'], suggests: true,
    files: [{ name: 'MEDDPICC.md', size: '3 KB' }, { name: 'stage-exit-criteria.md', size: '2 KB' }], knowledge: ['Raya product overview'],
    steps: ['Read the deal, its last 30 days of email and every meeting note.', 'Score it against MEDDPICC.md. Mark each letter known, partial or missing.', 'Name the top risk and the next step the buyer agreed to.', 'Suggest stage or close date changes only when the buyer said so.'],
    out: 'A doc: Summary, Risks, MEDDPICC, Next step. Each line cites its source.' }),
  S('close-plan', 'Close plan', 'deals', 'Dated steps from today to signature, owner on each.', {
    when: 'When a deal reaches Proposal or later.', reads: ['deals', 'emails', 'meetings'], output: 'doc', credits: 5, on: ['deal'],
    files: [{ name: 'close-plan-template.md', size: '2 KB' }], knowledge: ['Data processing terms'],
    steps: ['List every step the buyer named: security, legal, procurement, signature.', 'Date each step from the buyer’s own words.', 'Flag any step with no owner.'] }),
  S('meddpicc-check', 'MEDDPICC check', 'deals', 'Fills the gaps in your qualification fields from what buyers said.', {
    when: 'After a discovery or evaluation call.', reads: ['deals', 'meetings'], output: 'fields', credits: 3, on: ['deal'], suggests: true,
    files: [{ name: 'MEDDPICC.md', size: '3 KB' }] }),
  S('next-step', 'Next step', 'deals', 'The next agreed action and its owner, from the latest thread.', {
    when: 'After any buyer email or meeting.', reads: ['emails', 'meetings'], output: 'fields', credits: 1, on: ['deal', 'company'], suggests: true }),
  S('call-prep', 'Call prep', 'meetings', 'A 1 page brief for your next call: who, history, open questions.', {
    when: '30 minutes before a call.', reads: ['deals', 'emails', 'meetings', 'people'], output: 'doc', credits: 3, on: ['deal', 'company'],
    knowledge: ['Raya product overview'],
    steps: ['Find the next meeting on the record.', 'Summarise each attendee: role, stance, last thing they said.', 'List open questions from earlier threads.'] }),
  S('meeting-recap', 'Meeting recap', 'meetings', 'Recap email with decisions and owners, ready for you to edit.', {
    when: 'Right after a meeting ends.', reads: ['meetings'], output: 'email', credits: 2, on: ['deal', 'company'] }),
  S('follow-up', 'Follow-up email', 'meetings', 'A short follow-up that answers what the buyer asked.', {
    when: 'When a buyer question is waiting.', reads: ['emails', 'meetings', 'knowledge'], output: 'email', credits: 2, on: ['deal', 'company'],
    knowledge: ['Acme security pack.pdf', 'Raya product overview'] }),
  S('account-health', 'Company health score', 'accounts', 'A score out of 100 with 3 reasons and a renewal note.', {
    when: 'Monthly, and 120 days before a renewal.', reads: ['companies', 'deals', 'emails', 'meetings'], output: 'fields', credits: 4, on: ['company'], suggests: true,
    files: [{ name: 'health-rubric.md', size: '2 KB' }],
    steps: ['Read 90 days of email and meetings with the company.', 'Score usage, sentiment and stakeholder coverage with health-rubric.md.', 'Give 3 reasons, each with a source.', 'Write a renewal note. Suggest a Health value for Approvals.'],
    out: 'A score, 3 reasons with sources, a renewal note and 1 field suggestion.' }),
  S('renewal-risk', 'Renewal risk', 'accounts', 'Every renewal in the next 120 days, ranked by risk.', {
    when: 'At the start of each month.', reads: ['companies', 'deals', 'emails'], output: 'table', credits: 6, on: ['company'], who: 'Admins' }),
  S('stakeholder-map', 'Stakeholder map', 'accounts', 'Who matters on the company and how each person leans.', {
    when: 'Before a multi-threading push.', reads: ['people', 'emails', 'meetings'], output: 'table', credits: 3, on: ['company', 'deal'], suggests: true }),
  S('expansion', 'Expansion finder', 'accounts', 'Teams and seats a customer mentioned but has not bought.', {
    when: 'Before a QBR.', reads: ['companies', 'emails', 'meetings'], output: 'table', credits: 4, on: ['company'] }),
  /* From a design partner call (21 Oct 2026): "proactive, not reactive", "merge my internal data with external data", "close the last
     mile", "after 2 follow-ups, call", "WhatsApp in Dubai", "invite them to the event", "bring down the sales cycle". Demo data only:
     external signals (LinkedIn moves, hiring, news) are not a live feed yet. */
  S('right-time', 'Right time to reach out', 'prospecting', 'Finds a fresh reason to restart a quiet conversation: a new leader, hiring, funding or news, next to your past threads.', {
    when: 'When a deal or prospect has been quiet for 30 days or more.', reads: ['companies', 'people', 'deals', 'emails', 'meetings'], output: 'doc', credits: 4, on: ['deal', 'company'],
    steps: ['Read the last thread and meeting with the company.', 'Check for a new leader, a role you sell to being hired, funding or news.', 'Pick the 1 person to contact now and say why now.', 'Draft a short note that names the reason, for your approval.'],
    out: 'Who to contact, why now, and a draft note. Each reason cites its source and date.' }),
  S('warm-intro', 'Warm intro finder', 'prospecting', 'Finds who on your team, or in your network, knows someone at the company, and drafts the intro ask.', {
    when: 'Before you reach out to a new company cold.', reads: ['people', 'emails', 'meetings'], output: 'table', credits: 3, on: ['company', 'deal'],
    steps: ['List the people you want to reach at the company.', 'Find teammates who emailed or met them, and connections you allow Raya to read.', 'Rank each path by how recent and how strong it is.', 'Draft the ask to the teammate with the best path.'],
    out: 'A table: person, who knows them, how, and the drafted ask.' }),
  S('new-leader', 'New leader welcome', 'prospecting', 'When someone new joins a company you work, finds them and drafts a first email that fits their role.', {
    when: 'When a new leader joins a company you are selling to.', reads: ['companies', 'people', 'emails'], output: 'email', credits: 2, on: ['company', 'deal'],
    steps: ['Find the new person and their role.', 'Read what your team already discussed with the company.', 'Draft a first email that connects their role to that history.', 'Suggest who on your team should send it.'],
    out: 'An email draft to the new leader, waiting for your approval.' }),
  S('event-invites', 'Event invite list', 'prospecting', 'Picks past prospects near an upcoming event and drafts a personal invite for each.', {
    when: 'About 2 weeks before an event you are attending or hosting.', reads: ['people', 'deals', 'emails', 'meetings'], output: 'table', credits: 4, on: ['company'],
    steps: ['Read the event: city, date and who it is for.', 'Find prospects and customers near the venue.', 'Prefer people who spoke with you in the last 6 months.', 'Draft a short invite for each, naming your last conversation.'],
    out: 'A table: person, why invite them, and a drafted invite.' }),
  S('next-channel', 'Next best channel', 'prospecting', 'After 2 follow-ups with no reply, says whether to call, WhatsApp or email next, with a short call script.', {
    when: 'After the second follow-up gets no reply.', reads: ['people', 'emails', 'meetings'], output: 'doc', credits: 2, on: ['deal', 'company'],
    steps: ['Count the follow-ups sent and replies received.', 'Check how people in that region reply: calls, WhatsApp or email.', 'Pick the next channel and say why.', 'Write a 3-line call script, or a short WhatsApp message.'],
    out: 'The next channel, why, and a script or message to use.' }),
  S('outreach-results', 'Outreach results', 'prospecting', 'What you sent to the company, what got replies and meetings, and what to change next.', {
    when: 'Before a pipeline review, or every Friday.', reads: ['emails', 'meetings', 'deals'], output: 'table', credits: 2, on: ['company'],
    steps: ['Count emails sent, replies and meetings booked.', 'Find the messages that got replies.', 'Name what to change in the next message.'],
    out: 'A table of what was sent and what happened, with 1 change to make.' }),
  S('cycle-check', 'Sales cycle check', 'deals', 'How long this deal has taken against your usual, and the stage where it is stuck.', {
    when: 'When a deal sits in 1 stage longer than usual.', reads: ['deals', 'emails', 'meetings'], output: 'doc', credits: 3, on: ['deal'],
    steps: ['Measure days from first touch to today, and days in this stage.', 'Compare with deals like it that closed.', 'Name the step that is holding it, with the quote behind it.', 'Suggest 1 action that moves it this week.'],
    out: 'Days so far against your usual, the stuck stage, and 1 next action.' }),
  S('fit-signals', 'ICP fit with outside signals', 'prospecting', 'Scores a company against your ICP using its size, stack, hiring and news, with the reason for each point.', {
    when: 'Before you add a company to outreach.', reads: ['companies', 'people'], output: 'doc', credits: 3, on: ['company'],
    steps: ['Read your ICP from your settings.', 'Check the company size, tech stack, hiring and recent news.', 'Score each part and say why.', 'Say whether to work it now, later or not at all.'],
    out: 'A score out of 100 with a reason per point, and a call: now, later or skip.' }),
  S('proposal', 'Proposal', 'writing', 'A first draft proposal from the deal and your pricing guide.', {
    when: 'When a buyer asks for pricing.', reads: ['deals', 'emails', 'knowledge'], output: 'doc', credits: 6, on: ['deal'],
    files: [{ name: 'proposal-outline.md', size: '2 KB' }, { name: 'pricing-guide.pdf', size: '220 KB' }], knowledge: ['Pricing guide'] }),
  S('case-study', 'Case study', 'writing', 'A case study draft from a won deal, quotes marked for approval.', {
    when: 'After a deal closes won.', reads: ['deals', 'emails', 'meetings'], output: 'doc', credits: 5, on: ['deal', 'company'], who: 'Admins',
    files: [{ name: 'case-study-format.md', size: '1 KB' }] }),
  S('pricing-reply', 'Pricing reply', 'writing', 'Answers a pricing question within your discount rules.', {
    when: 'When a buyer asks about price or discount.', reads: ['emails', 'knowledge'], output: 'email', credits: 2, on: ['deal'],
    files: [{ name: 'discount-rules.md', size: '1 KB' }], knowledge: ['Pricing guide'] }),
]

const SEED_CUSTOM = [
  { id: 'security-prep', name: 'Security review prep', group: 'deals', line: 'Pre-fills a buyer’s security questions from our security pack.', builtIn: false,
    who: 'Everyone', description: 'Pre-fills a buyer’s security questions from our security pack. Use it when a buyer sends a security questionnaire.', reads: ['emails', 'knowledge'], output: 'doc', credits: 3, on: ['deal'], suggests: false,
    files: [{ name: 'infosec-answers.md', size: '4 KB' }], knowledge: ['Acme security pack.pdf', 'Data processing terms'], author: 'Alex Morgan',
    md: md('Security review prep', 'Pre-fills a buyer’s security questions from our security pack. Use it when a buyer sends a security questionnaire.', ['Find the questionnaire in the deal’s emails.', 'Answer each question from the security pack only.', 'Leave a question empty when no page answers it.'], 'A doc of answers, each with the page it came from.') },
]

/* ---------- Run history (Demo data) ---------- */
const hAgo = h => new Date(Date.now() - h * 3600e3).toISOString()
const O = SEED_IDS.opp
const SEED_RUNS = [
  { id: 'r1', skill: 'deal-review', by: 'Alex Morgan', object: 'deal', recordId: O.o1, at: hAgo(3), credits: 4 },
  { id: 'r2', skill: 'deal-review', by: 'Taylor Reed', object: 'deal', recordId: O.o5, at: hAgo(27), credits: 4 },
  { id: 'r3', skill: 'account-health', by: 'Taylor Reed', object: 'company', recordId: A.brightline, at: hAgo(20), credits: 4 },
  { id: 'r4', skill: 'call-prep', by: 'Jordan Blake', object: 'deal', recordId: O.o3, at: hAgo(6), credits: 3 },
  { id: 'r5', skill: 'security-prep', by: 'Alex Morgan', object: 'deal', recordId: O.o1, at: hAgo(52), credits: 3 },
  { id: 'r6', skill: 'renewal-risk', by: 'Ben', object: 'company', recordId: A.brightline, at: hAgo(70), credits: 6 },
]

/* ---------- Module store ---------- */
const KEY = 'raya.skills.v1'
let snap = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.custom)) return v } catch { /* storage blocked */ } return { custom: SEED_CUSTOM, runs: SEED_RUNS } })()
const subs = new Set()
const set = next => { snap = next; try { localStorage.setItem(KEY, JSON.stringify(snap)) } catch { /* storage blocked */ } subs.forEach(f => f()) }
const subscribe = f => { subs.add(f); return () => subs.delete(f) }
export const useSkills = () => useSyncExternalStore(subscribe, () => snap)
// The current skills store outside React (store.jsx matches chat lines against it).
export const skillsNow = () => snap
export const descOf = sk => sk?.description || [sk?.line, sk?.when].filter(Boolean).join(' ')

/* ---------- Matching (model-invoked skills, 22 Oct 2026) ----------
   Demo matcher, standing in for the model reading every description. A request picks the skill whose name and description share the
   most meaningful words with it: a word in the name counts 2, in the description 1, the whole name in the request 6, and '/<id>' 10.
   Below MIN_SCORE, or with fewer than 2 shared words, nothing runs, so small talk never starts a skill. Returns { sk, score, terms, strong } or null. strong: the name or
   /id was said, so the skill wins over a job that also matches. */
const STOP = new Set('the a an and or for to of in on at by with from this that these those is are was be it its my our your me us we i you can could would should please what which who when how do does did any all each every about into than then just get give show make run use using need want like'.split(' '))
const stem = w => w.replace(/(ings|ing|ies|ied|ed|es|s)$/, m => (m === 'ies' || m === 'ied') ? 'y' : '')
const words = s => [...new Set(String(s).toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w)).map(stem))]
// Timing and meeting words say when, not what: they count only when they are in the skill's name.
const GENERIC = new Set(['after', 'before', 'next', 'week', 'day', 'month', 'today', 'tomorrow', 'time', 'meet', 'email', 'right', 'end', 'start', 'buyer', 'customer', 'company', 'deal'])
const MIN_SCORE = 3
export function matchSkill(skills, text) {
  const q = words(text), low = String(text).toLowerCase()
  let best = null
  for (const sk of skills) {
    const nameW = words(sk.name), descW = new Set(words(descOf(sk)))
    let score = 0; const terms = []
    for (const w of q) { if (nameW.includes(w)) { score += 2; terms.push(w) } else if (descW.has(w) && !GENERIC.has(w)) { score += 1; terms.push(w) } }
    const said = low.includes(sk.name.toLowerCase()), slash = low.includes('/' + sk.id)
    if (said) score += 6
    if (slash) score += 10
    if (!best || score > best.score) best = { sk, score, terms, strong: said || slash }
  }
  return best && best.score >= MIN_SCORE && (best.strong || best.terms.length >= 2) ? best : null
}
export const allSkills = s => [...BUILT_IN, ...s.custom]
export const skillOf = (s, id) => allSkills(s).find(x => x.id === id) || null
export const runsOf = (s, id) => s.runs.filter(r => r.skill === id).sort((a, b) => b.at.localeCompare(a.at))
export const addSkill = sk => set({ ...snap, custom: [...snap.custom, sk] })
export const saveSkill = (id, patch) => set({ ...snap, custom: snap.custom.map(x => x.id === id ? { ...x, ...patch } : x) })
export const removeSkill = id => set({ ...snap, custom: snap.custom.filter(x => x.id !== id) })
export const addRun = r => set({ ...snap, runs: [r, ...snap.runs] })
export const slugOf = (name, taken) => { const b = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'skill'; let s = b, i = 2; while (taken.some(x => x.id === s)) s = b + '-' + i++; return s }

/* ---------- Evidence per company (Demo data, same world as crm.js seed quotes) ---------- */
const who = id => CONTACTS.find(c => c.Id === id)?.Name
const C = SEED_IDS.person
const EVIDENCE = {
  [A.acme]: [
    { kind: 'email', from: who(C.p1) || 'Ron Blankfield', ago: 16, quote: 'Procurement needs 2 more weeks after the security review.' },
    { kind: 'meeting', from: who(C.p2) || 'Priya Natarajan', title: 'Acme security review prep', ago: 40, quote: 'I will take this to Dan myself and push for this quarter.' },
    { kind: 'email', from: who(C.p2) || 'Priya Natarajan', ago: 70, quote: 'Can you send the security pack before Thursday?' },
  ],
  [A.northstar]: [
    { kind: 'email', from: 'Maya Reeves', ago: 14, quote: 'Please send pricing for the full rollout.' },
    { kind: 'meeting', from: 'Maya Reeves', title: 'Northstar pilot check-in', ago: 50, quote: 'We just crossed 700 people across Boston and Basel.' },
  ],
  [A.brightline]: [
    { kind: 'meeting', from: 'Ines Duarte', title: 'Brightline renewal sync', ago: 26, quote: 'If we add the 2 APAC teams, we are looking at about 720 seats.' },
    { kind: 'email', from: 'Ines Duarte', ago: 30, quote: 'Ines Duarte, VP Revenue Operations, Brightline Health' },
    { kind: 'email', from: 'Ines Duarte', ago: 96, quote: 'Finance wants the renewal signed before the March budget lock.' },
  ],
  [A.limon]: [
    { kind: 'email', from: 'Lena Morris', ago: 8, quote: 'The board meets on the 4th. I will know about budget after that.' },
  ],
}
export const evidenceOf = accountId => (EVIDENCE[accountId] || []).map(e => ({ ...e, at: hAgo(e.ago) }))
export const accountName = id => ACCOUNTS.find(a => a.Id === id)?.Name || ''

/* ---------- Plain view of a SKILL.md (22 Oct 2026, skill page for non-technical teams) ----------
   Reads the parts of the file a seller cares about: the numbered steps, the output and the rules. Anything else stays in the file. */
// A section's lines, up to the next heading. An empty section is '' (never the next heading's text).
const section = (md, h) => { const m = new RegExp(`##[ \\t]+${h}[ \\t]*\\n([\\s\\S]*?)(?=\\n##[ \\t]|$)`, 'i').exec(md || ''); return m ? m[1].split('\n').filter(l => !/^\s*#/.test(l)).join('\n').trim() : '' }
export function readMd(md) {
  return {
    steps: section(md, 'Steps').split('\n').map(l => l.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean),
    output: section(md, 'Output'),
    rules: section(md, 'Rules').split('\n').map(l => l.replace(/^\s*[-*]\s*/, '').trim()).filter(Boolean),
  }
}
// Front matter of an uploaded SKILL.md: { name, description }.
export function frontOf(md) {
  const fm = /^---\s*\n([\s\S]*?)\n---/.exec(md || '')?.[1] || ''
  const get = k => new RegExp(`^${k}:\\s*(.+)$`, 'mi').exec(fm)?.[1]?.trim() || ''
  return { name: get('name'), description: get('description') || get('when') }
}
// Adds a numbered step, a rule, or more 'when to use it' words to a skill, in plain words (the skill page's Change it box).
export function applyChange(sk, ask) {
  const t = ask.trim().replace(/\.$/, ''), low = t.toLowerCase()
  const clean = s => s.replace(/^(please\s+)?(add\s+(a\s+)?(step|rule)\s*(to|that|:)?\s*|also\s+)/i, '').replace(/^\w/, c => c.toUpperCase()) + '.'
  if (/^(also\s+)?(use|run|pick)\s+it\b|^use this\b/.test(low)) {
    const add = t.replace(/^(also\s+)?/i, '').replace(/^\w/, c => c.toUpperCase()) + '.'
    return { patch: { description: `${descOf(sk)} ${add}`.trim() }, said: `Raya now also uses it: “${add}”` }
  }
  if (/^(add\s+a\s+rule|never|always|don'?t|do not)\b/.test(low)) {
    const rule = clean(t), md = /##\s+Rules\s*\n/i.test(sk.md) ? sk.md.replace(/(##\s+Rules\s*\n[\s\S]*?)(?=\n##\s|$)/i, m => m.trimEnd() + `\n- ${rule}`) : `${sk.md.trimEnd()}\n\n## Rules\n- ${rule}`
    return { patch: { md }, said: `Added a rule: “${rule}”` }
  }
  const step = clean(t), n = readMd(sk.md).steps.length + 1
  const md = /##\s+Steps\s*\n/i.test(sk.md) ? sk.md.replace(/(##\s+Steps\s*\n[\s\S]*?)(?=\n##\s|$)/i, m => m.trimEnd() + `\n${n}. ${step}`) : `${sk.md.trimEnd()}\n\n## Steps\n1. ${step}`
  return { patch: { md }, said: `Added step ${n}: “${step}”` }
}
