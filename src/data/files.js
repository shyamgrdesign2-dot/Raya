/* Files (Proposed, 18 Oct 2026, after Rox Files, cdA0ywcHCrA @ 0:26 grid, 0:27 list and search, 0:28 viewer and download,
   0:32 card menu, 0:33 Use in chat, 0:43 share levels).
   A file is { id, type, title, whatId?, by (who made it), createdAt, from ('seed' | 'draft' | 'run' | 'brief' | 'autofill' | 'play'),
   preview: type-specific content }. Seed files are sample data written for this prototype. The rest are read from state, so a draft,
   a run's report or an approved questionnaire shows up the moment it exists. No versions are kept, so none are shown
   (Rox claims versions at 0:36 but never shows them). Sharing is per file in state.fileShare[id]: 'private' (default), 'org', 'link'.
   Where each output lives (19 Oct 2026). An output is a view of the work, never a second copy of it:
   - libraryOf: things you keep and share (decks, pages, docs, sheets). Knowledge base > Made by Raya lists only these.
   - Emails live where they are decided: Review, the sequence, and the account. Run reports live on the teammate's run.
   - Any library file can be @mentioned in chat (mentions.js). */
import { ACCOUNT_IDS as A, ACCOUNTS, OPPORTUNITIES, PROMISE } from '../data'
import { daysAgo } from '../time'
import { accountName, personById } from '../model'
import { TEAMMATE, teammateIdFor, jobName } from '../teammates'
import { fmtMoneyShort } from '../locale'

const FILE_TYPES = [
  { id: 'deck', label: 'Slide deck', icon: 'screen', tone: 'red' },
  { id: 'site', label: 'Static site', icon: 'globe', tone: 'blue' },
  { id: 'doc', label: 'Document', icon: 'file', tone: 'ink' },
  { id: 'sheet', label: 'Spreadsheet', icon: 'column', tone: 'green' },
  { id: 'email', label: 'Email', icon: 'mail', tone: 'amber' },
]
export const typeOf = id => FILE_TYPES.find(t => t.id === id) || FILE_TYPES[2]

// The 3 share levels, as at 0:43 (Rox: 'Anyone on the web with the link', 'Everyone at Rox', 'Only you'). Default: only you.
export const SHARE = [
  { id: 'link', label: 'Anyone with the link', icon: 'globe', sub: 'People outside your company can open it' },
  { id: 'org', label: 'Everyone at your company', icon: 'people', sub: 'Every teammate and person in your workspace' },
  { id: 'private', label: 'Only you', icon: 'lock', sub: 'Nobody else can open it' },
]
export const shareOf = (state, id) => state.fileShare?.[id] || 'private'

const fid = n => 'fil_0000000000RAYASEED' + String(n).padStart(8, '0')
const acct = id => ACCOUNTS.find(a => a.Id === id)
const usd = fmtMoneyShort // workspace currency (locale.js)

// Sample files (Demo). No numbers in them that the seed data does not hold.
const SEED = () => {
  const acme = acct(A.acme), north = acct(A.northstar), bright = acct(A.brightline)
  return [
    { id: fid(1), type: 'deck', title: 'Raya for Acme Corp: business case', whatId: A.acme, by: 'Deal Manager', createdAt: daysAgo(1, 10), preview: { slides: [
      { eyebrow: 'Business case', title: 'Raya for Acme Corp', sub: 'Prepared for Acme revenue leadership' },
      { eyebrow: '01 · Why now', title: 'A new CRO since February', sub: `${acme.raya.cro.replace(/^Yes, h/, "H")}. ${acme.NumberOfEmployees.toLocaleString('en-US')} people, ${acme.Industry.toLowerCase()}.` },
      { eyebrow: '02 · What changes', title: 'Agents do the busywork', sub: PROMISE },
      { eyebrow: '03 · Next step', title: 'A 30 minute scoping call', sub: 'Agree the success criteria for a pilot with Ron and Priya.' },
    ] } },
    { id: fid(2), type: 'sheet', title: 'Open pipeline tracker', by: 'Forecast Analyst', createdAt: daysAgo(2, 9), preview: {
      head: ['Deal', 'Stage', 'Amount'], rows: OPPORTUNITIES.slice(0, 6).map(o => [o.Name, o.StageName, usd(o.Amount)]) } },
    { id: fid(3), type: 'doc', title: 'Northstar Bio account brief', whatId: A.northstar, by: 'Deal Manager', createdAt: daysAgo(4, 15), preview: { sections: [
      { h: 'Who they are', p: `${north.Name}: ${north.Industry.toLowerCase()}, ${north.NumberOfEmployees} people. Last funding: ${north.raya.lastFunding}.` },
      { h: 'Why now', p: `${north.raya.cro.replace(/^Yes, h/, 'H')}.` },
      { h: 'Fit', p: `ICP fit score ${north.raya.fitScore}. Data warehouse: ${north.raya.warehouse}.` },
    ] } },
    { id: fid(4), type: 'site', title: 'Brightline Health renewal page', whatId: A.brightline, by: 'Renewals Manager', createdAt: daysAgo(6, 11), preview: {
      hero: 'Your renewal, in 1 page', sections: [`${bright.raya.usage.seats} seats today`, `${bright.raya.usage.activeThisMonth} active this month`, 'Teams not on Raya yet: ' + bright.raya.teamsNotOnRaya.join(', ')] } },
    { id: fid(5), type: 'email', title: 'Quick intro ahead of procurement', whatId: A.acme, by: 'Outbound Prospector', createdAt: daysAgo(13, 16), preview: {
      to: 'priya.n@acme.com', subject: 'Quick intro ahead of procurement', body: 'Hi Priya,\n\nRon mentioned you own the buying process. Happy to send the security pack before your review.\n\nBen' } },
  ]
}

// Every file: seed, then what state holds. Newest first.
export function filesOf(state) {
  const out = state.stage === 'new' ? [] : SEED()
  for (const d of state.drafts || []) {
    const p = personById(d.whoId), agent = state.agents?.find(a => a.id === d.agentId)
    out.push({ id: 'fil_' + d.id, type: 'email', from: 'draft', title: d.subject || 'Email draft', whatId: d.whatId, createdAt: d.createdAt,
      by: agent ? TEAMMATE[teammateIdFor(agent)]?.name || 'Raya' : 'Raya', status: d.status,
      preview: { to: d.toAddress || p?.Email || '', subject: d.subject || '', body: d.body || '' } })
  }
  for (const r of state.runs || []) {
    if (r.kind !== 'job' || r.status !== 'done' || !r.output?.headline) continue
    const agent = state.agents?.find(a => a.id === r.agentId)
    out.push({ id: 'fil_' + r.id, type: 'doc', from: 'run', title: 'Report: ' + jobName(agent) , createdAt: r.startedAt || r.createdAt,
      by: agent ? TEAMMATE[teammateIdFor(agent)]?.name || 'Raya' : 'Raya', preview: { paras: [r.output.headline] } })
  }
  for (const d of state.autofill?.docs || []) {
    // Every questionnaire, from the moment Raya starts it (RFP became a chat job, 18 Oct 2026). to: its review table.
    out.push({ id: 'fil_' + d.id, type: 'sheet', from: 'autofill', to: '/autofill/' + d.id, title: d.name.replace(/\.xlsx$/, ''), state: d.status === 'completed' ? 'Answered' : 'In review', createdAt: d.completedAt || d.createdAt, by: 'Raya',
      preview: { head: ['Question', 'Answer'], rows: d.questions.map(q => [q.q, q.answer || 'No answer']) } })
  }
  for (const p of state.plays || []) for (const d of p.drafts || []) {
    out.push({ id: 'fil_' + d.id, type: 'email', from: 'play', title: d.subject, whatId: d.accountId, createdAt: d.createdAt, by: 'Raya', status: d.status,
      preview: { to: d.to, subject: d.subject, body: d.body } })
  }
  return out.filter(f => f.createdAt).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

// What Knowledge base keeps: decks, pages, docs and sheets. Not emails (Review, sequences, the account) or run reports (the run).
export const LIBRARY_TYPES = FILE_TYPES.filter(t => t.id !== 'email')
// The same file made again (a questionnaire run twice) shows once: the newest, with how many times it was made.
export function libraryOf(state) {
  const seen = new Map()
  for (const f of filesOf(state)) {
    if (!inLibrary(f)) continue
    const k = f.type + '|' + f.title.toLowerCase()
    if (seen.has(k)) seen.get(k).times++
    else seen.set(k, { ...f, times: 1 })
  }
  return [...seen.values()]
}
const inLibrary = f => f.type !== 'email' && f.from !== 'run'
// Every output about 1 account, newest first: the account page's Made by Raya card.

export const fileSearchText = f => [f.title, f.by, f.whatId && accountName(f.whatId), typeOf(f.type).label].filter(Boolean).join(' ').toLowerCase()

// Plain text for download: a sheet becomes CSV, everything else a text outline.
const csv = v => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v)
export function fileText(f) {
  const p = f.preview
  if (f.type === 'sheet') return [p.head, ...p.rows].map(r => r.map(csv).join(',')).join('\n')
  if (f.type === 'deck') return p.slides.map((s, i) => `Slide ${i + 1}: ${s.title}\n${s.eyebrow}\n${s.sub}`).join('\n\n')
  if (f.type === 'email') return `To: ${p.to}\nSubject: ${p.subject}\n\n${p.body}`
  if (f.type === 'site') return [p.hero, ...p.sections].join('\n')
  return [f.title, '', ...(p.sections ? p.sections.flatMap(x => [x.h, x.p, '']) : p.paras)].join('\n').trim()
}
export const fileExt = f => f.type === 'sheet' ? 'csv' : 'txt'
// What the download really is, said on screen when it is not the native format.
export const nativeOf = { deck: 'PPTX', site: 'HTML', doc: 'DOCX', sheet: 'CSV', email: 'EML' }
