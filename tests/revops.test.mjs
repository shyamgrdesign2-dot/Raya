// Teams, territories, quotas and lead routing (11 Nov 2026, Mothi: "plan full data model e2e ... dry, oops modular, headless").
// See docs/revops-data-model-2026-11-11.md. Part 1 runs the headless model (src/revops) with no screen. Part 2 drives Settings.
// Run: BASE=http://localhost:5175/ node tests/revops.test.mjs
import { launch, page, fresh, go, suite, wt } from './lib.mjs'
const { ok, done } = suite('revops')
const b = await launch(); const p = await page(b, 1440, 1400); await fresh(p, '/home'); await wt(600)

const M = await p.evaluate(async () => {
  const { RevOps } = await import('/src/revops/RevOps.js'), { COMMANDS, runCommand } = await import('/src/revops/commands.js'), { parseCommand } = await import('/src/revops/parse.js')
  const { parse } = await import('/src/revops/conditions.js'), { leadSubjects } = await import('/src/teamSetup.js'), AD = await import('/src/admin.js')
  const at = '2026-11-11T09:00:00.000Z', subjects = leadSubjects(), by = n => subjects.find(s => s.name === n)
  const must = (out, what) => { if (!out.model) throw new Error(what + ': ' + (out.problems || []).join(' ')); return out.model }
  let m = new RevOps(null, at)
  // Records
  const dupe = must(m.save('team', { name: 'Mid-Market' }, at), 'team').save('team', { name: 'mid-market' }, at)
  const jane = m.save('member', { name: 'Jane Doe', email: 'jane@yourco.com', title: 'BDR', teamId: 'Mid-Market', territoryIds: ['West'], quota: 500000 }, at)
  m = must(jane, 'member'); const janeId = jane.record.id, teamId = m.list('team')[0].id
  const plan = new RevOps(null, at).plan('member', { name: 'Jane Doe', teamId: 'Mid-Market' })
  const blocked = m.remove('team', teamId), gone = m.remove('member', janeId)
  m = must(m.save('member', { name: 'Sam Lee', teamId }, at), 'sam'); const samId = m.col('member').find('Sam').id
  // Territories
  m = must(m.save('territory', { id: m.col('territory').find('West').id, rules: parse('state is California, Oregon or Washington') }, at), 'west')
  m = must(m.save('territory', { name: 'Texas', rules: parse('state is Texas') }, at), 'texas')
  m = must(m.save('territory', { name: 'Texas Enterprise', parentId: 'Texas', rules: parse('state is Texas and employees over 999') }, at), 'tx ent')
  const T = n => m.col('territory').find(n), loop = m.save('territory', { id: T('Texas').id, parentId: T('Texas Enterprise').id }, at)
  m = must(m.save('member', { id: samId, territoryIds: ['Texas'] }, at), 'sam terr')
  const map = m.territories
  // Quotas
  let q = must(m.save('quota', { ownerId: samId, period: '2026-Q4', amount: 100000 }, at), 'q4')
  const book = q.quotas, upsert = must(q.save('quota', { ownerId: samId, period: '2026-Q4', amount: 120000 }, at), 'upsert')
  let y = new RevOps(null, at); y = must(y.save('member', { name: 'A B' }, at), 'ab'); const ab = y.list('member')[0].id
  for (const k of [1, 2, 3]) y = must(y.save('quota', { ownerId: ab, period: `2026-Q${k}`, amount: 10 }, at), 'q')
  const three = y.quotas.member(ab, 'FY2026'); y = must(y.save('quota', { ownerId: ab, period: '2026-Q4', amount: 10 }, at), 'q'); const four = y.quotas.member(ab, 'FY2026')
  // Routing
  const none = m.router.decide(by('Dana Whitfield'))
  m = must(m.save('territory', { name: 'North' }, at), 'north')
  m = must(m.save('rule', { name: 'Big to nobody', when: parse('employees over 999'), toId: 'North' }, at), 'r1')
  m = must(m.save('rule', { name: 'By territory', when: [], toId: 'matched' }, at), 'r2')
  m = must(m.save('rule', { name: 'Rest to team', when: [], toId: teamId, method: 'roundRobin' }, at), 'r3')
  const rachel = m.router.decide(by('Rachel Ortiz')), dana = m.router.decide(by('Dana Whitfield')), grace = m.router.decide(by('Grace Liu')), aisha = m.router.decide(by('Aisha Rahman'))
  const rr = m.router.assign([by('Marcus Hale'), by('Elena Vasquez'), by('Tom Avery'), by('Aisha Rahman')], at), names = rr.decisions.map(d => rr.model.label(d.memberId))
  const grounded = d => d.steps.length > 0 && d.steps.every(s => s.rule && s.from.length && s.from.every(id => d.facts.some(f => f.id === id))) && d.facts.every(f => f.text && f.src)
  const moved = COMMANDS.moveRule.run(m, { id: m.list('rule')[2].id, dir: -1 }).model.list('rule').map(r => r.name)
  const fewest = must(m.save('rule', { id: m.list('rule')[2].id, method: 'fewest' }, at), 'fewest').patch({ assignments: { x: { id: 'x', memberId: janeId, ruleId: null } } }).router.decide(by('Marcus Hale'))
  const fb = must(new RevOps(null, at).save('member', { name: 'Cat Ch' }, at), 'fb'), fbRun = COMMANDS.setFallback.run(fb, { memberId: 'Cat' }).model.router.decide(by('Dana Whitfield'))
  // Sentences
  const P = t => parseCommand(t, m, { subjects })
  const legacy = new RevOps({ teams: [{ id: 't1', name: 'Old' }], territories: ['North'], members: { u1: { name: 'U One', teamId: 't1', territories: ['North'], quota: 9, at } } }, at)
  // Guard
  const s = JSON.parse(localStorage.getItem('raya_state_v1')), cmd = { name: 'saveTeam', fields: { name: 'Guarded' } }
  const asMember = AD.withAdmin({ ...s, admin: { ...s.admin, roles: { ...s.admin.roles, [s.user.Id]: 'member' } } }, { type: 'admTeam', cmd }, x => x), asAdmin = AD.withAdmin(s, { type: 'admTeam', cmd }, x => x)
  // The CRM write: routing a lead also writes Lead.OwnerId through the gate.
  const alexId = s.admin && Object.keys(s.admin.roles).find(id => id !== s.user.Id), W = at2 => AD.revOf(at2)
  const shut = AD.withAdmin(s, { type: 'admTeam', cmd: { name: 'saveRule', fields: { name: 'All to Alex', when: [], toId: alexId } } }, x => x), L = shut.admin.access.Lead
  const base = { ...shut, admin: { ...shut.admin, access: { ...shut.admin.access, Lead: { ...L, read: true, write: true, fields: { ...L.fields, OwnerId: { ...L.fields.OwnerId, read: true, write: true } } } } } }
  const route = st => AD.withAdmin(st, { type: 'admTeam', cmd: { name: 'routeLeads', fields: { ids: [by('Dana Whitfield').id] } } }, x => x)
  const r0 = route(shut), x0 = W(r0).router.of(by('Dana Whitfield').id), g = AD.gate(base, 'Lead', 'OwnerId'), r1 = route(base), a1 = r1.admin.audit[0], x1 = W(r1).router.of(by('Dana Whitfield').id)
  const paused = route({ ...base, admin: { ...base.admin, paused: { ...base.admin.paused, on: true } } }), xp = W(paused).router.of(by('Dana Whitfield').id)
  const un = AD.withAdmin(r1, { type: 'admTeam', cmd: { name: 'unrouteLead', fields: { id: by('Dana Whitfield').id } } }, x => x)
  let ext = AD.withAdmin(s, { type: 'admTeam', cmd: { name: 'saveMember', fields: { name: 'Pat Ext' } } }, x => x)
  ext = AD.withAdmin(ext, { type: 'admTeam', cmd: { name: 'saveRule', fields: { name: 'All to Pat', when: [], toId: 'Pat Ext' } } }, x => x); const re = route(ext), xe = W(re).router.of(by('Dana Whitfield').id)
  const crm = { shut: [!!x0, r0.admin.audit.length - shut.admin.audit.length, AD.leadWrite(r0, x0)], gate: g.ok, audit: a1 && [a1.object, a1.field, a1.recordName, a1.oldValue, a1.newValue, a1.requestedBy === s.user.Id], w1: AD.leadWrite(r1, x1), audits: r1.admin.audit.length - base.admin.audit.length,
    paused: [!!xp, paused.admin.audit.length - base.admin.audit.length, AD.leadWrite(paused, xp)], un: [un.admin.audit[0]?.oldValue, un.admin.audit[0]?.newValue, un.admin.audit.length - r1.admin.audit.length],
    ext: [!!xe, re.admin.audit.length - ext.admin.audit.length, AD.leadWrite(re, xe)] }
  return { crm,
    dupe: dupe.problems, noName: new RevOps(null, at).save('team', {}, at).problems, creates: plan.creates.map(c => c.kind + ':' + c.name), planLeavesNothing: Object.keys(new RevOps(null, at).data.teams).length,
    jane: m.get('member', janeId), janeTeam: m.label(m.get('member', janeId).teamId), janeQuota: m.quotas.get(janeId, 'FY2026'), badEmail: m.save('member', { name: 'X Y', email: 'nope' }, at).problems,
    blocked: blocked.problems, cascade: gone.model && Object.keys(gone.model.data.quotas).length, goneText: gone.text, ids: [teamId, janeId],
    rachel: map.match(by('Rachel Ortiz'))?.name, danaT: map.match(by('Dana Whitfield'))?.name, aisha: map.match(by('Aisha Rahman'))?.name, noah: map.match({ id: 'n', name: 'No State', employees: 5000 })?.name ?? null,
    cover: map.cover(T('Texas Enterprise').id).via?.name, loop: loop.problems, tally: map.tally(subjects),
    current: book.current(samId, at), year: book.current(janeId, at), upserted: Object.keys(upsert.data.quotas).length === Object.keys(q.data.quotas).length && upsert.quotas.get(samId, '2026-Q4'), three, four,
    team: book.team(teamId, 'FY2026'), cov: book.coverage([samId, janeId], at), cov1: book.coverage([samId, 'nobody'], at),
    none: [none.memberId, none.level, none.next.label], rachelD: [m.label(rachel.memberId), rachel.steps.map(x => x.text)], danaD: m.label(dana.memberId), graceD: [m.label(grace.memberId), m.label(grace.ruleId)], aishaD: [m.label(aisha.ruleId), aisha.steps.map(x => x.text)],
    names, grounded: [none, rachel, dana, grace, aisha, ...rr.decisions].every(grounded), stable: JSON.stringify(m.router.decide(by('Grace Liu'))) === JSON.stringify(grace), logged: Object.keys(rr.model.data.assignments).length,
    moved, fewest: m.label(fewest.memberId), fb: [fbRun.memberId != null, fbRun.steps.at(-1).text],
    pTerr: P('Create a territory called East where state is New York or Massachusetts'), pTerrBad: P('Create a territory called East for the big ones').help, pQuota: P("Set Sam's quota to $250k for Q1 2027"), pQuotaDefault: P("Set Sam's quota to $1m").fields,
    pRule: P('Route leads where employees over 200 to the Mid-Market team'), pMatch: P('Route leads to their territory').fields, pFallback: P('Send unrouted leads to Sam').fields, pWho: P('Who gets Rachel Ortiz?').answer?.headline, pWhoNo: !!P('Who gets Zed Nobody?').help,
    pAdd: P('Add Ross Taylor to the US mid-market sales team'), pOld: P('Add Sam Lee to the West team').fields, pAssign: P('Assign Sam to West and Texas').fields, pJunk: !!P('make me a sandwich').help,
    run: runCommand(m, P('Create a team called Enterprise'), at)?.text, runBad: runCommand(m, { name: 'nope' }, at), runDup: runCommand(m, P('Create a team called Mid-Market'), at),
    legacy: [legacy.data.v, legacy.label('t1'), legacy.list('territory')[0].name, legacy.get('member', 'u1').territoryIds.length, legacy.quotas.get('u1', 'FY2026')],
    memberBlocked: !asMember.admin.team, adminOk: Object.values(asAdmin.admin.team?.teams || {}).some(t => t.name === 'Guarded'), log: asAdmin.admin.events[0]?.text, people: Object.keys(asAdmin.admin.team.members).length === Object.keys(s.admin.roles).length,
    plain: JSON.stringify(m.data) === JSON.stringify(JSON.parse(JSON.stringify(m.data))),
  }
})
// Records
ok('Schema: a team needs a name, and 2 teams cannot share one', /needs a name/.test(M.noName[0]) && /already exists/.test(M.dupe[0]), JSON.stringify([M.noName, M.dupe]))
ok('Save: a member named with a new team and territory creates both, and the plan says so first', M.creates.join() === 'team:Mid-Market' && M.planLeavesNothing === 0 && M.janeTeam === 'Mid-Market' && M.jane.territoryIds.length === 1, JSON.stringify(M.creates))
ok('Save: the annual quota given with a member is a Quota record for the year', M.janeQuota === 500000 && !('quota' in M.jane))
ok('Schema: a bad email is refused', /email/.test(M.badEmail[0]))
ok('Remove: a team with a member is blocked, with the count', /1 member uses this team/.test(M.blocked[0]), M.blocked[0])
ok('Remove: a member goes with their quota', M.cascade === 0 && /with 1 quota/.test(M.goneText), M.goneText)
ok('Ids are the prefix and a count, with no clock in them', M.ids.join() === 'tm_1,mem_1', M.ids.join())
// Territories
ok('Territory: the most specific match wins (Texas and 1,000 people beats Texas)', M.rachel === 'Texas Enterprise' && M.danaT === 'Texas', `${M.rachel}, ${M.danaT}`)
ok('Territory: a lead outside every rule, or with no state on record, falls in none', M.aisha == null && M.noah === null)
ok('Territory: cover climbs to the parent when nobody covers the child', M.cover === 'Texas')
ok('Territory: a territory cannot sit inside its own child', /cannot sit inside itself/.test(M.loop?.[0]), JSON.stringify(M.loop))
// Quotas
ok('Quota: this quarter beats this year; a person with only a year gets the year', M.current.period === '2026-Q4' && M.current.amount === 100000 && M.year.period === 'FY2026')
ok('Quota: 1 per owner per period. Saving again changes it', M.upserted === 120000)
ok('Quota: a year is the sum of its quarters only when all 4 are set', M.three === null && M.four === 40, `${M.three}, ${M.four}`)
ok('Quota: a team has no total until every member has a quota', M.team.amount === null && M.team.set === 1 && M.team.of === 2, JSON.stringify(M.team))
ok('Quota: coverage gives a total only when everyone is covered', M.cov.amount === 600000 && M.cov1.amount === 0 && M.cov1.covered === 1)
// Routing
ok('Routing: no rule and no fallback leaves the lead unassigned, at Low confidence', M.none[0] === null && M.none[1] === 'low' && /Add a rule/.test(M.none[2]))
ok('Routing: a rule that applies but has nobody is skipped, and the chain says so', M.rachelD[0] === 'Sam Lee' && M.rachelD[1].some(t => /applies, but nobody covers North\. Skipped/.test(t)) && M.rachelD[1].some(t => /through Texas/.test(t)), JSON.stringify(M.rachelD))
ok('Routing: by territory first, then the team for a lead in no territory', M.danaD === 'Sam Lee' && M.graceD.join() === 'Jane Doe,By territory' && M.aishaD[0] === 'Rest to team' && M.aishaD[1].some(t => /falls in no territory\. Skipped/.test(t)), JSON.stringify([M.graceD, M.aishaD]))
ok('Routing: round robin takes turns across 1 batch', M.names.slice(0, 3).join() === 'Jane Doe,Sam Lee,Jane Doe' && M.logged === 4, M.names.join())
ok('Routing: every decision cites facts that exist and name a source, and is the same twice', M.grounded && M.stable)
ok('Routing: a rule moves 1 place, and fewest leads picks the lighter load', M.moved.join() === 'Big to nobody,Rest to team,By territory' && M.fewest === 'Sam Lee', `${M.moved.join()} | ${M.fewest}`)
ok('Routing: the fallback catches what no rule claims', M.fb[0] && /as the fallback/.test(M.fb[1]))
// Sentences and commands
ok('Chat: a territory sentence gives a name and its rules', M.pTerr.name === 'saveTerritory' && M.pTerr.fields.rules[0].value.join() === 'New York,Massachusetts', JSON.stringify(M.pTerr.fields))
ok('Chat: rules it cannot read are asked for, not guessed', /could not read/.test(M.pTerrBad))
ok('Chat: a quota sentence gives the owner, the amount and the period; no period means this year, and says so', M.pQuota.fields.period === '2027-Q1' && M.pQuota.fields.amount === 250000 && M.pQuotaDefault.period === 'FY2026' && M.pQuotaDefault.amount === 1000000, JSON.stringify(M.pQuota))
ok('Chat: a routing sentence gives the condition and the team', M.pRule.name === 'saveRule' && M.pRule.fields.when[0].op === 'gte' && M.pRule.fields.when[0].value === 201 && M.pRule.fields.toId === M.ids[0] && M.pMatch.toId === 'matched', JSON.stringify(M.pRule.fields))
ok('Chat: a fallback, and "who gets" answered as a routing decision', M.pFallback.memberId === 'mem_2' && /Sam Lee gets Rachel Ortiz/.test(M.pWho) && M.pWhoNo, M.pWho)
ok('Chat: a new member keeps email and quota empty; someone on the list is updated, not added twice', M.pAdd.fields.name === 'Ross Taylor' && M.pAdd.fields.teamId === 'Mid-Market' && M.pAdd.fields.email === '' && M.pAdd.fields.quota == null && M.pAdd.from.email === 'not given' && M.pOld.id === 'mem_2' && !('email' in M.pOld), JSON.stringify(M.pOld))
ok('Chat: territories by name, and an unknown ask gets help', M.pAssign.territoryIds.join() === 'West,Texas' && M.pJunk)
ok('Command: a run returns the log line; an unknown or blocked command changes nothing', M.run === 'Team Enterprise created' && M.runBad === null && M.runDup === null, M.run)
ok('Upgrade: the model before today is read as version 2', M.legacy.join() === '2,Old,North,1,9', M.legacy.join())
ok('Guarded: a member cannot change the model; an admin can, it is logged, and every signed-in person is a member', M.memberBlocked && M.adminOk && M.log === 'Team Guarded created' && M.people, M.log)
ok('Headless: the model is plain data', M.plain)
// The CRM write
const C = M.crm
ok('CRM: by default Lead is read-only in Access, so the lead is routed in Raya, nothing is written, and the row says why', C.shut[0] && C.shut[1] === 0 && /read-only/.test(C.shut[2].text), JSON.stringify(C.shut))
ok('CRM: with the gate open, routing a lead writes Lead.OwnerId once, logged with who asked', C.gate && C.audits === 1 && C.audit?.join() === 'Lead,OwnerId,Dana Whitfield,,Alex Morgan,true' && C.w1.written, JSON.stringify([C.gate, C.audit, C.w1]))
ok('CRM: with writes paused, the lead is still routed in Raya, nothing is written, and the row says why', C.paused[0] && C.paused[1] === 0 && !C.paused[2].written && /paused/.test(C.paused[2].text), JSON.stringify(C.paused))
ok('CRM: unassign writes the owner back to empty', C.un.join() === 'Alex Morgan,,1', C.un.join())
ok('CRM: an owner who cannot sign in is not written, and the row says so', C.ext[0] && C.ext[1] === 0 && /no Salesforce user/.test(C.ext[2].text), JSON.stringify(C.ext))

// In the app.
const text = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const sec = id => `section[aria-labelledby="${id}"]`
const say = async (id, t) => { await p.click(sec(id) + ' textarea'); await p.keyboard.type(t); await p.keyboard.press('Enter'); await wt(500) }
const press = async (scope, re) => { await p.evaluate((c, r) => [...document.querySelectorAll(c + ' button')].find(x => new RegExp(r).test(x.textContent))?.click(), scope, re); await wt(600) }
await go(p, '/settings/territories', 1200)
await say('set-territories-chat', 'Create a territory called Texas where state is Texas')
const tc = await text(sec('set-territories-chat'))
ok('App, territories: the sentence becomes a card with the rule in words', /New territory/.test(tc) && /State is Texas/.test(tc) && /Confirm and create/.test(tc), tc.slice(-200))
await press(sec('set-territories-chat'), 'Confirm and create')
const tl = await text(sec('set-territories')), k = Number((/(\d+) leads?\n/.exec(tl + '\n') || [])[1] || 0)
ok('App, territories: the list shows the rule, who covers it and how many leads fall in it', /Texas/.test(tl) && /State is Texas/.test(tl) && /Nobody covers it/.test(tl) && k > 0, tl.slice(0, 200))
await go(p, '/settings/team', 1200)
await say('set-team-chat', 'Assign Alex to Texas'); await press(sec('set-team-chat'), '^Confirm')
ok('App, team: a member is given a territory by a sentence', /Texas/.test(await text(sec('set-team-list'))))
await go(p, '/settings/routing', 1200)
await say('set-routing-chat', 'Route leads to their territory'); await press(sec('set-routing-chat'), 'Confirm and create')
const rl = await text(sec('set-rules')), rt = await text(sec('set-route'))
ok('App, routing: the rule is listed in order, and the leads show who would get them', /Every lead to its territory/.test(rl) && /Alex Morgan/.test(rt) && new RegExp(`Route ${k} leads`).test(rt), rt.slice(0, 240))
await press(sec('set-route'), '^Why$')
ok('App, routing: Why opens the same reasoning card, steps and facts', /Who gets this lead/.test(await text(sec('set-route'))) && /Rule: /.test(await text(sec('set-route'))))
await press(sec('set-route'), `Route ${k} leads`)
const done2 = await text(sec('set-routed'))
ok('App, routing: Route moves them to Routed, with the Salesforce status on each row, and the log has the line', /Dana Whitfield/.test(done2) && /(Owner written to Salesforce|In Raya only)/.test(done2) && /Rachel Ortiz/.test(done2) && await p.evaluate(k => JSON.parse(localStorage.getItem('raya_state_v1')).admin.events?.[0]?.text.startsWith(`${k} leads routed: Alex Morgan ${k}`), k), done2.slice(0, 200))
await go(p, '/settings/quotas', 1200)
await press(sec('set-quotas'), '^Set$'); await p.type('.modal input[inputmode="numeric"]', '400000'); await press('.modal', '^Save$')
const ql = await text(sec('set-quotas'))
ok('App, quotas: a quota set in the form shows on the row, and the count moves', /\$400K/.test(ql) && /1 of \d+ members have a quota/.test(ql), ql.slice(0, 200))
await b.close(); done()
