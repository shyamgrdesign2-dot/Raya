// Reasoning and coverage of the 5 reference screens (11 Nov 2026, Mothi: "cover fully", "be super strong in reasoning").
// See docs/dreamteam-compare-2026-11-11.md. What a read must be, each as a check that can fail:
//   Grounded: every step cites at least 1 fact, and every fact it cites exists and names its source.
//   Stable: the same state gives the same read twice.
//   Honest: a draft that cannot send is Low confidence and says so; no on-track call without a quota for every deal owner.
//   Guarded: only an admin can change the team; a sentence never invents an email or a quota.
// Then the 5 screens in the app: Home, Review, a person, the pipeline review, and settings by chat.
// Run: BASE=http://localhost:5175/ node tests/reasoning.test.mjs
import { launch, page, fresh, go, suite, wt } from './lib.mjs'
const { ok, done } = suite('reasoning')
const b = await launch(); const p = await page(b, 1440, 1400); await fresh(p, '/home'); await wt(600)

const M = await p.evaluate(async () => {
  const R = await import('/src/reason.js'), C = await import('/src/context.js'), A = await import('/src/revops/parse.js'), { RevOps } = await import('/src/revops/RevOps.js'), AD = await import('/src/admin.js'), { personById } = await import('/src/model.js')
  const s = JSON.parse(localStorage.getItem('raya_state_v1'))
  const grounded = r => r.steps.length > 0 && r.steps.every(x => x.rule && x.from.length && x.from.every(id => r.facts.some(f => f.id === id))) && r.facts.every(f => f.text && f.src)
  const same = (f) => JSON.stringify(f()) === JSON.stringify(f())
  const deals = s.opps.filter(o => !o.IsClosed).map(o => R.dealInsight(s, o)), drafts = s.drafts.filter(d => d.status === 'pending').map(d => R.draftInsight(s, d))
  const ron = personById('003RAYA00000001YDA'), person = R.personInsight(s, ron), pipe = R.pipelineInsight(s)
  const owners = [...new Set(s.opps.filter(o => !o.IsClosed).map(o => o.OwnerId).filter(Boolean))]
  const withQuota = k => ({ ...s, admin: { ...s.admin, team: { teams: [], territories: [], members: Object.fromEntries(owners.slice(0, k).map(id => [id, { name: id, quota: 1000000 }])) } } })
  const team = new RevOps(null, '2026-11-11T00:00:00.000Z')
  const add = A.parseCommand('Add Ross Taylor to the US mid-market sales team', team), full = A.parseCommand('Add Jane Doe, jane.doe@yourco.com, as a BDR to the Mid-Market team with a quota of $500k', team)
  const applied = team.save('member', full.fields, team.at).model
  const asMember = AD.withAdmin({ ...s, admin: { ...s.admin, roles: { ...s.admin.roles, [s.user.Id]: 'member' } } }, { type: 'admTeam', cmd: full }, x => x)
  const asAdmin = AD.withAdmin(s, { type: 'admTeam', cmd: full }, x => x)
  const items = C.workItems(s), rank = { urgent: 0, high: 1, medium: 2, low: 3 }
  return {
    dealsGrounded: deals.every(grounded), draftsGrounded: drafts.every(grounded), personGrounded: grounded(person), pipeGrounded: grounded(pipe), nDeals: deals.length, nDrafts: drafts.length,
    stable: same(() => R.pipelineInsight(s)) && same(() => R.dealInsight(s, s.opps[0])) && same(() => R.personInsight(s, ron)) && same(() => s.drafts[0] && R.draftInsight(s, s.drafts[0])),
    levels: [...deals, ...drafts, person, pipe].every(r => ['high', 'medium', 'low'].includes(r.level) && r.levelWhy && r.next?.label),
    heldLow: drafts.filter(r => r.facts.some(f => f.id === 'held')).every(r => r.level === 'low' && /Fix first/.test(r.next.label)), held: drafts.filter(r => r.facts.some(f => f.id === 'held')).length,
    acme: R.dealInsight(s, s.opps[0]), noQuota: pipe.quota, verdict0: pipe.steps[0].text, some: R.pipelineInsight(withQuota(1)).quota, someText: R.pipelineInsight(withQuota(1)).steps[0].text, allQ: R.pipelineInsight(withQuota(owners.length)).steps[0].text,
    pipeSum: pipe.groups[0].deals.reduce((k, d) => k + d.amount, 0) === pipe.groups[0].amount, watch: pipe.watch.length, actions: pipe.actions.length,
    add, full, newTeam: team.plan('member', add.fields).creates.map(c => c.name).join(), applied: applied && applied.list('member')[0], appliedQuota: applied?.quotas.get(applied.list('member')[0].id, 'FY2026'), appliedTeams: applied?.list('team').map(t => t.name),
    memberBlocked: !asMember.admin.team, adminOk: Object.values(asAdmin.admin.team?.members || {}).some(x => x.name === 'Jane Doe'), logged: asAdmin.admin.events[0]?.kind === 'team',
    help: A.parseCommand('Add a new member', team).example, junk: !!A.parseCommand('make me a sandwich', team).help,
    items: items.map(x => [x.kind, x.priority, x.why, x.by, x.assignee]), ranked: items.every((x, i) => !i || rank[items[i - 1].priority] <= rank[x.priority]),
    waiting: C.waitingByTeammate(s).reduce((k, r) => k + r.count, 0), review: s.drafts.filter(d => d.status === 'pending').length,
  }
})
ok(`Grounded: ${M.nDeals} deal reads, every step cites facts that exist and name a source`, M.dealsGrounded)
ok(`Grounded: ${M.nDrafts} draft reads`, M.draftsGrounded && M.nDrafts > 0)
ok('Grounded: the person read and the pipeline read', M.personGrounded && M.pipeGrounded)
ok('Stable: the same state gives the same read twice', M.stable)
ok('Every read has a level, the reason for the level, and 1 next step', M.levels)
ok(`Honest: a draft that fails the send check is Low confidence and its next step is the fix (${M.held} held)`, M.held > 0 && M.heldLow)
ok('Deal: the buyer\'s own email is a fact, and it raises the read to High', M.acme.level === 'high' && M.acme.facts.some(f => f.id === 'mail' && /wrote/.test(f.text)), M.acme.level)
ok('Deal: the close date step cites the CRM date and the buyer\'s words', M.acme.steps.some(s => /close date should move/i.test(s.text) && s.from.includes('close') && s.from.includes('mail')), JSON.stringify(M.acme.steps.map(s => s.text)))
ok('Pipeline: no quota, no on-track call', !M.noQuota && /^No on-track call/.test(M.verdict0), M.verdict0)
ok('Pipeline: a quota for 1 owner of several is still no call', !M.some && /^No on-track call\. 1 of/.test(M.someText), M.someText)
ok('Pipeline: a quota for every owner gives a call', /^(On track|Behind)/.test(M.allQ), M.allQ)
ok('Pipeline: the at-risk amount is the sum of its deals; at most 3 to watch and 3 actions', M.pipeSum && M.watch <= 3 && M.actions <= 3)
ok('Chat: "Add Ross Taylor to the US mid-market sales team" is 1 command with name and team', M.add.name === 'saveMember' && M.add.fields.name === 'Ross Taylor' && M.add.fields.teamId === 'Mid-Market' && M.newTeam === 'Mid-Market', JSON.stringify(M.add.fields))
ok('Chat: an email and a quota that were not given stay empty', M.add.fields.email === '' && M.add.fields.quota == null && M.add.from.email === 'not given' && M.add.from.quota === 'not given')
ok('Chat: a full sentence fills email, role, team and quota', M.full.fields.email === 'jane.doe@yourco.com' && M.full.fields.title === 'BDR' && M.full.fields.quota === 500000, JSON.stringify(M.full.fields))
ok('Chat: confirm saves the member and creates the new team', M.applied?.name === 'Jane Doe' && M.appliedQuota === 500000 && M.appliedTeams.join() === 'Mid-Market')
ok('Guarded: a member cannot change the team; an admin can, and it is logged', M.memberBlocked && M.adminOk && M.logged)
ok('Chat: a bare ask gets an example, and an unknown ask gets help', /Add Jane Doe/.test(M.help) && M.junk)
ok('Home: the list is ranked, and every item has a reason, a creator and an assignee', M.ranked && M.items.length > 0 && M.items.every(x => x[2] && x[3] && x[4]), JSON.stringify(M.items))
ok('Home: the emails that wait, per teammate, add up to the pending drafts', M.waiting === M.review, `${M.waiting} vs ${M.review}`)

// In the app.
const text = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const home = await text('.your-day-home')
ok('App, Home: From your team speaks in the first person and links the pipeline review', /I drafted \d+ first emails/.test(home) && /I found \d+ changes for your records/.test(home) && /Forecast Analyst/.test(home) && /I flagged \d+ deals? at risk/.test(home), home.slice(0, 200))
ok('App, Home: 1 ranked list with a priority, a reason, "On" and "From" on each row', /Prioritized for you/.test(home) && /(Urgent|High|Medium|Low)/.test(home) && /On .+ · .+ · From /.test(home))
await go(p, '/review', 1200)
const rv = await text('.reasoning')
ok('App, Review: each email card carries its read, level and next step', /Why this email/.test(rv) && /confidence/.test(rv) && /Next: /.test(rv), rv.slice(0, 160))
await p.evaluate(() => document.querySelector('.reasoning .approval-card-row')?.click()); await wt(300)
ok('App, Review: "How Raya got here" opens the steps, each with its rule', /Rule: /.test(await text('.reasoning')) && /No model wrote this/.test(await text('.reasoning')))
await go(p, '/crm/people/003RAYA00000001YDA', 1400)
const pr = await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="rp-sum"], [aria-label="Raya recommends"]')].map(x => x.innerText).join('\n'))
ok('App, person: a Summary of sourced facts, and a recommendation with points and Compose email', /Summary/.test(pr) && /Person record/.test(pr) && /Raya recommends/.test(pr) && /Points to address/.test(pr) && /Compose email/.test(pr), pr.slice(0, 200))
ok('App, person: no percent anywhere in the read', !/%/.test(pr))
await go(p, '/pipeline-review', 1200)
const pv = await text('.page-body')
ok('App, pipeline review: a paragraph, things to watch, actions, and 3 groups with amounts', /Pipeline at \$/.test(pv) && /Things to watch/.test(pv) && /Actions this week/.test(pv) && /At-risk deals/.test(pv) && /Committed deals/.test(pv) && /Qualification gaps/.test(pv))
ok('App, pipeline review: with no quota it makes no on-track call and offers to set one', /No on-track call/.test(pv) && /Set a quota/.test(pv))
await go(p, '/settings/team', 1200)
const chat = 'section[aria-labelledby="set-team-chat"]', say = async t => { await p.click(chat + ' textarea'); await p.keyboard.type(t); await p.keyboard.press('Enter'); await wt(500) }
await say('Add Ross Taylor to the US mid-market sales team')
const card = await text(chat)
ok('App, settings chat: the sentence becomes a card that shows what will be saved and where each value came from', /New member/.test(card) && /from your sentence/.test(card) && /Raya does not guess a quota/.test(card) && /Confirm and create/.test(card) && /Edit details/.test(card), card.slice(-300))
await p.evaluate(c => [...document.querySelectorAll(c + ' button')].find(x => /Confirm and create/.test(x.textContent))?.click(), chat); await wt(600)
const after = await text(chat), list = await text('section[aria-labelledby="set-team-list"]')
ok('App, settings chat: Confirm saves it, shows it in the team list, and offers next steps', /Member added/.test(after) && /What's next for Ross Taylor/.test(after) && /Ross Taylor/.test(list) && /Mid-Market/.test(list), after.slice(-200))
ok('App, settings chat: the change is in the admin log', await p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).admin.events?.[0]?.text === 'Ross Taylor added to Mid-Market'))
await b.close(); done()
