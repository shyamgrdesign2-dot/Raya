// Module suite (8 Nov 2026): Today, tasks, approvals and activity. Repeat user (seed) and new user, at 1440, 1280 and 390,
// with the Ask Raya side chat closed and open (right of main, 400px; an overlay under 900px).
// Run against the dev server: BASE=http://localhost:5175/ node tests/modules/today-review.test.mjs
// Screenshots: tests/.artifacts/modules/today-review/. Every wait is a poll on a condition (until), not a fixed sleep, where it matters.
import fs from 'fs'
import { launch, page, go, wt, st, put, fresh, newUser, suite, errs, ART } from '../lib.mjs'
const { ok, done } = suite('today-review')
const DIR = ART + 'modules/today-review/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()

const ROUTES = ['/today', '/today?tab=tasks', '/for-review', '/review', '/review?tab=saved', '/review?tab=approved', '/review?tab=skipped', '/review?tab=team',
  '/activity', '/activity?f=approved', '/activity?f=rejected']
const WIDTHS = [[1440, 900], [1280, 800], [390, 844]]
const AP = 'aside.approvals-drawer[role="dialog"]'
const slug = s => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')

// Poll a page condition until it holds or the time runs out. Returns the last value.
async function until(p, fn, arg, ms = 3000) {
  const t0 = Date.now(); let v
  while (Date.now() - t0 < ms) { v = await p.evaluate(fn, arg).catch(() => undefined); if (v) return v; await wt(50) }
  return v
}
// Real mouse click on the first visible element in scope whose aria-label or text matches re.
async function click(p, re, scope = 'body', sel = 'button, [role="tab"], [role="menuitem"], [role="switch"], a, input[type="checkbox"]', opts = {}) {
  const tag = 't' + Math.random().toString(36).slice(2, 8)
  const found = await p.evaluate((src, scope, sel, tag) => {
    const rx = new RegExp(src), root = document.querySelector(scope); if (!root) return false
    const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
    const els = [...root.querySelectorAll(sel)].filter(vis)
    const el = els.find(x => rx.test((x.getAttribute('aria-label') || '').trim())) || els.find(x => rx.test(x.textContent.replace(/\s+/g, ' ').trim()))
    if (!el) return false
    el.setAttribute('data-t', tag); el.scrollIntoView({ block: 'center' }); return true
  }, re.source, scope, sel, tag)
  if (!found) throw new Error(`no control matches ${re} in ${scope}`)
  await p.click(`[data-t="${tag}"]`, opts)
}

/* ---------- Layout probes ---------- */
// h1 count, page and <main> sideways scroll, h1 line count, and (chat open) the panel's place and anything in main past its right edge.
const layout = p => p.evaluate(() => {
  const main = document.querySelector('main'), side = document.querySelector('aside.side-chat')
  const h1s = [...document.querySelectorAll('h1')].filter(h => h.getClientRects().length)
  const lines = el => { const r = document.createRange(); r.selectNodeContents(el); const tops = new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))); return tops.size }
  const mr = main.getBoundingClientRect()
  // Past main's right edge, unless an ancestor inside main clips it (a table that scrolls sideways is fine).
  const clips = el => { for (let a = el.parentElement; a && a !== main; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') return true } return false }
  const out = []
  for (const el of main.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el)
    if (r.width <= 1 || r.height <= 1 || cs.position === 'fixed' || cs.visibility === 'hidden') continue
    if (r.right > mr.right + 1 && !clips(el)) out.push((el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName) + ' ' + Math.round(r.right) + '>' + Math.round(mr.right))
  }
  const sr = side?.getBoundingClientRect()
  return {
    h1: h1s.length, h1Text: h1s[0]?.textContent, h1Lines: h1s[0] ? lines(h1s[0]) : 0,
    pageX: document.documentElement.scrollWidth - innerWidth, mainX: main.scrollWidth - main.clientWidth,
    side: sr ? { left: Math.round(sr.left), right: Math.round(sr.right), width: Math.round(sr.width) } : null, mainRight: Math.round(mr.right), past: out.slice(0, 5), vw: innerWidth,
  }
})

async function sweep(p, w, kind) {
  for (const r of ROUTES) {
    const m = errs.length
    await go(p, r, 500)
    if (r === '/for-review') await until(p, ap => !!document.querySelector(ap), AP)
    const a = await layout(p)
    const where = `${w} ${kind} ${r}`
    ok(`${where}: loads, 1 h1, no sideways scroll`, a.h1 === 1 && a.pageX <= 1 && a.mainX <= 1, JSON.stringify({ h1: a.h1, pageX: a.pageX, mainX: a.mainX }))
    if (r === '/for-review') {
      const d = await p.evaluate(ap => { const el = document.querySelector(ap); const r = el?.getBoundingClientRect(); return el && { left: r.left, right: r.right, vw: innerWidth, hash: location.hash } }, AP)
      // 9 Nov 2026: Today merged into Home (docs/ia-home-2026-11-09.md), so /for-review lands on Home with Approvals open.
      ok(`${where}: lands on Home with the Approvals drawer open and inside the viewport`, d && d.hash === '#/home' && d.left >= -1 && d.right <= d.vw + 1, JSON.stringify(d))
      await p.keyboard.press('Escape'); await until(p, ap => !document.querySelector(ap), AP)
      continue // the rest of the sweep for Home runs under /today
    }
    // Open the side chat: the Today composer on Today (also where /for-review lands), the Ask pill elsewhere.
    if (await p.$('.your-day-ask textarea')) {
      await p.click('.your-day-ask textarea')
      await p.keyboard.type('What is on my plate today')
      await p.keyboard.press('Enter')
    } else {
      const pill = await p.$('.ask-pill button')
      const shown = pill && await pill.evaluate(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' })
      if (pill && !shown) console.log(`NOTE ${where}: Ask pill in the DOM but not visible; opened the chat through state`)
      // 10 Nov 2026: the pill's button is the mic (dictation). Enter in the empty pill opens the panel.
      if (shown) { await p.focus('.ask-pill input'); await p.keyboard.press('Enter') } else await put(p, "s.sideChat = 'new'").then(() => go(p, r, 500))
    }
    const opened = await until(p, () => !!document.querySelector('aside.side-chat'))
    await wt(250) // the panel's width transition, if any
    const c = await layout(p)
    if (w !== 1280) await p.screenshot({ path: `${DIR}${kind}-${w}-${slug(r)}-chat.png` })
    const beside = w < 900 ? c.side && c.side.left >= -1 && c.side.right <= c.vw + 1 : c.side && c.side.left >= c.mainRight - 1 && c.side.width === 400
    ok(`${where} chat open: panel ${w < 900 ? 'overlays inside the viewport' : 'right of main, 400px'}`, opened && beside, JSON.stringify({ side: c.side, mainRight: c.mainRight }))
    // Home's greeting is a sentence, not a page title: it may wrap on a phone (9 Nov 2026).
    const home = await p.evaluate(() => location.hash.startsWith('#/home'))
    ok(`${where} chat open: 1 h1 on 1 line, nothing past main's right edge, no sideways scroll`, c.h1 === 1 && (c.h1Lines === 1 || home) && !c.past.length && c.pageX <= 1 && c.mainX <= 1,
      JSON.stringify({ h1: c.h1Text, lines: c.h1Lines, past: c.past, pageX: c.pageX, mainX: c.mainX }))
    await click(p, /^Close chat$/, 'aside.side-chat')
    ok(`${where}: Close chat closes the panel`, await until(p, () => !document.querySelector('aside.side-chat')))
    ok(`${where}: 0 console errors`, errs.length === m, errs.slice(m).join(' | ').slice(0, 300))
  }
}

// SKIP_SWEEP=1 runs only the flows (faster while iterating).
for (const [w, h] of process.env.SKIP_SWEEP ? [] : WIDTHS) {
  const p = await page(b, w, h)
  await fresh(p, '/today'); await sweep(p, w, 'repeat')
  await newUser(p); await sweep(p, w, 'new')
  await p.close()
}

/* ---------- Today: tasks ---------- */
const p = await page(b, 1440, 900)
const localYmd = () => p.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) })
const openTasksOf = s => (s.opps || []).flatMap(o => (o.activity || []).filter(x => x.Status === 'Not Started' && !x.IsClosed).map(t => ({ ...t, deal: o.Id })))
async function run(name, fn) {
  const m = errs.length
  try { await fn() } catch (e) { ok(`${name}: no exception`, false, String(e).split('\n')[0]); await p.screenshot({ path: `${DIR}${name}-error.png` }).catch(() => {}) }
  ok(`${name}: 0 console errors`, errs.length === m, errs.slice(m).join(' | ').slice(0, 300))
}

await run('add-task', async () => {
  await fresh(p, '/today')
  const n0 = openTasksOf(await st(p)).length
  await click(p, /^Add a task$/)
  const addDis = () => p.evaluate(() => [...document.querySelectorAll('.your-day-addtask button.btn')].find(x => x.textContent.trim() === 'Add')?.disabled)
  ok('Today add: Add disabled with empty text and no deal', await addDis() === true)
  await p.type('.your-day-addtask input[aria-label="Task"]', 'x')
  ok('Today add: Add disabled with text but no deal', await addDis() === true)
  await p.click('.your-day-addtask input[aria-label="Task"]', { clickCount: 3 }); await p.keyboard.press('Backspace')
  await click(p, /^Deal:/, '.your-day-addtask')
  await until(p, () => !!document.querySelector('[role="menuitem"], [role="menuitemradio"]'))
  const dealName = await p.evaluate(() => { const it = [...document.querySelectorAll('[role="menuitem"], [role="menuitemradio"]')].find(x => !/Pick a deal/.test(x.textContent)); it?.click(); return it?.textContent.trim() })
  await until(p, () => !document.querySelector('[role="menu"]'))
  ok('Today add: Add disabled with a deal but empty text', await addDis() === true, dealName)
  await p.type('.your-day-addtask input[aria-label="Task"]', '   ')
  ok('Today add: Add disabled with whitespace only', await addDis() === true)
  const long = 'Follow up on security questionnaire ' + 'x'.repeat(300 - 36)
  await p.click('.your-day-addtask input[aria-label="Task"]', { clickCount: 3 }); await p.keyboard.press('Backspace')
  await p.evaluate(v => { const el = document.querySelector('.your-day-addtask input[aria-label="Task"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, long)
  ok('Today add: Add enabled with 300 char text and a deal', await addDis() === false)
  await p.focus('.your-day-addtask input[aria-label="Task"]')
  await p.keyboard.press('Enter'); await p.keyboard.press('Enter')
  await until(p, () => !document.querySelector('.your-day-addtask'))
  await wt(200)
  const s1 = await st(p), mine = openTasksOf(s1).filter(t => t.Subject === long)
  ok('Today add: Enter twice adds the task once, with all 300 chars', mine.length === 1 && openTasksOf(s1).length === n0 + 1, `${mine.length} matching, ${n0} -> ${openTasksOf(s1).length}`)
  const lay = await layout(p)
  await p.screenshot({ path: `${DIR}add-task-300.png` })
  ok('Today add: a 300 char task does not push the page sideways', lay.pageX <= 1 && lay.mainX <= 1 && !lay.past.length, JSON.stringify(lay.past))
  await go(p, '/today?tab=tasks', 600)
  ok('Tasks tab: the new task is listed after reload', await p.evaluate(l => [...document.querySelectorAll('.your-day-title')].some(x => x.textContent === l), long))
})

await run('complete-undo', async () => {
  for (const r of ['/today', '/today?tab=tasks']) {
    await fresh(p, r)
    const first = await p.evaluate(() => document.querySelector('.your-day-check')?.getAttribute('aria-label'))
    const subj = first.replace(/^Done: /, '')
    const n0 = openTasksOf(await st(p)).length
    await p.click('.your-day-check')
    const toast = await until(p, () => { const t = document.querySelector('.toast.show'); return t && /Task done/.test(t.textContent) && t.textContent })
    const s1 = await st(p)
    ok(`${r} complete: the task closes and leaves the list, toast offers Undo`, openTasksOf(s1).length === n0 - 1 && !!toast && /Undo/.test(toast || '')
      && !(await p.evaluate(l => [...document.querySelectorAll('.your-day-check')].some(x => x.getAttribute('aria-label') === l), first)), `${n0} -> ${openTasksOf(s1).length}, toast ${toast}`)
    await p.click('.toast.show .toast-button')
    const back = await until(p, l => [...document.querySelectorAll('.your-day-check')].some(x => x.getAttribute('aria-label') === l), first)
    const s2 = await st(p), t2 = openTasksOf(s2).find(t => t.Subject === subj)
    ok(`${r} Undo: the task is open again and back in the list`, !!back && openTasksOf(s2).length === n0 && t2 && !t2.CompletedDateTime, JSON.stringify(t2 && { Status: t2.Status, done: t2.CompletedDateTime }))
    await go(p, r, 600)
    ok(`${r} Undo survives reload`, openTasksOf(await st(p)).length === n0 && await p.evaluate(l => [...document.querySelectorAll('.your-day-check')].some(x => x.getAttribute('aria-label') === l), first))
  }
})

await run('overdue-counts', async () => {
  // 10 Nov 2026, simplified Home: no summary line or card footer. The Tasks count, the red dates and the Tasks page agree with the data.
  await fresh(p, '/today')
  const today = await localYmd()
  const open = openTasksOf(await st(p)), late = open.filter(t => t.ActivityDate && t.ActivityDate < today).length
  const ui = () => p.evaluate(() => ({ count: +(document.querySelector('#yd-tasks .section-label-count')?.textContent || 0), lateRows: document.querySelectorAll('[aria-label="Tasks"] .list-card-value.late').length }))
  const u1 = await ui()
  await go(p, '/today?tab=tasks', 600)
  const grp = await p.evaluate(() => +(document.querySelector('section[aria-label="Overdue"] .up-next-count')?.textContent || 0))
  ok('Overdue: Tasks count, red dates and the Tasks page group agree with the data', late > 0 && u1.count === open.length && grp === late && u1.lateRows === Math.min(late, 5),
    JSON.stringify({ open: open.length, late, grp, ...u1 }))
  // Add 1 overdue task: the Tasks count moves by 1.
  await put(p, `const o = s.opps.find(x => !x.IsClosed); o.activity = [{ Id: '00T_test_late', TaskSubtype: 'Task', Subject: 'Test overdue', ActivityDate: '2026-01-02', Status: 'Not Started', IsClosed: false, WhatId: o.Id }, ...(o.activity || [])]`)
  await go(p, '/today', 600)
  const u2 = await ui()
  ok('Overdue: 1 more overdue task raises the Tasks count by 1 and shows first, in red', u2.count === open.length + 1 && await p.evaluate(() => /Test overdue/.test(document.querySelector('[aria-label="Tasks"] .list-card-row')?.innerText || '')), JSON.stringify(u2))
})

await run('record-toggle', async () => {
  await fresh(p, '/today')
  // The next meeting is the 1 open row (10 Nov 2026). Seed one in 5 minutes so it is next.
  const start = await p.evaluate(() => { const d = new Date(Date.now() + 5 * 60e3); if (d.getHours() >= 23) return null; return d.toISOString() })
  if (!start) { ok('Record toggle: skipped, too late in the day to seed an upcoming meeting', true); return }
  await put(p, `s.bookings = [...(s.bookings || []), { Id: '00U_test_meet', Subject: 'Test pricing sync', StartDateTime: '${start}', DurationInMinutes: 30 }]`)
  await go(p, '/today', 600)
  const sw = () => p.evaluate(() => document.querySelector('[role="switch"][aria-label="Record Test pricing sync"]')?.getAttribute('aria-checked'))
  const before = await sw()
  await p.click('[role="switch"][aria-label="Record Test pricing sync"]')
  await until(p, b => document.querySelector('[role="switch"][aria-label="Record Test pricing sync"]')?.getAttribute('aria-checked') !== b, before)
  const after = await sw()
  await go(p, '/today', 600)
  const reloaded = await sw()
  ok('Record toggle: flips and persists after reload', before === 'true' && after === 'false' && reloaded === 'false', `${before} -> ${after} -> reload ${reloaded}`)
  await p.click('[role="switch"][aria-label="Record Test pricing sync"]'); await wt(150); await go(p, '/today', 600)
  ok('Record toggle: flips back and that persists too', await sw() === 'true')
})

await run('new-user-today', async () => {
  await newUser(p); await go(p, '/today', 700)
  const t = await p.evaluate(() => document.querySelector('main').innerText)
  await p.screenshot({ path: `${DIR}new-user-today.png` })
  // 9 Nov 2026: /today is Home. A brand-new account sees the connect step, no day cards yet, and never a 0 count.
  const dayCards = await p.evaluate(() => !!document.querySelector('.your-day-home'))
  ok('New user Home (was Today): connect first, no day cards yet, no zero counts', (await p.evaluate(() => location.hash)) === '#/home' && !dayCards && !/\b0 (meeting|task|change|draft|overdue)/i.test(t) && !/Waiting for your approval/.test(t), t.slice(0, 300))
  await go(p, '/today?tab=tasks', 600)
  const t2 = await p.evaluate(() => document.querySelector('main').innerText)
  ok('New user Tasks tab: "No open tasks" empty state', /No open tasks/.test(t2), t2.slice(0, 200))
  await go(p, '/activity', 600)
  ok('New user Activity: empty state', /No activity yet/.test(await p.evaluate(() => document.querySelector('main').innerText)))
})

/* ---------- Approvals ---------- */
const pendingOf = s => {
  const sug = (s.crm?.suggestions || []).filter(x => x.status === 'pending').length
  const rev = (s.reviewItems || []).filter(x => (x.kind === 'crmUpdate' || !x.kind) && x.status === 'pending').length
  const dr = (s.drafts || []).filter(d => d.status === 'pending').length
  return { sug, rev, dr }
}
// Every place the waiting count shows: the drawer head, its Needs you tab, the Today card, the sidebar Notifications row, Activity's button.
async function counts() {
  return p.evaluate(ap => {
    const d = document.querySelector(ap)
    const head = d ? +((d.querySelector('.approvals-drawer-head p')?.textContent.match(/^(\d+) waiting/) || [])[1] || 0) : null
    const tab = d ? +([...d.querySelectorAll('[role="tab"]')].find(x => /Needs you/.test(x.textContent))?.textContent.replace(/\D/g, '') || 0) : null
    // Home's approvals quick action (10 Nov 2026, simplified Home): "Review N changes".
    const card = +(([...document.querySelectorAll('.home-chips .starter')].map(x => x.textContent).join(' ').match(/Review (\d+) change/) || [])[1] || 0)
    const nav = document.querySelector('.nav-notify')?.getAttribute('aria-label') || ''
    return { head, tab, card, nav: +((nav.match(/(\d+) new/) || [])[1] || 0), rows: d ? d.querySelectorAll('li.approval-feed-row').length : null }
  }, AP)
}
const openDrawer = async () => { await click(p, /^Notifications/, '.sidebar, nav, body', 'button.nav-notify'); return until(p, ap => !!document.querySelector(ap), AP) }
const closeDrawer = async () => { await p.keyboard.press('Escape'); await until(p, ap => !document.querySelector(ap), AP) }

await run('approvals', async () => {
  await fresh(p, '/today')
  const c0 = await counts()
  await openDrawer()
  const d0 = await counts()
  const unread = d0.nav - d0.head
  ok('Approvals: drawer head, Needs you tab and Today card show the same count', d0.head > 0 && d0.head === d0.tab && d0.head === c0.card, JSON.stringify({ c0, d0 }))
  await p.screenshot({ path: `${DIR}approvals-open.png` })
  // Approve 1.
  const s0 = await st(p), P0 = pendingOf(s0)
  await click(p, /^Approve$/, AP)
  await until(p, (n) => +((document.querySelector('.approvals-drawer-head p')?.textContent.match(/^(\d+)/) || [])[1] || 0) === n, d0.head - 1)
  const d1 = await counts()
  ok('Approve: drawer head, tab and sidebar drop by 1', d1.head === d0.head - 1 && d1.tab === d0.head - 1 && d1.nav === d0.nav - 1, JSON.stringify({ d0, d1 }))
  // Double-click Approve: only 1 item decided.
  await p.evaluate(ap => { const b = [...document.querySelectorAll(ap + ' li button.btn')].find(x => x.textContent.trim() === 'Approve'); b.setAttribute('data-t', 'dbl'); b.scrollIntoView({ block: 'center' }) }, AP)
  await p.click('[data-t="dbl"]', { clickCount: 2 })
  await wt(400)
  const d2 = await counts()
  ok('Double-click Approve decides exactly 1 item', d2.head === d1.head - 1, JSON.stringify({ before: d1.head, after: d2.head }))
  // Skip 1 (Reject).
  await click(p, /^Reject$/, AP + ' section.approval-feed-group:not([aria-labelledby="ap-e"])')
  await until(p, n => +((document.querySelector('.approvals-drawer-head p')?.textContent.match(/^(\d+)/) || [])[1] || 0) === n, d2.head - 1)
  const d3 = await counts()
  ok('Reject: count drops by 1', d3.head === d2.head - 1, JSON.stringify(d3))
  // Approve all on a record with 2 or more.
  const grp = await p.evaluate(ap => { const b = [...document.querySelectorAll(ap + ' button')].find(x => /^Approve all \d+$/.test(x.textContent.trim())); if (!b) return 0; b.setAttribute('data-t', 'all'); return +b.textContent.replace(/\D/g, '') }, AP)
  if (grp) { await p.click('[data-t="all"]'); await until(p, n => +((document.querySelector('.approvals-drawer-head p')?.textContent.match(/^(\d+)/) || [])[1] || 0) === n, d3.head - grp) }
  const d4 = await counts()
  ok('Approve all N on a record: count drops by N', grp >= 2 && d4.head === d3.head - grp, JSON.stringify({ grp, d3: d3.head, d4: d4.head }))
  await closeDrawer()
  const today = await counts()
  ok('Today card and sidebar match the drawer after decisions', today.card === d4.head && today.nav === d4.head + unread, JSON.stringify({ today, drawer: d4.head, unread }))
  await go(p, '/today', 700)
  const r = await counts()
  ok('Counts survive reload', r.card === d4.head && r.nav === d4.head + unread, JSON.stringify(r))
  const P1 = pendingOf(await st(p))
  ok('State agrees: decisions written once each', (P0.sug + P0.rev) - (P1.sug + P1.rev) === 3 + grp, JSON.stringify({ P0, P1, grp }))
  // Activity: the approvals and the reject are logged; Bring back is the undo for a reject.
  await go(p, '/activity', 600)
  const rows = () => p.evaluate(() => [...document.querySelectorAll('.activity-log-row')].map(li => li.querySelector('.activity-log-icon')?.className.split(' ')[1]))
  const all = await rows()
  ok('Activity All lists every decision', all.length === 3 + grp && all.filter(x => x === 'skipped').length === 1, all.join(','))
  const btnH = await p.evaluate(() => [...document.querySelectorAll('main button')].filter(x => x.getClientRects().length && !x.classList.contains('link-button') && (x.closest('.activity-filter') || x.closest('.activity-log-row') || x.closest('.page-hero'))).map(x => [x.textContent.trim(), Math.round(x.getBoundingClientRect().height)]).filter(([, h]) => h < 32))
  ok('Activity buttons (not inline text links) are at least 32px tall', !btnH.length, JSON.stringify(btnH))
  await click(p, /^Bring back$/, 'main')
  await until(p, n => document.querySelectorAll('.activity-log-row').length === n, 2 + grp)
  ok('Activity Bring back undoes the reject: it leaves the log', (await rows()).length === 2 + grp)
  await openDrawer()
  ok('Bring back puts it back in the queue: drawer count +1', (await counts()).head === d4.head + 1, JSON.stringify(await counts()))
  await closeDrawer()
  await p.screenshot({ path: `${DIR}activity-after.png` })
})

await run('activity-filters', async () => {
  await fresh(p, '/today')
  await openDrawer()
  await click(p, /^Approve$/, AP); await wt(300); await click(p, /^Approve$/, AP); await wt(300); await click(p, /^Reject$/, AP); await wt(300)
  await closeDrawer()
  await go(p, '/activity', 600)
  const view = () => p.evaluate(() => ({ hash: location.hash, pressed: document.querySelector('.activity-filter [aria-pressed="true"]')?.textContent, icons: [...document.querySelectorAll('.activity-log-row .activity-log-icon')].map(x => x.className.split(' ')[1]) }))
  const a = await view()
  await click(p, /^Approved$/, '.activity-filter')
  const ap = await until(p, () => location.hash === '#/activity?f=approved' && document.querySelector('.activity-filter [aria-pressed="true"]')?.textContent === 'Approved')
  const v1 = await view()
  await click(p, /^Rejected$/, '.activity-filter')
  await until(p, () => location.hash === '#/activity?f=rejected' && document.querySelector('.activity-filter [aria-pressed="true"]')?.textContent === 'Rejected')
  const v2 = await view()
  ok('Activity filters change the list', a.icons.length === 3 && ap && v1.icons.length === 2 && v1.icons.every(x => x === 'applied') && v2.icons.length === 1 && v2.icons[0] === 'skipped', JSON.stringify({ a, v1, v2 }))
  await p.reload({ waitUntil: 'networkidle0' }); await until(p, () => !!document.querySelector('.activity-filter'))
  const v3 = await view()
  ok('Activity filter survives reload', v3.hash === '#/activity?f=rejected' && v3.pressed === 'Rejected' && v3.icons.length === 1, JSON.stringify(v3))
  await p.goBack(); await until(p, () => location.hash === '#/activity?f=approved' && document.querySelector('.activity-filter [aria-pressed="true"]')?.textContent === 'Approved')
  const v4 = await view()
  ok('Back returns to Approved, list follows', v4.pressed === 'Approved' && v4.icons.length === 2, JSON.stringify(v4))
  await p.goBack(); await until(p, () => location.hash === '#/activity' && document.querySelector('.activity-filter [aria-pressed="true"]')?.textContent === 'All')
  const v5 = await view()
  ok('Back again returns to All', v5.pressed === 'All' && v5.icons.length === 3, JSON.stringify(v5))
  await p.goForward(); await until(p, () => location.hash === '#/activity?f=approved' && document.querySelector('.activity-filter [aria-pressed="true"]')?.textContent === 'Approved')
  const v6 = await view()
  ok('Forward returns to Approved', v6.pressed === 'Approved' && v6.icons.length === 2, JSON.stringify(v6))
  const h = await p.evaluate(() => [...document.querySelectorAll('.activity-filter button')].map(x => Math.round(x.getBoundingClientRect().height)))
  ok('Activity filter buttons are at least 32px tall', h.length === 3 && h.every(x => x >= 32), h.join(','))
})

await run('empty-queue', async () => {
  await fresh(p, '/today')
  await openDrawer()
  // Decide everything: Approve all, Approve, Keep mine (conflicts) and Reject drafts, until nothing waits.
  for (let i = 0; i < 40; i++) {
    const did = await p.evaluate(ap => {
      const d = document.querySelector(ap); if (!d) return 'gone'
      const bs = [...d.querySelectorAll('.approvals-drawer-body button')]
      const b = bs.find(x => /^Approve all \d+$/.test(x.textContent.trim())) || bs.find(x => x.textContent.trim() === 'Approve') || bs.find(x => x.textContent.trim() === 'Keep mine') || bs.find(x => x.textContent.trim() === 'Reject')
      if (!b) return ''; b.click(); return b.textContent.trim()
    }, AP)
    if (!did) break
    await wt(150)
  }
  // What is left are teammates' emails, decided as a batch in Review: the drawer says so and links there.
  const left = await p.evaluate(ap => document.querySelector(ap + ' .approvals-drawer-batch')?.textContent || '', AP)
  const c0 = await counts()
  ok('Drawer: only teammate batches left, named with a link to Review, and the count matches them', c0.rows === 0 && (!left || +left.match(/^(\d+)/)[1] === c0.head), JSON.stringify(c0) + ' ' + left)
  if (left) {
    await click(p, /from agents wait in Review/, AP); await until(p, () => location.hash === '#/review')
    await wt(400)
    for (let i = 0; i < 10; i++) {
      const has = await p.evaluate(() => { const b = [...document.querySelectorAll('main .outbound-approval button')].find(x => x.textContent.trim() === 'Skip'); if (!b) return false; b.setAttribute('data-t', 'skip'); b.scrollIntoView({ block: 'center' }); return true })
      if (!has) break
      await p.click('[data-t="skip"]'); await until(p, () => !document.querySelector('[data-t="skip"]'))
    }
    await go(p, '/today', 700)
    await openDrawer()
  }
  // With nothing to decide the drawer opens on Updates when an update is unread (by design): look at Needs you.
  await click(p, /^Needs you/, AP, '[role="tab"]'); await wt(200)
  const c = await counts()
  const body = await p.evaluate(ap => document.querySelector(ap + ' .approvals-drawer-body')?.innerText || '', AP)
  await p.screenshot({ path: `${DIR}empty-queue.png` })
  ok('Empty queue: drawer reads "You are all caught up", count 0', c.head === 0 && c.rows === 0 && /You are all caught up/.test(body), JSON.stringify(c) + ' ' + body.slice(0, 120))
  await closeDrawer()
  const t = await counts()
  ok('Empty queue: Home has no Review quick action', t.card === 0)
  await go(p, '/today', 700)
  const P = pendingOf(await st(p))
  ok('Empty queue survives reload', (await counts()).card === 0 && P.sug + P.rev + P.dr === 0, JSON.stringify(P))
})

/* ---------- Review page (teammate batches) ---------- */
await run('review-page', async () => {
  await fresh(p, '/today')
  const card0 = (await counts()).card
  await go(p, '/review', 700)
  const tabCount = () => p.evaluate(() => +([...document.querySelectorAll('[role="tab"]')].find(x => /^To review/.test(x.textContent))?.querySelector('.tab-count')?.textContent ?? 0))
  const n0 = await tabCount()
  // A CRM update's Approve on the Review page (the outbound batch cards are covered by the agent suites).
  const tag = await p.evaluate(() => { const b = [...document.querySelectorAll('main button')].find(x => /^Approve$/.test(x.textContent.trim()) && !x.disabled && !x.closest('.outbound-approval')); if (!b) return null; b.setAttribute('data-t', 'rv'); b.scrollIntoView({ block: 'center' }); return b.textContent.trim() })
  ok('Review: an enabled CRM update Approve exists for the repeat user', !!tag)
  if (!tag) return
  const s0 = await st(p)
  await p.click('[data-t="rv"]', { clickCount: 2 })
  await wt(600)
  const s1 = await st(p)
  const decided = x => (x.reviewItems || []).filter(i => i.status !== 'pending').length + (x.crm?.suggestions || []).filter(i => i.status !== 'pending').length + (x.drafts || []).filter(d => d.status !== 'pending').length
  ok('Review: double-click Approve decides exactly 1 item', decided(s1) - decided(s0) === 1, `${decided(s0)} -> ${decided(s1)}`)
  const n1 = await tabCount()
  await go(p, '/review', 700)
  const n2 = await tabCount()
  ok('Review: To review count drops by 1 and holds across reload', n1 === n0 - 1 && n2 === n1, `${n0} -> ${n1} -> reload ${n2}`)
  await go(p, '/review?tab=approved', 600)
  ok('Review Approved tab lists the approved item', !/Nothing approved yet/.test(await p.evaluate(() => document.querySelector('main').innerText)))
  await go(p, '/today', 700)
  const c = await counts()
  ok('Review approve also lowers the Today card count by 1', c.card === card0 - 1, `${card0} -> ${c.card}`)
})

await p.close()
await done(b)
