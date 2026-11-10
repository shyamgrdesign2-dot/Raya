// CRM records module (8 Nov 2026): Accounts hub, Companies, People, Deals, record pages, Pipeline board, Customers, Cycle, Import, Setup
// and the old redirects. Part 1 is a layout sweep: repeat and new user, 1440, 1280 and 390, Ask Raya closed and open. Part 2 is the
// reliability of the records themselves: inline edits, bad values, reload, New, trash and Undo, sort, search, Board moves, record arrows,
// bad ids, back and forward. Existing suites (flows-records, controls) cover views, filters, merge, gates and AI columns: not repeated here.
// Run against the dev server: BASE=http://localhost:5175/ node tests/modules/crm-records.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, put, fresh, newUser, suite, errs, ART } from '../lib.mjs'
const { ok, done } = suite('crm-records')
const DIR = ART + 'modules/crm-records/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const ACME_CO = '001RAYA00000001YDA', ACME_DEAL = '006RAYA00000001YDA'
const ROUTES = ['/accounts', '/accounts?tab=people', '/accounts?tab=meetings', '/crm/companies', '/crm/people', '/crm/deals',
  `/crm/companies/${ACME_CO}`, `/crm/deals/${ACME_DEAL}`, `/crm/deals/${ACME_DEAL}?tab=emails`, `/crm/deals/${ACME_DEAL}?tab=notes`,
  '/pipeline', '/customers', '/cycle', '/import', '/import?object=deal', '/setup', '/contacts', '/opportunities', `/accounts/${ACME_CO}`,
  '/crm/deals/nope', '/crm/companies/nope']
const REDIRECT = { '/contacts': '#/accounts?tab=people', '/opportunities': '#/pipeline', // 1 list per object (src/ia.js)
  [`/accounts/${ACME_CO}`]: `#/crm/companies/${ACME_CO}` }
const slugOf = r => r.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')

/* ---------- layout probe: 1 evaluate per screen ---------- */
// Offenders: visible elements in main that reach past main's left or right edge and are not clipped by a scroll or clip container
// between them and main. Fixed elements (toasts) are skipped. The sticky Name check scrolls each record table fully right.
const probe = p => p.evaluate(() => {
  const m = document.querySelector('main'), mr = m.getBoundingClientRect(), vis = el => el.checkVisibility?.() !== false
  const h1s = [...document.querySelectorAll('h1')].filter(vis)
  const clipped = el => { for (let a = el.parentElement; a && a !== m; a = a.parentElement) { const s = getComputedStyle(a); if (s.position === 'fixed') return true; if (s.overflowX !== 'visible') { const r = a.getBoundingClientRect(); if (r.right <= mr.right + 1 && r.left >= mr.left - 1) return true } } return false }
  const off = []
  for (const el of m.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue
    if (r.right <= mr.right + 1 && r.left >= mr.left - 1) continue
    if (getComputedStyle(el).position === 'fixed' || clipped(el) || !vis(el)) continue
    off.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} [${Math.round(r.left)},${Math.round(r.right)}]`)
    if (off.length > 4) break
  }
  const a = document.querySelector('aside.side-chat'), ar = a?.getBoundingClientRect()
  const h = h1s[0], hs = h && getComputedStyle(h), lh = h && (parseFloat(hs.lineHeight) || parseFloat(hs.fontSize) * 1.25)
  const side = document.querySelector('.record-page-side'), main2 = document.querySelector('.record-page-main')
  // Sticky Name: scroll each record table to its far right, then the Name cell must be in place and on top.
  let sticky = null
  const w = document.querySelector('.record-table-wrap'), name = w?.querySelector('tbody td.record-table-primary')
  if (w && name) {
    w.scrollLeft = w.scrollWidth
    const wr = w.getBoundingClientRect(), nr = name.getBoundingClientRect(), hit = document.elementFromPoint(nr.left + 12, nr.top + nr.height / 2)
    sticky = { scrolls: w.scrollWidth > w.clientWidth + 1, sl: Math.round(w.scrollLeft), left: Math.round(nr.left), wrapLeft: Math.round(wr.left), onTop: name.contains(hit) || (!!a && a.contains(hit)) }
    w.scrollLeft = 0
  }
  return { hash: location.hash, h1: h1s.length, h1Text: h?.textContent.trim().slice(0, 50), h1Lines: h ? Math.round(h.getBoundingClientRect().height / lh) : 0,
    docX: document.documentElement.scrollWidth - innerWidth, mainX: m.scrollWidth - m.clientWidth, off, vw: innerWidth,
    main: { l: Math.round(mr.left), r: Math.round(mr.right) }, chat: ar && { l: Math.round(ar.left), r: Math.round(ar.right), w: Math.round(ar.width) },
    stacked: side && main2 ? side.getBoundingClientRect().top >= main2.getBoundingClientRect().bottom - 1 : null, sticky }
})

/* ---------- Part 1: layout sweep ---------- */
const sweepFails = []
// SWEEP=0 skips part 1 while iterating on part 2.
for (const user of process.env.SWEEP === '0' ? [] : ['repeat', 'new']) for (const w of [1440, 1280, 390]) {
  const p = await page(b, w, w === 390 ? 844 : 900)
  if (user === 'new') await newUser(p); else await fresh(p, '/home')
  for (const chat of [false, true]) {
    await put(p, `s.sideChat = ${chat ? "'new'" : 'null'}`)
    for (const r of ROUTES) {
      const e0 = errs.length
      await go(p, r, 500)
      const x = await probe(p), tag = `${user} ${w} ${chat ? 'chat' : 'nochat'} ${r}`, bad = []
      if (errs.length !== e0) bad.push('console: ' + errs.slice(e0).join(' || ').slice(0, 200))
      if (x.h1 !== 1) bad.push(`${x.h1} h1`)
      if (x.docX > 0) bad.push(`page scrolls sideways ${x.docX}px`)
      if (x.mainX > 1) bad.push(`main scrolls sideways ${x.mainX}px`)
      if (x.off.length) bad.push('past main edge: ' + x.off.join(', '))
      if (REDIRECT[r] && x.hash !== REDIRECT[r]) bad.push(`redirect went to ${x.hash}`)
      if (chat && !x.chat) bad.push('chat panel missing')
      if (chat && x.chat && w > 900 && !(x.chat.l >= x.main.r - 1 && x.chat.r <= w + 1 && x.chat.w === 400)) bad.push('chat not right of main ' + JSON.stringify([x.main, x.chat]))
      if (chat && x.chat && w <= 900 && x.chat.w < w - 2) bad.push('chat does not overlay ' + JSON.stringify(x.chat))
      if (chat && w > 900 && x.h1Lines > 1) bad.push(`h1 wraps to ${x.h1Lines} lines: ${x.h1Text}`)
      if (chat && w > 900 && x.stacked === false) bad.push('record side column not stacked')
      if (x.sticky && x.sticky.scrolls && !(x.sticky.sl > 0 && x.sticky.left >= x.sticky.wrapLeft - 1 && x.sticky.onTop)) bad.push('sticky Name lost ' + JSON.stringify(x.sticky))
      if (bad.length) { sweepFails.push(`${tag}: ${bad.join('; ')}`); await p.screenshot({ path: `${DIR}sweep-${user}-${w}-${chat ? 'chat' : 'nochat'}-${slugOf(r)}.png` }) }
    }
  }
  await p.close()
}
// 1 line per distinct problem, so a single real bug does not drown the output.
ok('sweep: 252 screens load clean (errors, 1 h1, no sideways scroll, chat beside main, sticky Name, stacked side, h1 on 1 line)', !sweepFails.length, '\n    ' + sweepFails.join('\n    '))

/* ---------- Part 2: reliability, repeat user ---------- */
// The x to click in a cell: its left padding, or just right of the sticky Name column when the cell sits partly under it (narrow main).
const clickX = (pg, sel) => pg.evaluate(sel => { const td = document.querySelector(sel), r = td.getBoundingClientRect(), n = td.closest('tr').querySelector('td.record-table-primary').getBoundingClientRect(); return Math.max(r.left, n.right) + 6 }, sel)
const p = await page(b, 1440, 900)
const hash = () => p.evaluate(() => location.hash)
const toast = () => p.evaluate(() => [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | '))
const rowNames = () => p.evaluate(() => [...document.querySelectorAll('table.record-table tbody tr:not(.record-table-group) td.record-table-primary a')].map(a => a.textContent.trim()))
// The cell of a column (header label) in the row named nm.
const cellOf = (nm, label) => p.evaluate((nm, label) => {
  const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim().replace(/[↑↓]/g, '') === label)
  const tr = [...document.querySelectorAll('table.record-table tbody tr')].find(tr => tr.querySelector('td.record-table-primary a')?.textContent.trim() === nm)
  const td = tr?.children[i]; return td ? { sel: `table.record-table td[data-cell="${td.dataset.cell}"]`, text: td.innerText.trim() } : null
}, nm, label)
const editor = 'table.record-table td.editing .crm-field-input'
// Start an edit: click the cell's left padding (not its provenance mark), then Enter; or a double click.
async function startEdit(nm, label, how = 'enter') {
  const c = await cellOf(nm, label); if (!c) return null
  const el = await p.$(c.sel), bx = await el.boundingBox()
  const x = await clickX(p, c.sel)
  if (how === 'dbl') await p.mouse.click(x, bx.y + bx.height / 2, { count: 2 })
  else { await p.mouse.click(x, bx.y + bx.height / 2); await p.keyboard.press('Enter') }
  await p.waitForSelector(editor, { timeout: 2000 }).catch(() => {})
  return c
}
// Set the editor's text the way React sees typing (native setter + input event): fast for 500 characters, and works for date inputs.
const setInput = (sel, v) => p.evaluate((sel, v) => { const el = document.querySelector(sel); if (!el) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }, sel, v)
const oppBy = async nm => (await st(p)).opps.find(o => o.Name === nm)
const clickBtn = (sel, re) => p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].find(x => new RegExp(re).test((x.getAttribute('aria-label') || '') + '|' + x.textContent.trim())); el?.scrollIntoView({ block: 'center' }); el?.click(); return !!el }, sel, re)

/* 2.1 Inline edit on Deals: Enter, blur, Escape, 500 chars, bad Amount, dates, empty Name, reload. */
{
  const e0 = errs.length
  await fresh(p, '/crm/deals')
  const names = await rowNames(), D = names[0], D2 = names[1], D3 = names[2]
  // Enter saves.
  await startEdit(D, 'Next step')
  const typed = 'Send the pricing page to the CFO'
  await p.keyboard.type(typed); await p.keyboard.press('Enter'); await wt(300)
  ok('edit: Enter saves the cell, toast says saved', (await cellOf(D, 'Next step'))?.text === typed && /Next step saved/.test(await toast()) && (await oppBy(D))?.NextStep === typed, JSON.stringify(await cellOf(D, 'Next step')))
  // Blur saves (double click to start, then click the page title).
  await startEdit(D2, 'Next step', 'dbl')
  const blurV = 'Book the security review'
  await p.keyboard.type(blurV); await p.click('.page-hero h1'); await wt(300)
  ok('edit: leaving the cell saves it', (await cellOf(D2, 'Next step'))?.text === blurV && (await oppBy(D2))?.NextStep === blurV, (await cellOf(D2, 'Next step'))?.text)
  // Escape cancels.
  await startEdit(D, 'Next step')
  await p.keyboard.type('THROWAWAY'); await p.keyboard.press('Escape'); await wt(300)
  ok('edit: Escape cancels, value unchanged', (await cellOf(D, 'Next step'))?.text === typed && !(await p.$(editor)) && (await oppBy(D))?.NextStep === typed)
  // 500 characters save whole, and the table keeps its layout.
  const long = ('Long next step ' + 'x'.repeat(500)).slice(0, 500)
  await startEdit(D, 'Next step'); await setInput(editor, long); await p.keyboard.press('Enter'); await wt(300)
  const lay = await p.evaluate(() => ({ docX: document.documentElement.scrollWidth - innerWidth, mainX: document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth, rowH: Math.round(document.querySelector('table.record-table tbody tr').getBoundingClientRect().height) }))
  ok('edit: a 500 character value saves whole, row stays 1 line, no sideways page scroll', (await oppBy(D))?.NextStep === long && lay.docX <= 0 && lay.mainX <= 1 && lay.rowH < 60, JSON.stringify({ len: (await oppBy(D))?.NextStep?.length, ...lay }))
  await p.screenshot({ path: DIR + 'edit-500.png' })
  // Amount: a non-number is refused and the editor stays open, marked invalid. "1,234" is read as 1234.
  const amt0 = (await oppBy(D)).Amount
  await startEdit(D, 'Amount'); await setInput(editor, 'abc'); await p.keyboard.press('Enter'); await wt(200)
  const inv = await p.evaluate(s => document.querySelector(s)?.getAttribute('aria-invalid'), editor)
  ok('edit: non-number Amount is refused, editor stays, marked invalid', inv === 'true' && (await oppBy(D)).Amount === amt0, `invalid=${inv} amount=${(await oppBy(D)).Amount}`)
  await p.keyboard.press('Escape'); await wt(200)
  ok('edit: Escape after a refused Amount closes the editor, Amount unchanged', !(await p.$(editor)) && (await oppBy(D)).Amount === amt0)
  await startEdit(D, 'Amount'); await setInput(editor, '1,234'); await p.keyboard.press('Enter'); await wt(300)
  ok('edit: Amount "1,234" saves as 1234 and shows $1,234', (await oppBy(D)).Amount === 1234 && (await cellOf(D, 'Amount'))?.text.includes('$1,234'), `${(await oppBy(D)).Amount} ${(await cellOf(D, 'Amount'))?.text}`)
  // A negative amount: the parser accepts it. Recorded as a check, since a deal's value below 0 is never real.
  await startEdit(D, 'Amount'); await setInput(editor, '-500'); await p.keyboard.press('Enter'); await wt(300)
  const neg = (await oppBy(D)).Amount
  ok('edit: a negative Amount is refused', neg !== -500, `saved ${neg}`)
  // A refused value keeps the editor open with its error (8 Nov 2026): Escape it, so the next edit starts clean.
  if (await p.$(editor)) { await p.keyboard.press('Escape'); await wt(200) }
  if (neg === -500) { await startEdit(D, 'Amount'); await setInput(editor, '1234'); await p.keyboard.press('Enter'); await wt(300) }
  // Dates: far past and far future save and show.
  for (const [lbl, v] of [['past', '2001-01-15'], ['far future', '2099-12-31']]) {
    await startEdit(D, 'Close date'); await setInput(editor, v); await p.keyboard.press('Enter'); await wt(300)
    const c = await cellOf(D, 'Close date')
    ok(`edit: ${lbl} Close date ${v} saves and shows its year`, (await oppBy(D)).CloseDate === v && c?.text.includes(v.slice(0, 4)), `${(await oppBy(D)).CloseDate} cell=${c?.text}`)
  }
  // Empty a required field: Name, through its Edit button. The name must not become empty.
  const nameCell = await cellOf(D3, 'Name')
  await p.evaluate(sel => document.querySelector(sel + ' button.record-table-edit')?.click(), nameCell.sel); await p.waitForSelector(editor, { timeout: 2000 }).catch(() => {})
  await setInput(editor, '   '); await p.keyboard.press('Enter'); await wt(300)
  const afterName = await p.evaluate(sel => document.querySelector(sel)?.innerText.trim(), nameCell.sel), s1 = await st(p)
  const emptied = s1.opps.some(o => o.Name === '' || o.Name === '   ')
  ok('edit: emptying the required Name is refused', !emptied && afterName !== 'Untitled' && !/^Untitled/.test(afterName), `cell="${afterName}" emptied in state=${emptied}`)
  await p.screenshot({ path: DIR + 'edit-empty-name.png' })
  if (await p.$(editor)) await p.keyboard.press('Escape')
  // Reload: every saved value survives.
  await go(p, '/crm/deals', 700)
  const keep = { ns: (await cellOf(D2, 'Next step'))?.text, amt: (await cellOf(D, 'Amount'))?.text, cd: (await oppBy(D)).CloseDate }
  ok('edit: saved values survive a reload', keep.ns === blurV && keep.amt?.includes('$1,234') && keep.cd === '2099-12-31', JSON.stringify(keep))
  ok('edit flows: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.2 Record page property edit and its reload (Next step on the Acme deal). */
{
  const e0 = errs.length
  await fresh(p, `/crm/deals/${ACME_DEAL}`)
  await clickBtn('.record-page-side button.record-page-value', '^Next step:'); await p.waitForSelector('.record-page-side .crm-field-input', { timeout: 2000 }).catch(() => {})
  const v = 'Confirm the rollout date with Priya'
  await setInput('.record-page-side .crm-field-input', v); await p.keyboard.press('Enter'); await wt(300)
  const shown = () => p.evaluate(() => [...document.querySelectorAll('.record-page-side .record-view-property')].find(r => r.querySelector('.record-page-label')?.textContent === 'Next step')?.querySelector('.record-page-value')?.textContent)
  const a = await shown()
  await go(p, `/crm/deals/${ACME_DEAL}`, 700)
  ok('record page: property edit saves and survives a reload', a === v && (await shown()) === v, `${a} / ${await shown()}`)
  // Escape on a property editor cancels.
  await clickBtn('.record-page-side button.record-page-value', '^Next step:'); await p.waitForSelector('.record-page-side .crm-field-input', { timeout: 2000 }).catch(() => {})
  await setInput('.record-page-side .crm-field-input', 'nope'); await p.keyboard.press('Escape'); await wt(200)
  ok('record page: Escape cancels a property edit', (await shown()) === v && !(await p.$('.record-page-side .crm-field-input')))
  ok('record page edits: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.3 New record modal: validation, Escape closes, focus returns; the created record and reload. */
{
  const e0 = errs.length
  await fresh(p, '/crm/people')
  const n0 = (await rowNames()).length
  await p.evaluate(() => [...document.querySelectorAll('.page-hero button')].find(x => /New person/.test(x.textContent))?.focus())
  await p.keyboard.press('Enter'); await p.waitForSelector('.modal', { timeout: 2000 }).catch(() => {})
  const create = () => p.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(x => x.textContent.trim() === 'Create')?.disabled)
  const dis0 = await create()
  await p.type('.modal input[aria-label="Name"]', '   '); await wt(100)
  const dis1 = await create()
  ok('new: Create is disabled with an empty or blank Name', dis0 === true && dis1 === true, `${dis0} ${dis1}`)
  await p.keyboard.press('Escape'); await wt(300)
  const foc = await p.evaluate(() => document.activeElement?.textContent.trim())
  ok('new: Escape closes the modal and focus returns to New person', !(await p.$('.modal')) && /New person/.test(foc || ''), `focus=${foc}`)
  await clickBtn('.page-hero button', 'New person'); await p.waitForSelector('.modal', { timeout: 2000 })
  await p.type('.modal input[aria-label="Name"]', 'Zed Quarry'); await p.type('.modal input[aria-label="Email"]', 'zed@quarry.io')
  await clickBtn('.modal .btn', '^\\|?Create$'); await wt(400)
  const names = await rowNames()
  ok('new: the person appears in the table, toast offers Open', names.includes('Zed Quarry') && names.length === n0 + 1 && /Zed Quarry created/.test(await toast()), `${names.length} toast=${await toast()}`)
  await go(p, '/crm/people', 700)
  const kept = (await rowNames()).includes('Zed Quarry')
  ok('new: a created person survives a reload (crmViews.js keeps new records for the session only)', kept, `rows after reload ${(await rowNames()).length}`)
  ok('new: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.4 Bulk select, Move to trash, Undo; trash after reload. */
{
  const e0 = errs.length
  await fresh(p, '/crm/people')
  const names = await rowNames(), two = names.slice(0, 2)
  for (const nm of two) await clickBtn('table.record-table tbody input[type="checkbox"]', '^Select ' + nm + '\\|'); await wt(200)
  const cnt = await p.evaluate(() => document.querySelector('.record-view-count')?.textContent)
  await clickBtn('.record-view-bulk button', 'Move to trash'); await wt(400)
  const after = await rowNames()
  ok('bulk: 2 selected, Move to trash removes both', cnt === '2 selected' && after.length === names.length - 2 && two.every(n => !after.includes(n)), `${cnt} ${names.length}->${after.length}`)
  await clickBtn('.toast button', '^\\|?Undo$'); await wt(400)
  ok('bulk: Undo brings both back', (await rowNames()).length === names.length)
  await clickBtn('table.record-table tbody input[type="checkbox"]', '^Select ' + two[0] + '\\|'); await wt(150)
  await clickBtn('.record-view-bulk button', 'Move to trash'); await wt(300)
  await go(p, '/crm/people', 700)
  ok('bulk: a trashed person stays in trash after a reload (crmViews.js keeps trash for the session only)', !(await rowNames()).includes(two[0]), (await rowNames()).join('|'))
  // Select all shown, then Clear.
  await p.click('table.record-table thead input[aria-label="Select all shown"]'); await wt(200)
  const all = await p.evaluate(() => document.querySelector('.record-view-count')?.textContent)
  await clickBtn('.record-view-bulk button', '^\\|?Clear$'); await wt(200)
  ok('bulk: Select all shown counts every row, Clear empties it', all === `${(await rowNames()).length} selected` && !(await p.$('.record-view-bulk')), all)
  ok('bulk: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.5 Sort, search with no results, clear restores; on the 3 objects and the Accounts hub. */
for (const [route, label, noun] of [['/crm/deals', 'Amount', 'deals'], ['/crm/companies', 'Employees', 'companies'], ['/crm/people', 'Name', 'people'], ['/accounts', 'Name', 'companies'], ['/accounts?tab=people', 'Name', 'people']]) {
  const e0 = errs.length
  await fresh(p, route)
  const n0 = (await rowNames()).length
  const colNums = () => p.evaluate(l => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim().replace(/[↑↓]/g, '') === l); return [...document.querySelectorAll('table.record-table tbody tr')].map(tr => tr.children[i]?.innerText.trim()) }, label)
  const isNum = label !== 'Name', key = t => isNum ? Number(String(t).replace(/[^0-9.-]/g, '')) || 0 : t.toLowerCase()
  const sortedBy = (a, dir) => a.every((x, i) => !i || (dir > 0 ? key(a[i - 1]) <= key(x) : key(a[i - 1]) >= key(x)))
  await clickBtn('table.record-table thead button.record-table-sort', '^\\|?' + label + '$'); await wt(250)
  const asc = await colNums(), ariaA = await p.evaluate(l => [...document.querySelectorAll('table.record-table thead th')].find(h => h.textContent.trim().replace(/[↑↓]/g, '') === l)?.getAttribute('aria-sort'), label)
  await clickBtn('table.record-table thead button.record-table-sort', '^\\|?' + label + '$'); await wt(250)
  const desc = await colNums()
  ok(`${route}: ${label} sorts up then down`, ariaA === 'ascending' && sortedBy(asc, 1) && sortedBy(desc, -1), `${ariaA} ${asc.join(',')} / ${desc.join(',')}`)
  const sel = `input[aria-label="Search ${noun}"]`
  await p.type(sel, 'zzqxnomatch'); await wt(250)
  // The empty state is the table's own body (TableEmpty, 8 Nov 2026): header stays, 1 line says why.
  const empty = await p.evaluate(() => (document.querySelector('main .table-empty-title') || document.querySelector('main .empty h3'))?.textContent)
  await p.click(sel, { clickCount: 3 }); await p.keyboard.press('Backspace'); await wt(250)
  ok(`${route}: search with no match shows the empty state, clearing restores ${n0} rows`, /match/.test(empty || '') && (await rowNames()).length === n0, `${empty} ${(await rowNames()).length}`)
  ok(`${route}: 0 console errors`, errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.6 Pager: RecordTable has none. With 40 deals the table must still show them all (or page them). */
{
  await fresh(p, '/home')
  await put(p, "const base = s.opps[0]; for (let i = 0; i < 40; i++) s.opps.push({ ...base, Id: '006PAGE' + String(i).padStart(11, '0'), Name: 'Pager deal ' + i, activity: [] })")
  await go(p, '/crm/deals', 700)
  const r = await p.evaluate(() => ({ rows: document.querySelectorAll('table.record-table tbody tr').length, pager: !!document.querySelector('.dpager'), docX: document.documentElement.scrollWidth - innerWidth }))
  const n = (await st(p)).opps.length
  ok('pager: 47 deals all reachable (shown, or paged with Items per page)', r.pager || r.rows === n, JSON.stringify({ ...r, n }))
}

/* 2.7 Board on Pipeline: Move to menu, then a drag; stage stays after reload. */
{
  const e0 = errs.length
  await fresh(p, '/pipeline')
  const cards = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.record-board-col')].map(c => [c.getAttribute('aria-label').split(',')[0], [...c.querySelectorAll('.record-board-title')].map(t => t.textContent.trim())])))
  const c0 = await cards(), from = Object.keys(c0).find(k => c0[k].length), nm = c0[from][0]
  await clickBtn('.record-board-card button', '^Move ' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\|'); await wt(300)
  const targets = await p.evaluate(() => [...document.querySelectorAll('.menu [role="menuitem"]')].map(x => x.textContent.trim()))
  const to = targets.find(x => x !== 'Empty' && !/Closed/.test(x) && x !== from) || targets[0]
  await clickBtn('.menu [role="menuitem"]', '^\\|?' + to + '$'); await wt(400)
  if (await p.$('.modal')) { await p.type('.modal input', 'Book discovery call with ops lead'); await clickBtn('.modal .btn', '^\\|?Move$'); await wt(400) }
  await go(p, '/pipeline', 700)
  const c1 = await cards()
  ok(`board: Move to ${to} keeps the stage after reload`, c1[to]?.includes(nm) && !c1[from]?.includes(nm) && (await oppBy(nm))?.StageName === to, `${nm}: ${from} -> ${to}; ${JSON.stringify(c1).slice(0, 200)}`)
  // Drag: dispatch the HTML5 drag events with 1 DataTransfer (puppeteer's mouse drag does not fire them reliably).
  const nm2 = c1[to].find(x => x !== nm) || nm, to2 = Object.keys(c1).find(k => k !== to && !/Closed/.test(k) && k !== 'Empty')
  await p.evaluate((nm, to) => {
    const card = [...document.querySelectorAll('.record-board-card')].find(c => c.querySelector('.record-board-title')?.textContent.trim() === nm)
    const col = [...document.querySelectorAll('.record-board-col')].find(c => c.getAttribute('aria-label').split(',')[0] === to)
    const dt = new DataTransfer(), ev = (t, el) => el.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt }))
    ev('dragstart', card); ev('dragover', col); ev('drop', col); ev('dragend', card)
  }, nm2, to2); await wt(400)
  if (await p.$('.modal')) { await p.type('.modal input', 'Book discovery call with ops lead'); await clickBtn('.modal .btn', '^\\|?Move$'); await wt(400) }
  await go(p, '/pipeline', 700)
  const c2 = await cards()
  ok(`board: drag to ${to2} keeps the stage after reload`, c2[to2]?.includes(nm2) && (await oppBy(nm2))?.StageName === to2, `${nm2} -> ${to2}; ${(await oppBy(nm2))?.StageName}`)
  // Pipeline Table view.
  await clickBtn('[role="group"][aria-label="Layout"] button', 'Table'); await wt(400)
  ok('pipeline: Table view shows the deals table', (await rowNames()).length === (await st(p)).opps.length, `${(await rowNames()).length}`)
  ok('board: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.8 Record arrows, tabs, back and forward, bad ids. */
{
  const e0 = errs.length
  await fresh(p, '/crm/deals')
  const first = (await rowNames())[0]
  await clickBtn('table.record-table td.record-table-primary a', '^\\|?' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'); await wt(500)
  const h0 = await hash(), count0 = await p.evaluate(() => document.querySelector('.crm-count')?.textContent)
  await clickBtn('.page-hero button', '^Next deal'); await wt(400)
  const h1 = await hash(), t1 = await p.evaluate(() => document.querySelector('h1')?.textContent)
  await clickBtn('[aria-label="Record sections"] [role="tab"]', '^\\|?Emails'); await wt(400)
  const h2 = await hash()
  await clickBtn('.page-hero button', '^Previous deal'); await wt(400)
  const h3 = await hash()
  ok('record: Next and Previous arrows move between deals, count shows', /^#\/crm\/deals\//.test(h0) && h1 !== h0 && /\?tab=emails$/.test(h2) && h3.split('?')[0] === h0 && /^\d+ \/ \d+$/.test(count0 || ''), [h0, h1, h2, h3, count0].join(' '))
  const prevDis = await p.evaluate(() => [...document.querySelectorAll('.page-hero button')].find(x => /^Previous deal/.test(x.getAttribute('aria-label') || ''))?.disabled)
  ok('record: Previous is disabled on the first deal', prevDis === true || count0?.split(' / ')[0] !== '1', `${prevDis} ${count0}`)
  const back = async () => { await p.evaluate(() => history.back()); await wt(450); return hash() }
  const fwd = async () => { await p.evaluate(() => history.forward()); await wt(450); return hash() }
  const b1 = await back(), b2 = await back(), b3 = await back(), title3 = await p.evaluate(() => document.querySelector('h1')?.textContent)
  const f1 = await fwd(), f2 = await fwd()
  ok('record: back and forward walk the same records and tabs', b1 === h2 && b2 === h1 && b3 === h0 && f1 === h1 && f2 === h2 && title3 === first, [b1, b2, b3, f1, f2, title3].join(' '))
  for (let i = 0; i < 3; i++) await back()
  ok('record: back to the Deals table renders it', (await hash()) === '#/pipeline?layout=table' && (await rowNames()).length > 0, await hash())
  for (const [r, h] of [['/crm/deals/nope', 'Deal not found'], ['/crm/companies/nope', 'Company not found'], ['/crm/people/nope', 'Person not found'], ['/accounts/nope', 'Company not found']]) {
    await go(p, r, 600)
    const x = await p.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, back: [...document.querySelectorAll('main button')].find(b => /^Back to/.test(b.textContent))?.textContent }))
    ok(`bad id ${r}: shows "${h}" with a way back`, x.h1 === h && !!x.back, JSON.stringify(x))
  }
  await clickBtn('main button', '^\\|?Back to Companies'); await wt(400)
  ok('bad id: Back to Companies opens the table', (await hash()) === '#/accounts' && (await rowNames()).length > 0, await hash())
  // Accounts hub tabs and back.
  await go(p, '/accounts', 600)
  await clickBtn('main [role="tab"]', '^\\|?People'); await wt(400)
  await clickBtn('main [role="tab"]', '^\\|?Meetings'); await wt(400)
  const hm = await hash(), bp = await back(), bc = await back()
  ok('accounts: tabs change the URL, back walks Meetings, People, Companies', hm === '#/accounts?tab=meetings' && bp === '#/accounts?tab=people' && bc === '#/accounts', [hm, bp, bc].join(' '))
  ok('navigation: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.9 With Ask Raya open at 1280: edit a cell, open New, the record page. The chat must not steal keys or cover the editor. */
{
  const e0 = errs.length
  const q = await page(b, 1280, 900)
  await fresh(q, '/crm/deals')
  await q.click('form.ask-pill button[aria-label="Open Ask Raya"]'); await wt(400)
  const open = await q.evaluate(() => !!document.querySelector('aside.side-chat') && document.querySelector('.shell').classList.contains('shell-chat-open'))
  ok('chat: the Ask pill opens Ask Raya beside the page', open)
  const nm = await q.evaluate(() => document.querySelector('table.record-table tbody td.record-table-primary a')?.textContent.trim())
  const td = await q.evaluate(nm => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim() === 'Next step'); const tr = [...document.querySelectorAll('table.record-table tbody tr')].find(t => t.querySelector('td.record-table-primary a')?.textContent.trim() === nm); const c = tr.children[i]; c.scrollIntoView({ block: 'center', inline: 'end' }); return c.dataset.cell }, nm)
  const bx = await (await q.$(`td[data-cell="${td}"]`)).boundingBox()
  await q.mouse.click(await clickX(q, `td[data-cell="${td}"]`), bx.y + bx.height / 2, { count: 2 }); await q.waitForSelector(editor, { timeout: 2000 }).catch(() => {})
  const geo = await q.evaluate(s => { const i = document.querySelector(s)?.getBoundingClientRect(), a = document.querySelector('aside.side-chat').getBoundingClientRect(); return i && { r: Math.round(i.right), chat: Math.round(a.left), focus: document.activeElement === document.querySelector(s) } }, editor)
  await q.keyboard.type('Chat open edit'); await q.keyboard.press('Enter'); await wt(300)
  const saved = (await q.evaluate(k => JSON.parse(localStorage.getItem(k)), 'raya_state_v1')).opps.find(o => o.Name === nm)?.NextStep
  ok('chat: a cell edit works with the chat open, editor stays left of the chat', geo && geo.focus && geo.r <= geo.chat + 1 && saved === 'Chat open edit', JSON.stringify({ geo, saved }))
  await q.evaluate(() => [...document.querySelectorAll('.page-hero button')].find(x => /New deal/.test(x.textContent))?.click()); await q.waitForSelector('.modal', { timeout: 2000 }).catch(() => {})
  await q.keyboard.press('Escape'); await wt(300)
  ok('chat: Escape closes the New deal modal first, the chat stays open', !(await q.$('.modal')) && !!(await q.$('aside.side-chat')))
  await go(q, `/crm/companies/${ACME_CO}`, 600)
  await q.screenshot({ path: DIR + 'chat-company-1280.png' })
  await go(q, `/crm/deals/${ACME_DEAL}`, 600)
  await q.screenshot({ path: DIR + 'chat-deal-1280.png' })
  await q.close()
  ok('chat flows: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

/* 2.10 Phone, 390: an inline edit and the New modal fit the screen. */
{
  const e0 = errs.length
  const m = await page(b, 390, 844)
  await fresh(m, '/crm/deals')
  await m.evaluate(() => [...document.querySelectorAll('.page-hero button')].find(x => /New deal/.test(x.textContent))?.click()); await m.waitForSelector('.modal', { timeout: 2000 }).catch(() => {})
  const md = await m.evaluate(() => { const r = document.querySelector('.modal')?.getBoundingClientRect(); return r && { l: Math.round(r.left), r: Math.round(r.right), docX: document.documentElement.scrollWidth - innerWidth } })
  ok('390: the New deal modal fits the screen', md && md.l >= 0 && md.r <= 390 && md.docX <= 0, JSON.stringify(md))
  await m.screenshot({ path: DIR + 'phone-new-deal.png' })
  await m.keyboard.press('Escape'); await wt(300)
  const nm = await m.evaluate(() => document.querySelector('table.record-table tbody td.record-table-primary a')?.textContent.trim())
  const cell = await m.evaluate(nm => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim() === 'Amount'); const tr = [...document.querySelectorAll('table.record-table tbody tr')].find(t => t.querySelector('td.record-table-primary a')?.textContent.trim() === nm); tr.children[i].scrollIntoView({ block: 'center', inline: 'end' }); return tr.children[i].dataset.cell }, nm)
  const bx = await (await m.$(`td[data-cell="${cell}"]`)).boundingBox()
  await m.mouse.click(await clickX(m, `td[data-cell="${cell}"]`), bx.y + bx.height / 2, { count: 2 }); await m.waitForSelector(editor, { timeout: 2000 }).catch(() => {})
  await m.evaluate(s => { const el = document.querySelector(s); if (!el) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '77000'); el.dispatchEvent(new Event('input', { bubbles: true })) }, editor)
  await m.keyboard.press('Enter'); await wt(300)
  const amt = (await m.evaluate(k => JSON.parse(localStorage.getItem(k)), 'raya_state_v1')).opps.find(o => o.Name === nm)?.Amount
  ok('390: an Amount cell edit saves', amt === 77000, String(amt))
  await m.close()
  ok('390 flows: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
}

await done(b)
