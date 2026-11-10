/* Two-way CRM sync (Proposed, 19 Oct 2026, closing the gap in research/unify-capability-gap.md). Pure: data.js, model.js, admin.js.
   Works for the 1 CRM in use (appFor 'crm'): Salesforce or HubSpot have their own object names; any other CRM shows the Salesforce names.
   - Into Raya: changes people made in the CRM since the last sync. The prototype has no CRM, so they come from CRM_CHANGES below (Demo),
     built from the open deals in state so they always point at real records. Each Sync now pulls the next round. A change lands on the
     deal with a line in its activity ('Changed in Salesforce by Taylor Reed'). It never goes back out: it is not a Raya edit.
   - Out of Raya: approved writes. For Salesforce they are the admin audit log. For other CRMs they are approved CRM updates while
     write-back is on. Nothing writes without an approval (the admin rules still apply).
   - Conflicts: a CRM change to a field that Raya has a pending update for. The rule per CRM picks: 'ask' (the default) holds it for a
     person, 'crm' takes the CRM value and withdraws Raya's update, 'raya' keeps Raya's update waiting for approval.
   - Matching: accounts by website domain, people by email. Raya never merges records. It lists what looks like a duplicate.
   state.crmSync: { lastAt, round, every: 15, rule: 'ask' | 'crm' | 'raya', log: [{ id, at, dir: 'in', app, recordId, recordName, field, from, to, by, status: 'applied' | 'conflict' | 'kept-crm' | 'kept-raya' }] }. */
import { ACCOUNTS, CONTACTS, LEADS, USERS } from './data'
import { displayName, newId, newChange, openStageOf } from './model'
import { appFor } from './connect'
import { adminOf, fieldLabel, sfOn } from './admin'

export const SYNC_EVERY = 15 // minutes, the polling interval shown to the user. Proposed, <TBD: source>.
export const syncOf = s => ({ lastAt: null, round: 0, rule: 'ask', log: [], ...(s.crmSync || {}) })
export const crmName = s => appFor(s, 'crm') || null
export const crmOn = s => { const c = crmName(s); return !!c && s.conn?.[c]?.status === 'connected' }
export const writeBackOn = s => { const c = crmName(s); return !!c && !!s.conn?.[c]?.writeBack }

// What each Raya record is called in the CRM, and which way it syncs.
const OBJECTS = {
  // Left: Raya's name (src/crm.js OBJECTS). Right: the CRM's own name, as its admins know it (9 Nov 2026, 1 name per object).
  Salesforce: [['Company', 'Account'], ['Person', 'Contact'], ['Lead', 'Lead'], ['Deal', 'Opportunity'], ['Activity', 'Task and Event']],
  HubSpot: [['Company', 'Company'], ['Person', 'Contact'], ['Lead', 'Contact (lifecycle stage Lead)'], ['Deal', 'Deal'], ['Activity', 'Engagement']],
}
export function objectMap(s) {
  const c = crmName(s), list = OBJECTS[c] || OBJECTS.Salesforce, wb = writeBackOn(s)
  return list.map(([raya, crm]) => ({ raya, crm, dir: wb && raya !== 'Company' ? 'both' : 'in' }))
}
// HubSpot deal stages to Raya stages: shown so the admin can check them. Default pipeline names, as HubSpot ships them.
export const HUBSPOT_STAGES = [['Appointment scheduled', 'Discovery'], ['Qualified to buy', 'Qualification'], ['Presentation scheduled', 'Demo'],
  ['Decision maker bought-in', 'Proposal'], ['Contract sent', 'Negotiation'], ['Closed won', 'Closed Won'], ['Closed lost', 'Closed Lost']]

/* ---------- Matching and duplicates ---------- */
const domainOf = url => String(url || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
export function duplicates() {
  const out = []
  const byDomain = new Map()
  for (const a of ACCOUNTS) { const d = domainOf(a.Website); if (d) byDomain.set(d, [...(byDomain.get(d) || []), a]) }
  for (const [d, list] of byDomain) if (list.length > 1) out.push({ kind: 'Companies with the same domain', key: d, names: list.map(a => a.Name) })
  const contactEmails = new Map(CONTACTS.filter(c => c.Email).map(c => [c.Email.toLowerCase(), c]))
  for (const l of LEADS) { const c = l.Email && contactEmails.get(l.Email.toLowerCase()); if (c) out.push({ kind: 'Lead that is already a contact', key: l.Email, names: [displayName(l), displayName(c)] }) }
  return out
}
export const matchCounts = () => ({ accounts: ACCOUNTS.filter(a => domainOf(a.Website)).length, accountsAll: ACCOUNTS.length, people: [...CONTACTS, ...LEADS].filter(p => p.Email).length, peopleAll: CONTACTS.length + LEADS.length })

/* ---------- Changes from the CRM (Demo) ---------- */
const addDays = (ymdStr, k) => { const d = new Date((ymdStr || new Date().toISOString().slice(0, 10)) + 'T12:00:00'); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10) }
const STAGE_NEXT = { Discovery: 'Qualification', Qualification: 'Demo', Demo: 'Proposal', Proposal: 'Negotiation' }
// Round k of changes, from the open deals in state. Each round touches different deals. Empty when there is nothing left to pull.
function crmChanges(s, round) {
  const open = (s.opps || []).filter(o => !o.IsClosed), others = USERS.filter(u => u.Id !== s.user.Id)
  const by = i => others[i % Math.max(1, others.length)]?.Name || 'A teammate'
  const pending = (s.reviewItems || []).filter(u => u.status === 'pending' && u.whatId && ['CloseDate', 'StageName', 'NextStep'].includes(u.field))
  if (round === 0) {
    const out = []
    // 1 change that collides with a pending Raya update, when there is one: the conflict case.
    const u = pending[0], o = u && open.find(x => x.Id === u.whatId)
    if (o) out.push({ recordId: o.Id, recordName: o.Name, field: u.field, from: o[u.field] ?? null, to: u.field === 'CloseDate' ? addDays(o.CloseDate, 21) : u.field === 'StageName' ? (STAGE_NEXT[openStageOf(o)] || openStageOf(o)) : 'Waiting on procurement', by: by(0) })
    const rest = open.filter(x => x.Id !== o?.Id)
    if (rest[0]) out.push({ recordId: rest[0].Id, recordName: rest[0].Name, field: 'NextStep', from: rest[0].NextStep ?? null, to: 'Send the security pack before Friday', by: by(1) })
    if (rest[1]) out.push({ recordId: rest[1].Id, recordName: rest[1].Name, field: 'CloseDate', from: rest[1].CloseDate ?? null, to: addDays(rest[1].CloseDate, 7), by: by(0) })
    return out
  }
  if (round === 1) {
    const rest = open.filter(x => STAGE_NEXT[openStageOf(x)]).slice(-1)
    return rest.map(o => ({ recordId: o.Id, recordName: o.Name, field: 'StageName', from: o.StageName, to: STAGE_NEXT[openStageOf(o)], by: by(1) }))
  }
  return []
}

const patchOpp = (s, c, app) => ({ ...s, opps: s.opps.map(o => o.Id !== c.recordId ? o : { ...o, [c.field]: c.to,
  ...(c.field === 'StageName' ? { LastStageChangeDate: new Date().toISOString() } : {}),
  activity: [newChange({ whatId: o.Id, ownerId: null, field: c.field, oldValue: c.from, newValue: c.to, text: `${fieldLabel(c.field)} changed in ${app} by ${c.by}` }), ...(o.activity || [])] }) })

/* Sync now: pulls the next round. Applies each change, or holds it as a conflict when Raya has a pending update on that field,
   resolved by the rule. */
export function syncNow(s) {
  const app = crmName(s), S = syncOf(s), at = new Date().toISOString()
  if (!crmOn(s)) return s
  const list = crmChanges(s, S.round)
  let n = s
  const log = []
  for (const c of list) {
    const u = (n.reviewItems || []).find(x => x.status === 'pending' && x.whatId === c.recordId && x.field === c.field)
    const e = { id: newId('syn'), at, dir: 'in', app, ...c, reviewItemId: u?.id || null }
    if (!u) { n = patchOpp(n, c, app); log.push({ ...e, status: 'applied' }) }
    else if (S.rule === 'crm') { n = resolveWith(patchOpp(n, c, app), u.id, 'crm'); log.push({ ...e, status: 'kept-crm' }) }
    else if (S.rule === 'raya') log.push({ ...e, status: 'kept-raya' })
    else log.push({ ...e, status: 'conflict' })
  }
  return { ...n, crmSync: { ...S, lastAt: at, round: S.round + (list.length ? 1 : 0), log: [...log, ...S.log].slice(0, 200) } }
}
// Withdraws Raya's pending update when the CRM value wins.
function resolveWith(s, reviewItemId, side) {
  return side !== 'crm' ? s : { ...s, reviewItems: (s.reviewItems || []).map(u => u.id === reviewItemId ? { ...u, status: 'skipped', decidedAt: new Date().toISOString(), why: 'The CRM changed this field. Its value was kept.' } : u) }
}
// A person picks a side on 1 conflict.
export function resolveConflict(s, id, side) {
  const S = syncOf(s), e = S.log.find(x => x.id === id)
  if (!e || e.status !== 'conflict') return s
  let n = side === 'crm' ? resolveWith(patchOpp(s, e, e.app), e.reviewItemId, 'crm') : s
  return { ...n, crmSync: { ...S, log: S.log.map(x => x.id === id ? { ...x, status: side === 'crm' ? 'kept-crm' : 'kept-raya', decidedAt: new Date().toISOString() } : x) } }
}

// Writes out of Raya, newest first: the Salesforce audit log, or approved CRM updates while write-back is on.
export function outbound(s) {
  if (sfOn(s)) return adminOf(s).audit.map(a => ({ id: a.id, at: a.createdAt, recordName: a.recordName, field: a.field, to: a.newValue, env: a.env }))
  if (!writeBackOn(s)) return []
  return (s.reviewItems || []).filter(u => u.status === 'applied').map(u => ({ id: u.id, at: u.decidedAt, recordName: (s.opps || []).find(o => o.Id === u.whatId)?.Name || 'A deal', field: u.field, to: u.appliedValue ?? u.value }))
}
export const conflicts = s => syncOf(s).log.filter(x => x.status === 'conflict')
