/* Record views, record page tabs and field history seed (Proposed, 22 Oct 2026).
   Matches Lightfield's and Twenty's saved views (filters, sorts, group by, table or board), record page tabs (Emails, Meetings,
   Notes, Tasks, Files) and field history. Raya does better: every old value can be restored, a restore never writes past review,
   renewals are first class (renewal date, contract value, health with reasons that link to the email or meeting behind them),
   and automated senders never become people.
   Everything here is demo data. Dates are relative to now. No real customers, metrics or emails. */
import { useSyncExternalStore } from 'react'
import { CONTACTS, CONTRACTS, MEETINGS, USERS, STAGES, CLOSED_WON, CLOSED_LOST, ACCOUNT_IDS as A, CONTACT_IDS as C, SEED_IDS, OPPORTUNITY_STAGES } from '../data'
import { fieldOf, latestChange, appliedFor, registerLocal, registerTrash } from '../crm'

const daysAgo = d => new Date(Date.now() - d * 864e5).toISOString()
const ymd = d => d.toISOString().slice(0, 10)
const O = SEED_IDS.opp

/* ---------- Filter operators by field type ---------- */
const empty = v => v == null || v === ''
const num = v => Number(v)
const dayOf = v => Date.parse(String(v).length === 10 ? v + 'T00:00:00' : v)
const BASE = [{ id: 'empty', label: 'is empty', test: v => empty(v) }, { id: 'notEmpty', label: 'is not empty', test: v => !empty(v) }]
const OPS = {
  text: [
    { id: 'contains', label: 'contains', value: true, test: (v, x) => String(v ?? '').toLowerCase().includes(String(x).toLowerCase()) },
    { id: 'notContains', label: 'does not contain', value: true, test: (v, x) => !String(v ?? '').toLowerCase().includes(String(x).toLowerCase()) },
    { id: 'is', label: 'is', value: true, test: (v, x) => String(v ?? '').toLowerCase() === String(x).toLowerCase() }, ...BASE],
  number: [
    { id: 'gt', label: 'is greater than', value: true, test: (v, x) => !empty(v) && num(v) > num(x) },
    { id: 'lt', label: 'is less than', value: true, test: (v, x) => !empty(v) && num(v) < num(x) },
    { id: 'eq', label: 'is', value: true, test: (v, x) => !empty(v) && num(v) === num(x) }, ...BASE],
  date: [
    { id: 'nextDays', label: 'is in the next', value: true, unit: 'days', test: (v, x) => { if (empty(v)) return false; const t = dayOf(v), now = Date.now(); return t >= now - 864e5 && t <= now + num(x) * 864e5 } },
    { id: 'before', label: 'is before', value: true, test: (v, x) => !empty(v) && dayOf(v) < dayOf(x) },
    { id: 'after', label: 'is after', value: true, test: (v, x) => !empty(v) && dayOf(v) > dayOf(x) }, ...BASE],
  select: [
    { id: 'is', label: 'is', value: true, test: (v, x) => v === x },
    // 'in': any of the ticked options (the Filter sheet's checkbox groups). Hidden from the 1-condition form (sheet: true).
    { id: 'in', label: 'is any of', value: true, sheet: true, test: (v, x) => Array.isArray(x) && x.includes(v) },
    { id: 'isNot', label: 'is not', value: true, test: (v, x) => v !== x }, ...BASE],
}
export const opsOf = f => OPS[f.type === 'currency' ? 'number' : f.type === 'owner' || f.type === 'relation' ? 'select' : f.type === 'url' || f.type === 'email' ? 'text' : f.type] || OPS.text

// Fields a view can filter and sort on that are not table columns. Deals carry their renewal date (crm.js renewalOf) as __renewalDate.
export const VIRTUAL = { deal: [{ key: '__renewalDate', label: 'Renewal date', type: 'date', def: 'When the current contract ends.' },
  // Sales cycle (22 Oct 2026, cycle.js): filter and sort on days open and days in stage.
  { key: '__daysOpen', label: 'Days open', type: 'number', def: 'Days since the deal opened.' }, { key: '__inStage', label: 'Days in stage', type: 'number', def: 'Days in the current stage.' }], company: [], person: [], lead: [] }

/* ---------- Applying a view ---------- */
const getPath = (row, key) => key.split('.').reduce((v, k) => v == null ? v : v[k], row)
export function applyView(rows, view, fields) {
  const byKey = Object.fromEntries(fields.map(f => [f.key, f]))
  const tests = (view.filters || []).map(c => { const f = byKey[c.key], op = f && opsOf(f).find(o => o.id === c.op); return op ? r => op.test(getPath(r, c.key), c.value) : null }).filter(Boolean)
  let out = tests.length ? rows.filter(r => view.conj === 'or' ? tests.some(t => t(r)) : tests.every(t => t(r))) : rows
  const sorts = (view.sorts || []).filter(s => byKey[s.key])
  if (sorts.length) {
    const val = (r, s) => { const f = byKey[s.key], v = getPath(r, s.key); return f.type === 'number' || f.type === 'currency' ? (empty(v) ? -Infinity : num(v)) : f.type === 'date' ? (empty(v) ? Infinity : dayOf(v)) : String(v ?? '').toLowerCase() }
    out = [...out].sort((a, b) => { for (const s of sorts) { const x = val(a, s), y = val(b, s); if (x !== y) return (x > y ? 1 : -1) * (s.dir === 'asc' ? 1 : -1) } return 0 })
  }
  return out
}

/* ---------- Seeded views (Demo) ---------- */
const all = { id: 'all', name: 'All', filters: [], conj: 'and', sorts: [], groupBy: null, layout: 'table' }
export const SEED_VIEWS = {
  company: [all,
    { id: 'v_tier1', name: 'Tier 1', filters: [{ id: 'f1', key: 'raya.tier', op: 'is', value: 'Tier 1' }], conj: 'and', sorts: [{ key: 'raya.fitScore', dir: 'desc' }], groupBy: null, layout: 'table' },
    { id: 'v_look', name: 'Lookalikes of closed-won', note: 'Ranked by ICP fit, scored against the companies you have won.', filters: [{ id: 'f1', key: 'raya.fitScore', op: 'gt', value: 75 }], conj: 'and', sorts: [{ key: 'raya.fitScore', dir: 'desc' }], groupBy: null, layout: 'table' }],
  person: [all,
    { id: 'v_champ', name: 'Champions and supporters', filters: [{ id: 'f1', key: 'raya.stance', op: 'is', value: 'Champion' }, { id: 'f2', key: 'raya.stance', op: 'is', value: 'Supporter' }], conj: 'or', sorts: [], groupBy: 'raya.stance', layout: 'table' },
    { id: 'v_acme', name: 'Acme Corp', filters: [{ id: 'f1', key: 'AccountId', op: 'is', value: A.acme }], conj: 'and', sorts: [{ key: 'Name', dir: 'asc' }], groupBy: null, layout: 'table' }],
  deal: [all,
    { id: 'v_open', name: 'Open deals', filters: [{ id: 'f1', key: 'StageName', op: 'isNot', value: CLOSED_WON }, { id: 'f2', key: 'StageName', op: 'isNot', value: CLOSED_LOST }], conj: 'and', sorts: [{ key: 'Amount', dir: 'desc' }], groupBy: 'StageName', layout: 'board' },
    { id: 'v_30', name: 'Closing in 30 days', filters: [{ id: 'f1', key: 'CloseDate', op: 'nextDays', value: 30 }], conj: 'and', sorts: [{ key: 'CloseDate', dir: 'asc' }], groupBy: null, layout: 'table' },
    { id: 'v_renew', name: 'Renewals in 120 days', note: 'Renewal date comes from the contract. Health is on each deal.', filters: [{ id: 'f1', key: '__renewalDate', op: 'nextDays', value: 120 }], conj: 'and', sorts: [{ key: '__renewalDate', dir: 'asc' }], groupBy: null, layout: 'table' }],
  lead: [all,
    { id: 'v_open', name: 'Open leads', filters: [{ id: 'f1', key: 'Status', op: 'in', value: ['New', 'Contacted', 'Qualified'] }], conj: 'and', sorts: [], groupBy: null, layout: 'board' }],
}
// Board columns group by this field when a view names none.
export const BOARD_FIELD = { deal: 'StageName', company: 'raya.tier', person: 'raya.stance', lead: 'Status' }

/* ---------- Columns (8 Nov 2026, Frappe CRM parity: choose and order a view's columns) ----------
   A view may hold columns: the keys shown, in order. Missing means every column in its default order. The primary column is always
   first and cannot be hidden. A column added to the object later shows at the end. */
export function columnsOf(fields, columns) {
  const prim = fields.filter(f => f.primary), rest = fields.filter(f => !f.primary)
  if (!Array.isArray(columns)) return [...prim, ...rest]
  const byKey = Object.fromEntries(rest.map(f => [f.key, f]))
  return [...prim, ...columns.map(k => byKey[k]).filter(Boolean)]
}

/* ---------- Session store: records made here, trash, notes, tasks, files ---------- */
// No store action creates or trashes a record yet. Kept in this browser across reloads (8 Nov 2026, tests/modules/crm-records.test.mjs:
// a new record vanished and a trashed one came back after reload). Same pattern as data/skills.js.
const KEY = 'raya.crm.local.v1'
const EMPTY = { records: { company: [], person: [], deal: [], lead: [] }, trash: [], notes: {}, tasks: {}, files: {}, done: [], converted: {} }
let local = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.records) return { ...EMPTY, ...v, records: { ...EMPTY.records, ...v.records } } } catch { /* storage blocked */ } return EMPTY })()
const subs = new Set()
const set = fn => { local = fn(local); try { localStorage.setItem(KEY, JSON.stringify(local)) } catch { /* storage blocked */ } subs.forEach(f => f()) }
registerLocal(object => local.records[object] || [])
registerTrash(() => local.trash || [])
export const useLocal = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => local)
export const localRecord = (object, id) => (local.records[object] || []).find(r => r.Id === id) || null
/* 1 way to create a record (10 Nov 2026, UX research P0-1: a deal made with New deal lived in this browser store, so search, Home and
   the brief never saw it). A deal goes to the deal list (oppCreate), where every module reads deals. Any other object goes to this
   store, where its list reads it. Either way the creation is traced on the record (crmLog). */
export function createRecord(dispatch, object, row, text = 'created this record') {
  if (object === 'deal') dispatch({ type: 'oppCreate', opp: row })
  else addRecord(object, row)
  dispatch({ type: 'crmLog', object, id: row.Id, text, icon: 'plus' })
}
export const addRecord = (object, row) => set(s => ({ ...s, records: { ...s.records, [object]: [row, ...(s.records[object] || [])] } }))
/* A value change on a record made in Raya, traced (9 Nov 2026). The value lands in the Records store; the Change (who, field, from,
   to, when) goes to the store's history through crmLog, the same list crmEdit writes, so the record's Activity shows it. */
export function patchTraced(dispatch, object, id, key, value, by = 'you') {
  const row = localRecord(object, id), from = row ? key.split('.').reduce((o, k) => o?.[k], row) : null
  if (from === value) return
  patchLocal(object, id, key, value)
  dispatch({ type: 'crmLog', object, id, field: key, from: from ?? null, to: value, by })
}
// An import's Undo takes back the records it made (9 Nov 2026): gone, not trashed, since nobody chose to delete them.
export const removeRecords = (object, ids) => set(s => ({ ...s, records: { ...s.records, [object]: (s.records[object] || []).filter(r => !ids.includes(r.Id)) } }))
const patchLocal = (object, id, key, value) => set(s => ({ ...s, records: { ...s.records, [object]: (s.records[object] || []).map(r => r.Id !== id ? r : setPath(r, key, value)) } }))
const setPath = (row, key, value) => { const [h, ...rest] = key.split('.'); return rest.length ? { ...row, [h]: setPath(row[h] || {}, rest.join('.'), value) } : { ...row, [h]: value } }
// trashedAt (8 Nov 2026, tests/modules/crm-parity: a trashed record never showed in Settings > Trash, so it could not be restored
// once the toast's Undo was gone): when each id went to the trash. Settings > Trash lists them, newest first, with Restore.
export const trashIds = ids => set(s => ({ ...s, trash: [...new Set([...s.trash, ...ids])], trashedAt: { ...(s.trashedAt || {}), ...Object.fromEntries(ids.map(id => [id, new Date().toISOString()])) } }))
export const untrashIds = ids => set(s => ({ ...s, trash: s.trash.filter(x => !ids.includes(x)), trashedAt: Object.fromEntries(Object.entries(s.trashedAt || {}).filter(([id]) => !ids.includes(id))) }))
/* Convert a lead (8 Nov 2026): add the records made (a new company, the person, the deal) in 1 write, and remember lead -> deal, so the
   lead page links to its deal. Undo takes all of them back to the trash and forgets the link. */
// made: the company and person made here (kept in this store). dealId: the deal, made in the deal list by the caller (P0-1).
export const convertLead = (leadId, made, dealId) => set(s => ({ ...s,
  records: Object.fromEntries(Object.entries(s.records).map(([o, list]) => [o, made[o] ? [made[o], ...list] : list])),
  converted: { ...(s.converted || {}), [leadId]: dealId } }))
export const unconvertLead = (leadId, ids) => set(s => ({ ...s,
  records: Object.fromEntries(Object.entries(s.records).map(([o, list]) => [o, list.filter(r => !ids.includes(r.Id))])),
  converted: Object.fromEntries(Object.entries(s.converted || {}).filter(([k]) => k !== leadId)) }))
// Tags on a record (9 Nov 2026, Intercom parity): plain words, kept per record in this browser like notes. Same tag twice is ignored.
export const tagsOf = (rid, s = local) => (s.tags || {})[rid] || []
export const setTags = (rid, tags) => set(s => ({ ...s, tags: { ...(s.tags || {}), [rid]: [...new Set(tags.map(t => t.trim()).filter(Boolean))] } }))
export const addNote = (rid, note) => set(s => ({ ...s, notes: { ...s.notes, [rid]: [note, ...(s.notes[rid] || [])] } }))
export const addTask = (rid, task) => set(s => ({ ...s, tasks: { ...s.tasks, [rid]: [...(s.tasks[rid] || []), task] } }))
export const toggleDone = id => set(s => ({ ...s, done: s.done.includes(id) ? s.done.filter(x => x !== id) : [...s.done, id] }))
export const addFile = (rid, file) => set(s => ({ ...s, files: { ...s.files, [rid]: [file, ...(s.files[rid] || [])] } }))
export const newId = p => p + '_' + Math.random().toString(36).slice(2, 9)

/* ---------- Which account and people a record is about ---------- */
function scopeOf(object, row) {
  if (object === 'company') return { accountId: row.Id, personId: null }
  if (object === 'person') return { accountId: row.AccountId, personId: row.Id }
  return { accountId: row.AccountId, personId: null }
}

/* ---------- Emails (Demo) ---------- */
// system: an automated sender. Raya reads it for context but never makes it a person.
const mail = (id, accountId, people, from, email, to, subject, snippet, days, system = false) => ({ id, accountId, people, from, email, to, subject, snippet, at: daysAgo(days), system })
const EMAILS = [
  mail('e_ac1', A.acme, [C.priya], 'Priya Natarajan', 'priya.n@acme.com', 'Alex Morgan', 'Security review', 'Procurement will need the full security pack before we book the review.', 11),
  mail('e_ac2', A.acme, [C.ron], 'Ron Blankfield', 'ron@acme.com', 'Alex Morgan', 'Re: Timeline', 'Procurement needs 2 more weeks after the security review.', 1),
  mail('e_ac3', A.acme, [], 'DocuSign', 'no-reply@docusign.net', 'Alex Morgan', 'Completed: Acme mutual NDA', 'All parties have signed. View the completed document.', 30, true),
  mail('e_li1', A.limon, [C.lena], 'Lena Morris', 'lena.morris@limon.io', 'Taylor Reed', 'Re: Budget', 'The board meets on the 4th. I will know about budget after that.', 0),
  mail('e_li2', A.limon, [C.lena], 'Taylor Reed', 'taylor@raya.ai', 'Lena Morris', 'Forecasting case study', 'Sharing the case study we discussed. Happy to walk through it.', 23),
  mail('e_ns1', A.northstar, [C.maya], 'Maya Reeves', 'maya@northstarbio.com', 'Jordan Blake', 'Pricing', 'Please send pricing for the full rollout.', 1),
  mail('e_ns2', A.northstar, [], 'Northstar Bio News', 'newsletter@northstarbio.com', 'Jordan Blake', 'Northstar Bio quarterly update', 'This quarter we opened our Basel site and grew to 700 people.', 9, true),
  mail('e_bl1', A.brightline, [C.ines], 'Ines Duarte', 'ines.d@brightline.health', 'Taylor Reed', 'Re: Renewal budget', 'Now that I lead RevOps, budget sign-off moves to our CFO. I will set up an intro.', 2),
  mail('e_bl2', A.brightline, [], 'Brightline Support', 'no-reply@support.brightline.health', 'Taylor Reed', 'Case 4471 escalated', 'Your case about sync delays has been escalated to tier 2.', 5, true),
  mail('e_bl3', A.brightline, [C.ines], 'Ines Duarte', 'ines.d@brightline.health', 'Taylor Reed', 'APAC teams', 'If we add the 2 APAC teams, we are looking at about 720 seats.', 6),
  mail('e_hx1', A.helix, [C.sam], 'Alex Morgan', 'alex@raya.ai', 'Sam Whitaker', 'Congrats on the Series B', 'Congrats on the round. Worth 30 minutes on how teams your size run pipeline?', 4),
  mail('e_qu1', A.quarry, [C.kai], 'Kai Lindqvist', 'kai@quarrylabs.com', 'Riley Parker', 'Re: Starter plan', 'We are 95 people. Is there a plan that fits a team our size?', 12),
]
export const emailsOf = (object, row) => { const { accountId, personId } = scopeOf(object, row); return EMAILS.filter(e => personId ? e.people.includes(personId) : e.accountId === accountId).sort((a, b) => b.at.localeCompare(a.at)) }

/* ---------- Meetings: the 4 seeded meetings, linked to #/meetings/m1..m4 ---------- */
const MEETING_LINKS = ['m1', 'm2', 'm3', 'm4'].map(k => { const e = MEETINGS.find(m => m.Id === SEED_IDS.event[k]); return e ? { id: k, title: e.Subject, at: e.StartDateTime, min: e.DurationInMinutes, accountId: e.WhatId, personId: e.WhoId } : null }).filter(Boolean)
export const meetingsOf = (object, row) => { const { accountId, personId } = scopeOf(object, row); return MEETING_LINKS.filter(m => personId ? m.personId === personId : m.accountId === accountId) }

/* ---------- Notes, tasks, files (Demo seed) ---------- */
const SEED_NOTES = {
  [A.brightline]: [{ id: 'n_bl1', by: 'Taylor Reed', at: daysAgo(15), text: 'Ines promoted to Head of RevOps. Ask who owns the renewal budget now.' }],
  [A.acme]: [{ id: 'n_ac1', by: 'Alex Morgan', at: daysAgo(14), text: 'Ron agreed on a 3-year term on the pricing call. Priya runs procurement.' },
    { id: 'n_ac2', by: 'Alex Morgan', at: daysAgo(20), text: 'Priya said they run Salesforce today and their admin team is stretched.' }],
  // 22 Oct 2026: call notes that AI columns can cite (Demo).
  [A.limon]: [{ id: 'n_li1', by: 'Taylor Reed', at: daysAgo(25), text: 'Lena said they moved off Salesforce to HubSpot last year. 40 sellers use it.' }],
  [A.northstar]: [{ id: 'n_ns1', by: 'Jordan Blake', at: daysAgo(18), text: 'Maya said 3 teams track the pilot in spreadsheets. They have no CRM yet.' }],
}
// A note or task kept on the company shows on its people and deals too, marked with where it lives (on: the company id), so a page
// never passes a company's note off as its own (9 Nov 2026, the trace). The record's own items have no on.
const onCompany = (object, row) => object === 'company' ? null : scopeOf(object, row).accountId
export const notesOf = (object, row, s = local) => [...(s.notes[row.Id] || []), ...(SEED_NOTES[scopeOf(object, row).accountId] || []).map(n => ({ ...n, on: onCompany(object, row) }))]
const SEED_TASKS = {
  [A.limon]: [{ id: 't_li1', title: 'Call Lena about the cancelled review', due: ymd(new Date(Date.now() + 2 * 864e5)), owner: USERS[2].Id }],
  [A.brightline]: [{ id: 't_bl1', title: 'Book the CFO intro Ines offered', due: ymd(new Date(Date.now() + 3 * 864e5)), owner: USERS[2].Id }],
}
export const tasksOf = (object, row, s = local) => [...(SEED_TASKS[scopeOf(object, row).accountId] || []).map(t => ({ ...t, on: onCompany(object, row) })), ...(s.tasks[row.Id] || [])].map(t => ({ ...t, done: s.done.includes(t.id) }))
const SEED_FILES = {
  [A.acme]: [{ id: 'fl_ac1', name: 'Acme security pack.pdf', size: 2400000, by: 'Alex Morgan', at: daysAgo(3) }],
  [A.brightline]: [{ id: 'fl_bl1', name: 'Brightline QBR deck.pdf', size: 5100000, by: 'Taylor Reed', at: daysAgo(7) }, { id: 'fl_bl2', name: 'Brightline order form 2025.pdf', size: 380000, by: 'Taylor Reed', at: daysAgo(400) }],
}
export const filesOf = (object, row, s = local) => [...(s.files[row.Id] || []), ...(SEED_FILES[scopeOf(object, row).accountId] || [])]

/* ---------- Field history: 2 older values per record (Demo) ---------- */
// Each: { field, value, by, at, quote, source }. Laid under the real history (crm.js historyOf) on the record page.
const contactName = id => CONTACTS.find(c => c.Id === id)?.Name
const ownerName = id => USERS.find(u => u.Id === id)?.Name || 'You'
export function olderValues(object, row) {
  if (object === 'deal') {
    const i = STAGES.indexOf(row.StageName), lead = contactName((row.roles || [])[0]?.[1]) || contactName(CONTACTS.find(c => c.AccountId === row.AccountId)?.Id) || 'the buyer'
    return [
      row.Amount ? { field: 'Amount', value: Math.round(row.Amount * 0.8 / 1000) * 1000, by: 'Raya, approved by ' + ownerName(row.OwnerId), at: daysAgo(40), quote: 'We are budgeting for the core team first.', source: 'Email from ' + lead } : null,
      i > 0 ? { field: 'StageName', value: STAGES[i - 1], by: ownerName(row.OwnerId), at: daysAgo(row.stageDays ? row.stageDays + 1 : 25), quote: 'Moved after the buyer agreed next steps.', source: 'Edited in Raya' } : { field: 'NextStep', value: 'Intro call', by: ownerName(row.OwnerId), at: daysAgo(30), quote: 'Set when the deal was created.', source: 'Edited in Raya' },
    ].filter(Boolean)
  }
  if (object === 'company') return [
    row.NumberOfEmployees ? { field: 'NumberOfEmployees', value: Math.round(row.NumberOfEmployees * 0.88 / 10) * 10, by: 'Raya', at: daysAgo(90), quote: 'Headcount on the company LinkedIn page.', source: 'Enrichment' } : null,
    { field: 'raya.tier', value: row.raya?.tier === 'Tier 1' ? 'Tier 2' : 'Tier 3', by: ownerName(row.OwnerId), at: daysAgo(60), quote: 'Set at import from the old CRM.', source: 'Import' },
  ].filter(Boolean)
  return [
    { field: 'Title', value: row.Title ? 'Director, ' + row.Title.replace(/^(Chief|VP|Head of)\s*/i, '') : 'Manager', by: 'Raya, approved by you', at: daysAgo(120), quote: (row.Name || 'They') + ', signature in an earlier email', source: 'Email from ' + (row.Name || 'them') },
    { field: 'raya.stance', value: 'Neutral', by: 'You', at: daysAgo(45), quote: 'First call. Interested, no commitment.', source: 'Edited in Raya' },
  ]
}

/* ---------- Renewal health (Demo): score out of 100 and 3 reasons, each with the email or meeting behind it ---------- */
const RENEWAL_HEALTH = {
  [A.brightline]: { score: 62, contractValue: 520000, reasons: [
    { tone: 'warn', text: 'Active seats fell from 52 to 41 last month.', link: { kind: 'meeting', id: 'm4', label: 'Brightline Health, QBR' } },
    { tone: 'warn', text: 'Budget sign-off moved to the CFO after Ines changed roles.', link: { kind: 'email', id: 'e_bl1', label: 'Email from Ines Duarte' } },
    { tone: 'good', text: 'Ines wants to add 2 APAC teams, about 720 seats.', link: { kind: 'email', id: 'e_bl3', label: 'Email from Ines Duarte' } }] },
}
const contractOf = accountId => CONTRACTS.find(c => c.AccountId === accountId) || null
// A deal is a renewal when its company has a contract and the deal says so (name or type). null otherwise.
export function renewalOf(deal) {
  const c = deal && contractOf(deal.AccountId)
  if (!c || !(/renew/i.test(deal.Name || '') || deal.Type === 'Renewal')) return null
  const h = RENEWAL_HEALTH[deal.AccountId]
  return { date: c.EndDate, contractValue: h?.contractValue ?? null, score: h?.score ?? null, reasons: h?.reasons || [] }
}

/* ---------- Provenance: who set each value (Proposed 22 Oct 2026; after Attio's autofill icon and Monaco's reasoning popover) ----------
   provenanceOf(state, object, row, key): { kind: 'raya' | 'you' | 'import', at, quote?, source?, why? } or null (no mark).
   The newest Change wins: by 'raya' is a suggestion you approved; a restore you approved counts as yours. With no Change, a small Demo
   seed says how a few seed values got there. A seed entry with a value applies only while the record still holds that value. */
const SEED_PROV = {
  [`deal:${O.o1}:NextStep`]: { kind: 'raya', value: 'Send the security pack to Priya', at: daysAgo(10), quote: 'Procurement will need the full security pack before we book the review.', source: { kind: 'email', from: 'Priya Natarajan', at: daysAgo(11) }, why: 'The buyer named what procurement needs next.' },
  [`deal:${O.o5}:NextStep`]: { kind: 'raya', value: 'Confirm new budget owner after Ines promotion', at: daysAgo(2), quote: 'Now that I lead RevOps, budget sign-off moves to our CFO. I will set up an intro.', source: { kind: 'email', from: 'Ines Duarte', at: daysAgo(2) }, why: 'The budget owner changed, so the next step is to meet the new one.' },
  [`company:${A.northstar}:raya.nextStep`]: { kind: 'raya', value: 'Send pricing for the full rollout', at: daysAgo(1), quote: 'Please send pricing for the full rollout.', source: { kind: 'email', from: 'Maya Reeves', at: daysAgo(1) }, why: 'The buyer asked for it.' },
  [`deal:${O.o1}:CloseDate`]: { kind: 'you', at: daysAgo(3) },
  [`deal:${O.o2}:Amount`]: { kind: 'you', at: daysAgo(6) },
  [`company:${A.limon}:OwnerId`]: { kind: 'you', at: daysAgo(30) },
  [`deal:${O.o6}:Amount`]: { kind: 'import', at: daysAgo(45), source: 'your old CRM' },
  [`deal:${O.o6}:CloseDate`]: { kind: 'import', at: daysAgo(45), source: 'your old CRM' },
  [`deal:${O.o7}:Amount`]: { kind: 'import', at: daysAgo(45), source: 'your old CRM' },
  [`company:${A.acme}:Industry`]: { kind: 'import', at: daysAgo(60), source: 'your old CRM' },
  [`company:${A.acme}:NumberOfEmployees`]: { kind: 'import', at: daysAgo(60), source: 'your old CRM' },
}
export function provenanceOf(s, object, row, key) {
  if (!row?.Id) return null
  const h = latestChange(s, object, row.Id, key)
  if (h) {
    if (h.by === 'import') return { kind: 'import', at: h.at, source: h.source?.from || 'a file' }
    if (h.by === 'raya' && h.source?.kind !== 'restore') { const x = appliedFor(s, object, row.Id, key); return { kind: 'raya', at: h.at, quote: h.source?.quote || x?.quote || '', source: h.source || x?.source || null, why: x?.why || '', edited: !!x?.edited } }
    return { kind: 'you', at: h.at }
  }
  const seed = SEED_PROV[`${object}:${row.Id}:${key}`]
  if (!seed || ('value' in seed && getPath(row, key) !== seed.value)) return null
  return seed
}
// Where "Open source" goes: { tab, thread? } on the same record, or { meeting } for #/meetings/:id. null when there is nothing to open.
export function sourceRef(object, row, source) {
  if (!source) return null
  if (source.kind === 'email') { const e = emailsOf(object, row).find(m => m.from === source.from) || EMAILS.find(m => m.from === source.from); return { tab: 'emails', thread: e && emailsOf(object, row).includes(e) ? e.id : null } }
  if (source.kind === 'meeting') { const m = MEETING_LINKS.find(x => x.title === source.title); return m ? { meeting: m.id } : { tab: 'meetings' } }
  if (source.kind === 'note') return { tab: 'notes' }
  return null
}

/* ---------- AI columns (Proposed 22 Oct 2026; after Monaco's "?" columns, Attio's AI attribute and Clarify's cost per row) ----------
   A view may hold aiCols: [{ id, q, type: 'yesno' | 'text' | 'number' | 'pick', options? }]. Each cell is answered from the record's
   emails, meetings and notes, deterministically (Demo), and never writes a record field. No evidence: the answer is Unknown. */
export const AI_TYPES = [['yesno', 'Yes or No'], ['text', 'Text'], ['number', 'Number'], ['pick', 'Pick 1']]
const AI_CREDITS = 1
export const aiCost = rows => ({ per: AI_CREDITS, rows, total: AI_CREDITS * rows })
export const withAiCol = (view, col) => ({ ...view, aiCols: [...(view.aiCols || []), col] })
export const withoutAiCol = (view, id) => ({ ...view, aiCols: (view.aiCols || []).filter(c => c.id !== id) })
const STOP = new Set('does do did is are was the a an they them their there this that what which who how many much any use uses used using today have has had with from about for and or our your its it of on in at to by be been more than over under per now yet still company deal team teams'.split(' '))
const aiKeywords = q => String(q || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w))
const NEG = /\b(not|no|never|off|without|stopped|dropped|don't|doesn't|isn't|aren't|cancelled)\b/i
// Every sentence Raya can cite for 1 record, newest first: emails (automated senders skipped), notes, meeting titles.
function evidenceOf(object, row) {
  const out = []
  emailsOf(object, row).filter(e => !e.system).forEach(e => out.push({ text: e.snippet, at: e.at, source: { kind: 'email', from: e.from, at: e.at } }))
  notesOf(object, row).forEach(n => out.push({ text: n.text, at: n.at, source: { kind: 'note', from: n.by, at: n.at } }))
  meetingsOf(object, row).forEach(m => out.push({ text: m.title, at: m.at, source: { kind: 'meeting', from: 'Calendar', at: m.at, title: m.title } }))
  return out.flatMap(x => x.text.split(/(?<=[.!?])\s+/).map(t => ({ ...x, text: t.trim() }))).filter(x => x.text).sort((a, b) => String(b.at).localeCompare(String(a.at)))
}
export function aiAnswer(col, object, row) {
  const ev = evidenceOf(object, row), kws = aiKeywords(col.q)
  const unknown = why => ({ value: 'Unknown', unknown: true, why })
  if (col.type === 'pick') {
    for (const o of col.options || []) { const hit = ev.find(x => x.text.toLowerCase().includes(o.toLowerCase())); if (hit) return { value: o, quote: hit.text, source: hit.source, why: `The ${hit.source.kind} names ${o}.` } }
    return unknown(`No email, meeting or note names ${(col.options || []).join(', ') || 'an option'}.`)
  }
  if (!kws.length) return unknown('The question has no word to look for.')
  const score = x => kws.filter(k => x.text.toLowerCase().includes(k)).length
  const hit = ev.map(x => ({ x, n: score(x) })).filter(y => y.n > 0).sort((a, b) => b.n - a.n)[0]?.x
  if (!hit) return unknown(`No email, meeting or note mentions ${kws.join(' or ')}.`)
  const k0 = kws.find(k => hit.text.toLowerCase().includes(k)), at = hit.text.toLowerCase().indexOf(k0), kw = hit.text.slice(at, at + k0.length)
  if (col.type === 'yesno') { const no = NEG.test(hit.text); return { value: no ? 'No' : 'Yes', quote: hit.text, source: hit.source, why: `The ${hit.source.kind} mentions ${kw}${no ? ' with a no' : ''}.` } }
  if (col.type === 'number') { const n = hit.text.match(/\d[\d,]*(\.\d+)?/); return n ? { value: n[0], quote: hit.text, source: hit.source, why: `The ${hit.source.kind} gives a number next to ${kw}.` } : unknown(`The ${hit.source.kind} mentions ${kw} but gives no number.`) }
  return { value: hit.text.length > 60 ? hit.text.slice(0, 57) + '...' : hit.text, quote: hit.text, source: hit.source, why: `The closest line that mentions ${kw}.` }
}

/* ---------- Stage entry rules (Proposed 22 Oct 2026; after Dreamhub's blocked move and Clarify's Loss reason on Lost) ----------
   Each open stage in data.js lists raya.need: what a deal needs to leave it. So entering a stage needs every field need of the
   stages before it; Closed Won needs all of them. Only needs that are deal fields block (Next step, Amount, Close date); contact
   roles and qualification notes stay as brief reminders. Closed Lost always asks for a loss reason. */
const NEED_FIELD = { nextStep: 'NextStep', amount: 'Amount', close: 'CloseDate' }
const OPEN = OPPORTUNITY_STAGES.filter(s => !s.IsClosed)
export const LOSS_REASONS = ['Price', 'Timing', 'Competitor', 'No decision', 'Other']
function entryFieldsOf(stage) {
  const i = OPEN.findIndex(s => s.MasterLabel === stage)
  const before = stage === CLOSED_WON ? OPEN : i > 0 ? OPEN.slice(0, i) : []
  return [...new Set(before.flatMap(s => s.raya?.need || []).map(n => NEED_FIELD[n]).filter(Boolean))].map(k => fieldOf('deal', k))
}
const blank = (f, v) => v == null || v === '' || (f.type === 'currency' && !(Number(v) > 0))
// What a move needs before it can happen: { fields: [field], loss: bool }. null when the move can go ahead now.
export function stageGate(row, stage) {
  if (!stage || stage === row.StageName) return null
  const fields = entryFieldsOf(stage).filter(f => blank(f, getPath(row, f.key)))
  const loss = stage === CLOSED_LOST
  return fields.length || loss ? { fields, loss } : null
}
