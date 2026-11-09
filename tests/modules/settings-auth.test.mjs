// Settings, plans and sign-in, module suite (8 Nov 2026). Repeat and new user at 1440, 1280 and 390.
// Part 1: every settings route loads clean (0 errors, 1 h1, no sideways scroll), then again with Ask Raya open on the right.
// Part 2: reliability flows: profile form, invites, connectors, pause, plans and credits, search, sign-in link expiry, invites, sign out.
// Run against the dev server: BASE=http://localhost:5175/ node tests/modules/settings-auth.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, put, clickText, fresh, newUser, suite, ROUTES, ART, errs } from '../lib.mjs'
const { ok, done } = suite('settings-auth')
const DIR = ART + 'modules/settings-auth/'
fs.mkdirSync(DIR, { recursive: true })
const ONLY = process.env.ONLY // 'layout' or 'flows' to run 1 part while iterating
const WIDTHS = (process.env.WIDTHS || '1440,1280,390').split(',').map(Number)
const SET_ROUTES = ROUTES.filter(r => r.startsWith('/settings'))
const notes = []
const note = s => { notes.push(s); console.log('NOTE ' + s) }

// Wait for a condition in the page; false on timeout (no fixed sleeps for state changes).
const until = (p, fn, arg, ms = 3000) => p.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false)
const hash = p => p.evaluate(() => location.hash)
const shot = (p, name) => p.screenshot({ path: DIR + name.replace(/[^\w.-]+/g, '_') + '.png' })
async function setUser(p, user, route = '/home') { if (user === 'new') { await newUser(p); if (route !== '/home') await go(p, route, 500) } else await fresh(p, route) }
// Type into a React input: select what is there, delete it, type the new value.
async function typeInto(p, sel, text) { await p.$eval(sel, el => { el.focus(); el.select() }); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text, { delay: 0 }) }
// Sign out through state. The app saves its whole state on every change, so a timer firing between put and reload can write the
// session back; retry until the reloaded page is signed out.
async function signedOut(p, route) { for (let i = 0; i < 4; i++) { await put(p, 's.session = null; s.login = null'); await go(p, route, 400); if (!(await st(p)).session) return true } return false }
async function chatGo(p, route, open) { for (let i = 0; i < 4; i++) { await put(p, open ? "s.sideChat = 'new'" : 's.sideChat = null'); await go(p, route, 350); if (!!(await st(p)).sideChat === open) return } }
const userMenu = async p => { await p.evaluate(() => [...document.querySelectorAll('button[aria-label*="profile menu"]')].find(x => x.checkVisibility())?.click()); return until(p, () => !!document.querySelector('.menu .menu-item')) }

// Layout of the current page. chat: Ask Raya is expected open.
function geo(p, chat) {
  return p.evaluate(chat => {
    const out = { bad: [] }, W = innerWidth
    const main = document.querySelector('main'); if (!main) return { bad: ['no main'] }
    const mr = main.getBoundingClientRect()
    const h1s = [...document.querySelectorAll('h1')].filter(x => x.checkVisibility())
    if (h1s.length !== 1) out.bad.push(`h1 x${h1s.length}`)
    if (document.documentElement.scrollWidth > W + 1) out.bad.push(`page scrolls sideways ${document.documentElement.scrollWidth}>${W}`)
    if (main.scrollWidth > main.clientWidth + 1) out.bad.push(`main scrolls sideways ${main.scrollWidth}>${main.clientWidth}`)
    const lhOf = el => { const cs = getComputedStyle(el); return parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25 }
    if (chat) {
      const a = document.querySelector('aside.side-chat'), ar = a?.getBoundingClientRect()
      if (!a) out.bad.push('side chat not open')
      else if (W > 900) { if (ar.left < mr.right - 1) out.bad.push(`chat left ${Math.round(ar.left)} < main right ${Math.round(mr.right)}`); if (ar.right > W + 1) out.bad.push('chat past viewport') }
      else { if (ar.left < -1 || ar.right > W + 1) out.bad.push('chat overlay off screen'); const c = a.querySelector('[aria-label="Close chat"]'), cr = c?.getBoundingClientRect(); if (!c || document.elementFromPoint(cr.x + cr.width / 2, cr.y + cr.height / 2)?.closest('[aria-label="Close chat"]') !== c) out.bad.push('Close chat not reachable') }
      const h1 = h1s[0]; if (h1 && h1.getBoundingClientRect().height > lhOf(h1) * 1.5) out.bad.push(`h1 wraps "${h1.textContent.slice(0, 30)}" h${Math.round(h1.getBoundingClientRect().height)}`)
      // Nothing in main past its right edge, unless a clipping or scrolling box inside main holds it.
      if (W > 900) {
        const past = []
        for (const el of main.querySelectorAll('*')) {
          const r = el.getBoundingClientRect(); if (!r.width || r.right <= mr.right + 1 || !el.checkVisibility()) continue
          let held = false; for (let x = el.parentElement; x && x !== main; x = x.parentElement) if (getComputedStyle(x).overflowX !== 'visible' && x.getBoundingClientRect().right <= mr.right + 1) { held = true; break }
          if (!held) past.push(((el.className && el.className.baseVal === undefined ? el.className : el.tagName) + '').slice(0, 30) + ' +' + Math.round(r.right - mr.right))
        }
        if (past.length) out.bad.push('past main right: ' + past.slice(0, 4).join(', '))
      }
    }
    // Squeezed text: a text node that wraps to 3+ lines with about 1 word per line, or 3+ lines under 48px wide (measured per text node).
    const sq = [], tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.trim(); if (t.length < 3 || !n.parentElement.checkVisibility() || n.parentElement.closest('.sr-only')) continue
      const rg = document.createRange(); rg.selectNodeContents(n)
      const rs = [...rg.getClientRects()].filter(r => r.width > 0), lines = new Set(rs.map(r => Math.round(r.top))).size, wmax = Math.max(0, ...rs.map(r => r.width)), words = t.split(/\s+/).length
      if (lines >= 3 && (words / lines <= 1.3 || wmax < 48)) sq.push(`"${t.slice(0, 24)}" ${Math.round(wmax)}px ${lines} lines`)
    }
    if (sq.length) out.bad.push('squeezed: ' + sq.slice(0, 3).join('; '))
    // Settings sub-nav: sidebar nav above 900 (when its media query shows it), the section picker at 900 and below.
    if (location.hash.startsWith('#/settings')) {
      if (W > 900) {
        const n = [...document.querySelectorAll('.set-nav')].find(x => x.checkVisibility()), row = n?.querySelector('.nav-row'), rr = row?.getBoundingClientRect()
        if (!n) out.bad.push('settings nav hidden')
        else if (rr.width < 120 || document.elementFromPoint(rr.x + rr.width / 2, rr.y + rr.height / 2)?.closest('.nav-row') !== row) out.bad.push(`settings nav row not usable w${Math.round(rr.width)}`)
      } else if (!chat) {
        const s = document.querySelector('.settings-picker-mobile .select-button'), sr = s?.getBoundingClientRect()
        if (!s?.checkVisibility() || sr.right > W + 1 || sr.width < 120) out.bad.push('section picker not usable')
      }
    }
    return out
  }, chat)
}

const b = await launch()

// ---------- Part 1: routes, with and without Ask Raya ----------
if (ONLY !== 'flows') for (const w of WIDTHS) for (const user of ['repeat', 'new']) {
  const p = await page(b, w, w < 500 ? 812 : 900)
  await setUser(p, user)
  const fails = [], chatFails = []
  for (const r of SET_ROUTES) {
    const e0 = errs.length
    await chatGo(p, r, false)
    const g = await geo(p, false)
    if (errs.length > e0) g.bad.push(`${errs.length - e0} console errors`)
    if (g.bad.length) { fails.push(`${r}: ${g.bad.join(' | ')}`); await shot(p, `${w}-${user}-${r}`) }
    await chatGo(p, r, true)
    const gc = await geo(p, true)
    if (errs.length > e0) gc.bad.push(`${errs.length - e0} console errors`)
    if (gc.bad.length) { chatFails.push(`${r}: ${gc.bad.join(' | ')}`); await shot(p, `${w}-${user}-chat-${r}`) }
  }
  await put(p, 's.sideChat = null')
  ok(`${w} ${user}: ${SET_ROUTES.length} settings routes load clean`, !fails.length, fails.join('\n   '))
  ok(`${w} ${user}: settings routes with Ask Raya open`, !chatFails.length, chatFails.join('\n   '))
  // Unknown section lands somewhere sane.
  await go(p, '/settings/nope', 500)
  ok(`${w} ${user}: /settings/nope lands on Workspace`, (await hash(p)) === '#/settings/workspace' && (await p.evaluate(() => document.querySelector('h1')?.textContent)) === 'Workspace', await hash(p))
  // Welcome (signed in).
  const e1 = errs.length
  await go(p, '/welcome', 700)
  const wl = await p.evaluate(() => ({ h: document.querySelector('#wl-h')?.textContent, x: document.documentElement.scrollWidth > innerWidth }))
  ok(`${w} ${user}: /welcome opens Set up Raya, no errors, no sideways scroll`, wl.h === 'Set up Raya' && !wl.x && errs.length === e1, JSON.stringify(wl))
  // Signed-out entry screens.
  await signedOut(p, '/signin')
  const out = []
  for (const r of ['/signin', '/signin?mode=signin', '/invite/RAYADEMO', '/invite/NOPE1234', '/welcome']) {
    const e0 = errs.length
    await go(p, r, 400)
    const g = await p.evaluate(() => ({ h1: [...document.querySelectorAll('h1')].filter(x => x.checkVisibility()).map(x => x.textContent), x: document.documentElement.scrollWidth > innerWidth }))
    if (g.h1.length !== 1 || g.x || errs.length > e0) { out.push(`${r}: ${JSON.stringify(g)} errs ${errs.length - e0}`); await shot(p, `${w}-${user}-out-${r}`) }
  }
  ok(`${w} ${user}: signed-out sign-in and invite screens load clean`, !out.length, out.join('\n   '))
  await p.close()
}

// ---------- Part 2: reliability flows ----------
if (ONLY !== 'layout') for (const w of WIDTHS) for (const user of ['repeat', 'new']) {
  const p = await page(b, w, w < 500 ? 812 : 900)
  const dialogs = []; p.on('dialog', d => { dialogs.push(d.message()); d.dismiss() })
  const T = s => `${w} ${user}: ${s}`
  await setUser(p, user, '/settings/profile')
  const s0 = await st(p), name0 = s0.user.Name, email0 = s0.user.Email
  const NAME = 'input[aria-label="Name"]', EMAIL = 'input[aria-label="Email"]'
  const form = () => p.evaluate(() => ({ alert: document.querySelector('#profile-err')?.textContent || '', save: [...document.querySelectorAll('.set-block-action .btn')].find(x => x.textContent.trim() === 'Save')?.disabled, name: document.querySelector('input[aria-label="Name"]')?.value }))

  // Profile: empty name.
  await typeInto(p, NAME, '')
  let f = await form()
  ok(T('profile empty name shows "Add your name." and Save is off'), f.alert === 'Add your name.' && f.save === true && (await st(p)).user.Name === name0, JSON.stringify(f))
  // 300 character name: saves (no cap) and nothing scrolls sideways, here or in the sidebar.
  const LONG = 'Benedict' + 'x'.repeat(292)
  await typeInto(p, NAME, LONG)
  f = await form()
  await p.evaluate(() => [...document.querySelectorAll('.set-block-action .btn')].find(x => x.textContent.trim() === 'Save')?.click())
  const saved300 = await until(p, n => JSON.parse(localStorage.getItem('raya_state_v1')).user.Name.length === n, LONG.length)
  if (saved300) note(`${w} ${user}: profile name has no length cap (300 chars saved)`)
  const x1 = await p.evaluate(() => ({ page: document.documentElement.scrollWidth > innerWidth, main: document.querySelector('main').scrollWidth > document.querySelector('main').clientWidth + 1 }))
  await go(p, '/home', 500)
  const x2 = await p.evaluate(() => ({ page: document.documentElement.scrollWidth > innerWidth, side: [...document.querySelectorAll('.side-foot, .sidebar, aside')].some(a => a.checkVisibility() && a.scrollWidth > a.clientWidth + 1) }))
  await userMenu(p)
  const x3 = await p.evaluate(() => { const m = document.querySelector('.menu'); const r = m?.getBoundingClientRect(); return { off: !r || r.right > innerWidth + 1 || r.left < -1, wide: m && m.scrollWidth > m.clientWidth + 1 } })
  await p.keyboard.press('Escape')
  ok(T('300 char name: no sideways scroll on Profile, Home, sidebar or profile menu'), !x1.page && !x1.main && !x2.page && !x2.side && !x3.off && !x3.wide, JSON.stringify({ x1, x2, x3 }))
  if (x1.page || x1.main || x2.page || x2.side || x3.off || x3.wide) await shot(p, `${w}-${user}-long-name`)
  // Invalid email: an error, not a save.
  await go(p, '/settings/profile', 500)
  await typeInto(p, NAME, name0)
  for (const bad of ['ben@nope', 'ben raya.ai', '@raya.ai']) {
    await typeInto(p, EMAIL, bad)
    f = await form()
    await p.keyboard.press('Enter')
    ok(T(`profile email "${bad}" shows "Add a valid email." and does not save`), f.alert === 'Add a valid email.' && f.save === true && (await st(p)).user.Email === email0, JSON.stringify(f))
  }
  // Save, then reload: it stays.
  await typeInto(p, EMAIL, email0); await typeInto(p, NAME, 'Ben Saved')
  await p.evaluate(() => [...document.querySelectorAll('.set-block-action .btn')].find(x => x.textContent.trim() === 'Save')?.click())
  const toast = await until(p, () => /Profile saved/.test(document.querySelector('.toast')?.textContent || ''))
  await p.reload({ waitUntil: 'networkidle0' }); await until(p, () => !!document.querySelector('input[aria-label="Name"]'))
  f = await form()
  ok(T('profile save then reload keeps the name'), toast && f.name === 'Ben Saved' && (await st(p)).user.Name === 'Ben Saved' && f.save === true, JSON.stringify(f))
  // Unsaved change, then leave: nothing saves behind your back.
  await typeInto(p, NAME, 'Ben Unsaved')
  await go(p, '/settings/notifications', 400); await go(p, '/settings/profile', 400)
  f = await form()
  ok(T('unsaved name change is dropped on leave, not saved'), f.name === 'Ben Saved' && (await st(p)).user.Name === 'Ben Saved', JSON.stringify(f))
  if (!dialogs.length) note(`${w} ${user}: leaving Profile with unsaved changes gives no warning`)
  await typeInto(p, NAME, name0); await p.evaluate(() => [...document.querySelectorAll('.set-block-action .btn')].find(x => x.textContent.trim() === 'Save')?.click())
  await until(p, n => JSON.parse(localStorage.getItem('raya_state_v1')).user.Name === n, name0)

  // Invite teammates: the dialog makes links (name optional), 3 at most.
  await put(p, 's.invites = []'); await go(p, '/settings/team', 500)
  await clickText(p, 'main .btn.primary', '^Invite$')
  const opened = await until(p, () => /Invite your team/.test(document.querySelector('.modal')?.textContent || ''))
  const hasEmail = await p.evaluate(() => !!document.querySelector('.modal input[type="email"]'))
  if (!hasEmail) note(`${w} ${user}: "Invite by email" opens a link maker with no email field, so empty, bad and duplicate email cannot be entered`)
  const make = async nm => { await typeInto(p, '.modal .invite-make input', nm); await clickText(p, '.modal .invite-make .btn', 'Create link') }
  await make(''); await until(p, () => document.querySelectorAll('.modal .invite-row').length === 1)
  await make('not an email @@'); await until(p, () => document.querySelectorAll('.modal .invite-row').length === 2)
  await make('not an email @@'); await until(p, () => document.querySelectorAll('.modal .invite-row').length === 3)
  const inv = await p.evaluate(() => ({ rows: [...document.querySelectorAll('.modal .invite-row b')].map(x => x.textContent), left: document.querySelector('.modal .muted.small')?.textContent, off: document.querySelector('.modal .invite-make .btn')?.disabled }))
  ok(T('invite: empty name makes "Unnamed link", 3 links max, then Create is off'), opened && inv.rows.length === 3 && inv.rows.includes('Unnamed link') && inv.off === true && /All 3 used/.test(inv.left), JSON.stringify(inv))
  const codes = (await st(p)).invites.map(i => i.code)
  ok(T('invite: 3 links persist with 3 different codes'), new Set(codes).size === 3, codes.join(','))
  await clickText(p, '.modal .invite-row .btn', '^Revoke$'); await until(p, () => document.querySelectorAll('.modal .invite-row').length === 2)
  const revoked = (await st(p)).invites.find(i => i.revokedAt)?.code
  await clickText(p, '.modal .btn', '^Done$'); await until(p, () => !document.querySelector('.modal'))
  await go(p, '/invite/' + revoked, 500)
  ok(T('revoked invite link shows "This invite does not work"'), (await p.evaluate(() => document.querySelector('h1')?.textContent)) === 'This invite does not work' && /turned off/.test(await p.evaluate(() => document.querySelector('.auth-card').textContent)))
  await go(p, '/invite/NOPE1234', 400)
  const bi = await p.evaluate(() => ({ h: document.querySelector('h1')?.textContent, btn: document.querySelector('.auth-button')?.textContent }))
  ok(T('invalid invite while signed in: "This invite does not work", Back to Raya'), bi.h === 'This invite does not work' && bi.btn === 'Back to Raya', JSON.stringify(bi))
  await go(p, '/invite/rayademo', 400)
  ok(T('demo invite (any case) names Taylor Reed and warns you are signed in'), await p.evaluate(() => document.querySelector('h1')?.textContent === 'Taylor Reed invited you to Raya' && /Signed in as/.test(document.querySelector('.auth-card').textContent)))

  // Connectors (settings/connectors now opens the Agents hub): disconnect and connect, both persist.
  await go(p, '/settings/connectors', 500)
  await until(p, () => location.hash === '#/agents/connectors')
  const hadSlack = !!(await st(p)).conn?.Slack
  if (hadSlack) {
    await p.evaluate(() => [...document.querySelectorAll('#cx-connected .btn')].find(b => b.textContent.trim() === 'Manage' && b.closest('.plugin-catalog-row')?.textContent.includes('Slack'))?.click())
    await until(p, () => [...document.querySelectorAll('button')].some(b => /^Disconnect Slack/.test(b.textContent.trim())))
    await clickText(p, 'button', '^Disconnect Slack'); await until(p, () => !!document.querySelector('.modal'))
    await clickText(p, '.modal .btn', '^Disconnect$')
    await until(p, () => !JSON.parse(localStorage.getItem('raya_state_v1')).conn.Slack)
    await p.reload({ waitUntil: 'networkidle0' }); await wt(300)
    ok(T('disconnect Slack persists after reload'), !(await st(p)).conn.Slack && !(await p.evaluate(() => [...document.querySelectorAll('#cx-connected .plugin-catalog-row')].some(r => r.textContent.includes('Slack')))))
  }
  await p.evaluate(() => [...document.querySelectorAll('main button.plugin-catalog-card')].find(b => /^Slack/.test(b.textContent.trim()))?.click())
  await until(p, () => [...document.querySelectorAll('.drawer button, [role=dialog] button')].some(b => b.textContent.trim() === 'Connect'))
  await clickText(p, '.drawer button, [role=dialog] button', '^Connect$')
  await until(p, () => [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Allow access'))
  await clickText(p, 'button', '^Allow access$')
  const conOk = await until(p, () => JSON.parse(localStorage.getItem('raya_state_v1')).conn.Slack?.status === 'connected', null, 5000)
  await clickText(p, '.drawer button, [role=dialog] button', '^Done$'); await wt(200)
  await p.reload({ waitUntil: 'networkidle0' }); await wt(300)
  ok(T(`connect Slack${hadSlack ? ' again' : ''} persists after reload`), conOk && (await st(p)).conn.Slack?.status === 'connected' && await p.evaluate(() => [...document.querySelectorAll('#cx-connected .plugin-catalog-row')].some(r => r.textContent.includes('Slack'))))

  // Pause and resume writes (admins). Paused survives a reload and shows a banner on another page.
  await go(p, '/settings/pause', 500)
  if (await p.evaluate(() => !!document.querySelector('.admin-kill'))) {
    await clickText(p, '.admin-kill .btn', 'Pause all writes'); await until(p, () => !!document.querySelector('.modal'))
    await clickText(p, '.modal .btn', 'Pause all writes')
    const pz = await until(p, () => JSON.parse(localStorage.getItem('raya_state_v1')).admin.paused?.on === true)
    await go(p, '/crm/deals', 500)
    const ban = await p.evaluate(() => /paused/i.test(document.querySelector('main').textContent))
    await go(p, '/settings/pause', 500)
    const resumeBtn = await p.evaluate(() => [...document.querySelectorAll('.admin-kill .btn')].some(b => /Resume writes/.test(b.textContent)))
    await clickText(p, '.admin-kill .btn', 'Resume writes'); await until(p, () => !!document.querySelector('.modal'))
    await clickText(p, '.modal .btn', 'Resume writes')
    const rz = await until(p, () => JSON.parse(localStorage.getItem('raya_state_v1')).admin.paused?.on === false)
    await go(p, '/crm/deals', 500)
    const ban2 = await p.evaluate(() => /writes are paused|paused all writes/i.test(document.querySelector('main').textContent))
    ok(T('pause writes persists with a banner elsewhere; resume clears it'), pz && ban && resumeBtn && rz && !ban2, JSON.stringify({ pz, ban, resumeBtn, rz, ban2 }))
  } else ok(T('pause page has the kill switch'), false, 'no .admin-kill')

  // Plan change and add credits show in the sidebar credits and the profile menu.
  const footer = () => p.evaluate(() => { const c = [...document.querySelectorAll('.credits-card-main')].find(x => x.checkVisibility()); return c ? { label: c.getAttribute('aria-label'), text: (c.querySelector('b')?.textContent || '').trim().replace(/ left$/, '') } : null })
  const menuMeta = async () => { await userMenu(p); const m = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(x => /^Plans and billing/.test(x.textContent.trim()))?.querySelector('.menu-meta')?.textContent); await p.keyboard.press('Escape'); return m }
  await go(p, '/settings/plans', 500)
  const plan0 = (await st(p)).billing.plan
  await p.evaluate(() => [...document.querySelectorAll('main .btn.primary')].find(x => /^Upgrade to Pro$/.test(x.textContent.trim()))?.click())
  await until(p, () => /Confirm upgrade/.test(document.querySelector('.modal')?.textContent || ''))
  await p.evaluate(() => [...document.querySelectorAll('.modal .btn.primary')].find(x => /Confirm upgrade/.test(x.textContent))?.click())
  const up = await until(p, () => JSON.parse(localStorage.getItem('raya_state_v1')).billing.plan === 'pro')
  await wt(300)
  const s5 = await st(p), cr = n => [`${n} credits`, `${n.toLocaleString('en-US')} credits`]
  const ft = await footer(), mm = await menuMeta()
  const footOk = w <= 900 || (ft && ft.label.startsWith('Pro plan') && cr(s5.billing.credits).includes(ft.text))
  ok(T(`plan change ${plan0} -> pro shows in sidebar credits and profile menu`), up && footOk && cr(s5.billing.credits).includes(mm), JSON.stringify({ plan0, plan: s5.billing.plan, credits: s5.billing.credits, ft, mm }))
  await go(p, '/settings/billing?add=1', 600)
  const c0 = (await st(p)).billing.credits
  await until(p, () => !!document.querySelector('.modal .btn.primary'))
  await p.evaluate(() => document.querySelector('.modal .btn.primary')?.click())
  const added = await until(p, c => JSON.parse(localStorage.getItem('raya_state_v1')).billing.credits > c, c0)
  await wt(300)
  const c1 = (await st(p)).billing.credits, ft2 = await footer(), mm2 = await menuMeta()
  const big = await p.evaluate(() => document.querySelector('.credit-big')?.textContent)
  ok(T(`add credits ${c0} -> ${c1} shows in sidebar, profile menu and billing`), added && (w <= 900 || cr(c1).includes(ft2?.text)) && cr(c1).includes(mm2) && big === c1.toLocaleString('en-US'), JSON.stringify({ c0, c1, ft2, mm2, big }))

  // Settings search left the settings nav (8 Nov 2026): the nav is the sections and Sign out, no search box.
  await go(p, '/settings/workspace', 400)
  ok(T('settings nav has no search box'), await p.evaluate(() => !document.querySelector('.set-nav input, .side-find')))

  // Sign out, deep link, sign in: lands on the deep link with the data kept.
  const agents0 = (await st(p)).agents.length
  await go(p, '/settings/billing', 400)
  await userMenu(p); await clickText(p, '.menu .menu-item', '^Log out')
  const outOk = await until(p, () => location.hash === '#/signin?mode=signin')
  await go(p, '/settings/plans', 600)
  const h1 = await hash(p)
  await clickText(p, '.auth-button', 'Continue with Google')
  const landed = await until(p, () => location.hash === '#/settings/plans', null, 4000)
  ok(T('sign out, deep link /settings/plans, sign in lands there with data kept'), outOk && h1 === '#/signin?next=' + encodeURIComponent('/settings/plans') && landed && (await st(p)).agents.length === agents0, `${h1} -> ${await hash(p)}`)

  // Sign-in link flow: Skip 10 minutes expires it (and survives a reload), Send a new link restarts the clock.
  await signedOut(p, '/signin?mode=signin')
  await clickText(p, '.auth-button', 'Continue with Slack')
  const sent = await until(p, () => document.querySelector('h1')?.textContent === 'Check Slack')
  const t0 = await p.evaluate(() => document.querySelector('[role=timer]')?.textContent)
  await clickText(p, '.link-button', '^Skip 10 minutes$')
  const exp = await until(p, () => document.querySelector('h1')?.textContent === 'This link expired')
  await p.reload({ waitUntil: 'networkidle0' }); await wt(300)
  const exp2 = await p.evaluate(() => document.querySelector('h1')?.textContent)
  await clickText(p, '.auth-button', '^Send a new link$')
  const again = await until(p, () => document.querySelector('h1')?.textContent === 'Check Slack')
  const t1 = await p.evaluate(() => document.querySelector('[role=timer]')?.textContent)
  await clickText(p, '.auth-button', '^Sign in to Raya$')
  const inOk = await until(p, () => !!JSON.parse(localStorage.getItem('raya_state_v1')).session && !location.hash.startsWith('#/signin'), null, 4000)
  ok(T('link flow: Check Slack, Skip 10 minutes expires (kept on reload), Send a new link, sign in'), sent && /Link expires in (10:00|9:5\d)/.test(t0) && exp && exp2 === 'This link expired' && again && /Link expires in (10:00|9:5\d)/.test(t1) && inOk, JSON.stringify({ sent, t0, exp, exp2, again, t1, inOk, hash: await hash(p) }))

  // Signed out invites: invalid says so with Start free; the demo code joins as a Member flow.
  await signedOut(p, '/invite/NOPE1234')
  const bo = await p.evaluate(() => ({ h: document.querySelector('h1')?.textContent, btn: document.querySelector('.auth-button')?.textContent }))
  ok(T('invalid invite signed out: "This invite does not work", Start free'), bo.h === 'This invite does not work' && bo.btn === 'Start free', JSON.stringify(bo))
  await clickText(p, '.auth-button', '^Start free$')
  ok(T('invalid invite Start free opens the Start free tab'), await until(p, () => document.querySelector('.auth-tabs [aria-selected="true"]')?.textContent === 'Start free'))
  await go(p, '/invite/RAYADEMO', 400); await clickText(p, '.auth-button', '^Accept invite$')
  ok(T('demo invite Accept opens "Join Taylor Reed on Raya"'), await until(p, () => document.querySelector('h1')?.textContent === 'Join Taylor Reed on Raya'))
  if (dialogs.length) note(`${w} ${user}: browser dialogs seen: ${dialogs.join(' | ')}`)
  await p.close()
}

if (notes.length) { console.log('\nNotes (not failures):'); [...new Set(notes.map(n => n.replace(/^\d+ \w+: /, '')))].forEach(n => console.log(' - ' + n)) }
await done(b)
