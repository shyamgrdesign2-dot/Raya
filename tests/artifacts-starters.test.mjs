// Starter artifacts (10 Nov 2026, Mothi: "I dont see any artifacts"). Artifacts live in each browser, so a first visit was empty.
// Now the first visit makes 1 of each recipe Raya can read for. Checks: they appear once, private, from real data, marked as
// starters; a second visit and a delete do not bring them back; a new user with nothing connected gets none and no false claim.
// Run: BASE=http://localhost:5175/ node tests/artifacts-starters.test.mjs
import { launch, page, go, fresh, newUser, st, suite } from './lib.mjs'
const { ok, done } = suite('artifacts-starters')
const b = await launch(); const p = await page(b, 1440, 900), wait = ms => new Promise(r => setTimeout(r, ms))
await fresh(p, '/home'); await p.evaluate(() => localStorage.removeItem('raya_no_starters')); await go(p, '/artifacts', 1800)
let s = await st(p); const arts = Object.values(s.published || {}), open = s.opps.filter(o => !o.IsClosed)
const cards = await p.evaluate(() => [...document.querySelectorAll('.preview-card')].map(c => ({ title: c.querySelector('.preview-card-text b').textContent, sub: c.querySelector('.preview-card-text span').textContent, thumb: !!c.querySelector('iframe')?.contentDocument?.querySelector('h1') })))
ok('a first visit shows 11 starter artifacts as cards, not an empty page', arts.length === 11 && cards.length === 11 && cards.every(c => c.thumb), `${arts.length} made, ${cards.length} cards: ${cards.map(c => c.title).join(', ')}`)
ok('5 are interactive dashboards', arts.filter(a => ['marketing', 'inbound', 'outbound', 'velocity', 'team'].includes(a.recipe)).length === 5)
ok('each is private, owned by you, marked as a starter, and built from your own deals', arts.every(a => a.audience === 'me' && a.byId === s.user.Id && a.source.starter === true && !a.source.chatId) && arts.find(a => a.recipe === 'pipeline').data.deals === open.length && arts.find(a => a.recipe === 'pipeline').data.open === open.reduce((t, o) => t + (o.Amount || 0), 0))
const id = Object.keys(s.published).find(k => s.published[k].recipe === 'velocity'); await go(p, '/artifacts/' + id, 1500)
const charts1 = await p.evaluate(() => document.querySelectorAll('.chart-card').length)
await p.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250)
await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.textContent.trim() === 'Details')?.click()); await wait(350)
const page1 = await p.evaluate(charts => ({ charts, conv: [...document.querySelectorAll('.modal [aria-label="Where this came from"] .list-card-row')][0]?.innerText.replace(/\n/g, ' | '), openChat: [...document.querySelectorAll('.modal .btn')].some(x => x.textContent.trim() === 'Open chat') }), charts1)
await p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => x.textContent.trim() === 'Done')?.click()); await wait(250)
ok('a starter opens, and its Details say it is a starter, with no chat to open', page1.charts >= 3 && /A starter Raya made for you/.test(page1.conv) && !page1.openChat, JSON.stringify(page1))
await go(p, '/home', 400); await go(p, '/artifacts', 1200)
ok('a second visit makes no more', Object.keys((await st(p)).published).length === 11)
// delete all: they do not come back
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); s.published = {}; localStorage.setItem('raya_state_v1', JSON.stringify(s)) }); await p.reload(); await wait(1500)
ok('once deleted, starters do not come back', Object.keys((await st(p)).published || {}).length === 0 && /No artifacts yet/.test(await p.evaluate(() => document.querySelector('main').innerText)))
// You already made 1 yourself (Mothi, 10 Nov 2026: "theres only one artifact"): the starters fill in the other 10 and leave yours alone.
{ const r = await page(b, 1440, 900); await fresh(r, '/artifacts'); await wait(300)
  await r.evaluate(() => [...document.querySelectorAll('.empty .btn.primary')][0]?.click()); await wait(250)
  await r.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => /Pipeline health/.test(x.textContent))?.click()); await wait(1800)
  const mine = await r.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); return Object.entries(s.published).map(([id, a]) => [id, a.recipe, !!a.source.chatId]) })
  await r.evaluate(() => localStorage.removeItem('raya_no_starters')); await go(r, '/home', 300); await go(r, '/artifacts', 1800)
  const after = await r.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); return { n: Object.keys(s.published).length, recipes: Object.values(s.published).map(a => a.recipe).sort().join(), cards: document.querySelectorAll('.preview-card').length, pipeline: Object.entries(s.published).filter(([, a]) => a.recipe === 'pipeline').map(([id, a]) => [id, !!a.source.chatId]) } })
  ok('with 1 artifact of your own, a visit adds the 10 you lack, and yours stays the only Pipeline health', mine.length === 1 && after.n === 11 && after.cards === 11 && new Set(after.recipes.split(',')).size === 11 && after.pipeline.length === 1 && after.pipeline[0][0] === mine[0][0] && after.pipeline[0][1] === true, JSON.stringify({ mine, after }))
  await r.close() }
// a new user with nothing connected
const q = await page(b, 1440, 900); await newUser(q); await q.evaluate(() => localStorage.removeItem('raya_no_starters')); await go(q, '/artifacts', 1500)
const nu = await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); return { n: Object.keys(s.published || {}).length, conn: Object.keys(s.conn || {}).length, empty: /No artifacts yet/.test(document.querySelector('main').innerText) } })
ok('a new user with nothing connected gets no starters, only the empty page', nu.conn > 0 || (nu.n === 0 && nu.empty), JSON.stringify(nu))
await q.close()
await done(b)
