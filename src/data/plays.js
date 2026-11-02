/* Plays (Proposed, 18 Oct 2026, after Rox Plays, GefvL2XtDEI @ 0:30 wizard, 0:46 'Generating Suggestions', 0:59 columns with a reason,
   1:06 filters with a reason, 1:12 products, 1:25 expiry, 2:12 share with the edit lock warning, 2:33 the rep's view, 2:57 approval
   before send, 3:42 the distribution summary).
   A leader writes the strategy in plain words. Raya suggests research columns and filters, each with a 1 line reason, plus email
   templates and knowledge docs. Answers come only from fields the sample data holds (Account.raya). A column Raya cannot research here
   (web research is not built) reads 'Unknown' and gets no filter, so it never hides an account on a guess.
   Play: { id (ply_), name, strategy, columns: [{ id, name, question, field, reason }], filters: [{ col, value, reason }],
   templates: [{ id, subject, body }], docIds, teamIds, expiresAt (YYYY-MM-DD), createdAt, ownerId, sharedAt?,
   opened: { [userId]: iso }, drafts: [{ id, accountId, contactId, to, subject, body, status: 'draft' | 'sent', createdAt, sentAt? }] }. */
import { ACCOUNTS, CONTACTS, USERS, USER_IDS } from '../data'

// Teams a play is shared with (Demo: the prototype has no teams object). Members are seed Users.
export const TEAMS = [
  { id: 'east', name: 'East team', members: [USER_IDS.alex, USER_IDS.taylor] },
  { id: 'west', name: 'West team', members: [USER_IDS.jordan, USER_IDS.casey] },
  { id: 'growth', name: 'Growth team', members: [USER_IDS.riley] },
]
export const userName = id => USERS.find(u => u.Id === id)?.Name || ''

// Columns Raya can fill from the sample data. value(account) returns true, false or a short text.
const COLS = {
  newCro: { name: 'New CRO this year', question: 'Has this company hired a new CRO this year?', kind: 'bool', value: a => /^yes/i.test(a.raya.cro || '') },
  icp: { name: 'Fits our ICP', question: 'Does this company match our ICP?', kind: 'bool', value: a => !!a.raya.icp },
  funded: { name: 'Raised funding', question: 'Has this company raised a priced round?', kind: 'bool', value: a => !!a.raya.lastFunding },
  warehouse: { name: 'Data warehouse', question: 'Which data warehouse does this company run on?', kind: 'text', value: a => a.raya.warehouse || 'Unknown' },
  big: { name: '1,000 people or more', question: 'Does this company have 1,000 people or more?', kind: 'bool', value: a => a.NumberOfEmployees >= 1000 },
}
const WAREHOUSES = ['Snowflake', 'BigQuery', 'Redshift', 'Databricks']
const RIVALS = ['Salesforce', 'HubSpot', 'Gong', 'Outreach', 'Clari', 'Apollo']

/* Suggestions from the strategy text. Each rule names what in the text triggered it, so the reason is the evidence. */
export function suggest(strategy) {
  const t = String(strategy || '')
  const cols = [], filters = []
  const add = (key, reason, filter) => { if (cols.some(c => c.field === key)) return; cols.push({ id: 'col_' + key, field: key, ...COLS[key], reason }); if (filter) filters.push({ col: 'col_' + key, ...filter }) }
  if (/\b(new|first)\b.*\b(cro|revenue leader|sales leader)\b|\bcro\b/i.test(t)) add('newCro', 'Your strategy names new revenue leaders. New CROs review their tools early.', { value: true, reason: 'Keep only companies with a new CRO.' })
  const wh = WAREHOUSES.find(w => new RegExp('\\b' + w + '\\b', 'i').test(t))
  if (wh || /warehouse/i.test(t)) add('warehouse', wh ? `Your strategy names ${wh}. This column shows which warehouse each company runs.` : 'Your strategy mentions the data warehouse.', wh ? { value: wh, reason: `Keep only companies on ${wh}.` } : null)
  if (/fund|raised|series/i.test(t)) add('funded', 'Your strategy mentions funding. Newly funded companies buy faster.', { value: true, reason: 'Keep only companies with a known round.' })
  if (/enterprise|large|1,?000|big/i.test(t)) add('big', 'Your strategy points at larger companies.', { value: true, reason: 'Keep only companies with 1,000 people or more.' })
  add('icp', 'Every list starts from your ICP, so nobody works a poor fit.', { value: true, reason: 'Keep only companies that match your ICP.' })
  const rival = RIVALS.find(r => new RegExp('\\b' + r + '\\b', 'i').test(t))
  if (rival) cols.push({ id: 'col_rival', field: 'rival', name: `Uses ${rival}`, question: `Does this company use ${rival}?`, kind: 'unknown', rival,
    reason: `Your strategy names ${rival}. Web research is not built in this prototype, so this column reads Unknown and has no filter.` })
  return { columns: cols, filters, templates: templatesFor(t, rival) }
}
function templatesFor(t, rival) {
  const hook = rival ? `teams moving off ${rival}` : /cro/i.test(t) ? 'new revenue leaders' : 'revenue teams like yours'
  return [
    { id: 'tpl_1', subject: 'An idea for {{Company}}', body: `Hi {{FirstName}},\n\nWe work with ${hook}. Teammates do the busywork on deals and the CRM, and you approve what goes out.\n\nWorth 20 minutes next week?\n\nBen` },
    { id: 'tpl_2', subject: 'Re: an idea for {{Company}}', body: 'Hi {{FirstName}},\n\nFollowing up on my note. Happy to share how other teams set this up.\n\nBen' },
  ]
}
export const cellOf = (col, a) => col.kind === 'unknown' ? 'Unknown' : COLS[col.field].value(a)
export const cellText = v => v === true ? 'True' : v === false ? 'False' : String(v)
const passes = (play, a) => play.filters.every(f => { const col = play.columns.find(c => c.id === f.col); return col && cellOf(col, a) === f.value })
// The play's accounts: every account, or 1 rep's own (OwnerId), through the play's filters.
export const accountsFor = (play, ownerId) => ACCOUNTS.filter(a => (!ownerId || a.OwnerId === ownerId) && passes(play, a))
export const contactsAt = accountId => CONTACTS.filter(c => c.AccountId === accountId && c.Email)
export const fill = (s, a, c) => s.replace(/\{\{Company\}\}/g, a.Name).replace(/\{\{FirstName\}\}/g, c.FirstName || c.Name.split(' ')[0])

// Who got the play: every member of every team it is shared with.
export const receivers = play => [...new Set((play.teamIds || []).flatMap(id => TEAMS.find(t => t.id === id)?.members || []))]
/* The funnel, all from state: distributed (people it reached), opened (people who opened their view), emails drafted, emails sent.
   0 when nothing happened. */
export function funnel(play) {
  const to = play.sharedAt ? receivers(play) : []
  const drafts = play.drafts || []
  return [
    { k: 'distributed', label: 'Distributed', n: to.length },
    { k: 'opened', label: 'Opened', n: to.filter(id => play.opened?.[id]).length },
    { k: 'drafted', label: 'Emails drafted', n: drafts.length },
    { k: 'sent', label: 'Emails sent', n: drafts.filter(d => d.status === 'sent').length },
  ]
}
export const expired = play => play.expiresAt && play.expiresAt < new Date().toISOString().slice(0, 10)
export const SAMPLE_STRATEGY = 'This quarter we go after companies with a new CRO. New leaders review their tools early, so we reach them first.'
