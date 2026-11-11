// RBAC and traceability, end to end (11 Nov 2026, Mothi: "test rbac, traceability e2e"). See docs/rbac-trace-2026-11-11.md.
// 2 questions, asked of every path that can change or show a record:
//   RBAC: who may do it, and is the rule enforced where the action happens, not only where the button is drawn?
//   Trace: afterwards, can you say who asked, who approved, what changed from what to what, when, and take it back?
// Part 1 runs the pure modules (admin.js, access.js, approvals.js, crm.js, artifacts.js) in the page against real seeded state.
// Part 2 drives the app as 3 people: a member, their manager and the admin.
// A check that fails here is a finding, not a broken test: the suite states the rule the product should keep.
// Needs the dev server (it imports /src). Run: BASE=http://localhost:5175/ node tests/rbac-trace.test.mjs
import { readFileSync } from 'node:fs'
import { launch, page, fresh, go, suite, wt, K } from './lib.mjs'
const { ok, done } = suite('rbac-trace')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p, '/home')
const J = x => JSON.stringify(x)

/* ---------- Part 1: the model ---------- */
const R = await p.evaluate(async () => {
  const A = await import('/src/admin.js'), X = await import('/src/access.js'), AP = await import('/src/approvals.js'), C = await import('/src/crm.js'), M = await import('/src/artifacts.js')
  const base = JSON.parse(localStorage.getItem('raya_state_v1')), clone = x => JSON.parse(JSON.stringify(x)), out = {}, J = x => JSON.stringify(x)
  const ben = base.user.Id, ids = Object.keys(X.ORG), mgr = id => X.ORG[id].managerId
  const alex = ids.find(id => mgr(id) && mgr(mgr(id)) === ben && base.opps.some(o => o.OwnerId === id)), taylor = mgr(alex)
  const jordan = ids.find(id => id !== alex && mgr(id) === taylor), casey = ids.find(id => mgr(id) === ben && id !== taylor), riley = ids.find(id => mgr(id) === casey)
  const deal = base.opps.find(o => o.OwnerId === alex), FIELDS = ['StageName', 'Amount', 'CloseDate', 'NextStep', 'Description']
  out.cast = { ben, alex, taylor, jordan, casey, riley, deal: deal.Id }
  // A workspace with Salesforce writable. who: the signed-in person. Their role comes from the roster.
  const mk = (o = {}) => { const s = clone(base), ad = s.admin
    ad.access.Opportunity.write = o.objWrite ?? true; for (const f of FIELDS) ad.access.Opportunity.fields[f].write = o.fieldWrite ?? true
    ad.rules = o.rules || {}; ad.paused.on = !!o.paused; s.conn.Salesforce.writeBack = o.writeBack ?? true
    if (o.noSf) s.conn.Salesforce.status = 'expired'
    if (o.who) s.user = { ...s.user, Id: o.who, Name: A.userName({ ...s, user: {} }, o.who) }
    return s }
  const as = (s, who) => ({ ...s, user: { ...s.user, Id: who, Name: A.userName({ ...s, user: {} }, who) } })
  // The store's reducer is not exported. This stands in for the 1 action the write path needs: a deal edit.
  const core = (s, a) => a.type === 'oppUpdate' ? { ...s, opps: s.opps.map(o => o.Id === a.id ? { ...o, ...a.patch } : o) } : s
  const run = (s, a) => A.withAdmin(s, a, core)
  const edit = (s, field, value) => run(s, { type: 'oppUpdate', id: deal.Id, patch: { [field]: value }, log: { text: 'edit' } })
  const ad = s => A.adminOf(s), n = s => ({ q: ad(s).queue.filter(x => x.status === 'pending').length, a: ad(s).audit.length })

  // R1. Who may approve what.
  out.matrix = ['member', 'manager', 'admin'].map(r => ['rep', 'manager', 'admin'].map(x => A.canApprove(r, x) ? 1 : 0).join('')).join(' ')
  // R2. The write gate, 1 reason per closed door.
  const g = (o, f = 'StageName') => { const r = A.gate(mk(o), 'Opportunity', f); return [r.sf ? 1 : 0, r.ok ? 1 : 0, r.paused ? 1 : 0, r.approver || '', r.why || ''] }
  out.gate = { open: g({}), rule: g({ rules: { 'Opportunity.StageName': 'manager' } }), noSf: g({ noSf: true }), noWriteBack: g({ writeBack: false }), objectRO: g({ objWrite: false }), fieldRO: g({ fieldWrite: false }), paused: g({ paused: true }) }
  // R3. The write path. Rule: a stage change needs a manager.
  const rules = { 'Opportunity.StageName': 'manager', 'Opportunity.Amount': 'admin' }
  const s0 = mk({ rules, who: alex }), s1 = edit(s0, 'StageName', 'Proposal')
  const q1 = ad(s1).queue[0]
  out.memberEdit = { ...n(s1), raya: s1.opps.find(o => o.Id === deal.Id).StageName, approver: q1?.approver, requestedBy: q1?.requestedBy === alex, old: q1?.oldValue, new: q1?.newValue }
  const s1b = run(s1, { type: 'admQueueApprove', id: q1.id }); out.memberApprove = n(s1b)
  const s1c = run(as(s1, jordan), { type: 'admQueueApprove', id: q1.id }); out.peerApprove = n(s1c)
  const s2 = run(as(s1, taylor), { type: 'admQueueApprove', id: q1.id }), e2 = ad(s2).audit[0], q2 = ad(s2).queue.find(x => x.id === q1.id)
  out.managerApprove = { ...n(s2), requestedBy: e2?.requestedBy === alex, approvedBy: e2?.approvedBy === taylor, split: e2 && e2.requestedBy !== e2.approvedBy, status: q2?.status, decidedBy: q2?.decidedBy === taylor, decidedAt: !!q2?.decidedAt }
  out.auditFields = e2 ? ['id', 'createdAt', 'env', 'op', 'object', 'recordId', 'recordName', 'field', 'oldValue', 'newValue', 'requestedBy', 'approvedBy', 'result'].filter(k => e2[k] === undefined || e2[k] === null) : ['no entry']
  out.auditValues = e2 && { object: e2.object, field: e2.field, old: e2.oldValue, new: e2.newValue, record: e2.recordId === deal.Id, name: e2.recordName === deal.Name }
  const s2b = run(s2, { type: 'admQueueApprove', id: q1.id }); out.twice = n(s2b).a === n(s2).a
  const sm = edit(mk({ rules, who: taylor }), 'StageName', 'Proposal'); out.managerOwn = { ...n(sm), self: ad(sm).audit[0]?.requestedBy === taylor && ad(sm).audit[0]?.approvedBy === taylor }
  const sa = edit(mk({ rules, who: taylor }), 'Amount', 999); out.managerAdminRule = { ...n(sa), approver: ad(sa).queue[0]?.approver }
  const sa2 = run(as(sa, ben), { type: 'admQueueApprove', id: ad(sa).queue[0].id }); out.adminApprove = n(sa2)
  const sp = edit(mk({ rules, who: alex, paused: true }), 'StageName', 'Proposal'); out.pausedEdit = n(sp)
  const sp2 = run({ ...as(s1, taylor), admin: { ...s1.admin, paused: { on: true } } }, { type: 'admQueueApprove', id: q1.id }); out.pausedApprove = n(sp2)
  const sr = edit(mk({ rules, who: alex, fieldWrite: false }), 'StageName', 'Proposal'); out.readOnlyEdit = n(sr)
  const sk = run(as(s1, taylor), { type: 'admQueueSkip', id: q1.id }), qk = ad(sk).queue.find(x => x.id === q1.id); out.skip = { ...n(sk), status: qk.status, decidedBy: qk.decidedBy === taylor }
  out.peerSkip = ad(run(as(s1, jordan), { type: 'admQueueSkip', id: q1.id })).queue.find(x => x.id === q1.id).status
  // R4. Admin-only actions, tried by a member and by a manager. Each must leave the workspace as it was.
  const tries = { admRole: { userId: alex, role: 'admin' }, admPause: { on: true }, admRule: { key: 'Opportunity.StageName', approver: 'rep' }, admRecords: { patch: { objects: { Opportunity: 'edit' } } },
    admAccess: { object: 'Opportunity', field: 'StageName', patch: { write: false } }, admMap: { kind: 'stages', key: 'Prospecting', value: 'Proposal' }, admUndo: { id: e2?.id }, admEnv: { env: 'sandbox' } }
  const same = (x, y) => JSON.stringify(x.admin) === JSON.stringify(y.admin)
  out.adminOnly = Object.fromEntries(['member', 'manager'].map(role => { const who = role === 'member' ? alex : taylor, s = as(mk({ rules }), who); s.admin.audit = ad(s2).audit
    return [role, Object.keys(tries).filter(t => !same(s, run(s, { type: t, ...tries[t] })))] }))
  const sAdm = mk({ rules }), r1 = run(sAdm, { type: 'admRole', userId: alex, role: 'manager' })
  out.adminRole = { changed: ad(r1).roles[alex] === 'manager', event: ad(r1).events[0]?.kind === 'role' && ad(r1).events[0]?.by === ben && /Manager/.test(ad(r1).events[0]?.text || '') }
  out.lastAdmin = ad(run(sAdm, { type: 'admRole', userId: ben, role: 'member' })).roles[ben]
  const va = run(sAdm, { type: 'admViewAs', role: 'member' }); out.viewAs = { role: A.roleOf(va), real: A.realRole(va), queued: n(edit(va, 'StageName', 'Proposal')) }
  // R5. Record privacy. Deals: owner and manager. Companies private, nothing inherited, so each rule shows on its own.
  const priv = (o = {}) => { const s = mk(); s.admin.records = { objects: { Account: 'private', Opportunity: o.level || 'manager', Event: 'private' }, cascade: { Opportunity: !!o.cascade, Event: false },
    sharing: [{ id: 'o', kind: 'org', object: 'all', on: !!o.org }, { id: 't', kind: 'team', object: 'all', teamId: X.TEAMS.find(t => t.members.includes(alex)).id, on: !!o.team }] }
    if (o.account) s.admin.records.objects.Account = o.account; return s }
  const rec = { ...deal, _type: 'Opportunity' }, see = (s, who) => { const t = X.trace(s, who, rec); return t.ok ? `${t.via}:${t.level}` : 'no' }
  const row = s => [alex, taylor, ben, jordan, riley].map(w => see(s, w)).join(' ')
  out.privacy = { base: row(priv()), org: row(priv({ org: true })), team: row(priv({ team: true })), private: row(priv({ level: 'private' })), privateOrg: row(priv({ level: 'private', org: true })),
    open: row(priv({ level: 'view' })), inherit: row(priv({ cascade: true, account: 'view' })) }
  const denied = X.trace(priv(), riley, rec)
  out.denied = { why: denied.why.length > 0, reply: !X.NO_ACCESS_REPLY.includes(deal.Name) && !/Alex|owner name/.test(X.NO_ACCESS_REPLY) }
  const sRiley = as(priv(), riley), mine = X.filterVisible(sRiley, sRiley.opps).map(o => o.Id), traced = sRiley.opps.filter(o => X.trace(sRiley, riley, { ...o, _type: 'Opportunity' }).ok).map(o => o.Id)
  out.filter = { agree: J(mine) === J(traced), n: mine.length, all: sRiley.opps.length, onlyOwn: sRiley.opps.filter(o => mine.includes(o.Id)).every(o => o.OwnerId === riley) }
  // R6. Is privacy enforced where data leaves? An artifact Riley makes should read only the deals Riley can see.
  const art = M.makePage(sRiley, 'pipeline', {}, {}), hidden = sRiley.opps.filter(o => !mine.includes(o.Id) && !o.IsClosed)
  out.artifactLeak = { read: (art.input.opps || []).length, visible: mine.length, names: hidden.filter(o => JSON.stringify(art.data).includes(o.Name) || art.html.includes(o.Name)).length, hidden: hidden.length }
  // R6b. The CRM's own reader: lists, record pages and automation runs all take deals from recordsOf.
  const seen = C.recordsOf(sRiley, 'deal').map(o => o.Id), hiddenOne = sRiley.opps.find(o => !mine.includes(o.Id))
  out.crmReader = { agree: J(seen) === J(mine), hiddenById: C.recordOf(sRiley, 'deal', hiddenOne.Id) === null, adminAll: C.recordsOf(as(priv({ org: true }), ben), 'deal').length === base.opps.length, hiddenId: hiddenOne.Id, hiddenName: hiddenOne.Name, rules: sRiley.admin.records }
  // R7. Stage approvals: a named approver, not the sender, not twice, and only a manager or admin.
  const req = (o = {}) => ({ id: 'apv_t', oppId: deal.Id, from: deal.StageName, to: 'X', phases: [{ approvers: o.approvers || [taylor, ben], required: 1 }], phase: 0, status: 'waiting', submittedBy: o.by || alex, decisions: o.decisions || [] })
  const act = (who, o) => AP.canAct(as(mk(), who), req(o), deal).ok
  out.stage = { named: act(taylor), notNamed: act(casey), sender: act(taylor, { by: taylor }), twice: act(taylor, { decisions: [{ phase: 0, by: taylor }] }), memberNamed: act(alex, { approvers: [alex], by: jordan }), admin: act(ben), moved: AP.canAct(as(mk(), taylor), req(), { ...deal, StageName: 'Other' }).ok }

  // T1. Undo is a new line, never an erased one.
  const u1 = run(as(s2, ben), { type: 'admUndo', id: e2.id }), au = ad(u1).audit, undo = au[0], orig = au.find(x => x.id === e2.id)
  out.undo = { lines: au.length, undoOf: undo.undoOf === e2.id, reversed: undo.oldValue === e2.newValue && undo.newValue === e2.oldValue, marked: orig.undoneBy === undo.id && !!orig.undoneAt, kept: orig.oldValue === e2.oldValue && orig.newValue === e2.newValue && orig.approvedBy === e2.approvedBy,
    deal: u1.opps.find(o => o.Id === deal.Id).StageName === e2.oldValue, by: undo.approvedBy === ben }
  out.undoTwice = { again: A.undoable(u1, orig), ofUndo: A.undoable(u1, undo), create: A.undoable(u1, { op: 'create', oldValue: null }) }
  // T2. The admin's own changes are on record: who, what, when, newest first.
  let ev = mk({ rules }); for (const a of [{ type: 'admPause', on: true }, { type: 'admPause', on: false }, { type: 'admRule', key: 'Opportunity.CloseDate', approver: 'admin' }, { type: 'admRole', userId: jordan, role: 'manager' }]) ev = run(ev, a)
  out.events = ad(ev).events.map(e => ({ kind: e.kind, by: e.by === ben, at: !!e.createdAt, text: !!e.text }))
  // T3. Record history: every change has from, to, by and when; the next change starts from the last value; nothing earlier is edited.
  const comp = base.crm ? C.recordsOf(base, 'company')[0] : null
  if (comp) { const h0 = clone(base), h1 = C.withEdit(h0, { object: 'company', id: comp.Id, field: 'Industry', value: 'Alpha', by: 'you' }), first = clone(C.historyOf(h1, 'company', comp.Id)[0])
    const h2 = C.withEdit(h1, { object: 'company', id: comp.Id, field: 'Industry', value: 'Beta', by: 'raya', source: { kind: 'email', from: 'A buyer', quote: 'We are Beta now' } }), hist = C.historyOf(h2, 'company', comp.Id)
    const h3 = C.withEdit(h2, { object: 'company', id: comp.Id, field: 'Industry', value: 'Beta', by: 'you' }), h4 = C.withLog(h3, { object: 'company', id: comp.Id, text: 'Tagged', by: 'you' })
    out.history = { fields: ['id', 'object', 'recordId', 'field', 'to', 'by', 'at'].filter(k => hist[0][k] === undefined), chain: hist[0].from === hist[1].to && hist[1].to === 'Alpha', source: hist[0].source?.from === 'A buyer' && hist[0].source?.quote === 'We are Beta now',
      appendOnly: J(hist[1]) === J(first), noop: C.historyOf(h3, 'company', comp.Id).length === 2, log: C.historyOf(h4, 'company', comp.Id).length === 3 && J(C.historyOf(h4, 'company', comp.Id)[2]) === J(first), input: J(h0) === J(base) } }
  return out
})
const c = R.cast
ok('RBAC: who may approve (member, manager, admin against rep, manager, admin)', R.matrix === '100 110 111', R.matrix)
ok('RBAC gate: open with no rule means the rep approves; a rule names the approver', R.gate.open.slice(0, 4).join() === '1,1,0,rep' && R.gate.rule[3] === 'manager', J([R.gate.open, R.gate.rule]))
ok('RBAC gate: each closed door gives its own reason (no Salesforce, write-back off, object read-only, field read-only, paused)', R.gate.noSf[0] === 0 && /not connected/.test(R.gate.noSf[4]) && /Write-back/.test(R.gate.noWriteBack[4]) && /read-only/.test(R.gate.objectRO[4]) && /read-only for Raya/.test(R.gate.fieldRO[4]) && R.gate.paused[2] === 1 && /paused/.test(R.gate.paused[4]), J(R.gate))
ok('RBAC write: a member\'s stage change is kept in Raya, waits in the Team queue for a manager, and writes nothing', R.memberEdit.q === 1 && R.memberEdit.a === 0 && R.memberEdit.raya === 'Proposal' && R.memberEdit.approver === 'manager' && R.memberEdit.requestedBy && R.memberEdit.new === 'Proposal', J(R.memberEdit))
ok('RBAC write: the member cannot approve their own queued write, and neither can a peer', R.memberApprove.q === 1 && R.memberApprove.a === 0 && R.peerApprove.q === 1 && R.peerApprove.a === 0, J([R.memberApprove, R.peerApprove]))
ok('RBAC write: the manager approves it; it is written once, even if approved twice', R.managerApprove.q === 0 && R.managerApprove.a === 1 && R.managerApprove.status === 'approved' && R.twice, J(R.managerApprove))
ok('RBAC write: a manager\'s own change under a manager rule is written at once; under an admin rule it waits for an admin', R.managerOwn.q === 0 && R.managerOwn.a === 1 && R.managerOwn.self && R.managerAdminRule.q === 1 && R.managerAdminRule.a === 0 && R.managerAdminRule.approver === 'admin' && R.adminApprove.a === 1, J([R.managerOwn, R.managerAdminRule, R.adminApprove]))
ok('RBAC write: with writes paused, nothing is queued, nothing is written, and a queued write cannot be approved', R.pausedEdit.q === 0 && R.pausedEdit.a === 0 && R.pausedApprove.a === 0 && R.pausedApprove.q === 1, J([R.pausedEdit, R.pausedApprove]))
ok('RBAC write: a field the admin keeps read-only is never queued or written', R.readOnlyEdit.q === 0 && R.readOnlyEdit.a === 0, J(R.readOnlyEdit))
ok('RBAC write: Skip closes the request with who decided, and writes nothing', R.skip.status === 'skipped' && R.skip.decidedBy && R.skip.a === 0, J(R.skip))
ok('RBAC write: a peer cannot skip someone else\'s queued write', R.peerSkip === 'pending', `a peer's Skip left it ${R.peerSkip}`)
ok('RBAC admin-only: a member cannot change roles, pause writes, change rules, privacy, access, mapping, the environment, or undo a write', !R.adminOnly.member.length, 'a member can: ' + R.adminOnly.member.join(', '))
ok('RBAC admin-only: a manager cannot either', !R.adminOnly.manager.length, 'a manager can: ' + R.adminOnly.manager.join(', '))
ok('RBAC roles: an admin changes a role and it is on record; the last admin cannot step down', R.adminRole.changed && R.adminRole.event && R.lastAdmin === 'admin', J([R.adminRole, R.lastAdmin]))
ok('RBAC roles: "view as member" acts as a member (its write is queued) and the real role stays admin', R.viewAs.role === 'member' && R.viewAs.real === 'admin' && R.viewAs.queued.q === 1 && R.viewAs.queued.a === 0, J(R.viewAs))
// Columns: owner, the owner's manager, the head of sales, a peer on the same team, a rep on another team.
ok('Privacy: owner-and-manager shows a deal to the owner and their manager only', R.privacy.base === 'owner:edit manager:edit no no no', R.privacy.base)
ok('Privacy: the org chart rule adds the managers above, view only', R.privacy.org === 'owner:edit manager:edit org:view no no', R.privacy.org)
ok('Privacy: a team rule adds the team, view only, and nobody outside it', R.privacy.team === 'owner:edit manager:edit no team:view no', R.privacy.team)
ok('Privacy: private is the owner alone; the org chart rule still lets managers view', R.privacy.private === 'owner:edit no no no no' && R.privacy.privateOrg === 'owner:edit org:view org:view no no', J([R.privacy.private, R.privacy.privateOrg]))
ok('Privacy: view-only shows everyone the deal, and only the owner edits', R.privacy.open === 'owner:edit everyone:view everyone:view everyone:view everyone:view', R.privacy.open)
ok('Privacy: inheriting from a view-only company gives view, never edit', R.privacy.inherit === 'owner:edit manager:edit inherit:view inherit:view inherit:view', R.privacy.inherit)
ok('Privacy: no access says why, and Raya\'s reply never names the record', R.denied.why && R.denied.reply, J(R.denied))
ok('Privacy: the list filter and the trace agree, and a rep sees only their own deals', R.filter.agree && R.filter.onlyOwn && R.filter.n < R.filter.all, J(R.filter))
ok('Privacy, enforced: an artifact reads only the deals its maker can see', R.artifactLeak.read === R.artifactLeak.visible && R.artifactLeak.names === 0, `read ${R.artifactLeak.read} deals, the maker can see ${R.artifactLeak.visible}; ${R.artifactLeak.names} of ${R.artifactLeak.hidden} hidden deals are named in it`)
ok('Privacy, enforced: the CRM reader gives a rep only their deals, a hidden deal is not found by id, and the head of sales sees all', R.crmReader.agree && R.crmReader.hiddenById && R.crmReader.adminAll, J(R.crmReader))
ok('Stage approvals: a named manager decides; not someone unnamed, not the sender, not twice, not a member, not after the deal moved', R.stage.named && R.stage.admin && !R.stage.notNamed && !R.stage.sender && !R.stage.twice && !R.stage.memberNamed && !R.stage.moved, J(R.stage))
ok('Trace: an audit entry has every field, and says who asked and who approved, 2 different people', !R.auditFields.length && R.managerApprove.requestedBy && R.managerApprove.approvedBy && R.managerApprove.split, J([R.auditFields, R.managerApprove]))
ok('Trace: the entry\'s record, field, old and new values are the change that happened', R.auditValues.object === 'Opportunity' && R.auditValues.field === 'StageName' && R.auditValues.new === 'Proposal' && R.auditValues.old !== 'Proposal' && R.auditValues.record && R.auditValues.name, J(R.auditValues))
ok('Trace: Undo adds a reversing line by the admin, marks the first line, keeps its values, and puts the deal back', R.undo.lines === 2 && R.undo.undoOf && R.undo.reversed && R.undo.marked && R.undo.kept && R.undo.deal && R.undo.by, J(R.undo))
ok('Trace: a write cannot be undone twice, an undo cannot be undone, a create cannot be undone, each with a reason', !R.undoTwice.again.ok && !!R.undoTwice.again.why && !R.undoTwice.ofUndo.ok && !R.undoTwice.create.ok && !!R.undoTwice.create.why, J(R.undoTwice))
ok('Trace: pause, resume, a rule change and a role change are each on record with who and when, newest first', R.events.length === 4 && R.events.map(e => e.kind).join() === 'role,rule,resumed,paused' && R.events.every(e => e.by && e.at && e.text), J(R.events))
ok('Trace: record history has from, to, by and when; each change starts from the last value; the source and quote are kept', R.history && !R.history.fields.length && R.history.chain && R.history.source, J(R.history))
ok('Trace: record history is append-only; a change to the same value adds nothing; the input is never edited', R.history && R.history.appendOnly && R.history.noop && R.history.log && R.history.input, J(R.history))

/* ---------- Part 2: the app, as 3 people ---------- */
// Seed 1 queued write the way the app makes one (the member's own stage change), then save it as the workspace.
const seat = (who, extra = '') => p.evaluate(async (K, who, extra) => {
  const A = await import('/src/admin.js'), s = JSON.parse(localStorage.getItem(K))
  s.user = { ...s.user, Id: who, Name: A.userName({ ...s, user: {} }, who) }; if (extra) new Function('s', extra)(s)
  localStorage.setItem(K, JSON.stringify(s))
}, K, who, extra)
const stateOf = () => p.evaluate(K => { const s = JSON.parse(localStorage.getItem(K)); return { user: s.user.Id, queue: s.admin.queue.map(q => ({ status: q.status, by: q.requestedBy, decidedBy: q.decidedBy })), audit: s.admin.audit.map(e => ({ req: e.requestedBy, app: e.approvedBy, field: e.field, old: e.oldValue, new: e.newValue, undoOf: e.undoOf, undoneBy: e.undoneBy })) } }, K)
const toast = () => p.evaluate(() => document.querySelector('.toast.show')?.textContent || '')
const press = (sel, re) => p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].filter(x => x.getBoundingClientRect().width > 0).find(x => new RegExp(re).test((x.getAttribute('aria-label') || '') + ' ' + x.textContent.trim())); el?.click(); return !!el }, sel, re)
const mainText = () => p.evaluate(() => document.querySelector('main')?.innerText || '')
{
  await fresh(p, '/home')
  await p.evaluate(async (K, c) => {
    const A = await import('/src/admin.js'), s = JSON.parse(localStorage.getItem(K)), ad = s.admin
    ad.access.Opportunity.write = true; for (const f of Object.keys(ad.access.Opportunity.fields)) ad.access.Opportunity.fields[f].write = true
    ad.rules = { 'Opportunity.StageName': 'manager' }
    const o = s.opps.find(x => x.Id === c.deal), core = (st, a) => a.type === 'oppUpdate' ? { ...st, opps: st.opps.map(x => x.Id === a.id ? { ...x, ...a.patch } : x) } : st
    const asAlex = { ...s, user: { ...s.user, Id: c.alex } }
    const n = A.withAdmin(asAlex, { type: 'oppUpdate', id: o.Id, patch: { StageName: 'Proposal' }, log: { text: 'Stage set to Proposal' } }, core)
    localStorage.setItem(K, JSON.stringify({ ...n, user: s.user }))
  }, K, c)
  // The member.
  await seat(c.alex); await go(p, '/review?tab=team', 1200)
  const viewM = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('main [role="tab"]')].map(x => x.textContent.trim().replace(/\d+$/, '')), cards: document.querySelectorAll('.admin-qcard').length }))
  const sM = await stateOf()
  ok('App, member: Review has no Team tab and no queue card for a member, even by its address; the write still waits', !viewM.tabs.includes('Team') && viewM.cards === 0 && sM.queue[0]?.status === 'pending' && sM.audit.length === 0, J({ viewM, sM }))
  // Admin pages, opened by a member: no control that changes a rule, a role, access or the pause.
  const adminPages = {}
  for (const r of ['/settings/rules', '/settings/access', '/settings/audit', '/settings/members', '/settings/org']) {
    await go(p, r, 900)
    adminPages[r] = await p.evaluate(() => ({ controls: [...document.querySelectorAll('main [aria-label^="Who approves"], main [role="switch"], main select, main [aria-label*="role" i]')].filter(x => x.getBoundingClientRect().width > 0 && !x.disabled && x.getAttribute('aria-disabled') !== 'true').length,
      buttons: [...document.querySelectorAll('main button')].filter(x => x.getBoundingClientRect().width > 0 && /^(Pause|Resume|Undo|Run test|Connect|Disconnect)/.test(x.textContent.trim())).map(x => x.textContent.trim()), text: (document.querySelector('main')?.innerText || '').slice(0, 120).replace(/\n/g, ' / ') }))
  }
  const openTo = Object.entries(adminPages).filter(([, v]) => v.controls > 0 || v.buttons.length).map(([k, v]) => `${k}: ${v.controls} controls${v.buttons.length ? ', ' + v.buttons.join(' ') : ''}`)
  ok('App, member: the admin pages (rules, access, audit, members, org) offer a member no control that changes anything', !openTo.length, openTo.join(' | ') + ' || ' + J(Object.fromEntries(Object.entries(adminPages).map(([k, v]) => [k, v.text]))))
  // The manager.
  await seat(c.taylor); await go(p, '/review?tab=team', 1200)
  await press('.admin-qcard button', '^\\s*Approve$'); await wt(400)
  const tT = await toast(), sT = await stateOf()
  ok('App, manager: Approve writes it; the audit line says the member asked and the manager approved', /Approved\. Written to Salesforce/.test(tT) && sT.queue[0].status === 'approved' && sT.queue[0].decidedBy === c.taylor && sT.audit.length === 1 && sT.audit[0].req === c.alex && sT.audit[0].app === c.taylor && sT.audit[0].new === 'Proposal', J({ tT, sT }))
  ok('App, manager: the Team queue is empty afterwards', /Nothing waits for the team/.test(await mainText()))
  // The admin reads the audit log.
  await seat(c.ben); await go(p, '/settings/audit', 1200)
  const log = await mainText()
  ok('App, admin: the audit log shows the record, the field, old to new, and who approved', /Stage/.test(log) && /→ Proposal/.test(log) && /Taylor/.test(log) && /Written/.test(log), log.replace(/\n/g, ' / ').slice(0, 400))
  ok('App, admin: the audit log also shows who asked for the write', /Alex/.test(log), 'The log has an "Approved by" column and no "Requested by". The requester is stored, not shown.')
  // Undo from the log.
  await press('main button', '^Options for'); await wt(250); const opened = await press('[role="menuitem"]', 'Undo'); await wt(300); await press('.modal .btn.primary', '.'); await wt(400)
  const sU = await stateOf(), log2 = await mainText()
  ok('App, admin: Undo adds a second line marked undo, and the first line is marked undone', opened && sU.audit.length === 2 && sU.audit[0].undoOf && sU.audit[1].undoneBy && sU.audit[0].app === c.ben && /undo/.test(log2) && /undone/.test(log2), J(sU.audit))
}
// Privacy in the app: a rep on another team opens Deals, then a hidden deal by its address.
{
  await fresh(p, '/home'); await seat(c.riley, `s.admin.records = ${JSON.stringify(R.crmReader.rules)}`); await go(p, '/crm/deals', 1400)
  const list = await mainText(); await go(p, '/crm/deals/' + R.crmReader.hiddenId, 1200); const one = await mainText()
  ok('App, another team\'s rep: the Deals list leaves out a deal they may not see, and its address says not found', !list.includes(R.crmReader.hiddenName) && /not found/i.test(one) && !one.includes(R.crmReader.hiddenName), J({ inList: list.includes(R.crmReader.hiddenName), page: one.slice(0, 80) }))
}
// An AI change, start to finish: suggestion with its source, approval, the change on the record, undo.
{
  await fresh(p, '/home'); await p.evaluate(() => window.dispatchEvent(new CustomEvent('raya:approvals')))
  await p.waitForSelector('aside.approvals-drawer li .btn', { timeout: 5000 }).catch(() => {})
  const before = await p.evaluate(K => { const s = JSON.parse(localStorage.getItem(K)); return { sug: s.crm.suggestions.find(x => x.status === 'pending'), hist: s.crm.history.length } }, K)
  await p.evaluate(() => [...document.querySelectorAll('aside.approvals-drawer section:not([aria-labelledby="ap-e"]) li .btn')].find(x => /^Approve$/.test(x.textContent.trim()))?.click()); await wt(500)
  const after = await p.evaluate(K => { const s = JSON.parse(localStorage.getItem(K)); return { sugs: s.crm.suggestions.filter(x => x.status === 'applied'), hist: s.crm.history, audit: s.admin.audit.length, queue: s.admin.queue.length, sf: s.admin.access.Opportunity.write } }, K)
  const sug = after.sugs[0], chg = after.hist[0]
  ok('AI change: the suggestion carried its source, the quote and the reason before anyone approved', !!before.sug?.source?.kind && !!before.sug?.source?.from && !!before.sug?.quote && !!before.sug?.why, J(before.sug))
  ok('AI change: approving it writes 1 change by Raya with from, to, when, the source and the quote', after.hist.length === before.hist + 1 && chg.by === 'raya' && chg.recordId === sug.recordId && chg.field === sug.field && chg.to === sug.appliedValue && chg.from === sug.prevValue && !!chg.at && chg.source?.from === sug.source.from && !!chg.source?.quote, J(chg))
  ok('AI change: the approval is on record with when and who approved', !!sug.decidedAt && !!(sug.decidedBy || chg.approvedBy), `decidedAt ${sug.decidedAt}, decidedBy ${sug.decidedBy}, change.approvedBy ${chg.approvedBy}. The screen says "approved by you" without a stored name.`)
  ok('AI change: the change points back at the suggestion that made it', !!(chg.suggestionId || chg.source?.suggestionId), 'The change keeps the source and quote, not the suggestion id.')
  // Undo from the toast that followed the approval: the old value comes back as a new change by you, and the approval stays on record.
  const undone = await p.evaluate(async K => { const btn = [...document.querySelectorAll('.toast button')].find(x => /^Undo$/.test(x.textContent.trim())); btn?.click(); await new Promise(r => setTimeout(r, 400)); const s = JSON.parse(localStorage.getItem(K)); return { clicked: !!btn, hist: s.crm.history.slice(0, 2).map(h => ({ by: h.by, kind: h.source?.kind, to: h.to })), sug: s.crm.suggestions.find(x => x.undoneAt) } }, K)
  ok('AI change: Undo puts the old value back as a new change by you, and the approval stays on record', undone.clicked && undone.hist[0]?.kind === 'undo' && undone.hist[0]?.by === 'you' && undone.hist[0]?.to === (sug.prevValue ?? '') && undone.hist[1]?.by === 'raya' && !!undone.sug?.decidedAt, J(undone))
  await p.keyboard.press('Escape'); await go(p, `/crm/${{ deal: 'deals', company: 'companies', person: 'people', lead: 'leads' }[sug.object]}/${sug.recordId}`, 1400)
  const pageText = await p.evaluate(() => document.querySelector('main')?.innerText || '')
  ok('AI change: the record page shows both changes, Raya\'s and the undo', /Raya/.test(pageText) && /changed/i.test(pageText), pageText.slice(0, 300).replace(/\n/g, ' / '))
}
// An automation run: its record id should be findable from the change it queued. Checked in the source, because no seeded automation
// that is live and has no draft writes a record field, so the app cannot show the chain today.
{
  const src = readFileSync(new URL('../src/pages/Automations.jsx', import.meta.url), 'utf8'), line = src.split('\n').find(l => l.includes("type: 'crmSuggest'")) || ''
  ok('Automation: the change a run queues names the automation as its source', /source:/.test(src.slice(src.indexOf(line), src.indexOf(line) + 600)) && /origin: 'automation'/.test(src.slice(src.indexOf(line), src.indexOf(line) + 600)))
  ok('Automation: the change a run queues carries the run\'s decision record id', /record\.id|decisionId/.test(src.slice(src.indexOf(line), src.indexOf(line) + 600)), 'crmSuggest is sent with source, why and origin. The decision record id stays on the run.')
}
await done(b)
