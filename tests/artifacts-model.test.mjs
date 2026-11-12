// Artifacts data model (10 Nov 2026). The module src/artifacts.js is pure, so its rules are tested directly: it is imported in the
// page from the dev server and run against real seeded state. A systems view: every stored shape, every access path, every link
// between an artifact and the thing it points at (chat, connector, person, deal), and what happens when that thing changes or goes.
// Needs the dev server (it imports /src). Run: BASE=http://localhost:5175/ node tests/artifacts-model.test.mjs
import { launch, page, fresh, suite } from './lib.mjs'
const { ok, done } = suite('artifacts-model')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p, '/home')
const R = await p.evaluate(async () => {
  const M = await import('/src/artifacts.js')
  const state = JSON.parse(localStorage.getItem('raya_state_v1')), me = state.user.Id
  const roster = Object.keys(state.admin.roles), mate = roster.find(u => u !== me), mate2 = roster.filter(u => u !== me)[1], out = {}
  const keys = Object.keys(M.RECIPES), acme = state.opps[0].AccountId
  const make = (k, st = state) => M.makePage(st, k, k === 'account' ? { accountId: acme } : {}, { chatId: 'cht_x', prompt: M.RECIPES[k].ask })
  const all = Object.fromEntries(keys.map(k => [k, make(k)]))

  // 1. Shape: every recipe yields the same fields, at the current version, JSON-safe.
  const FIELDS = ['v', 'title', 'kind', 'recipe', 'args', 'audience', 'people', 'at', 'byId', 'source', 'log', 'connectors', 'refresh', 'data', 'html']
  out.shape = keys.map(k => ({ k, missing: FIELDS.filter(f => !(f in all[k])), v: all[k].v === M.ARTIFACT_VERSION, priv: all[k].audience === 'me' && all[k].people.length === 0, json: JSON.stringify(JSON.parse(JSON.stringify(all[k]))) === JSON.stringify(all[k]), size: all[k].html.length }))
  // 2. HTML safety: no script, no handler, no javascript: url, no external request, in any recipe; a hostile name stays text.
  const hostile = JSON.parse(JSON.stringify(state)); hostile.opps.forEach(o => { o.Name = '"><script>alert(1)</script><img src=x onerror=alert(2)>' + o.Name; o.NextStep = '<a href="javascript:alert(3)">x</a>' })
  // Parsed, not pattern-matched: escaped text may spell "onerror=" and stay harmless. What matters is which elements and attributes exist.
  const unsafe = h => { const d = new DOMParser().parseFromString(`<body>${h}</body>`, 'text/html'); // A dashboard's still page draws its bars as SVG rects. Inside an svg only rect is allowed: no script, no link, no foreign content.
    return !!d.querySelector('script, img, iframe, a, link, style, object, embed, form, input, button, video, audio, meta, base, foreignObject, use, image') || [...d.querySelectorAll('svg *')].some(e => e.tagName.toLowerCase() !== 'rect') || [...d.body.querySelectorAll('*')].some(e => [...e.attributes].some(at => /^on|href$|^src$|^style$|^srcdoc$|^action$/i.test(at.name))) }
  out.safe = keys.map(k => ({ k, clean: !unsafe(all[k].html), hostileClean: !unsafe(make(k, hostile).html) }))
  // 3. Each recipe's own ask finds that recipe; ordinary lines find none.
  out.match = keys.map(k => ({ k, got: M.matchArtifact(M.RECIPES[k].ask)?.recipe }))
  out.noMatch = ['What changed on Acme this week?', 'Draft an email to Lena', 'hello', 'Show me the pipeline', 'forecast', ''].map(t => [t, M.matchArtifact(t)?.recipe || null])
  // 4. Empty workspace: no deals. Every recipe still returns a valid page and does not throw.
  const empty = { ...state, opps: [] }
  out.empty = keys.map(k => { try { const a = make(k, empty); return { k, ok: a.html.includes('<h1>') && !/NaN|undefined|Infinity/.test(a.html) } } catch (e) { return { k, ok: false, err: String(e).slice(0, 80) } } })

  // 5. Access: the full table. 3 general states x people roles x 6 viewers.
  const base = all.pipeline, v = (userId, signedIn = true) => ({ userId, signedIn })
  const cases = []
  for (const [name, patch] of [['private', M.sharePatch([], 'restricted')], ['named viewer', M.sharePatch([{ id: mate, role: 'viewer' }], 'restricted')], ['named editor', M.sharePatch([{ id: mate, role: 'editor' }], 'restricted')], ['org viewer', M.sharePatch([], 'org', 'viewer')], ['org editor', M.sharePatch([], 'org', 'editor')], ['org viewer + named editor', M.sharePatch([{ id: mate, role: 'editor' }], 'org', 'viewer')]]) {
    const a = { ...base, ...patch }
    cases.push({ name, audience: a.audience, owner: M.accessOf(state, a, v(me)).role, mate: M.accessOf(state, a, v(mate)).role || M.accessOf(state, a, v(mate)).why, mate2: M.accessOf(state, a, v(mate2)).role || M.accessOf(state, a, v(mate2)).why, outside: M.accessOf(state, a, v('005OUT')).why, signedOut: M.accessOf(state, a, v(me, false)).why, nobody: M.accessOf(state, a, v(null)).why })
  }
  out.access = cases
  // 6. The org wall beats everything: a named person who leaves the roster loses access; so does an owner who leaves.
  const gone = JSON.parse(JSON.stringify(state)); delete gone.admin.roles[mate]
  out.wall = { namedLeft: M.accessOf(gone, { ...base, ...M.sharePatch([{ id: mate, role: 'editor' }], 'org', 'editor') }, v(mate)).why, missing: M.accessOf(state, null).why, newer: M.accessOf(state, { ...base, v: M.ARTIFACT_VERSION + 1 }, v(me)).why }
  // 7. sharePatch keeps the 1-word level and the lists in step. Version 1 people (ids) read as viewers.
  out.patch = { priv: M.sharePatch([], 'restricted'), named: M.sharePatch([{ id: mate, role: 'viewer' }], 'restricted'), org: M.sharePatch([{ id: mate, role: 'viewer' }], 'org', 'editor') }
  out.v1 = { people: M.peopleOf({ people: [mate] }), level: M.levelOf({ audience: 'workspace' }), general: M.generalOf({ audience: 'workspace' }), bad: M.levelOf({ audience: 'everyone-on-earth' }) }

  // 8. Refresh: same data means no change; it never edits what it was given; the log is capped; a missing connector blocks.
  const frozen = JSON.stringify(base), r1 = M.refreshPage(state, base)
  const moved = JSON.parse(JSON.stringify(state)); moved.opps.find(o => !o.IsClosed).Amount += 5000
  const r2 = M.refreshPage(moved, base)
  let a = base; for (let i = 0; i < 30; i++) a = { ...a, ...M.refreshPage(state, a).patch }
  const noCrm = JSON.parse(JSON.stringify(state)); for (const c of base.connectors) delete noCrm.conn[c.app]
  const r3 = M.refreshPage(noCrm, base)
  out.refresh = { same: r1.ok && r1.changed === false && r1.patch.refresh.runs === 2, pure: JSON.stringify(base) === frozen, moved: r2.ok && r2.changed === true && r2.patch.data.open === base.data.open + 5000, cap: a.log.length, runs: a.refresh.runs, blocked: !r3.ok && /Connect /.test(r3.why) && !!r3.need, noRecipe: M.refreshPage(state, { kind: 'scorecard' }).ok }
  // 9. refreshDue at the edges.
  const at = ms => ({ refresh: { policy: 'daily', lastAt: new Date(Date.now() - ms).toISOString() } })
  out.due = { manual: M.refreshDue({ refresh: { policy: 'manual', lastAt: '2020-01-01T00:00:00Z' } }), fresh: M.refreshDue(at(864e5 - 60000)), due: M.refreshDue(at(864e5 + 60000)), weeklyNot: M.refreshDue({ refresh: { policy: 'weekly', lastAt: new Date(Date.now() - 6 * 864e5).toISOString() } }), none: M.refreshDue({}) }

  // 10. 1 number, 1 value: the same figure agrees across the scorecard, the pipeline page, the forecast and the deals themselves.
  const open = state.opps.filter(o => !o.IsClosed), total = open.reduce((t, o) => t + (o.Amount || 0), 0), sc = M.pipelineScorecard(state)
  out.agree = { total, pipeline: all.pipeline.data.open, forecast: all.forecast.data.bands.reduce((t, x) => t + x.amount, 0), reps: all.reps.data.reps.reduce((t, x) => t + x.amount, 0), stages: all.pipeline.data.stages.reduce((t, x) => t + x.amount, 0), scDeals: sc.deals, n: open.length, forecastN: all.forecast.data.rows.length, repsN: all.reps.data.reps.reduce((t, x) => t + x.n, 0), risksPipeline: all.pipeline.data.risks.length, risksDeals: new Set(all.risks.data.rows.map(r => r.name)).size, scRisk: sc.rows.find(r => r.key === 'risk').value }
  // 11. Links: connectors name real apps for the need; the account brief belongs to its account only.
  out.links = { connectors: keys.every(k => all[k].connectors.every(c => !!c.app && !!c.label && M.RECIPES[k].needs.includes(c.need))), accountOnly: all.account.data.deals.every(d => state.opps.some(o => o.Name === d.name && o.AccountId === acme)), badAccount: (() => { try { return M.makePage(state, 'account', { accountId: 'nope' }).title } catch (e) { return 'THREW ' + e } })() }
  // 12. Lists: newest first; htmlOf and typeOf answer for every kind, old ones included.
  const st2 = { ...state, published: { a: { ...all.pipeline, at: '2026-01-01T00:00:00Z' }, b: { ...all.risks, at: '2026-06-01T00:00:00Z' }, old: { title: 'Morning brief', kind: 'brief', audience: 'workspace', at: '2026-03-01T00:00:00Z', byId: me } } }
  out.list = { order: M.artifactsOf(st2).map(x => x.id).join(), oldV: M.artifactOf(st2, 'old').v, oldLevel: M.levelOf(M.artifactOf(st2, 'old')), oldHtml: /<h1>Morning brief<\/h1>/.test(M.htmlOf(M.artifactOf(st2, 'old'))), types: M.artifactsOf(st2).map(x => M.typeOf(x).label).join(), scHtml: /<table>/.test(M.htmlOf({ title: 'S', kind: 'scorecard', data: sc })) }
  return out
})
const J = x => JSON.stringify(x)
ok('shape: all 11 recipes give every field, the current version, private, and survive JSON', R.shape.length === 11 && R.shape.every(x => !x.missing.length && x.v && x.priv && x.json), J(R.shape.filter(x => x.missing.length || !x.v || !x.priv || !x.json)))
ok('size: every page is under 20KB of HTML', R.shape.every(x => x.size < 20000), J(R.shape.map(x => [x.k, x.size])))
ok('safety: no script, handler, link, image or outside request in any page, even with hostile deal names', R.safe.every(x => x.clean && x.hostileClean), J(R.safe.filter(x => !x.clean || !x.hostileClean)))
ok('conversation: each recipe\'s own ask finds that recipe', R.match.every(x => x.got === x.k), J(R.match))
ok('conversation: ordinary lines make no artifact', R.noMatch.every(([, r]) => r === null), J(R.noMatch))
ok('empty workspace: every recipe still gives a valid page with no NaN or undefined', R.empty.every(x => x.ok), J(R.empty.filter(x => !x.ok)))
const A = Object.fromEntries(R.access.map(c => [c.name, c]))
ok('access: private lets in the owner only', A.private.owner === 'owner' && A.private.mate === 'private' && A.private.mate2 === 'private', J(A.private))
ok('access: a named viewer and a named editor get exactly their role; others are told they are not named', A['named viewer'].mate === 'viewer' && A['named editor'].mate === 'editor' && A['named viewer'].mate2 === 'not-named', J([A['named viewer'], A['named editor']]))
ok('access: org gives every teammate the org role', A['org viewer'].mate === 'viewer' && A['org viewer'].mate2 === 'viewer' && A['org editor'].mate2 === 'editor', J([A['org viewer'], A['org editor']]))
ok('access: a named editor keeps editor when the org is viewer', A['org viewer + named editor'].mate === 'editor' && A['org viewer + named editor'].mate2 === 'viewer', J(A['org viewer + named editor']))
ok('access: at every level, outside the org and signed out are refused, each with its own reason', R.access.every(c => c.outside === 'outside' && c.signedOut === 'signin' && c.nobody === 'signin' && c.owner === 'owner'), J(R.access.map(c => [c.name, c.outside, c.signedOut])))
ok('org wall: a named editor who leaves the roster is refused; a missing or newer artifact has its own reason', R.wall.namedLeft === 'outside' && R.wall.missing === 'missing' && R.wall.newer === 'newer', J(R.wall))
ok('sharePatch: the level follows the lists, and the org role is kept only for org', R.patch.priv.audience === 'me' && R.patch.named.audience === 'people' && R.patch.org.audience === 'org' && R.patch.org.orgRole === 'editor' && R.patch.named.orgRole === undefined && R.patch.org.v === 3, J(R.patch))
ok('upgrade: version 1 people read as viewers, "workspace" reads as org, an unknown level reads as private', R.v1.people[0].role === 'viewer' && R.v1.level === 'org' && R.v1.general === 'org' && R.v1.bad === 'me', J(R.v1))
ok('refresh: unchanged data says so, changed data moves the number, and the input is never edited', R.refresh.same && R.refresh.moved && R.refresh.pure, J(R.refresh))
ok('refresh: the history is capped at 20 while the run count keeps counting', R.refresh.cap === 20 && R.refresh.runs === 31, J(R.refresh))
ok('refresh: a missing connector blocks with the app named; a non-recipe artifact cannot refresh', R.refresh.blocked && R.refresh.noRecipe === false, J(R.refresh))
ok('refresh due: manual never, daily only after 24h, weekly not at 6 days, no policy never', R.due.manual === false && R.due.fresh === false && R.due.due === true && R.due.weeklyNot === false && R.due.none === false, J(R.due))
const g = R.agree
ok('1 number, 1 value: open pipeline agrees across the deals, pipeline page, forecast bands, stages and reps', g.total === g.pipeline && g.total === g.forecast && g.total === g.reps && g.total === g.stages, J(g))
ok('1 number, 1 value: deal counts and risk counts agree across scorecard, pipeline, forecast, reps and risk review', g.n === g.scDeals && g.n === g.forecastN && g.n === g.repsN && g.risksPipeline === g.risksDeals && g.scRisk === `${g.risksPipeline} of ${g.n}`, J(g))
ok('links: connectors match each recipe\'s needs; an account brief holds that account\'s deals only; an unknown account does not throw', R.links.connectors && R.links.accountOnly && !/THREW/.test(R.links.badAccount), J(R.links))
ok('lists: newest first; a brief published before versions reads as version 1, org level, with a page and a type', R.list.order === 'b,old,a' && R.list.oldV === 1 && R.list.oldLevel === 'org' && R.list.oldHtml && R.list.scHtml && R.list.types === 'Dashboard,Brief,Dashboard', J(R.list))
await done(b)
