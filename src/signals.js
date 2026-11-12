/* Signal-grounded drafts (Proposed, 18 Oct 2026, after Unify's drafts: personalised sentences marked apart from the template,
   "5 signals used" opening the list with each source and date, "Written in your voice". Reference capture from the build brief,
   no video id). Rules:
   - Every signal is a record that exists: a run lead's posted role, the account's seed signals, a job change on the contact or a
     champion record, funding on the account record, the open deal's stage, the latest deal activity, a past meeting with the
     person on a connected calendar, mail from them in a connected inbox, and answers to the user's own account columns
     (state.answers). Nothing is guessed. With none, the draft is the plain template and says 'No signals found'.
   - The strongest 1 to 3 that make a true sentence open the email (voice.js voiceShape sets how many). The rest are context:
     listed on the card, offered as Tab suggestions while editing, never written in.
   - The draft stores which sentences are personalised and which signal each came from (draft.grounding), so the card can mark
     them after a reload. An edited sentence that no longer matches is simply not marked.
   grounding: { lines: [{ text, signalId }], signals: [{ id, kind, label, text, source, when, use: 'line' | 'context', line? }], voice }. */
import { ACCOUNT_CONTACT_RELATIONS, EMAIL_MESSAGES, MEETINGS, OPPORTUNITIES, PITCH } from './data'
import { accountById, attendeesOf, companyOf, openStageOf, personById, signalWhen, signalsFor } from './model'
import { appFor, holdsNeed } from './connect'
import { dayMonth, fmtAgo, fmtShortDay } from './time'
import { voiceShape, voiceStamp } from './voice'

const DAY = 864e5
const lowerFirst = t => /^[A-Z][a-z]/.test(t || '') ? t[0].toLowerCase() + t.slice(1) : t || ''
const noStop = t => (t || '').trim().replace(/[.!?]+$/, '')
const possessive = co => co + (/s$/.test(co) ? '’' : '’s')
const NO_DATE = 'No date on record'

/* 1 account signal as 1 sentence (outbound.js signalLine delegates here): 'I saw Acme Corp hired Ron Blankfield as CRO.'
   A signal type with no sentence shape gives ''. */
function accountSignalLine(sig, co) {
  const t = lowerFirst(noStop(sig?.text))
  if (!t || !co) return ''
  if (sig.type === 'Leadership change' || sig.type === 'Funding') return `I saw ${co} ${t}.`
  if (sig.type === 'Headcount' || sig.type === 'Earnings') return `I saw ${possessive(co)} ${t}.`
  if (sig.type === 'Hiring') return `I saw ${co} has ${t}.`
  return ''
}
// A run lead's posted role: 'Hiring a RevOps Manager' reads 'is hiring a RevOps Manager', '6 open RevOps roles' reads 'has 6 open RevOps roles'.
const leadSignalLine = l => `I saw ${l.company} ${/^Hiring\b/i.test(l.signal) ? 'is' : 'has'} ${lowerFirst(l.signal)}.`

// Strength: which signal opens the email first. Specific news about the person beats news about the company beats context.
const RANK = { lead: 90, jobChange: 88, Funding: 85, 'Leadership change': 80, Hiring: 75, Headcount: 70, Earnings: 65, meeting: 60, fundingRecord: 55 }

/* Every signal for 1 person and account, strongest first. p: a person record or null. lead: model.js runLead or null. */
export function collectSignals(state, { whoId, accountId, lead } = {}) {
  const p = whoId ? personById(whoId) : null, a = accountById(accountId || lead?.accountId || null)
  const co = lead?.company || a?.Name || companyOf(p) || ''
  const out = [], add = x => out.push({ rank: 0, use: 'context', ...x })
  const crm = holdsNeed(state, 'crm') ? appFor(state, 'crm') : null

  if (lead?.signal) {
    const at = lead.daysBeforeRun != null ? new Date(Date.now() - lead.daysBeforeRun * DAY).toISOString() : null
    add({ id: lead.signalId || 'lead:' + lead.whoId, kind: 'lead', label: 'Open role', text: lead.signal, source: 'Job posting · sample data', when: at ? `Posted ${fmtAgo(at)}` : NO_DATE, line: leadSignalLine(lead), rank: RANK.lead })
  }
  for (const sig of a ? signalsFor(a.Id) : []) {
    const about = sig.whoId && sig.whoId === whoId
    // News about this person is theirs, so it reads in the second person ('the new CRO role'), never as 'I saw Acme hired you'.
    const role = about && /\bas (.+?)\.?$/i.exec(sig.text || '')?.[1]
    const line = about ? (role ? `Congratulations on the new ${role} role at ${co}.` : '') : accountSignalLine(sig, co)
    add({ id: sig.id, kind: about ? 'jobChange' : sig.type, label: about ? 'Job change' : sig.type, text: noStop(sig.text) + '.', source: sig.sourceUrl || 'Company signals · sample data', when: signalWhen(sig) || NO_DATE, line, rank: about ? RANK.jobChange : RANK[sig.type] || 50 })
  }
  // A job change on the contact or champion record, when no signal already said it.
  const champ = whoId && ACCOUNT_CONTACT_RELATIONS.find(r => r.ContactId === whoId && r.IsActive && r.raya?.changedRole)
  const promoted = p && /recently promoted|new role/i.test(p.raya?.fitReason || '')
  if ((champ || promoted) && !out.some(x => x.kind === 'jobChange') && p?.Title) {
    add({ id: 'job:' + whoId, kind: 'jobChange', label: 'Job change', text: `Now ${p.Title} at ${co}.`, source: champ ? 'Champion record · sample data' : 'Contact record · sample data', when: NO_DATE, line: `Congratulations on the move to ${p.Title}.`, rank: RANK.jobChange })
  }
  // Funding on the account record, when no funding signal said it.
  const fund = a?.raya?.lastFunding
  if (fund && !out.some(x => x.kind === 'Funding')) {
    const [round, amount] = fund.split(',').map(x => x.trim())
    add({ id: 'fund:' + a.Id, kind: 'fundingRecord', label: 'Funding', text: fund + '.', source: 'Company record · sample data', when: NO_DATE, line: round ? `Congratulations on the ${round}${amount ? ` (${amount})` : ''}.` : '', rank: RANK.fundingRecord })
  }
  // The open deal and its latest activity: context only. A cold opener never quotes the user's own pipeline back.
  const deals = crm ? state.opps || [] : OPPORTUNITIES
  const deal = a && deals.find(o => o?.AccountId === a.Id && !o.IsClosed)
  if (deal) {
    add({ id: 'deal:' + deal.Id, kind: 'deal', label: 'Deal stage', text: `${deal.Name} is at ${openStageOf(deal)}.`, source: crm ? `${crm} deal` : 'Sample deals', when: deal.LastStageChangeDate ? `Stage since ${dayMonth(deal.LastStageChangeDate)}` : NO_DATE })
    const act = (deal.activity || []).filter(x => x?.CreatedDate && (x.Subject || x.raya?.text)).sort((x, y) => Date.parse(y.CreatedDate) - Date.parse(x.CreatedDate))[0]
    if (act) add({ id: 'act:' + act.Id, kind: 'activity', label: 'Recent activity', text: noStop(act.Subject || act.raya.text) + '.', source: crm ? `${crm} activity` : 'Sample deals', when: dayMonth(act.CreatedDate) })
  }
  // A past meeting with this person on a connected calendar: a true thank-you line.
  if (whoId && holdsNeed(state, 'calendar')) {
    const met = MEETINGS.filter(e => Date.parse(e.StartDateTime) < Date.now() && attendeesOf(e).includes(whoId)).sort((x, y) => Date.parse(y.StartDateTime) - Date.parse(x.StartDateTime))[0]
    if (met) add({ id: 'met:' + met.Id, kind: 'meeting', label: 'Past meeting', text: met.Subject + '.', source: appFor(state, 'calendar'), when: fmtShortDay(met.StartDateTime), line: `Thanks again for the time on ${fmtShortDay(met.StartDateTime)}.`, rank: RANK.meeting })
  }
  // Mail from this person in a connected inbox: context.
  if (p?.Email && holdsNeed(state, 'email')) {
    const m = EMAIL_MESSAGES.filter(x => x.Incoming && String(x.FromAddress).toLowerCase() === p.Email.toLowerCase()).sort((x, y) => Date.parse(y.MessageDate) - Date.parse(x.MessageDate))[0]
    if (m) add({ id: 'mail:' + m.Id, kind: 'email', label: 'Their last email', text: `“${noStop(m.TextBody)}.”`, source: appFor(state, 'email'), when: dayMonth(m.MessageDate) })
  }
  // The user's own research columns (Add column answers): context, quoted as answered.
  const answers = a ? state?.answers?.[a.Id] || {} : {}
  for (const c of Array.isArray(state?.columns) ? state.columns : []) {
    const v = answers[c.id]
    if (v == null || v === '' || v === false) continue
    add({ id: `col:${a.Id}:${c.id}`, kind: 'research', label: 'Company research', text: `${c.name}: ${v === true ? 'Yes' : String(v)}`, source: 'Your column, from sample data', when: NO_DATE })
  }
  return out.sort((x, y) => y.rank - x.rank)
}

/* The email for 1 person: { body, grounding }. The strongest signals with a sentence open it, 1 per kind, up to voice.maxLines.
   first: the first name. pitch: the user's pitch line. name: the sender. The template text follows voice.js voiceShape. */
export function groundedEmail(state, { whoId, accountId, lead, first }) {
  const all = collectSignals(state, { whoId, accountId, lead }), voice = voiceShape(state), kinds = new Set(), lines = []
  for (const s of all) {
    if (!s.line || kinds.has(s.kind) || lines.length >= voice.maxLines) continue
    kinds.add(s.kind); lines.push({ text: s.line, signalId: s.id }); s.use = 'line'
  }
  const pitch = state?.pitch || PITCH, ask = voice.strip('Worth 30 minutes next week?') || 'Worth 30 minutes next week?'
  const open = lines.map(l => l.text).join(' ')
  const body = `${voice.greet} ${first || 'there'},\n\n${open ? open + ' ' : ''}${pitch}\n\n${ask}\n\n${voice.sign ? voice.sign + '\n' : ''}${state?.user?.Name || ''}`
  return { body, grounding: { lines, signals: all.map(({ rank, ...s }) => s), voice: voiceStamp(state) } }
}

// The draft's grounding for the card, or null for a draft Raya wrote before this rule (job drafts, seeded drafts).
export const groundingOf = d => d?.grounding && Array.isArray(d.grounding.signals) ? d.grounding : null
/* The count line: '2 signals used', '2 signals used · 3 more found', 'No signals in the opening · 3 found', 'No signals found'. */
export function signalsLabel(g) {
  const used = g.signals.filter(s => s.use === 'line').length, more = g.signals.length - used
  if (!g.signals.length) return 'No signals found'
  if (!used) return `No signals in the opening · ${more} found`
  return `${used} ${used === 1 ? 'signal' : 'signals'} used${more ? ` · ${more} more found` : ''}`
}
// Personalised sentences still in this body, in order: [{ start, end, signalId }].
export function markedSpans(body, g) {
  const out = []
  for (const l of g?.lines || []) { const i = String(body || '').indexOf(l.text); if (i >= 0) out.push({ start: i, end: i + l.text.length, signalId: l.signalId }) }
  return out.sort((x, y) => x.start - y.start).filter((x, i, a) => !i || x.start >= a[i - 1].end)
}
// Signal sentences not in this body yet, strongest first: what Tab can add while editing.
export const suggestionsFor = (body, g) => (g?.signals || []).filter(s => s.line && !String(body || '').includes(s.line))
