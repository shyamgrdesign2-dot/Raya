/* Record-level privacy (Proposed, 18 Oct 2026, Rox video SECfT2o7ixY 0:36 to 1:03).
   Pure module: who can see which Account, deal (Opportunity) and Event. Rules live in state.admin.records (set by the admin action
   'admRecords' in admin.js) over the defaults in data/access.js. Every page and teammate that shows a record should ask canSee first.
   Order of a trace: owner, an everyone rule, the owner's manager, the org chart, a team rule, then inheritance from the account.
   A user outside the Demo org chart takes the signed-in user's seat (the head of sales), so a new workspace keeps seeing its records.
   Imports data, model and admin only, never the store or a page. */
import { ACCOUNTS, CURRENT_USER_ID, MEETINGS, OPPORTUNITIES, USERS } from './data'
import { typeOf } from './model'
import { adminOf } from './admin'
import { LEVELS, ORG, PRIVACY_OBJECTS, TEAMS, freshRecordRules } from './data/access'

export { LEVELS, ORG, PRIVACY_OBJECTS, TEAMS }
const OBJ = Object.fromEntries(PRIVACY_OBJECTS.map(o => [o.id, o]))
const objLabel = id => OBJ[id]?.label || id
export const levelText = (object, level) => (LEVELS.find(l => l.id === level) || LEVELS[0]).text(objLabel(object))
const teamById = id => TEAMS.find(t => t.id === id) || null

// The rules in force: saved parts merge over the defaults.
export function recordRules(s) {
  const f = freshRecordRules(), r = adminOf(s || {})?.records || {}
  return { objects: { ...f.objects, ...(r.objects || {}) }, sharing: Array.isArray(r.sharing) ? r.sharing : f.sharing, cascade: { ...f.cascade, ...(r.cascade || {}) } }
}
export function ruleText(x) {
  const what = x.object === 'all' ? 'records' : objLabel(x.object)
  if (x.kind === 'org') return `Managers can see the ${what} their reports own, all the way up the org chart`
  return `Members of ${teamById(x.teamId)?.name || 'a team'} can see each other's ${what}`
}

/* ---------- People ---------- */
const seat = (s, id) => (ORG[id] ? id : id && id === s?.user?.Id ? CURRENT_USER_ID : id)
export const personName = (s, id) => id && id === s?.user?.Id ? s.user.Name : USERS.find(u => u.Id === id)?.Name || 'Someone'
export const titleOf = id => ORG[id]?.title || ''
const managerOf = id => ORG[id]?.managerId || null
// The chain above someone: [their manager, that manager's manager, ...].
function managersAbove(id) { const out = []; let m = managerOf(id); while (m && !out.includes(m)) { out.push(m); m = managerOf(m) } return out }
export const reportsOf = id => Object.keys(ORG).filter(k => managerOf(k) === id)

/* ---------- Records ---------- */
const recordType = r => r?._type || typeOf(r?.Id)
const EV_ACCOUNT = r => typeOf(r?.WhatId) === 'Account' ? r.WhatId : null
const parentAccountId = r => recordType(r) === 'Opportunity' ? r.AccountId || null : recordType(r) === 'Event' ? EV_ACCOUNT(r) : null
export const recordName = r => r?.Name || r?.Subject || 'Record'
// Every record the trace covers: the Accounts page accounts, the deals in Raya (seed deals before a CRM is connected) and the meetings.
export function allRecords(s) {
  const opps = s?.opps?.length ? s.opps : OPPORTUNITIES
  const events = [...MEETINGS, ...(s?.bookings || []).filter(e => e?.Id)]
  return [...ACCOUNTS.map(r => ({ ...r, _type: 'Account' })), ...opps.filter(o => o?.Id).map(r => ({ ...r, _type: 'Opportunity' })), ...events.map(r => ({ ...r, _type: 'Event', OwnerId: r.OwnerId || s?.user?.Id }))]
}
const recordById = (s, id) => allRecords(s).find(r => r.Id === id) || null

/* ---------- The trace ---------- */
// trace(s, userId, record) -> { ok, level: 'edit' | 'view', via, chain, why }.
// chain: nodes and edges in order, [{ t: 'node', kind: 'user' | 'team' | 'record', label, sub }, { t: 'edge', label }, ...].
const nU = (s, id) => ({ t: 'node', kind: 'user', label: personName(s, id), sub: titleOf(seat(s, id)) })
const nR = r => ({ t: 'node', kind: 'record', label: recordName(r), sub: OBJ[recordType(r)]?.one || '' })
const e = label => ({ t: 'edge', label })
export function trace(s, userId, record, depth = 0) {
  if (!record || !userId) return { ok: false, chain: [], why: ['Pick a person and a record.'] }
  const type = recordType(record), R = recordRules(s), lvl = R.objects[type] || 'edit'
  const me = seat(s, userId), owner = seat(s, record.OwnerId), up = owner ? managersAbove(owner) : []
  const ok = (via, level, chain) => ({ ok: true, via, level, chain })
  if (owner && me === owner) return ok('owner', 'edit', [nU(s, userId), e('Owner'), nR(record)])
  if (lvl === 'edit' || lvl === 'view') return ok('everyone', lvl, [nU(s, userId), e('Everyone rule'), nR(record)])
  if (lvl === 'manager' && up[0] === me) return ok('manager', 'edit', [nU(s, userId), e('Manager of'), nU(s, owner), e('Owner'), nR(record)])
  const org = R.sharing.find(x => x.on && x.kind === 'org' && (x.object === 'all' || x.object === type))
  if (org && up.includes(me)) {
    const path = up.slice(0, up.indexOf(me)).reverse()
    return ok('org', 'view', [nU(s, userId), ...path.flatMap(m => [e('Manages'), nU(s, m)]), e('Manages'), nU(s, owner), e('Owner'), nR(record)])
  }
  const team = R.sharing.find(x => x.on && x.kind === 'team' && (x.object === 'all' || x.object === type) && teamById(x.teamId)?.members.includes(me) && teamById(x.teamId)?.members.includes(owner))
  if (team) return ok('team', 'view', [nU(s, userId), e('Member of'), { t: 'node', kind: 'team', label: teamById(team.teamId).name, sub: `${teamById(team.teamId).members.length} members` }, e('Team rule'), nR(record)])
  const pid = parentAccountId(record), parent = pid && depth === 0 ? recordById(s, pid) : null
  if (parent && R.cascade[type]) {
    const p = trace(s, userId, parent, 1)
    if (p.ok) return ok('inherit', p.level, [...p.chain, e('Inherits'), nR(record)])
  }
  const why = [`${levelText(type, lvl)}.`]
  if (parent && !R.cascade[type]) why.push(`Inheriting ${objLabel(type)} from the company is off.`)
  if (lvl === 'manager' && !org) why.push('The org chart rule is off, so managers above the first one cannot see it.')
  return { ok: false, chain: [nU(s, userId), e('No access'), nR(record)], why }
}
const canSee = (s, userId, record) => trace(s, userId, record).ok
// Filter any list of CRM records for the signed-in user (or another user). Records with no OwnerId and no rule stay hidden only when a rule hides them.
export const filterVisible = (s, list, userId = s?.user?.Id) => (list || []).filter(r => canSee(s, userId, r))
// Records this person owns that others can see, with who and how.
export function sharedBy(s, userId) {
  const me = seat(s, userId)
  return allRecords(s).filter(r => seat(s, r.OwnerId) === me).map(r => ({ record: r, with: USERS.filter(u => u.Id !== me && u.Id !== userId).map(u => ({ user: u, ...trace(s, u.Id, r) })).filter(x => x.ok) })).filter(x => x.with.length)
}
// What a teammate says when the person asking cannot see a record. It never names the record, its owner or a field.
export const NO_ACCESS_REPLY = 'I found nothing on that in your CRM. If you expected a record, it may be private: ask its owner to share it, or ask your admin.'
export const VIA_LABEL = { owner: 'Owner', everyone: 'Everyone', manager: 'Manager', org: 'Org chart', team: 'Team', inherit: 'Inherited' }
