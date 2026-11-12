// Get started (#/get-started) end to end as a new user, 1440 and 390 wide (10 Nov 2026, docs/get-started-ux-2026-11-10.md).
// Progress matches guideOf everywhere, 1 clear next action, feedback on completion, skip lasts, blocked steps say what unlocks them,
// every exit returns, the finish card shows when all 10 are done.
import { launch, page, go, newUser, fresh, st, put, wt, loadSrc, ART, suite } from './lib.mjs'
const { ok, done } = suite('get-started')
const { guideOf } = await loadSrc('src/guide.js')
const b = await launch()
const hash = p => p.evaluate(() => location.hash)
const G = async p => guideOf(await st(p))
const view = p => p.evaluate(() => ({
  bar: +document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow'), left: document.querySelector('.setup-guide-left')?.textContent,
  next: document.querySelector('.setup-guide-next h2')?.textContent, nextWhy: document.querySelector('.setup-guide-next h2 + p')?.textContent,
  primary: [...document.querySelectorAll('.setup-guide-next .btn.primary')].map(x => x.textContent.trim()),
  skip: [...document.querySelectorAll('.setup-guide-next button')].some(x => x.textContent.trim() === 'Skip for now'),
  just: document.querySelector('.setup-guide-just')?.textContent || '', justRows: document.querySelectorAll('.setup-guide-step.just').length,
  rows: Object.fromEntries([...document.querySelectorAll('.setup-guide-step')].map(x => [x.querySelector('b').textContent, { why: x.querySelector('.setup-guide-why').textContent, act: x.querySelector('button, .setup-guide-tag')?.textContent }])),
}))
// A step's action: its row button, or the Up next button when it is the step up next (its row then reads Next).
const clickStep = (p, t) => p.evaluate(t => { const r = [...document.querySelectorAll('.setup-guide-step')].find(x => x.querySelector('b').textContent === t); (r.querySelector('button') || document.querySelector('.setup-guide-next .btn.primary')).click() }, t)
const clickNext = p => p.evaluate(() => document.querySelector('.setup-guide-next .btn.primary').click())
const btn = (p, sel, re) => p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].filter(x => x.checkVisibility()).find(x => new RegExp(re).test(x.textContent.trim())); el?.click(); return el?.textContent.trim() }, sel, re)
async function connect(p, app) {
  await wt(500)
  await p.evaluate(app => { const r = [...document.querySelectorAll('[role=dialog] .sheet-app')].find(x => !app || x.querySelector('b')?.textContent === app); r?.querySelector('.btn.primary')?.click() }, app); await wt(300)
  await btn(p, '[role=dialog] .btn.primary', '^Allow access$'); await wt(2500)
  await p.evaluate(() => [...document.querySelectorAll('[role=dialog] .btn.primary')].pop()?.click()); await wt(600)
}

for (const W of [1440, 390]) {
  const p = await page(b, W, W < 500 ? 844 : 900), T = W + ' '
  const shot = n => p.screenshot({ path: ART + `get-started-${W}-${n}.png` })
  await newUser(p); await go(p, '/get-started', 700)
  // 1. Start: endowed progress, bar = guideOf, 1 primary action.
  let g = await G(p), v = await view(p)
  ok(T + '1 new user starts at 1 of 10, bar and line match guideOf', g.done === 1 && g.total === 10 && v.bar === 1 && v.left === '9 steps left · 1 of 10 done', `${g.done}/${g.total} bar ${v.bar} | ${v.left}`)
  ok(T + '1 Up next is Connect your email, 1 primary button, no celebration yet', v.next === 'Connect your email' && v.primary.length === 1 && v.primary[0] === 'Connect' && !v.just, JSON.stringify(v.primary) + v.just)
  await shot(1)
  // 2. Exit: Not now in the connect sheet returns to the page, nothing ticks.
  await clickNext(p); await wt(500); await btn(p, '[role=dialog] .btn', '^Not now$'); await wt(300)
  ok(T + '2 Not now closes the sheet, stays on Get started, nothing ticks', (await hash(p)) === '#/get-started' && !(await p.$('[role=dialog]')) && (await G(p)).done === 1)
  // 3. Complete: Google Workspace ticks email and calendar; the card names both; Up next moves on.
  await clickNext(p); await connect(p, 'Google Workspace')
  g = await G(p); v = await view(p)
  ok(T + '3 connecting Google ticks email and calendar; bar 3', g.done === 3 && v.bar === 3 && (await hash(p)) === '#/get-started', `${g.done} bar ${v.bar} ${await hash(p)}`)
  ok(T + '3 the Up next card names what just got done, both rows tinted', /Connect your email and Connect your calendar are done/.test(v.just) && v.justRows === 2, v.just + ' rows ' + v.justRows)
  await shot(3)
  ok(T + '3 Up next moved to Bring your deals', v.next === 'Bring your deals', v.next)
  await go(p, '/home', 300); await go(p, '/get-started', 600); v = await view(p)
  ok(T + '3 the celebration shows once: gone on the next visit', !v.just && v.justRows === 0, v.just)
  // 4. Blocked: without a CRM, approve, decide and brief say what unlocks them and offer Connect CRM; Up next skips them.
  const blocked = ['Approve a suggested change', 'Edit or skip a suggestion', 'Read your morning brief']
  ok(T + '4 no CRM: 3 steps say they unlock with a CRM and offer Connect CRM', blocked.every(t => /^Unlocks when your CRM is connected/.test(v.rows[t].why) && v.rows[t].act === 'Connect CRM'), JSON.stringify(blocked.map(t => v.rows[t])))
  // 5. Skip for now: moves Up next past blocked steps, lasts after leaving, and the button goes when nothing else is ready.
  await btn(p, '.setup-guide-next button', '^Skip for now$'); await wt(300); v = await view(p)
  ok(T + '5 Skip moves Up next to the next ready step, not a blocked one', v.next === 'Edit a field yourself', v.next)
  await go(p, '/home', 300); await go(p, '/get-started', 600)
  ok(T + '5 a skip lasts after leaving and coming back', (await view(p)).next === 'Edit a field yourself', (await view(p)).next)
  for (let i = 0; i < 6; i++) await btn(p, '.setup-guide-next button', '^Skip for now$')
  await wt(300); v = await view(p)
  ok(T + '5 after skipping every ready step, Skip for now is gone and 1 action stays', !v.skip && v.primary.length === 1, JSON.stringify(v))
  await shot(5)
  // 6. Every open row's button goes somewhere real; Back returns to Get started.
  const rows = await p.evaluate(() => [...document.querySelectorAll('.setup-guide-step')].map((x, i) => [i, x.querySelector('b').textContent, x.querySelector('button')?.textContent]).filter(x => x[2]))
  const trips = []
  for (const [i, t] of rows) {
    await go(p, '/get-started', 400)
    await p.evaluate(i => document.querySelectorAll('.setup-guide-step')[i].querySelector('button').click(), i); await wt(600)
    const h = await hash(p), sheet = !!(await p.$('[role=dialog]'))
    if (sheet) { await p.keyboard.press('Escape'); await wt(250) } else { await p.goBack(); await wt(500) }
    trips.push({ t, went: sheet ? 'sheet' : h, back: await hash(p) })
  }
  ok(T + '6 every open row opens a page or a sheet, and Back or Escape returns to Get started', trips.length >= 4 && trips.every(x => x.went !== '#/get-started' && x.back === '#/get-started'), JSON.stringify(trips))
  // 7. Unlock: connecting a CRM turns the blocked steps into real ones; approving 1 moves page, bar and ring together.
  await go(p, '/get-started', 500)
  await clickStep(p, 'Approve a suggested change')
  await connect(p, 'HubSpot'); await go(p, '/get-started', 600); v = await view(p); g = await G(p)
  const live = r => /^(Start|Next)$/.test(r.act) && !/^Unlocks|^Nothing waiting/.test(r.why)
  ok(T + '7 with a CRM, approve and decide unblock (Start or Next); the CRM ticks Bring your deals', live(v.rows['Approve a suggested change']) && live(v.rows['Edit or skip a suggestion']) && g.steps.find(x => x.id === 'crm').done, JSON.stringify(v.rows['Approve a suggested change']))
  ok(T + '7 brief now waits on a first agent result and points to Agents', /first result from an agent/.test(v.rows['Read your morning brief'].why) && /^(Start|Next)$/.test(v.rows['Read your morning brief'].act), JSON.stringify(v.rows['Read your morning brief']))
  const before = g.done
  await clickStep(p, 'Approve a suggested change'); await wt(900)
  await btn(p, 'aside.approvals-drawer button', '^Approve$'); await wt(1200); await p.keyboard.press('Escape'); await wt(200)
  await go(p, '/get-started', 600); v = await view(p); g = await G(p)
  const ring = await p.evaluate(async () => { document.querySelector('.side .user-button')?.click(); await new Promise(r => setTimeout(r, 300)); return document.querySelector('.menu-item.mi-setup')?.getAttribute('aria-label') })
  await p.keyboard.press('Escape')
  ok(T + '7 approving 1 change: guideOf, bar and profile ring all move by 1; the card says so', g.done === before + 1 && v.bar === g.done && ring === `Setup, ${g.done} of 10 done` && /Approve a suggested change is done/.test(v.just), `${before} -> ${g.done} bar ${v.bar} ring ${ring} | ${v.just}`)
  await shot(7)
  // 8. Layout: no sideways scroll, the Up next action is in the first screen, targets at least 32px tall.
  const lay = await p.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth, top: document.querySelector('.setup-guide-next .btn.primary')?.getBoundingClientRect().bottom, small: [...document.querySelectorAll('.setup-guide button')].filter(x => x.checkVisibility() && x.getBoundingClientRect().height < 32).map(x => x.textContent.trim()) }))
  ok(T + '8 no sideways scroll, Up next action above the fold, no button under 32px', !lay.x && lay.top < innerHeightOf(W) && !lay.small.length, JSON.stringify(lay))
  await p.close()
}
function innerHeightOf(W) { return W < 500 ? 844 : 900 }

// 9. Finish: all 10 done shows the finish card, no skip, and the profile menu drops Set up Raya.
{
  const p = await page(b, 1440)
  await fresh(p, '/home')
  await put(p, `s.reviewItems[0].status = 'applied'; s.reviewItems[1].status = 'skipped'; s.brief.issuedAt = s.brief.issuedAt || new Date().toISOString(); s.brief.readAt = new Date().toISOString()
    s.crm.history = [{ by: 'you', at: new Date().toISOString() }, ...(s.crm.history || [])]; s.invites = [{ email: 'sam@example.com', at: new Date().toISOString() }]`)
  await go(p, '/get-started', 700)
  const g = await G(p), v = await view(p)
  const fin = await p.evaluate(() => ({ h: document.querySelector('.gd-done h2')?.textContent, btn: document.querySelector('.gd-done .btn.primary')?.textContent }))
  const menu = await p.evaluate(async () => { document.querySelector('.side .user-button')?.click(); await new Promise(r => setTimeout(r, 300)); return !!document.querySelector('.menu-item.mi-setup') })
  ok('9 all 10 done: finish card, Go to Home, no Skip, no Set up Raya in the menu', g.done === 10 && fin.h === 'Raya is set up' && fin.btn === 'Go to Home' && !v.skip && !menu && v.left === 'All set · 10 of 10 done', JSON.stringify({ d: g.done, fin, menu, left: v.left, open: g.steps.filter(x => !x.done).map(x => x.id) }))
  await p.screenshot({ path: ART + 'get-started-1440-9-finish.png' })
}
await done(b)
