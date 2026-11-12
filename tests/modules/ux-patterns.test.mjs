// UX patterns pass (8 Nov 2026): page not found, old links still redirect, the loading skeleton, the shortcut sheet (?) and
// G-then-letter navigation, at 1440 and 390, repeat and new user. The crash screen (components/PageGuard.jsx PageError) needs a page
// that throws, which no route does on purpose; it was checked by hand with a temporary throw in Signals (removed).
// Run: BASE=http://localhost:5175/ node tests/modules/ux-patterns.test.mjs
import { launch, page, go, fresh, newUser, wt, errs, suite } from '../lib.mjs'
// Same list as src/components/Shortcuts.jsx GO_KEYS (Node cannot import the .jsx).
// 9 Nov 2026: Today merged into Home; G T now opens Tasks (docs/ia-home-2026-11-09.md).
const GO_KEYS = [['h', 'Home', '/home'], ['t', 'Tasks', '/tasks'], ['p', 'Deals', '/pipeline'], ['a', 'Companies', '/accounts'],
  ['e', 'Events', '/events'], ['s', 'Signals', '/signals'], ['m', 'Meetings', '/accounts?tab=meetings'], ['k', 'Knowledge', '/knowledge'],
  ['j', 'Agents', '/agents'], [',', 'Settings', '/settings']]

const { ok, done } = suite('ux-patterns')
const b = await launch()
const h1s = p => p.evaluate(() => [...document.querySelectorAll('main h1')].map(h => h.textContent.trim()))
const hash = p => p.evaluate(() => location.hash)
const dialog = p => p.evaluate(() => document.querySelector('[role="dialog"]')?.getAttribute('aria-label') || null)
// The panel may be open from an earlier run in this browser: close it so main is the page under test.
const noChat = p => p.evaluate(() => document.querySelector('.side-chat [aria-label="Close chat"]')?.click())

for (const [w, user] of [[1440, 'repeat'], [1440, 'new'], [390, 'repeat']]) {
  const p = await page(b, w)
  const tag = `${w} ${user}`
  if (user === 'new') await newUser(p); else await fresh(p, '/today')
  await noChat(p)

  // Page not found: 1 h1, a way back, a way to search. Back to Home lands on Home.
  await go(p, '/zzz-nope', 800)
  ok(`${tag}: unknown route shows "Page not found" (1 h1)`, JSON.stringify(await h1s(p)) === '["Page not found"]', JSON.stringify(await h1s(p)))
  await p.evaluate(() => [...document.querySelectorAll('.page-guard button')].find(x => x.textContent.trim() === 'Search')?.click()); await wt(300)
  ok(`${tag}: not found Search opens search`, !!(await p.$('[role="dialog"]')) || !!(await p.$('.gsearch, [aria-label*="Search" i] input')), String(await dialog(p)))
  await p.keyboard.press('Escape'); await wt(200)
  await p.evaluate(() => [...document.querySelectorAll('.page-guard button')].find(x => x.textContent.trim() === 'Back to Home')?.click()); await wt(500)
  ok(`${tag}: not found Back to Home lands on Home`, (await hash(p)).startsWith('#/home'), await hash(p))

  // Old links still move on; none of them may flash or stay on "Page not found".
  for (const old of ['/people', '/upnext', '/reports', '/calls', '/vault', '/files', '/preferences']) {
    await go(p, old, 900)
    const hs = await h1s(p)
    ok(`${tag}: old link ${old} redirects, never "Page not found"`, !hs.includes('Page not found') && (await hash(p)) !== '#' + old, `${await hash(p)} ${JSON.stringify(hs)}`)
  }
  // Real pages and bad record ids are not caught by the route-level not found.
  for (const r of ['/today', '/pipeline', '/settings/profile', '/crm/deals/nope']) {
    await go(p, r, 800)
    ok(`${tag}: ${r} is not the route-level not found`, !(await h1s(p)).includes('Page not found'), JSON.stringify(await h1s(p)))
  }

  if (w < 900) { await p.close(); continue } // Keyboard shortcuts are a desktop pattern; phones have no keyboard to press them with.

  // ? opens the sheet, Esc closes it. It lists every Go to key.
  await go(p, '/today', 700); await p.click('main h1').catch(() => {})
  await p.keyboard.type('?'); await wt(300)
  ok(`${tag}: ? opens Keyboard shortcuts`, (await dialog(p)) === 'Keyboard shortcuts', String(await dialog(p)))
  const listed = await p.evaluate(() => [...document.querySelectorAll('.shortcut-list dt')].map(d => d.textContent.trim()))
  ok(`${tag}: the sheet lists every Go to page`, GO_KEYS.every(([, label]) => listed.includes(label)), listed.join(', '))
  await p.keyboard.press('Escape'); await wt(300)
  ok(`${tag}: Esc closes the sheet`, !(await dialog(p)))

  // G then each letter goes to its page.
  for (const [k, label, to] of GO_KEYS) {
    await go(p, '/pipeline', 500); await p.click('main h1').catch(() => {})
    await p.keyboard.press('g'); await p.keyboard.press(k === ',' ? 'Comma' : k); await wt(600)
    const at = await hash(p)
    ok(`${tag}: G then ${k.toUpperCase()} goes to ${label}`, at.startsWith('#' + to) || (to === '/accounts' && at.startsWith('#/accounts')), at)
  }

  // Not while typing: G then T inside a field types the letters and stays put.
  await go(p, '/pipeline', 700)
  await p.click('main input[type="search"], main .crm-search input'); await p.keyboard.type('gt'); await wt(500)
  ok(`${tag}: G T inside a search field does not navigate`, (await hash(p)).startsWith('#/pipeline'), await hash(p))
  // Not after the 1.2 second window.
  await p.click('main h1'); await p.keyboard.press('g'); await wt(1400); await p.keyboard.press('t'); await wt(500)
  ok(`${tag}: G, a pause, then T does not navigate`, (await hash(p)).startsWith('#/pipeline'), await hash(p))
  // Not with another dialog open: ? inside search does nothing.
  await p.keyboard.down(process.platform === 'darwin' ? 'Meta' : 'Control'); await p.keyboard.press('k'); await p.keyboard.up(process.platform === 'darwin' ? 'Meta' : 'Control'); await wt(300)
  const searchOpen = await dialog(p)
  await p.keyboard.press('Escape'); await wt(200)
  ok(`${tag}: Cmd or Ctrl K still opens search`, !!searchOpen, String(searchOpen))

  // The user menu opens the same sheet.
  await p.evaluate(() => window.dispatchEvent(new Event('raya:shortcuts'))); await wt(300)
  ok(`${tag}: the user menu event opens the sheet`, (await dialog(p)) === 'Keyboard shortcuts', String(await dialog(p)))
  await p.keyboard.press('Escape'); await wt(200)
  await p.close()
}

// Skeleton: hold back a page's code for 1.5s on its first visit, and the outline shows, then the page replaces it.
{
  const p = await page(b, 1440)
  // A fresh browser that has not loaded Signals yet: start on Today, then go to Signals for the 1st time.
  await fresh(p, '/today'); await noChat(p)
  let hold = false
  const held = []
  p.removeAllListeners('request')
  p.on('request', r => { const u = r.url(); if (hold && /Signals/.test(u)) { held.push(u); setTimeout(() => r.continue().catch(() => {}), 1500); return } r.continue().catch(() => {}) })
  hold = true
  await p.evaluate(() => { location.hash = '/signals' }); await wt(500)
  const during = await p.evaluate(() => !!document.querySelector('main .page-skeleton'))
  await wt(2000)
  const after = await p.evaluate(() => ({ sk: !!document.querySelector('main .page-skeleton'), h1: document.querySelector('main h1')?.textContent }))
  ok('1440: the skeleton shows while a page loads, then the page replaces it', held.length > 0 && during && !after.sk && !!after.h1, JSON.stringify({ held: held.length, during, ...after }))
  await p.close()
}

ok('ux-patterns: 0 console errors', errs.length === 0, errs.slice(0, 3).join(' || '))
await done(b)
