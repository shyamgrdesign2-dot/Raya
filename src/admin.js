/* Salesforce Admin console (Proposed, docs/salesforce-admin-review.md, decisions of 15 Oct 2026).
   Pure module: roles, the org connection, access, field mapping, write rules, the kill switch, the Team queue and the audit log.
   State lives in state.admin (AdminSettings, DATA_MODEL section 4). The store runs every action through withAdmin (below):
   'adm*' actions are handled here, and the actions that write to Salesforce are gated, queued or logged here.
   Rules: 1 integration user per workspace. Every write to Salesforce needs an approval. No field auto-applies.
   Imports data.js, model.js, time.js and connect.js only, never the store, a page or teammates.js (teammates.js imports outbound.js). */
import { RevOps } from './revops/RevOps'
import { runCommand } from './revops/commands'
import { leadSubjects } from './teamSetup'
import { CLOSED_LOST, CLOSED_WON, CURRENT_USER_ID, SHARED_OWNER_ID, STAGES, USERS } from './data'
import { newId, openStageOf, roleOf as contactRoleOf, whoName } from './model'
import { daysAgo, isToday, now } from './time'
import { appFor, peerOf } from './connect'

/* ---------- Demo values: the 1 place for the console's made-up org facts ---------- */
// None of these come from a real org. Real limits depend on the customer's edition and licences: <TBD: customer org>.
export const DEMO_ORG = {
  apiUsedToday: 1240, // Demo: API calls the org used today before Raya's writes. Raya's own writes add 1 each.
  apiDailyLimit: 100000, // Demo: the org's 24-hour API request limit.
  integrationUser: 'raya-integration@yourcompany.com', // Demo: the integration user Raya runs as.
  instance: { production: 'yourcompany.my.salesforce.com', sandbox: 'yourcompany--uat.sandbox.my.salesforce.com' }, // Demo
  recordTypes: ['New Business', 'Renewal', 'Upsell'], // Demo: Opportunity record types in the org.
  // Salesforce's default Opportunity stage picklist values (a Demo org that never changed them).
  sfStages: ['Prospecting', 'Qualification', 'Needs Analysis', 'Value Proposition', 'Id. Decision Makers', 'Perception Analysis', 'Proposal/Price Quote', 'Negotiation/Review', CLOSED_WON, CLOSED_LOST],
  // Demo: the org's users. Emails are made up for this sample org.
  sfUsers: [['Ben', 'ben@raya.ai'], ['Alex Morgan', 'alex.morgan@raya.ai'], ['Taylor Reed', 'taylor.reed@raya.ai'], ['Jordan Blake', 'jordan.blake@raya.ai'], ['Casey Nolan', 'casey.nolan@raya.ai'], ['Riley Parker', 'riley.parker@raya.ai']]
    .map(([Name, Email], i) => ({ Id: '005SFDEMO000000' + (i + 1) + 'AA', Name, Email })),
  // Demo: fields the org requires on create or by validation rule, and Raya's default for each.
  required: [['Opportunity', 'Amount', 'skip'], ['Opportunity', 'CloseDate', 'fill'], ['Task', 'ActivityDate', 'fill'], ['Lead', 'Company', 'fill']],
}
// The sample-org stage each default value maps to, before the admin changes anything. Closed stages map to themselves.
const STAGE_GUESS = { Prospecting: 'Lead Staging', Qualification: 'Discovery', 'Needs Analysis': 'Discovery', 'Value Proposition': 'Evaluation', 'Id. Decision Makers': 'Evaluation', 'Perception Analysis': 'Evaluation', 'Proposal/Price Quote': 'Proposal', 'Negotiation/Review': 'Negotiation', [CLOSED_WON]: CLOSED_WON, [CLOSED_LOST]: CLOSED_LOST }
export const RAYA_STAGES = [...STAGES, CLOSED_WON, CLOSED_LOST]

/* ---------- Roles ---------- */
export const ROLES = [
  { id: 'admin', label: 'Admin', desc: 'Connects Salesforce, sets the rules.' },
  { id: 'manager', label: 'Manager', desc: 'Approves team updates, hires shared agents.' },
  { id: 'member', label: 'Member', desc: 'Hires own agents, approves own drafts.' },
]
export const ROLE_LABEL = Object.fromEntries(ROLES.map(r => [r.id, r.label]))
const RANK = { member: 1, manager: 2, admin: 3 }
// Who must approve a write: the rep (anyone, their own approval), a manager (manager or admin) or an admin. No auto-apply option exists.
export const APPROVERS = [{ id: 'rep', label: 'The rep' }, { id: 'manager', label: 'A manager' }, { id: 'admin', label: 'An admin' }]
const NEED = { rep: 1, manager: 2, admin: 3 }
export const canApprove = (role, approver) => (RANK[role] || 1) >= (NEED[approver] || 1)
export const NEEDS_TEXT = { rep: "Needs the rep's approval", manager: "Needs a manager's approval", admin: "Needs an admin's approval" }

/* ---------- Objects and fields ---------- */
export const SF_OBJECTS = [
  { id: 'Account', fields: ['Name', 'Website', 'Industry', 'NumberOfEmployees', 'OwnerId'] },
  { id: 'Contact', fields: ['FirstName', 'LastName', 'Email', 'Title', 'AccountId', 'OwnerId'] },
  { id: 'Lead', fields: ['FirstName', 'LastName', 'Company', 'Email', 'Title', 'Status', 'OwnerId'] },
  { id: 'Opportunity', fields: ['Name', 'StageName', 'Amount', 'CloseDate', 'NextStep', 'Description', 'OwnerId'] },
  { id: 'OpportunityContactRole', fields: ['ContactId', 'Role', 'IsPrimary'] },
  { id: 'Task', fields: ['Subject', 'Status', 'ActivityDate', 'TaskSubtype', 'WhoId', 'WhatId'] },
  { id: 'Event', fields: ['Subject', 'StartDateTime', 'EndDateTime', 'WhoId', 'WhatId'] },
]
const FIELD_LABEL = { StageName: 'Stage', CloseDate: 'Close date', NextStep: 'Next step', OwnerId: 'Owner', AccountId: 'Company', ContactId: 'Person', IsPrimary: 'Primary', NumberOfEmployees: 'Employees',
  ActivityDate: 'Due date', TaskSubtype: 'Type', WhoId: 'Person', WhatId: 'Related to', StartDateTime: 'Start', EndDateTime: 'End', FirstName: 'First name', LastName: 'Last name' }
export const fieldLabel = f => FIELD_LABEL[f] || f
// Raya's name for each CRM object (9 Nov 2026, 1 name per object, src/crm.js OBJECTS). The id stays the CRM's API name.
const RAYA_NAME = { Account: 'Company', Contact: 'Person', Opportunity: 'Deal', OpportunityContactRole: 'Deal role' }
export const objectLabel = o => RAYA_NAME[o] || o

/* ---------- AdminSettings (state.admin) ---------- */
// AccessRule per object: { read, write, fields: { [field]: { read, write } } }. Default: read on, write off (read-only).
// Raya reads all 7 objects today, so read stays on and nothing the app reads breaks.
const freshAccess = () => Object.fromEntries(SF_OBJECTS.map(o => [o.id, { read: true, write: false, fields: Object.fromEntries(o.fields.map(f => [f, { read: true, write: false }])) }]))
// WriteRule per field: 'Object.Field' -> 'rep' | 'manager' | 'admin'. Missing means 'rep'.
// Owner mapping: Salesforce User Id -> Raya User Id, matched by email, else by the same name (marked to check).
function guessOwners(roster) {
  const users = roster.map(id => USERS.find(u => u.Id === id)).filter(Boolean)
  return Object.fromEntries(DEMO_ORG.sfUsers.map(su => {
    const byEmail = users.find(u => u.Email && u.Email.toLowerCase() === su.Email.toLowerCase())
    const byName = !byEmail && users.find(u => u.Name === su.Name)
    return [su.Id, byEmail ? { userId: byEmail.Id, by: 'email' } : byName ? { userId: byName.Id, by: 'name' } : { userId: null, by: null }]
  }))
}
const freshMapping = roster => ({
  stages: { ...STAGE_GUESS }, owners: guessOwners(roster), recordTypes: Object.fromEntries(DEMO_ORG.recordTypes.map(r => [r, true])),
  required: Object.fromEntries(DEMO_ORG.required.map(([o, f, p]) => [o + '.' + f, p])), confirmedAt: null,
})
// The repeat seed is Ben's team: Ben (Admin), Taylor Reed (Manager, owns the shared teammates), the rest Members. A new workspace is its first user, an Admin.
const SEED_ROLES = () => Object.fromEntries(USERS.map(u => [u.Id, u.Id === CURRENT_USER_ID ? 'admin' : u.Id === SHARED_OWNER_ID ? 'manager' : 'member']))
export function freshAdmin(stage = 'repeat', userId = CURRENT_USER_ID) {
  const roles = stage === 'repeat' ? SEED_ROLES() : { [userId]: 'admin' }
  const repeat = stage === 'repeat'
  return {
    id: newId('adm'), createdAt: now(), roles, viewAs: null,
    // org: the 1 Salesforce connection for the workspace. The repeat seed connected it 45 days ago, in production (data.js SEED_CONN).
    org: repeat ? { env: 'production', connectedAt: daysAgo(45), connectedBy: CURRENT_USER_ID, user: DEMO_ORG.integrationUser } : null,
    access: freshAccess(), accessAt: null, mapping: freshMapping(Object.keys(roles)), rules: {},
    paused: { on: false, at: null, by: null },
    // setup: the admin onboarding checklist. An org already in production (old blobs, the repeat seed) skips it.
    setup: { doneAt: repeat ? daysAgo(45) : null, test: null, auditSeenAt: null },
    audit: [], queue: [], requests: [], events: [],
  }
}
// Old blobs (before the console) load with: Ben as Admin, kill switch off, production, read-only access. Saved parts merge over the defaults.
export function loadAdmin(saved, n) {
  const stage = n.stage === 'new' ? 'new' : 'repeat', f = freshAdmin(stage, n.user?.Id)
  const a = saved?.admin && typeof saved.admin === 'object' ? saved.admin : null
  if (!a) {
    const sf = n.conn?.Salesforce, on = sf && sf.status !== 'admin'
    return { ...f, org: on ? { env: 'production', connectedAt: sf.connectedAt || f.createdAt, connectedBy: sf.ownerId || n.user?.Id, user: DEMO_ORG.integrationUser } : null, setup: { ...f.setup, doneAt: on ? sf.connectedAt || f.createdAt : f.setup.doneAt } }
  }
  const access = { ...f.access }
  for (const o of SF_OBJECTS) { const x = a.access?.[o.id]; if (x) access[o.id] = { ...f.access[o.id], ...x, fields: { ...f.access[o.id].fields, ...(x.fields || {}) } } }
  const arr = k => Array.isArray(a[k]) ? a[k] : []
  return { ...f, ...a, roles: { ...(a.roles || f.roles) }, access, mapping: { ...f.mapping, ...(a.mapping || {}) }, rules: { ...(a.rules || {}) },
    paused: { ...f.paused, ...(a.paused || {}) }, setup: { ...f.setup, ...(a.setup || {}) }, audit: arr('audit'), queue: arr('queue'), requests: arr('requests'), events: arr('events') }
}
export const adminOf = s => s.admin || freshAdmin(s.stage, s.user?.Id)
/* Teams, territories, quotas and lead routing (src/revops, 11 Nov 2026). The stored model is admin.team; every signed-in person
   is a member of it. 1 RevOps per admin slice, so a screen that asks twice gets the same object. */
const REV = new WeakMap()
export const revOf = s => { const A = adminOf(s); if (!REV.has(A)) REV.set(A, new RevOps(A.team, now()).withPeople(roster(s))); return REV.get(A) }
/* Did a lead's routed owner reach the CRM? { written, text }. Read from the audit log, so it stays true after an Undo there.
   Not written: the reason the gate gives now, or that the owner cannot sign in, or that the write waits for approval. */
export function leadWrite(s, x) {
  const m = revOf(s).get('member', x.memberId), last = adminOf(s).audit.find(e => e.object === 'Lead' && e.field === 'OwnerId' && e.recordId === x.id)
  if (last && m && last.newValue === m.name) return { written: true, text: `Owner written to Salesforce${last.env === 'sandbox' ? ' (sandbox)' : ''}` }
  if (!m?.userId) return { written: false, text: `In Raya only. ${m?.name || 'The owner'} has no Salesforce user.` }
  if (adminOf(s).queue.some(q => q.status === 'pending' && q.object === 'Lead' && q.field === 'OwnerId' && q.recordId === x.id)) return { written: false, text: 'In Raya. The owner change waits for approval.' }
  const g = gate(s, 'Lead', 'OwnerId'), why = g.why ? g.why[0].toUpperCase() + g.why.slice(1) : 'The owner change was undone in the audit log.'
  return { written: false, text: `In Raya only. ${why}` }
}
// The signed-in user's role. viewAs is the prototype-only 'Switch role' (it never changes the saved role).
export const realRole = s => adminOf(s).roles?.[s.user?.Id] || 'member'
export const roleOf = s => adminOf(s).viewAs || realRole(s)
export const isAdmin = s => roleOf(s) === 'admin'
export const roster = s => Object.keys(adminOf(s).roles || {}).map(id => USERS.find(u => u.Id === id) ? { ...USERS.find(u => u.Id === id), ...(id === s.user?.Id ? { Name: s.user.Name, Email: s.user.Email } : {}) } : null).filter(Boolean)
export const userName = (s, id) => id === s.user?.Id ? s.user.Name : USERS.find(u => u.Id === id)?.Name || 'Someone'
export const adminNames = s => roster(s).filter(u => adminOf(s).roles[u.Id] === 'admin').map(u => u.Name)

/* ---------- The org ---------- */
export const sfOn = s => appFor(s, 'crm') === 'Salesforce' && s.conn?.Salesforce?.status === 'connected'
export const envOf = s => adminOf(s).org?.env || 'production'
export const inSandbox = s => sfOn(s) && envOf(s) === 'sandbox'
export const paused = s => !!adminOf(s).paused?.on
export const apiUsed = s => DEMO_ORG.apiUsedToday + adminOf(s).audit.filter(e => isToday(e.createdAt)).length

/* gate(s, object, field): may Raya write this field to Salesforce now? { sf, ok, paused, approver, why }.
   ok false and sf true: the write is not offered, and why says so. Raya-only edits still apply in Raya. */
export function gate(s, object, field) {
  if (!sfOn(s)) return { sf: false, ok: false, why: 'Salesforce is not connected, so this stays in Raya.' }
  const A = adminOf(s), acc = A.access?.[object], f = acc?.fields?.[field], what = `${fieldLabel(field)} on ${objectLabel(object)}`
  if (!s.conn.Salesforce.writeBack) return { sf: true, ok: false, why: 'Write-back to Salesforce is off. Raya only reads it.' }
  if (!acc?.read || !acc?.write) return { sf: true, ok: false, why: `your admin keeps ${objectLabel(object)} read-only.` }
  if (!f?.write) return { sf: true, ok: false, why: `${what} is read-only for Raya. Your admin sets this in Access.` }
  const approver = A.rules?.[object + '.' + field] || 'rep'
  if (A.paused?.on) return { sf: true, ok: false, paused: true, approver, why: 'Writes to Salesforce are paused by your admin.' }
  return { sf: true, ok: true, approver }
}

/* What a toast adds about a deal edit's Salesforce side (VQA 15 Oct 2026), read before the edit is dispatched. Same rule as propose:
   the gate, then whether this role may approve. '' when there is nothing to add: no Salesforce, or a write that goes straight through.
   Kept in Raya (Access, write-back off, the kill switch) it says why; waiting for a manager or an admin, it says so. */
const NEEDS_WHOSE = { rep: "the rep's", manager: "a manager's", admin: "an admin's" }
function writeNote(s, object, field) {
  const g = gate(s, object, field)
  if (!g.sf) return ''
  if (!g.ok) return `Not written to Salesforce: ${g.why}`
  return canApprove(roleOf(s), g.approver) ? '' : `The Salesforce update needs ${NEEDS_WHOSE[g.approver]} approval.`
}
// 'Stage set to Proposal' to 'Stage set to Proposal in Raya. The Salesforce update needs a manager's approval.' when it waits.
export const editToast = (s, base, object, field) => { const w = writeNote(s, object, field); return w ? `${base} in Raya. ${w}` : base }

/* 'Write back to CRM' on a deal's risks (VQA 15 Oct 2026): notes and risks go to Opportunity.Description, gated like every write.
   { mode, toast }: 'blocked' nothing is written (why); 'team' it waits in the Team queue; 'write' it is written and logged;
   'other' a CRM that is not Salesforce, written as before. */
export function writeBackGate(s, crm) {
  if (crm !== 'Salesforce') return { mode: 'other', toast: `Written back to ${crm}` }
  const g = gate(s, 'Opportunity', 'Description')
  if (!g.ok) return { mode: 'blocked', toast: `Not written to Salesforce: ${g.why}` }
  if (!canApprove(roleOf(s), g.approver)) return { mode: 'team', approver: g.approver, toast: `Notes and risks saved in Raya. The Salesforce update needs ${NEEDS_WHOSE[g.approver]} approval.` }
  return { mode: 'write', toast: `Written back to Salesforce${envOf(s) === 'sandbox' ? ' (sandbox)' : ''}` }
}

/* ---------- Writes ---------- */
// A write: { object, op ('update' | 'create'), recordId, recordName, field, oldValue, newValue, teammateId }.
const label = v => v == null || v === '' ? 'empty' : String(v)
const addEvent = (A, kind, by, text) => ({ ...A, events: [{ id: newId('ade'), createdAt: now(), kind, by, text }, ...(A.events || [])].slice(0, 200) })
const put = (s, A) => ({ ...s, admin: A })
// AuditEntry (aud_). result: 'success' (writes are simulated, so every one succeeds) | 'failed'. env: where it went.
function addAudit(s, w, x) {
  const A = adminOf(s)
  const e = { id: newId('aud'), createdAt: now(), env: envOf(s), op: w.op || 'update', object: w.object, recordId: w.recordId, recordName: w.recordName, field: w.field,
    oldValue: w.oldValue ?? null, newValue: w.newValue ?? null, teammateId: w.teammateId || null, requestedBy: x.requestedBy || s.user.Id, approvedBy: x.approvedBy || s.user.Id,
    result: 'success', undoOf: x.undoOf || null, test: !!x.test }
  return put(s, { ...A, audit: [e, ...A.audit].slice(0, 1000) })
}
// WriteRequest (wrq_): a write that waits in Review > Team for a manager or an admin.
function addQueue(s, w, approver, extra = {}) {
  const A = adminOf(s)
  const q = { id: newId('wrq'), createdAt: now(), status: 'pending', approver, requestedBy: s.user.Id, op: w.op || 'update', object: w.object, recordId: w.recordId, recordName: w.recordName,
    field: w.field, oldValue: w.oldValue ?? null, newValue: w.newValue ?? null, teammateId: w.teammateId || null, ...extra }
  return put(s, { ...A, queue: [q, ...A.queue] })
}
const closeQueue = (s, pred, status, by) => {
  const A = adminOf(s)
  if (!A.queue.some(q => q.status === 'pending' && pred(q))) return s
  return put(s, { ...A, queue: A.queue.map(q => q.status === 'pending' && pred(q) ? { ...q, status, decidedAt: now(), decidedBy: by || s.user.Id } : q) })
}
// The rep made this change in Raya (their own approval). Written now when the rule lets their role approve, else it waits in the Team queue.
function propose(s, w) {
  const g = gate(s, w.object, w.field)
  if (!g.ok) return s
  return canApprove(roleOf(s), g.approver) ? addAudit(s, w, {}) : addQueue(s, w, g.approver)
}

// The write a CRM review item makes. Stage and close date are Opportunity fields; a role is OpportunityContactRole.Role.
function itemWrite(s, u, value = u.value) {
  const o = (s.opps || []).find(x => x.Id === u.whatId)
  if (u.field === 'Role') {
    const r = o?.contactRoles?.find(x => x.ContactId === u.whoId)
    return { object: 'OpportunityContactRole', op: r ? 'update' : 'create', recordId: r?.Id || null, recordName: `${whoName(u.whoId)} on ${o?.Name || 'a deal'}`, field: 'Role', oldValue: r ? contactRoleOf(r) : null, newValue: value, teammateId: 'gagan' }
  }
  return { object: 'Opportunity', op: 'update', recordId: o?.Id, recordName: o?.Name || 'Deal', field: u.field, oldValue: u.field === 'StageName' ? openStageOf(o) : o?.CloseDate ?? null, newValue: value, teammateId: 'gagan' }
}
const pendingFor = (s, itemId) => adminOf(s).queue.find(q => q.status === 'pending' && q.reviewItemId === itemId)

/* What Approve does on a CRM update card, for the card and the store (1 rule). mode:
   'write' approves and writes to Salesforce; 'raya' updates Raya only (why says so); 'team' sends it to the Team queue;
   'waiting' it already waits there; 'paused' writes are paused, so Approve is blocked. */
export function updateGate(s, u, value = u.value) {
  const w = itemWrite(s, u, value), g = gate(s, w.object, w.field)
  if (g.paused) return { mode: 'paused', note: g.why }
  if (!g.ok) return { mode: 'raya', note: g.sf ? `Not written to Salesforce: ${g.why}` : '' }
  if (pendingFor(s, u.id) && !canApprove(roleOf(s), g.approver)) return { mode: 'waiting', note: `${NEEDS_TEXT[g.approver]}. It waits in the Team queue.` }
  if (!canApprove(roleOf(s), g.approver)) return { mode: 'team', note: `${NEEDS_TEXT[g.approver]}. Approve sends it to the Team queue.` }
  return { mode: 'write', note: `Approving writes this to Salesforce${envOf(s) === 'sandbox' ? ' (sandbox)' : ''}. It is logged.` }
}

/* ---------- Admin actions ---------- */
const OPP_FIELDS = ['StageName', 'Amount', 'CloseDate', 'OwnerId', 'NextStep', 'Description']
// The 3 sample writes of the sandbox test: 3 teammates on sample records. Values are sample text, written to the sandbox only.
const TEST_WRITES = s => {
  const o = (s.opps || []).find(x => !x.IsClosed) || null
  return [
    { teammateId: 'gagan', object: 'Opportunity', op: 'update', recordId: o?.Id || null, recordName: o?.Name || 'Sample deal', field: 'NextStep', oldValue: o?.NextStep || null, newValue: 'Sample: confirm the pilot date' },
    { teammateId: 'neel', object: 'Event', op: 'create', recordId: null, recordName: 'Sample meeting', field: 'Subject', oldValue: null, newValue: 'Sample: discovery call' },
    { teammateId: 'arjun', object: 'Task', op: 'create', recordId: null, recordName: 'Sample task', field: 'Subject', oldValue: null, newValue: 'Sample: fill the missing next step' },
  ]
}
/* Admin-only actions (11 Nov 2026, RBAC test finding 1). The rule lives here, where the action runs, not only on the page that draws
   the control. Anyone may ask for a connection (admAsk), mark the log seen, and act on the Team queue, which has its own rule.
   "View as" is the real admin's own switch. Every other 'adm' action needs the Admin role, as it is acting now. */
const OPEN_ACTIONS = ['admAsk', 'admSeen', 'admQueueApprove', 'admQueueSkip', 'admRole', 'admRecords']
function adminCore(s, a, core) {
  const A = adminOf(s), me = s.user.Id
  if (a.type === 'admViewAs' ? realRole(s) !== 'admin' : !OPEN_ACTIONS.includes(a.type) && roleOf(s) !== 'admin') return s
  switch (a.type) {
    // { userId, role }: Settings > Team members (Admin only). The last real admin cannot step down.
    case 'admRole': {
      if (realRole(s) !== 'admin' && roleOf(s) !== 'admin') return s
      const admins = Object.values(A.roles).filter(r => r === 'admin').length
      if (A.roles[a.userId] === 'admin' && a.role !== 'admin' && admins <= 1) return s
      return put(s, addEvent({ ...A, roles: { ...A.roles, [a.userId]: a.role } }, 'role', me, `${userName(s, a.userId)} is now ${ROLE_LABEL[a.role]}`))
    }
    case 'admViewAs': return put(s, { ...A, viewAs: a.role && a.role !== realRole(s) ? a.role : null })
    // { cmd: { name, fields } }: the 1 write into the team model (revops/commands.js), from a form or the chat. Admin only (the check
    // above). A command that cannot run changes nothing. Logged.
    case 'admTeam': {
      const rev = revOf(s), out = runCommand(rev, a.cmd, now(), { subjects: leadSubjects() }); if (!out) return s
      let n = put(s, addEvent({ ...A, team: out.team }, 'team', me, out.text))
      /* Routing changes who owns a lead, so each change is also a write of Lead.OwnerId through the same gate as every other write
         (11 Nov 2026): Access, write-back, the approval rule and the kill switch. A gate that is closed leaves the assignment in
         Raya, and the routing page says why (leadWrite). Only a member who signs in can own a record in the CRM. */
      const was = rev.data.assignments, is = out.team.assignments, owner = x => x && out.team.members[x.memberId]?.userId ? out.team.members[x.memberId].name : null
      for (const id of new Set([...Object.keys(was), ...Object.keys(is)])) { if (was[id]?.memberId === is[id]?.memberId || owner(was[id]) === owner(is[id])) continue
        n = propose(n, { object: 'Lead', op: 'update', recordId: id, recordName: (is[id] || was[id]).name, field: 'OwnerId', oldValue: owner(was[id]), newValue: owner(is[id]), teammateId: null }) }
      return n
    }
    // { env }: connect Salesforce once for the workspace as the integration user (simulated sign-in).
    case 'admConnect': {
      const n = core(s, { type: 'connectResult', name: 'Salesforce', outcome: 'connected', replace: peerOf(s, 'Salesforce') })
      const B = adminOf(n)
      return put(n, addEvent({ ...B, org: { env: a.env, connectedAt: now(), connectedBy: me, user: DEMO_ORG.integrationUser }, requests: B.requests.map(r => r.status === 'open' ? { ...r, status: 'done', doneAt: now() } : r) }, 'connect', me, `Connected Salesforce (${a.env})`))
    }
    case 'admEnv': {
      if (!A.org || A.org.env === a.env) return s
      const done = a.env === 'production' && !A.setup.doneAt
      return put(s, addEvent({ ...A, org: { ...A.org, env: a.env, envAt: now() }, setup: done ? { ...A.setup, doneAt: now() } : A.setup }, 'env', me, a.env === 'production' ? 'Moved to production' : 'Switched to a sandbox'))
    }
    case 'admPause': return put(s, addEvent({ ...A, paused: { on: !!a.on, at: now(), by: me } }, a.on ? 'paused' : 'resumed', me, a.on ? 'Paused all writes to Salesforce' : 'Resumed writes to Salesforce'))
    // { object, patch } or { object, field, patch }: Access. Turning an object's write off keeps its field picks for later.
    case 'admAccess': {
      const o = A.access[a.object]
      if (!o) return s
      const next = a.field ? { ...o, fields: { ...o.fields, [a.field]: { ...o.fields[a.field], ...a.patch } } } : { ...o, ...a.patch }
      // A field cannot be written unless it can be read; turning read off turns write off.
      if (a.field && a.patch.read === false) next.fields[a.field].write = false
      if (a.field && a.patch.write === true) next.fields[a.field].read = true
      if (!a.field && a.patch.read === false) next.write = false
      /* Fix (16 Oct 2026): object Write on with no field picked left every field read-only (freshAccess), so gate() refused each
         Opportunity write (stage, close date) and an approved CRM update stayed in Raya with no audit entry. Turning an object's
         Write on with no field writable now turns Write on for every field Raya reads; the admin can untick fields after. */
      if (!a.field && a.patch.write === true && !Object.values(o.fields).some(f => f.write))
        next.fields = Object.fromEntries(Object.entries(o.fields).map(([k, f]) => [k, { ...f, write: !!f.read }]))
      return put(s, addEvent({ ...A, access: { ...A.access, [a.object]: next }, accessAt: now() }, 'access', me, `${objectLabel(a.object)}${a.field ? '.' + a.field : ''}: ${Object.entries(a.patch).map(([k, v]) => `${k} ${v ? 'on' : 'off'}`).join(', ')}`))
    }
    case 'admAccessDone': return put(s, { ...A, accessAt: A.accessAt || now() })
    /* { patch: { objects?, sharing?, cascade? }, text }: record privacy (Proposed, 18 Oct 2026, Rox SECfT2o7ixY 0:36 to 0:58).
       Admins only. objects and cascade merge by key, sharing replaces the list. The rules and canSee live in access.js. */
    case 'admRecords': {
      if (roleOf(s) !== 'admin' || !a.patch) return s
      const r = A.records || {}, p = a.patch
      const next = { ...r, ...(p.objects ? { objects: { ...(r.objects || {}), ...p.objects } } : {}), ...(p.cascade ? { cascade: { ...(r.cascade || {}), ...p.cascade } } : {}), ...(Array.isArray(p.sharing) ? { sharing: p.sharing } : {}) }
      return put(s, addEvent({ ...A, records: next }, 'records', me, a.text || 'Record privacy changed'))
    }
    // { kind: 'stages' | 'owners' | 'recordTypes' | 'required', key, value }. confirm: the admin checked the mapping.
    case 'admMap': {
      const m = A.mapping, cur = m[a.kind] || {}
      const value = a.kind === 'owners' ? { userId: a.value || null, by: a.value ? 'admin' : null } : a.value
      return put(s, addEvent({ ...A, mapping: { ...m, [a.kind]: { ...cur, [a.key]: value }, confirmedAt: m.confirmedAt || now() } }, 'mapping', me, `Mapping: ${a.key}`))
    }
    case 'admMapDone': return put(s, { ...A, mapping: { ...A.mapping, confirmedAt: A.mapping.confirmedAt || now() } })
    case 'admRule': return put(s, addEvent({ ...A, rules: { ...A.rules, [a.key]: a.approver } }, 'rule', me, `${a.key}: ${APPROVERS.find(x => x.id === a.approver)?.label}`))
    // The sandbox test: each sample write is gated like a real one. Written ones land in the audit log (sandbox).
    case 'admTest': {
      if (!inSandbox(s)) return s
      let n = s; const skipped = []
      for (const w of TEST_WRITES(s)) { const g = gate(n, w.object, w.field); if (g.ok) n = addAudit(n, w, { test: true }); else skipped.push({ teammateId: w.teammateId, field: `${w.object}.${w.field}`, why: g.why }) }
      const B = adminOf(n), wrote = B.audit.length - A.audit.length
      return put(n, addEvent({ ...B, setup: { ...B.setup, test: { at: now(), wrote, skipped } } }, 'test', me, `Test run: ${wrote} written, ${skipped.length} skipped`))
    }
    case 'admSeen': return put(s, { ...A, setup: { ...A.setup, auditSeenAt: now() } })
    // A Member asks for Salesforce: 1 open request, and the connector waits on the admin.
    case 'admAsk': {
      const n = s.conn?.[a.app] ? s : core(s, { type: 'connectResult', name: a.app, outcome: 'admin' })
      const B = adminOf(n)
      if (B.requests.some(r => r.status === 'open' && r.app === a.app && r.userId === me)) return n
      return put(n, { ...B, requests: [{ id: newId('arq'), createdAt: now(), app: a.app, userId: me, status: 'open' }, ...B.requests] })
    }
    // { id, value? }: a manager or admin approves a queued write in Review > Team.
    case 'admQueueApprove': {
      const q = A.queue.find(x => x.id === a.id && x.status === 'pending')
      if (!q) return s
      const v = a.value ?? q.newValue
      if (q.reviewItemId) return withAdmin(s, { type: 'updateApprove', id: q.reviewItemId, value: v, origin: 'team', asTeam: q.id }, core)
      const g = gate(s, q.object, q.field)
      if (!g.ok || !canApprove(roleOf(s), q.approver)) return s
      let n = s
      // An edited value on a deal field also changes the deal in Raya, so Raya and Salesforce agree.
      if (q.object === 'Opportunity' && OPP_FIELDS.includes(q.field) && v !== q.newValue) n = core(n, { type: 'oppUpdate', id: q.recordId, patch: { [q.field]: v }, log: { text: `${fieldLabel(q.field)} changed to ${label(v)} on approval` } })
      n = addAudit(n, { ...q, newValue: v }, { requestedBy: q.requestedBy })
      return closeQueue(n, x => x.id === q.id, 'approved')
    }
    case 'admQueueSkip': {
      const q = A.queue.find(x => x.id === a.id && x.status === 'pending')
      // Skip (finding 4): the person who asked may withdraw it, and so may anyone who could have approved it. A peer cannot.
      if (!q || (q.requestedBy !== me && !canApprove(roleOf(s), q.approver))) return s
      const n = q.reviewItemId ? core(s, { type: 'updateSkip', id: q.reviewItemId, origin: 'team' }) : s
      return closeQueue(n, x => x.id === q.id, 'skipped')
    }
    // Undo 1 write (Admin): a reversing write, approved by this click. Only where the old value is known and the field is still writable.
    case 'admUndo': {
      const e = A.audit.find(x => x.id === a.id)
      if (!e || !undoable(s, e).ok) return s
      let n = s
      const o = (s.opps || []).find(x => x.Id === e.recordId)
      if (e.object === 'Opportunity' && o && OPP_FIELDS.includes(e.field)) n = core(n, { type: 'oppUpdate', id: o.Id, patch: { [e.field]: e.oldValue }, log: { text: `Undo: ${fieldLabel(e.field)} back to ${label(e.oldValue)}` } })
      if (e.object === 'OpportunityContactRole' && e.recordId) {
        const opp = (s.opps || []).find(x => (x.contactRoles || []).some(r => r.Id === e.recordId))
        if (opp) n = core(n, { type: 'oppUpdate', id: opp.Id, patch: { contactRoles: opp.contactRoles.map(r => r.Id === e.recordId ? { ...r, Role: e.oldValue, raya: { ...(r.raya || {}), role: undefined } } : r) }, log: { text: `Undo: role back to ${label(e.oldValue)}` } })
      }
      if (e.object === 'Task' && e.field === 'Status') {
        const opp = (s.opps || []).find(x => (x.activity || []).some(t => t.Id === e.recordId))
        if (opp) n = core(n, { type: 'oppTask', id: opp.Id, task: e.recordId })
      }
      n = addAudit(n, { ...e, teammateId: null, oldValue: e.newValue, newValue: e.oldValue }, { undoOf: e.id })
      const B = adminOf(n), undoId = B.audit[0].id
      return put(n, { ...B, audit: B.audit.map(x => x.id === e.id ? { ...x, undoneBy: undoId, undoneAt: now() } : x) })
    }
    default: return s
  }
}
// Undo needs a known old value, an update (not a create), a write not undone yet, and a field Raya may still write.
export function undoable(s, e) {
  if (e.op !== 'update' || e.oldValue == null) return { ok: false, why: 'The old value is not known, so there is nothing to put back.' }
  if (e.undoneBy) return { ok: false, why: 'Already undone.' }
  if (e.undoOf) return { ok: false, why: 'This is an undo.' }
  if (e.test || e.env !== envOf(s)) return { ok: false, why: `Written to the ${e.env}. Raya is connected to the ${envOf(s)} now.` }
  const g = gate(s, e.object, e.field)
  return g.ok ? { ok: true } : { ok: false, why: g.why }
}

/* ---------- The store's wrapper ---------- */
// Every action goes through here (store.jsx reducer). 'adm*' actions are the console's. Writes are gated, queued and logged.
export function withAdmin(s, a, core) {
  if (!s || !a) return core(s, a)
  if (typeof a.type === 'string' && a.type.startsWith('adm')) return syncOrg(s, adminCore(s, a, core))
  switch (a.type) {
    case 'updateApprove': {
      const u = (s.reviewItems || []).find(x => x.id === a.id)
      if (!u || u.status !== 'pending') return core(s, a)
      const v = a.value ?? u.value, w = itemWrite(s, u, v), g = gate(s, w.object, w.field)
      if (g.paused || (a.asTeam && !g.ok)) return s
      if (g.ok && !canApprove(roleOf(s), g.approver)) return pendingFor(s, u.id) ? s : addQueue(s, w, g.approver, { reviewItemId: u.id })
      const n = core(s, { ...a, sfWrite: g.ok })
      if (n === s) return s
      const q = pendingFor(s, u.id)
      let m = closeQueue(n, x => x.reviewItemId === u.id, 'approved')
      return g.ok ? addAudit(m, w, { requestedBy: q?.requestedBy }) : m
    }
    case 'updateSkip': return closeQueue(core(s, a), q => q.reviewItemId === a.id, 'skipped')
    // The rep's own edit on a deal. Only logged edits (a.log) are the user's; the store's internal calls never come through here.
    case 'oppUpdate': {
      const o = (s.opps || []).find(x => x.Id === a.id), n = core(s, a)
      if (n === s || !o || !a.log) return n
      const x = n.opps.find(z => z.Id === a.id), p = a.patch || {}
      let m = n
      for (const f of OPP_FIELDS) if (f in p && String(o[f] ?? '') !== String(x[f] ?? '')) m = propose(m, { object: 'Opportunity', op: 'update', recordId: o.Id, recordName: o.Name, field: f, oldValue: f === 'StageName' ? o.StageName : o[f] ?? null, newValue: x[f] ?? null })
      if (p.contactRoles) for (const r of p.contactRoles) {
        const was = (o.contactRoles || []).find(z => z.Id === r.Id), now1 = contactRoleOf(r), old = was ? contactRoleOf(was) : null
        if (now1 !== old) m = propose(m, { object: 'OpportunityContactRole', op: was ? 'update' : 'create', recordId: r.Id, recordName: `${whoName(r.ContactId)} on ${o.Name}`, field: 'Role', oldValue: old, newValue: now1 })
      }
      return m
    }
    // Notes and risks written back from a deal (writeBackGate): the activity line, then the write, gated, queued or logged.
    case 'oppWriteBack': {
      const o = (s.opps || []).find(x => x.Id === a.id), crm = appFor(s, 'crm'), g = writeBackGate(s, crm)
      if (!o || g.mode === 'blocked') return s
      const text = g.mode === 'team' ? `Notes and risks wait for ${NEEDS_WHOSE[g.approver]} approval before they go to Salesforce` : `Notes and risks written back to ${crm}`
      const n = core(s, { type: 'oppActivity', id: o.Id, item: { kind: 'system', text } })
      if (n === s || g.mode === 'other') return n
      const w = { object: 'Opportunity', op: 'update', recordId: o.Id, recordName: o.Name, field: 'Description', oldValue: o.Description ?? null, newValue: a.text, teammateId: 'gagan' }
      return g.mode === 'team' ? addQueue(n, w, g.approver) : addAudit(n, w, {})
    }
    // A task, call or email the rep logged on a deal: a new Task.
    case 'oppActivity': {
      const n = core(s, a), k = a.item?.kind
      if (n === s || !['task', 'call', 'email'].includes(k)) return n
      const o = n.opps.find(z => z.Id === a.id), t = o?.activity?.[0]
      return t ? propose(n, { object: 'Task', op: 'create', recordId: t.Id, recordName: `${t.Subject} (${o.Name})`, field: 'Subject', oldValue: null, newValue: t.Subject }) : n
    }
    case 'oppTask': {
      const o = (s.opps || []).find(z => z.Id === a.id), t = o?.activity?.find(x => x.Id === a.task), n = core(s, a)
      const t2 = n.opps.find(z => z.Id === a.id)?.activity?.find(x => x.Id === a.task)
      return n === s || !t || !t2 ? n : propose(n, { object: 'Task', op: 'update', recordId: t.Id, recordName: `${t.Subject} (${o.Name})`, field: 'Status', oldValue: t.Status, newValue: t2.Status })
    }
    // A meeting the rep asked Raya to book in chat: a new Event.
    case 'eventBook': { const n = core(s, a), e = a.event; return n === s || !e ? n : propose(n, { object: 'Event', op: 'create', recordId: e.Id, recordName: e.Subject, field: 'Subject', oldValue: null, newValue: e.Subject, teammateId: 'neel' }) }
    // An approved batch. Enroll emails are logged as Tasks; an outbound run's leads are new Leads when it wrote to Salesforce (outbound.js leadsDest).
    case 'outboundApprove': {
      const r0 = (s.runs || []).find(x => x.id === a.id), n = core(s, a)
      if (n === s || !r0) return n
      const r = n.runs.find(x => x.id === a.id), sent = (n.drafts || []).filter(d => (r.draftIds || []).includes(d.id) && d.status === 'sent' && !(s.drafts || []).find(z => z.id === d.id && z.status === 'sent'))
      let m = n
      if (r.kind === 'enroll') for (const d of sent) m = propose(m, { object: 'Task', op: 'create', recordId: null, recordName: `Email: ${d.subject}`, field: 'Subject', oldValue: null, newValue: `Email: ${d.subject}`, teammateId: 'sachin' })
      else if (r.dest === 'Salesforce') for (const d of sent) m = propose(m, { object: 'Lead', op: 'create', recordId: d.whoId || null, recordName: whoName(d.whoId) || d.toAddress, field: 'LastName', oldValue: null, newValue: whoName(d.whoId) || d.toAddress, teammateId: 'sachin' })
      return m
    }
    // Sign-in through an invite starts a new workspace member: a Member. The inviter, when known, is its Admin.
    case 'signIn': {
      const n = core(s, a)
      if (!a.invite || n === s) return n
      const A = adminOf(n), inviter = USERS.find(u => u.Name === a.inviter && u.Id !== n.user.Id)
      return put(n, { ...A, roles: { ...(inviter ? { [inviter.Id]: 'admin' } : {}), [n.user.Id]: 'member' }, viewAs: null })
    }
    default: return syncOrg(s, core(s, a))
  }
}
// The org record follows the Salesforce connection: connected anywhere (the ConnectSheet, an approval) sets it once; disconnected clears it.
function syncOrg(prev, n) {
  if (n === prev || !n || !n.conn) return n
  const A = adminOf(n), c = n.conn.Salesforce
  if (c?.status === 'connected' && !A.org) return put(n, addEvent({ ...A, org: { env: 'production', connectedAt: now(), connectedBy: n.user.Id, user: DEMO_ORG.integrationUser }, requests: A.requests.map(r => r.status === 'open' ? { ...r, status: 'done', doneAt: now() } : r) }, 'connect', n.user.Id, 'Connected Salesforce (production)'))
  if (!c && A.org) return put(n, addEvent({ ...A, org: null }, 'disconnect', n.user.Id, 'Disconnected Salesforce'))
  return n
}
