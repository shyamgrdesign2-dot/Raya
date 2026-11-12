// Deterministic AI (10 Nov 2026, Mothi: "is artifacts, data models, agents everything strictly following kognitos.com/deterministic-ai",
// then "Yes, build them"). The page's 4 tests, each as a check that can fail. See docs/deterministic-2026-11-10.md.
//   Repeatable: a recipe on the same input gives the same result, twice, and on another day (the clock is part of the input).
//   Traceable: every artifact and every automation run carries its rule, the rule's version, and fingerprints of input and result.
//   Replayable: Replay runs that version on the saved input and gets the same result, even after the live data has moved.
//   Honest about doubt: a value from an AI step is written without a person only when its confidence clears the automation's level.
// Golden file: tests/golden/recipes.json holds a fixed input and 1 fingerprint per recipe. A recipe whose result moves must bump its
// version in src/artifacts.js RECIPE_VER, then: UPDATE=1 BASE=http://localhost:5175/ node tests/determinism.test.mjs
// Run: BASE=http://localhost:5175/ node tests/determinism.test.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { launch, page, fresh, go, suite, wt } from './lib.mjs'
const { ok, done } = suite('determinism')
const FILE = new URL('./golden/recipes.json', import.meta.url).pathname, AT = '2026-11-10T10:00:00.000Z'
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p, '/home')

// The golden input: the parts of the seeded state any recipe reads, saved once.
if (!existsSync(FILE) || process.env.UPDATE) {
  const made = await p.evaluate(async AT => {
    const M = await import('/src/artifacts.js'), state = JSON.parse(localStorage.getItem('raya_state_v1')), acct = state.opps[0].AccountId, input = {}, out = {}
    for (const k of Object.keys(M.RECIPES)) Object.assign(input, M.makePage(state, k, k === 'account' ? { accountId: acct } : {}, {}, AT).input)
    for (const k of Object.keys(M.RECIPES)) out[k] = { ver: M.recipeVer(k), hash: M.makePage(input, k, k === 'account' ? { accountId: acct } : {}, {}, AT).record.output }
    return { at: AT, acct, input, out }
  }, AT)
  writeFileSync(FILE, JSON.stringify(made, null, 1) + '\n'); console.log('golden written: ' + FILE)
}
const G = JSON.parse(readFileSync(FILE, 'utf8'))
const runGolden = pg => pg.evaluate(async G => {
  const M = await import('/src/artifacts.js'), out = {}
  for (const k of Object.keys(M.RECIPES)) { const args = k === 'account' ? { accountId: G.acct } : {}
    const a = M.makePage(G.input, k, args, {}, G.at).record, again = M.makePage(G.input, k, args, {}, G.at).record
    out[k] = { ver: M.recipeVer(k), hash: a.output, twice: a.output === again.output && a.input === again.input } }
  return out
}, G)
const now = await runGolden(p), keys = Object.keys(now)
const moved = keys.filter(k => !G.out[k] || now[k].hash !== G.out[k].hash).map(k => `${k}: ${G.out[k]?.hash} to ${now[k].hash}, version ${G.out[k]?.ver} to ${now[k].ver}`)
ok(`Repeatable: ${keys.length} recipes match the golden fingerprints`, !moved.length && keys.length === Object.keys(G.out).length, moved.join('\n') + (moved.length ? '\nIf the change is meant: bump RECIPE_VER for each, then run with UPDATE=1.' : ''))
ok('Repeatable: every recipe gives the same result twice on the same input', keys.every(k => now[k].twice), keys.filter(k => !now[k].twice).join(', '))
ok('Traceable: no result moved under an unchanged version', keys.every(k => now[k].hash === G.out[k]?.hash || now[k].ver !== G.out[k]?.ver))
{
  // Another day: the browser's clock is 9 days on. The golden input carries its own clock, so nothing may move.
  const q = await page(b, 1440, 900)
  await q.evaluateOnNewDocument(() => { const D = Date, shift = 9 * 864e5; const F = function (...a) { return a.length ? new D(...a) : new D(D.now() + shift) }; F.prototype = D.prototype; F.parse = D.parse; F.UTC = D.UTC; F.now = () => D.now() + shift; globalThis.Date = F })
  await fresh(q, '/home'); const later = await runGolden(q)
  const drift = keys.filter(k => later[k].hash !== G.out[k].hash)
  ok('Repeatable: the same input gives the same result 9 days later', !drift.length, drift.join(', ')); await q.close()
}

const R = await p.evaluate(async () => {
  const M = await import('/src/artifacts.js'), X = await import('/src/record.js')
  const state = JSON.parse(localStorage.getItem('raya_state_v1')), acct = state.opps[0].AccountId, out = {}
  const keys = Object.keys(M.RECIPES), save = a => JSON.parse(JSON.stringify(a))
  const all = Object.fromEntries(keys.map(k => [k, save(M.makePage(state, k, k === 'account' ? { accountId: acct } : {}, {}))]))
  out.fields = keys.filter(k => { const r = all[k].record; return !(r && r.recipe === k && r.ver === M.recipeVer(k) && /^[0-9a-f]{8}$/.test(r.input) && /^[0-9a-f]{8}$/.test(r.output) && r.at && all[k].records.length === 1 && all[k].input) })
  out.replay = keys.filter(k => { const r = M.replayPage(all[k]); return !(r.ok && r.same) })
  // The live data moves: a deal closes. The old artifact still replays the same; a refresh reads the new data and adds a record.
  const moved = save(state); moved.opps[0].IsClosed = true; moved.opps[0].Amount = 1
  const ref = M.refreshPage(moved, all.pipeline), after = save({ ...all.pipeline, ...ref.patch })
  out.afterMove = { oldSame: M.replayPage(all.pipeline).same, changed: ref.changed, records: after.records.length, newSame: M.replayPage(after).same, differ: after.record.output !== all.pipeline.record.output }
  // Tampering shows: change the saved result, or the saved input, and Replay says it is different.
  const t1 = save(all.forecast); t1.data = { ...t1.data, x: 1 }; const t2 = save(all.forecast); t2.input.opps[0].Amount = 123456789
  out.tamper = { data: M.replayPage(t1).same, input: M.replayPage(t2).same }
  // A recipe version the build no longer runs is refused with the reason, never replayed on other logic.
  const old = save(all.team); old.record.ver = 0; const none = save(all.team); delete none.input
  out.refused = { ver: M.replayPage(old), noInput: M.replayPage(none) }
  // record.js
  out.hash = { order: X.hashOf({ a: 1, b: { c: 2, d: 3 } }) === X.hashOf({ b: { d: 3, c: 2 }, a: 1 }), differs: X.hashOf({ a: 1 }) !== X.hashOf({ a: 2 }), list: X.hashOf([1, 2]) !== X.hashOf([2, 1]) }
  const cap = X.capture({ a: 1, b: 2, c: { n: 3 } }, s => s.a + s.c.n); out.capture = { keys: Object.keys(cap.input).join(','), out: cap.out }
  // The threshold table: level x minimum.
  out.clears = ['high', 'medium', 'low'].map(l => ['high', 'medium', 'never'].map(m => X.writeMode({ allowed: true, autonomy: 'auto', fromAi: true, level: l, min: m }).mode === 'auto' ? 1 : 0).join('')).join(' ')
  const w = o => X.writeMode({ allowed: true, autonomy: 'auto', fromAi: true, level: 'high', min: 'high', ...o }).mode
  out.modes = { sure: w({}), medium: w({ level: 'medium' }), mediumOk: w({ level: 'medium', min: 'medium' }), low: w({ level: 'low', min: 'medium' }), never: w({ min: 'never' }), noLevel: w({ level: undefined }), fixed: w({ fromAi: false, level: undefined }), notAuto: w({ autonomy: 'suggest' }), off: w({ autonomy: 'off' }), blocked: w({ allowed: false }),
    doubt: X.writeMode({ allowed: true, autonomy: 'auto', fromAi: true, level: 'low' }).doubt }
  // Agent versions.
  const ag = { id: 'a', createdAt: '2026-11-01T00:00:00.000Z', ownerId: 'u1', prompt: 'Do X', tools: { web: true }, status: 'running' }
  const same = X.withSpec(ag, { ...ag, status: 'paused', onHome: true }, 'u1', 't1')
  const v2 = X.withSpec(ag, { ...ag, prompt: 'Do Y' }, 'u2', 't2'), v3 = X.withSpec(v2, { ...v2, instructions: ['skip small'] }, 'u1', 't3')
  let many = ag; for (let i = 0; i < 30; i++) many = X.withSpec(many, { ...many, prompt: 'p' + i }, 'u1', 't')
  out.spec = { same: same.specV === undefined && !same.specVersions, v2: v2.specV, v2by: v2.specVersions[1].by, v2changed: v2.specVersions[1].changed.join(), v1kept: v2.specVersions[0].spec.prompt, v3: v3.specV, v3changed: v3.specVersions[2].changed.join(), cap: many.specVersions.length, capV: many.specV }
  return out
})
const J = x => JSON.stringify(x)
ok('Traceable: every artifact carries its recipe, version, input and result fingerprints, and its input', !R.fields.length, R.fields.join(', '))
ok('Replayable: every artifact replays to the same result after a save and load', !R.replay.length, R.replay.join(', '))
ok('Replayable: after the live data moves, the old artifact still replays the same, and a refresh is a new record', R.afterMove.oldSame && R.afterMove.changed && R.afterMove.records === 2 && R.afterMove.newSame && R.afterMove.differ, J(R.afterMove))
ok('Replayable: a changed result or a changed input shows as different', R.tamper.data === false && R.tamper.input === false, J(R.tamper))
ok('Replayable: another recipe version, or no saved input, is refused with the reason', !R.refused.ver.ok && /version 0/.test(R.refused.ver.why) && !R.refused.noInput.ok && /Refresh it once/.test(R.refused.noInput.why), J(R.refused))
ok('Fingerprints ignore key order and follow values and list order', R.hash.order && R.hash.differs && R.hash.list, J(R.hash))
ok('capture keeps only what was read', R.capture.keys === 'a,c' && R.capture.out === 4, J(R.capture))
ok('Doubt: the threshold table (high, medium, low against high, medium, never)', R.clears === '110 010 000', R.clears)
ok('Doubt: an Auto field is written alone only when the AI step clears the level; no level, or Never, goes to a person', R.modes.sure === 'auto' && R.modes.medium === 'review' && R.modes.mediumOk === 'auto' && R.modes.low === 'review' && R.modes.never === 'review' && R.modes.noLevel === 'review' && R.modes.doubt === true, J(R.modes))
ok('Doubt: a fixed value on an Auto field needs no confidence; other fields always go to a person; a field not allowed is blocked', R.modes.fixed === 'auto' && R.modes.notAuto === 'review' && R.modes.off === 'review' && R.modes.blocked === 'blocked', J(R.modes))
ok('Agents: pause and Home are not a new version; a new prompt is version 2 with who and what; version 1 is kept', R.spec.same && R.spec.v2 === 2 && R.spec.v2by === 'u2' && R.spec.v2changed === 'prompt' && R.spec.v1kept === 'Do X' && R.spec.v3 === 3 && R.spec.v3changed === 'rules from chat', J(R.spec))
ok('Agents: the version list keeps the last 20 and the number keeps counting', R.spec.cap === 20 && R.spec.capV === 31, J(R.spec))

// In the app. An artifact's Details has a Record row with Replay.
{
  await p.evaluate(() => localStorage.removeItem('raya_no_starters')); await go(p, '/artifacts', 1500)
  const id = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); return Object.keys(s.published || {}).find(k => s.published[k].recipe === 'pipeline') })
  await go(p, '/artifacts/' + id, 1200)
  await p.evaluate(() => document.querySelector('button[aria-label*="More"], button[aria-label*="actions"]')?.click()); await wt(200)
  await p.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].find(x => /Details/.test(x.textContent))?.click()); await wt(300)
  const row = () => p.evaluate(() => [...document.querySelectorAll('.modal li, .modal .list-card-row, .modal [class*="list-"]')].map(x => x.textContent).find(t => /^Record/.test(t)) || '')
  const before = await row()
  await p.evaluate(() => [...document.querySelectorAll('.modal button')].find(x => x.textContent.trim() === 'Replay')?.click()); await wt(200)
  const after = await row()
  ok('Artifact Details: the Record row names the recipe, its version and both fingerprints', /recipe "pipeline", version 1\. Input [0-9a-f]{8}, result [0-9a-f]{8}\. 1 read on record/.test(before), before)
  ok('Artifact Details: Replay says Same result', /Replayed\. Same result: [0-9a-f]{8}\./.test(after), after)
}
// An automation run has a decision record, and Replay gives the same result even after its settings change.
{
  await fresh(p, '/automations/a2'); await wt(600)   // a2 is live with no draft, so it has Run now
  const click = (sel, re) => p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].filter(x => x.getBoundingClientRect().width > 0).find(x => new RegExp(re).test((x.getAttribute('aria-label') || '') + ' ' + x.textContent.trim())); el?.click(); return !!el }, sel, re)
  const ran = await click('button', '^\\s*Run now'); await wt(300); await click('.modal .btn.primary', 'Run'); await wt(2200)
  await click('[role="tab"], .tab', 'Runs'); await wt(500)
  await p.evaluate(() => document.querySelector('.automation-body table tbody tr button.link-button, .automation-body [role="row"] button.link-button')?.click()); await wt(400)
  const text = () => p.evaluate(() => document.querySelector('.automation-drawer')?.textContent || '')
  const t1 = await text()
  ok('Run: the drawer shows a decision record with an id, the rule version, input and result', ran && /DEC-\d{4}-\d{2}-\d{2}-[0-9a-f]{6}/.test(t1) && /version \d+ \([0-9a-f]{8}\)\. Input [0-9a-f]{8}\. Result [0-9a-f]{8}\./.test(t1), t1.slice(0, 400))
  ok('Run: it says the level it writes alone at, and how many items went to a person', /Writes on its own at: high confidence only\. (\d+ items? went to a person in Approvals|Nothing needed a person)\./.test(t1), t1.slice(0, 500))
  await click('.automation-drawer button', '^\\s*Replay'); await wt(200)
  const t2 = await text()
  ok('Run: Replay says Same result', /Same result: [0-9a-f]{8}\./.test(t2), t2.slice(0, 500))
  // Change the settings, then replay the same run: it ran under the old settings, so the result is still the same.
  await p.keyboard.press('Escape'); await wt(200); await click('[role="tab"], .tab', 'Settings'); await wt(400)
  const opts = await p.evaluate(() => { const s = document.querySelector('[aria-label^="Write on its own at"]'); return s ? [s.textContent.trim()] : [] })
  const locked = await p.evaluate(() => [...document.querySelectorAll('.automation-locked')].map(x => x.textContent.trim()))
  ok('Settings: "When Raya is not sure" has the level control, and Always a person lists emails and new records', opts[0] === 'High confidence only' && locked.length === 2 && /Emails/.test(locked[0]) && /New records/.test(locked[1]), J({ opts, locked }))
}
{
  // a1 has an AI step. Its sample run states the step's confidence and why, and says a sample run cannot be replayed.
  await go(p, '/automations/a1', 800)
  await p.evaluate(() => [...document.querySelectorAll('[role="tab"], .tab')].find(x => /Runs/.test(x.textContent))?.click()); await wt(500)
  await p.evaluate(() => document.querySelector('.automation-body button.link-button')?.click()); await wt(400)
  await p.evaluate(() => [...document.querySelectorAll('.automation-drawer button')].find(x => x.textContent.trim() === 'Replay')?.click()); await wt(200)
  const t = await p.evaluate(() => document.querySelector('.automation-drawer')?.textContent || '')
  ok('Run: each AI step states its confidence and why', /(High|Medium|Low) confidence\. (The contact said it|Inferred from|No quote)/.test(t), t.slice(0, 300))
  ok('Run: a sample run says it has no saved input to replay', /A sample run\. It has no saved input to replay/.test(t))
}
await done(b)
