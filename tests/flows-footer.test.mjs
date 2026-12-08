// Sidebar foot flows (22 Oct 2026): Settings, What's new and Help (all in the profile menu now), credits and Upgrade, Setup ring, profile menu (Ben), workspace menu,
// contrast and size of every panel and menu. 1440, the collapsed sidebar, and 390 where the profile menu lives in the top bar.
// 22 Oct 2026 redesigns: the profile menu is grouped (user row on top, Prototype only heading, Support folded into Help) and
// Setup (#/get-started) is 1 page with a progress bar, an Up next card and 3 sections (no tabs).
// Run against the dev server only: BASE=http://localhost:5175/ node tests/flows-footer.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, put, fresh, suite, ART, errs, K, loadSrc, TEST_UI } from './lib.mjs'
const enabledUi = new Set(TEST_UI?.split(','))
if (['shell', 'settings', 'onboarding', 'auth', 'deals'].every(flag => enabledUi.has(flag))) {
  await import('./modules/account-shell-modern.mjs')
}
const { ok, done } = suite('flows-footer')
const DIR = ART + 'flows/footer/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const p = await page(b, 1440)
const shot = (pg, flow, n, step) => pg.screenshot({ path: DIR + `${flow}-${String(n).padStart(2, '0')}-${step}.png` })
const hash = pg => pg.evaluate(() => location.hash)
// Copy rules on what is on screen: no em dash, never "OK". (Agents is the product noun since 24 Oct 2026, so it is not banned.)
async function copy(pg, label, sel = 'body') {
  const t = await pg.evaluate(s => [...document.querySelectorAll(s)].map(x => x.innerText).join('\n'), sel)
  const bad = [/—/.test(t) && 'em dash', /\bOK\b/.test(t) && 'OK'].filter(Boolean)
  ok(`${label}: copy (no em dash, OK)`, !bad.length, bad.join('; '))
}
const sideBtn = (pg, re) => pg.evaluateHandle(r => [...document.querySelectorAll('.side-foot button, .side-head button')].find(x => new RegExp(r).test(x.getAttribute('aria-label') || x.textContent.trim()) && x.checkVisibility()), re)
const click = async (pg, re) => { const h = await sideBtn(pg, re); const el = h.asElement(); if (!el) return false; await el.click(); await wt(350); return true }
const menuItems = pg => pg.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].map(x => x.textContent.trim()))
const pick = async (pg, re) => { const r = await pg.evaluate(r => { const el = [...document.querySelectorAll('.menu .menu-item')].find(x => new RegExp(r).test(x.textContent.trim())); el?.click(); return !!el }, re); await wt(600); return r }
// The Ben button's label is "Ben, profile menu", plus ", new updates" while What's new is unseen.
const userBtn = pg => pg.evaluateHandle(() => [...document.querySelectorAll('button[aria-label*="profile menu"]')].find(x => x.checkVisibility()))
const openUser = async pg => { await (await userBtn(pg)).asElement().click(); await wt(400) }
const viaUser = async (pg, re) => { await openUser(pg); return pick(pg, re) }
const avDot = pg => pg.evaluate(() => !!document.querySelector('.side-foot .user-avatar .rail-new'))
const userLabel = pg => pg.evaluate(() => [...document.querySelectorAll('button[aria-label*="profile menu"]')].find(x => x.checkVisibility())?.getAttribute('aria-label') || '')
// Menu rows: none overlaps another, each is 1 line (<= 40px) except the user row on top.
const rowsOk = pg => pg.evaluate(() => {
  const r = [...document.querySelectorAll('.menu .menu-item')].map((x, i) => ({ i, t: x.textContent.trim().slice(0, 20), b: x.getBoundingClientRect() }))
  const bad = []
  for (const a of r) { if (a.i > 0 && a.b.height > 40) bad.push(`${a.t} h${Math.round(a.b.height)}`); for (const c of r) if (c.i > a.i && a.b.bottom - c.b.top > .5 && c.b.bottom - a.b.top > .5 && a.b.right - c.b.left > .5 && c.b.right - a.b.left > .5) bad.push(`${a.t} overlaps ${c.t}`) }
  return bad
})
// The user row: first item, avatar, name, email as the sub line.
const userRow = pg => pg.evaluate(() => { const x = document.querySelector('.menu .menu-item'); return { av: !!x?.querySelector('.avatar'), name: x?.querySelector('.grow')?.firstChild?.textContent || '', sub: x?.querySelector('small')?.textContent || '' } })
const pickUser = async pg => { await pg.evaluate(() => document.querySelector('.menu .menu-item')?.click()); await wt(600) }
const focusIs = (pg, re) => pg.evaluate(r => new RegExp(r).test(document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent.trim() || ''), re)
// Contrast and size inside a popup or dialog (tests/system.test.mjs method).
const audit = (pg, sel) => pg.evaluate(sel => {
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
  const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(248,247,247)' }
  const out = { contrast: [], small: [] }
  for (const root of document.querySelectorAll(sel)) {
    for (const el of root.querySelectorAll('*')) {
      if (!el.checkVisibility() || el.closest('[disabled], .sr-only') || /avatar|logo/i.test(el.className)) continue
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
      const cs = getComputedStyle(el), a = lum(cs.color), c = lum(bgOf(el)), cr = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), need = 3
      if (cr < need) out.contrast.push(((el.className || el.tagName) + '').slice(0, 24) + ':' + el.textContent.trim().slice(0, 18) + ' ' + cr.toFixed(2))
    }
    for (const el of root.querySelectorAll('button, a, select, input:not([type=checkbox])')) {
      if (!el.checkVisibility() || el.disabled) continue
      const r = el.getBoundingClientRect(); if (r.height < 31.5 && getComputedStyle(el).display !== 'inline') out.small.push(((el.className || el.tagName) + '').slice(0, 24) + ':' + (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 18) + ' h' + Math.round(r.height))
    }
  }
  return out
}, sel)
const audits = { contrast: [], small: [] }
const keep = (where, a) => { a.contrast.forEach(x => audits.contrast.push(where + ' ' + x)); a.small.forEach(x => audits.small.push(where + ' ' + x)) }

// 0. The sidebar foot has no Settings, What's new or Help rows: they live in the profile menu (Mothi, 22 Oct 2026).
await fresh(p, '/pipeline')
const footRows = await p.evaluate(() => [...document.querySelectorAll('.side-foot button, .side-foot a')].filter(x => x.checkVisibility() && !x.closest('.menu') && /^(Settings|What's new|Help)\b/.test((x.getAttribute('aria-label') || x.textContent).trim())).map(x => (x.getAttribute('aria-label') || x.textContent).trim()))
ok("0 sidebar foot has no Settings, What's new or Help rows", !footRows.length, footRows.join(', '))

// 1. Profile menu > Settings opens a settings section; the back arrow returns to the page you came from.
await shot(p, 'settings', 1, 'start')
await viaUser(p, '^Settings'); await wt(500)
const h1 = await hash(p)
ok('1 Ben > Settings lands on a section', /^#\/settings\/[a-z]/.test(h1), h1)
await shot(p, 'settings', 2, 'section')
await copy(p, '1 settings page', 'main')
await p.click('button.set-back'); await wt(500)
ok('1 back arrow returns to Deals', (await hash(p)) === '#/pipeline', await hash(p))
// The sidebar head in Settings is "Settings" back too.
await viaUser(p, '^Settings'); await wt(400); await click(p, 'Back to the main menu'); await wt(400)
ok('1 sidebar back row returns to Deals', (await hash(p)) === '#/pipeline', await hash(p))
await shot(p, 'settings', 3, 'back')

// 2. What's new (Ben menu): dated items, the avatar dot clears and stays cleared, Esc and Close close it with focus back on Ben.
await fresh(p, '/home')
ok("2 unseen dot on the avatar, Ben label says new updates", await avDot(p) && /, new updates$/.test(await userLabel(p)), await userLabel(p))
await openUser(p)
ok("2 What's new item has meta New", await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].some(x => /^What's new/.test(x.textContent.trim()) && x.querySelector('.menu-meta')?.textContent === 'New')), (await menuItems(p)).join(', '))
await pick(p, "^What's new"); await wt(300)
const news = await p.evaluate(() => [...document.querySelectorAll('.modal .news li small')].map(x => x.textContent))
ok("2 What's new lists dated items", news.length >= 3 && news.every(d => /^\d{1,2} [A-Z][a-z]{2} \d{4}$/.test(d)), news.join('|'))
await shot(p, 'news', 1, 'open')
await copy(p, "2 What's new", '.modal'); keep("what's new", await audit(p, '.modal'))
await p.keyboard.press('Escape'); await wt(300)
ok("2 Esc closes What's new, focus back on Ben", !(await p.$('.modal')) && await focusIs(p, 'profile menu'), await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)))
ok('2 avatar dot cleared, Ben label plain', !(await avDot(p)) && /profile menu$/.test(await userLabel(p)), await userLabel(p))
await p.reload({ waitUntil: 'networkidle0' }); await wt(600)
await openUser(p); const items2 = await menuItems(p); await p.keyboard.press('Escape'); await wt(200)
ok('2 dot stays cleared after reload', !(await avDot(p)) && /profile menu$/.test(await userLabel(p)) && items2.includes("What's new"), items2.find(x => /^What's new/.test(x)))
await viaUser(p, "^What's new"); await wt(300); await p.click('.modal [aria-label="Close"]'); await wt(300)
ok("2 Close button closes, focus back on Ben", !(await p.$('.modal')) && await focusIs(p, 'profile menu'), await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)))
await shot(p, 'news', 2, 'closed')

// 3. Help: every row works, Esc closes, focus returns.
const HELP = [
  ['Invite your team', null], ['How Raya handles your data', h => h === '#/settings/privacy'],
  ['Contact support', h => h === '#/settings/support?here=' + encodeURIComponent('/pipeline')], ['Search', null],
]
for (const [i, [title, want]] of HELP.entries()) {
  await go(p, '/pipeline', 500)
  await viaUser(p, '^Help'); await wt(300)
  if (i === 0) { await shot(p, 'help', 1, 'open'); await copy(p, '3 Help', '.modal'); keep('help', await audit(p, '.modal')) }
  await p.evaluate(t => [...document.querySelectorAll('.modal .help-row')].find(x => x.querySelector('b')?.textContent === t)?.click(), title); await wt(600)
  const h = await hash(p)
  let pass = want ? want(h) : false
  if (title === 'Invite your team') { pass = await p.evaluate(() => /Invite/i.test(document.querySelector('.modal h3, [role=dialog] h3')?.textContent || '')); await shot(p, 'help', 2, 'invite') }
  if (title === 'Search') { pass = await p.evaluate(() => !!document.querySelector('[role=dialog] input, .gsearch input, input[type=search]')); await shot(p, 'help', 3, 'search') }
  if (title === 'Contact support') await shot(p, 'help', 4, 'support')
  ok(`3 Help > ${title}`, pass, h)
  await p.keyboard.press('Escape'); await wt(250)
}
await go(p, '/home', 400); await viaUser(p, '^Help'); await p.keyboard.press('Escape'); await wt(300)
ok('3 Esc closes Help, focus back on Ben', !(await p.$('.modal')) && await focusIs(p, 'profile menu'), await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)))

// 4. Credits and Upgrade. 10 Nov 2026 (Mothi: "remove this in sidebar"): the sidebar credits card is gone. Credits show in the
// profile menu's Plans and billing row, which opens Plans.
await fresh(p, '/home')
const s4 = await st(p)
const menuCredits = async () => { await p.evaluate(() => [...document.querySelectorAll('button[aria-label*="profile menu"]')].find(x => x.checkVisibility())?.click()); await wt(250)
  const m = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(x => /^Plans and billing/.test(x.textContent.trim()))?.querySelector('.menu-meta')?.textContent); return m }
ok('4 the sidebar has no credits card', !(await p.evaluate(() => !!document.querySelector('.credits-card, .credits-card-main'))))
const row = await menuCredits()
await p.keyboard.press('Escape'); await wt(150)
await go(p, '/settings/billing', 500) // Credits and usage is a tab under Plan and credits
const setRow = await p.evaluate(() => document.querySelector('.credit-big')?.textContent || '')
ok('4 profile menu credits equal state and Credits and usage', row === `${s4.billing.credits} credits` && setRow === s4.billing.credits.toLocaleString('en-US'), `${row} | ${setRow} | state ${s4.billing.credits}`)
await go(p, '/home', 400); await menuCredits(); await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(x => /^Plans and billing/.test(x.textContent.trim()))?.click()); await wt(500)
ok('4 Plans and billing opens plans with from', /^#\/settings\/plans\?from=user_menu/.test(await hash(p)), await hash(p))
await shot(p, 'credits', 1, 'plans')
await copy(p, '4 plans', 'main')
await p.evaluate(() => [...document.querySelectorAll('main .btn.primary')].find(x => /^Upgrade to Pro$/.test(x.textContent.trim()))?.click()); await wt(400)
await shot(p, 'credits', 3, 'checkout'); keep('checkout', await audit(p, '.modal')); await copy(p, '4 checkout', '.modal')
await p.evaluate(() => [...document.querySelectorAll('.modal .btn.primary')].find(x => /Confirm upgrade/.test(x.textContent))?.click()); await wt(700)
const s4b = await st(p)
const after = await menuCredits(); await p.keyboard.press('Escape')
ok('4 confirm upgrade changes plan, profile menu reflects it', s4b.billing.plan === 'pro' && [`${s4b.billing.credits} credits`, `${s4b.billing.credits.toLocaleString('en-US')} credits`].includes(after), JSON.stringify({ plan: s4b.billing.plan, after }))
await shot(p, 'credits', 4, 'upgraded')

// 5. Setup ring: count matches guideOf, the progress bar and the page; the page has no tabs, 1 Up next card, 3 sections with every step.
// The Up next card's Start opens Approvals (old #/for-review link: Up next plus the drawer); approving there moves the ring N to N+1. Skip for now moves Up next to the next open step.
// Hide Getting started (new user) and show it again from the menu.
await fresh(p, '/home')
// Setup lives in the profile menu (22 Oct 2026): open the menu, read the item.
// Close any drawer first (it covers the sidebar), read the item, then close the menu so the next read opens it again.
const ring = async () => { await p.keyboard.press('Escape'); await wt(200); await p.click('.side .user-button'); await wt(250); const r = await p.evaluate(() => document.querySelector('.menu-item.mi-setup')?.getAttribute('aria-label')); await p.keyboard.press('Escape'); await wt(150); return r }
// guideOf runs in Node on the page's saved state (lib.mjs loadSrc), so this works against vite preview too.
const { guideOf } = await loadSrc('src/guide.js')
const guide = async () => { const g = guideOf(await st(p)); return { done: g.done, total: g.total, secs: g.sections.length, alias: g.tabs === g.sections, steps: g.steps.length } }
const r0 = await ring(), m0 = /^Setup, (\d+) of (\d+) done$/.exec(r0 || ''), g0 = await guide()
await p.click('.side .user-button'); await wt(250); await p.click('.menu-item.mi-setup'); await wt(500)
ok('5 Setup opens the checklist', (await hash(p)) === '#/get-started', await hash(p))
const pg5 = await p.evaluate(() => ({
  now: +document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow'), max: +document.querySelector('[role=progressbar]')?.getAttribute('aria-valuemax'),
  tabs: document.querySelectorAll('.gd-tab, [role=tab], [role=tablist]').length, secs: document.querySelectorAll('.gd-sec').length,
  steps: [...document.querySelectorAll('.setup-guide-step')].filter(x => x.checkVisibility()).length,
  doneOk: [...document.querySelectorAll('.setup-guide-step.done')].every(x => x.querySelector('.setup-guide-check svg') && x.querySelector('.setup-guide-tag')?.textContent === 'Done'),
  doneN: document.querySelectorAll('.setup-guide-step.done').length,
  next: (() => { const n = document.querySelector('.setup-guide-next'); return n && { primary: n.querySelectorAll('.btn.primary').length, skip: [...n.querySelectorAll('button')].some(x => x.textContent.trim() === 'Skip for now') } })(),
}))
ok('5 ring = guideOf = progress bar (10 steps)', m0 && +m0[1] === g0.done && +m0[2] === g0.total && g0.total === 10 && pg5.now === g0.done && pg5.max === g0.total && pg5.doneN === g0.done, `${r0} | guideOf ${g0.done}/${g0.total} | bar ${pg5.now}/${pg5.max} | done rows ${pg5.doneN}`)
ok('5 guideOf returns sections, tabs alias, steps', g0.secs === 3 && g0.alias && g0.steps === g0.total, JSON.stringify(g0))
ok('5 no tabs, 3 sections, every step visible, done steps show a check and Done', !pg5.tabs && pg5.secs === 3 && pg5.steps === g0.total && pg5.doneOk, JSON.stringify(pg5))
ok('5 Up next card: 1 primary button and Skip for now', pg5.next?.primary === 1 && pg5.next.skip, JSON.stringify(pg5.next))
await shot(p, 'setup', 1, 'checklist'); await copy(p, '5 checklist', 'main'); keep('checklist', await audit(p, 'main'))
const upNext = () => p.evaluate(() => document.querySelector('.setup-guide-next h2')?.textContent)
const n5 = await upNext()
await p.evaluate(() => document.querySelector('.setup-guide-next .btn.primary')?.click()); await wt(800)
const h5 = await hash(p)
const ap5 = !!(await p.$('aside.approvals-drawer[role="dialog"]'))
await shot(p, 'setup', 2, 'approvals')
await p.evaluate(() => [...document.querySelectorAll('aside.approvals-drawer .approval-feed-action button')].find(x => x.textContent.trim() === 'Approve')?.click()); await wt(1500)
const r1 = await ring(), m1 = /(\d+) of/.exec(r1 || '')
ok('5 Up next Start opens the Approvals drawer; approving 1 update moves the ring N to N+1', n5 === 'Approve a suggested change' && h5 === '#/home' && ap5 && m1 && +m1[1] === +m0[1] + 1, `${n5} | ${h5} | ${r0} -> ${r1}`)
await shot(p, 'setup', 3, 'ring-moved')
await go(p, '/get-started', 500)
const open5 = await p.evaluate(() => [...document.querySelectorAll('.setup-guide-step:not(.done) b')].map(x => x.textContent)), a5 = await upNext()
await p.evaluate(() => [...document.querySelectorAll('.setup-guide-next button')].find(x => x.textContent.trim() === 'Skip for now')?.click()); await wt(300)
const b5 = await upNext()
ok('5 Skip for now moves Up next to the next open step', a5 === open5[0] && b5 === open5[1], `${a5} -> ${b5} | open ${open5.join(', ')}`)
await shot(p, 'setup', 4, 'skipped')
// Hide: the Setup pill offers none; Getting started (new user, Home) does, and the profile menu then offers it back.
await openUser(p); await pick(p, '^Start as new user'); await wt(300)
await p.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(x => /Start fresh/.test(x.textContent))?.click()); await wt(1200)
await p.evaluate(() => document.querySelectorAll('.setup-path button')[1]?.click()); await wt(300)
await p.evaluate(() => [...document.querySelectorAll('.connection-list .link-button')].find(b => /Skip/.test(b.textContent))?.click()); await wt(300)
await p.evaluate(() => document.querySelector('.getting-started-pill')?.click()); await wt(300)
const hid = await p.evaluate(() => { const b = [...document.querySelectorAll('.getting-started-foot button')].find(x => /^Hide getting started$/.test(x.textContent.trim())); b?.click(); return b?.textContent.trim() }); await wt(400)
await openUser(p); const items5 = await menuItems(p)
ok('5 hide Getting started -> Show getting started in the profile menu', (await st(p)).gettingStartedHidden === true && items5.some(x => /^Show getting started/.test(x)), `${hid} | ${items5.join(', ')}`)
await shot(p, 'setup', 5, 'show-getting-started')
await pick(p, '^Show getting started')
ok('5 Show getting started brings it back on Home', (await st(p)).gettingStartedHidden === false && (await hash(p)) === '#/home')

// 6. Profile menu.
await fresh(p, '/pipeline')
await openUser(p)
const box = await p.evaluate(() => { const m = document.querySelector('.menu').getBoundingClientRect(), b = [...document.querySelectorAll('button[aria-label*="profile menu"]')].find(x => x.checkVisibility()).getBoundingClientRect(); return { up: m.bottom <= b.top + 1 } })
const items = await menuItems(p), s6 = await st(p), u6 = await userRow(p)
ok('6 menu opens upward', box.up)
ok('6 first row is the user: avatar, name, email', u6.av && u6.name === s6.user.Name && u6.sub === s6.user.Email, JSON.stringify(u6))
const meta6 = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(x => /^Plans and billing/.test(x.textContent.trim()))?.querySelector('.menu-meta')?.textContent)
ok('6 Plans and billing meta equals state credits', [`${s6.billing.credits} credits`, `${s6.billing.credits.toLocaleString('en-US')} credits`].includes(meta6), meta6)
const g6 = await p.evaluate(() => ({ head: [...document.querySelectorAll('.menu .menu-label')].map(x => x.textContent), proto: [...document.querySelectorAll('.menu .menu-item')].filter(x => /^(Start as new user|Switch to repeat user)/.test(x.textContent.trim())).map(x => !!x.querySelector('small')) }))
ok('6 Prototype only heading, its rows have no sub line', g6.head.includes('Prototype only') && g6.proto.length === 2 && !g6.proto.some(Boolean), JSON.stringify(g6))
ok('6 no Support row, Help and Report a problem present', !items.some(x => /^Support/.test(x)) && items.includes('Help') && items.includes('Report a problem'), items.join(', '))
const rows6 = await rowsOk(p)
ok('6 menu rows do not overlap, each 1 line (<= 40px) except the user row', !rows6.length, rows6.join(', '))
await shot(p, 'profile', 1, 'open'); await copy(p, '6 profile menu', '.menu'); keep('profile menu', await audit(p, '.menu'))
await p.keyboard.press('ArrowDown'); const f1 = await p.evaluate(() => document.activeElement.textContent.trim())
// Set up Raya sits first while setup is open (22 Oct 2026), then Settings.
ok('6 arrow keys move between items', /^(Set up Raya|Settings)/.test(f1), f1)
await p.keyboard.press('Escape'); await wt(300)
ok('6 Esc closes, focus on the Ben button', !(await p.$('.menu')) && await focusIs(p, 'profile menu'))
await go(p, '/pipeline', 400); await openUser(p); await pickUser(p)
ok('6 user row opens Profile', (await hash(p)) === '#/settings/profile', await hash(p))
await shot(p, 'profile', 2, 'profile')
const MENU = [['^Settings', h => /^#\/settings\/[a-z]/.test(h)], ['^Plans and billing', h => /^#\/settings\/plans\?from=user_menu/.test(h)],
  ['^Report a problem', h => h.startsWith('#/settings/support?topic=Something%20broke&at=' + encodeURIComponent('/pipeline'))]]
for (const [i, [re, want]] of MENU.entries()) {
  await go(p, '/pipeline', 400); await openUser(p); await pick(p, re)
  const h = await hash(p)
  let extra = true
  if (/Report/.test(re)) extra = await p.evaluate(() => /Something broke/.test(document.querySelector('.set-main .pref-field')?.textContent || '') && document.querySelector('.set-main input[type=checkbox]')?.checked && /Attach (this page|the page you were on)/.test(document.querySelector('.set-main .pref-check')?.textContent || ''))
  ok(`6 ${re.slice(1)}`, want(h) && extra, h)
  await shot(p, 'profile', 3 + i, re.slice(1).replace(/\W+/g, '-').toLowerCase())
}
await go(p, '/pipeline', 400); await openUser(p); await pick(p, '^Start as new user'); await wt(300)
await shot(p, 'profile', 7, 'confirm'); keep('confirm', await audit(p, '.modal')); await copy(p, '6 start-new confirm', '.modal')
await p.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(x => x.textContent.trim() === 'Cancel')?.click()); await wt(400)
ok('6 Cancel keeps the repeat user', (await st(p)).stage === 'repeat' && (await hash(p)) === '#/pipeline')
await openUser(p); await pick(p, '^Start as new user'); await wt(300)
await p.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(x => /Start fresh/.test(x.textContent))?.click()); await wt(1200)
const s6n = await st(p)
ok('6 Start fresh resets to a new user on Home', s6n.stage === 'new' && s6n.chats.length === 0 && (await hash(p)) === '#/home', `${s6n.stage} ${await hash(p)}`)
await shot(p, 'profile', 8, 'new-user')
await openUser(p); await pick(p, '^Switch to repeat user'); await wt(800)
const s6r = await st(p)
ok('6 Switch to repeat user brings seeded history back', s6r.stage === 'repeat' && s6r.agents.length > 0 && (await hash(p)) === '#/home', `${s6r.stage} agents=${s6r.agents.length}`)
await go(p, '/pipeline', 400); await openUser(p); await pick(p, '^Log out'); await wt(600)
const h6 = await hash(p)
ok('6 Log out lands on sign-in', h6.startsWith('#/signin'), h6)
await shot(p, 'profile', 9, 'signed-out')
await p.evaluate(() => [...document.querySelectorAll('.auth-button')].find(x => /Continue with Google/.test(x.textContent))?.click()); await wt(500)
await p.evaluate(() => [...document.querySelectorAll('.auth-button')].find(x => /Sign in to Raya/.test(x.textContent))?.click()); await wt(1200)
ok('6 signing in again returns to Deals', (await hash(p)) === '#/pipeline', await hash(p))

// 7. Workspace menu.
const WS = [["Ben's workspace", h => h === '#/home'], ['Workspace settings', h => /^#\/settings\/[a-z]/.test(h)], ['Plans and billing', h => /^#\/settings\/plans\?from=workspace_menu/.test(h)]]
for (const [i, [label, want]] of WS.entries()) {
  await fresh(p, '/pipeline'); await click(p, '^Workspace:')
  if (!i) { await shot(p, 'workspace', 1, 'open'); await copy(p, '7 workspace menu', '.menu'); keep('workspace menu', await audit(p, '.menu')) }
  await pick(p, '^' + label)
  ok(`7 Workspace > ${label}`, want(await hash(p)), await hash(p))
}

// Collapsed sidebar: Help, What's new and Settings still work through the profile menu.
await fresh(p, '/pipeline'); await p.click('.side-toggle:not(.approvals-drawer-bell)'); await wt(500) // the Approvals bell shares .side-toggle (22 Oct 2026)
await shot(p, 'collapsed', 1, 'sidebar')
await viaUser(p, '^Help'); const helpMini = !!(await p.$('.modal')); await p.keyboard.press('Escape'); await wt(200)
await viaUser(p, "^What's new"); const newsMini = !!(await p.$('.modal')); await p.keyboard.press('Escape'); await wt(200)
await openUser(p); const userMini = (await menuItems(p)).length > 5; await shot(p, 'collapsed', 2, 'profile'); await p.keyboard.press('Escape'); await wt(200)
await viaUser(p, '^Settings'); const setMini = /^#\/settings\//.test(await hash(p))
ok('collapsed: Help, What\'s new, profile and Settings work', helpMini && newsMini && userMini && setMini, JSON.stringify({ helpMini, newsMini, userMini, setMini }))
const tiny = await p.evaluate(() => [...document.querySelectorAll('.side-foot button')].filter(x => x.checkVisibility() && x.getBoundingClientRect().height < 31.5).map(x => (x.getAttribute('aria-label') || x.textContent.trim()) + ' h' + Math.round(x.getBoundingClientRect().height)))
ok('collapsed: foot controls >= 32px', !tiny.length, tiny.join(', '))
await go(p, '/home', 300); await p.click('.side-toggle:not(.approvals-drawer-bell)'); await wt(300)

// Sidebar foot itself.
await fresh(p, '/home'); keep('sidebar foot', await audit(p, '.side-foot, .side-head')); await copy(p, 'sidebar', '.side')

// 390 phone: the profile menu lives in the top bar.
const m = await page(b, 390, 844)
await fresh(m, '/pipeline')
await m.screenshot({ path: DIR + 'phone-01-opportunities.png' })
await openUser(m)
const pItems = await menuItems(m), sm = await st(m), um = await userRow(m)
ok('390 profile menu in the top bar has every item', um.name === sm.user.Name && um.sub === sm.user.Email && ['Settings', 'Plans and billing', 'Help', 'Report a problem', 'Start as new user', 'Switch to repeat user', 'Log out'].every(l => pItems.some(x => x.startsWith(l))) && !pItems.some(x => /^Support/.test(x)) && pItems.some(x => x.includes(`${sm.billing.credits} credits`) || x.includes(`${sm.billing.credits.toLocaleString('en-US')} credits`)), pItems.join(', '))
const rowsM = await rowsOk(m)
ok('390 menu rows do not overlap, each 1 line except the user row', !rowsM.length, rowsM.join(', '))
await m.screenshot({ path: DIR + 'phone-02-profile-menu.png' }); keep('390 menu', await audit(m, '.menu'))
ok("390 top-bar menu: Help, no What's new", pItems.some(x => /^Help/.test(x)) && !pItems.some(x => /^What's new/.test(x)), pItems.join(', '))
await pick(m, '^Help')
ok('390 Help goes to Support', (await hash(m)).startsWith('#/settings/support'), await hash(m))
await go(m, '/pipeline', 400); await openUser(m)
await pick(m, '^Report a problem')
ok('390 Report a problem attaches the page', (await hash(m)).includes('at=' + encodeURIComponent('/pipeline')), await hash(m))
await m.screenshot({ path: DIR + 'phone-03-support.png' })
await go(m, '/get-started', 500); await m.screenshot({ path: DIR + 'phone-04-checklist.png' })
ok('390 checklist has no horizontal scroll', !(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth)))
await go(m, '/settings/plans', 500); await m.screenshot({ path: DIR + 'phone-05-plans.png' })
await go(m, '/settings/billing', 500); await m.screenshot({ path: DIR + 'phone-06-billing.png' })

// 8. Contrast and size across every panel and menu above.
ok('8 contrast >= 3:1 in footer panels and menus', !audits.contrast.length, [...new Set(audits.contrast)].slice(0, 12).join(' | '))
ok('8 controls >= 32px in footer panels and menus', !audits.small.length, [...new Set(audits.small)].slice(0, 12).join(' | '))
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await done(b)
