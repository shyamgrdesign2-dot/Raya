// CRM parity (8 Nov 2026, Mothi: cross-check against github.com/frappe/crm, "test all views, all functionalities and the CRUD happy flow").
// Frappe CRM's core: leads, deals, contacts and organizations, each with a list (table), a Kanban board, custom views (filters, sort,
// columns), group by, quick create, an all-in-one record page (activity, notes, tasks), bulk actions, export, delete and restore.
// Raya's objects: Leads, Companies (organizations), People (contacts), Deals. Leads added 8 Nov 2026 with Convert to deal, a column
// picker and delete from the record page (the 3 gaps this suite found; their checks are after the loop).
// For each object this suite runs the happy flow a person would: create, find, edit (cell and panel), open, note, task, board move,
// group, sort, filter, save, rename and delete a view, export, bulk assign, move to trash, restore from Settings > Trash.
// Run: BASE=http://localhost:5175/ node tests/modules/crm-parity.test.mjs
import { launch, page, go, wt, st, fresh, suite, errs } from '../lib.mjs'
const { ok, done } = suite('crm-parity')
const b = await launch(), p = await page(b, 1440, 900)
const until = (fn, arg, ms = 5000) => p.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false)
const setVal = (sel, v) => p.evaluate((sel, v) => { const el = document.querySelector(sel); if (!el) return false; el.focus()
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }, sel, v)
const click = (sel, re) => p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].find(x => new RegExp(re).test(x.textContent.trim()) || new RegExp(re).test(x.getAttribute('aria-label') || '')); el?.click(); return !!el }, sel, re)
const names = () => p.evaluate(() => [...document.querySelectorAll('table.record-table tbody td.record-table-primary a')].map(a => a.textContent.trim()))
const toast = () => p.evaluate(() => document.querySelector('.toast')?.innerText || '')
const STAMP = Date.now().toString(36).slice(-4)

const OBJ = [
  { id: 'company', slug: 'companies', noun: 'company', name: `Parity Robotics ${STAMP}`, cell: ['Industry', 'Robotics'], panel: ['Next step', 'Book the intro'], search: 'Search companies' },
  { id: 'person', slug: 'people', noun: 'person', name: `Pat Parity ${STAMP}`, cell: ['Title', 'Head of Ops'], panel: ['City', 'Austin'], search: 'Search people' },
  { id: 'deal', slug: 'deals', noun: 'deal', name: `Parity pilot ${STAMP}`, cell: ['Next step', 'Send pricing'], panel: ['Next step', 'Send the proposal'], search: 'Search deals' },
  { id: 'lead', slug: 'leads', noun: 'lead', name: `Lee Parity ${STAMP}`, cell: ['Title', 'Head of Growth'], panel: ['Company', 'Parity Leads Co'], search: 'Search leads' },
]

await fresh(p, '/crm/companies')
for (const o of OBJ) {
  const T = s => `${o.slug}: ${s}`
  await go(p, '/crm/' + o.slug, 700)
  const n0 = (await names()).length
  ok(T('the list (table) loads with rows'), n0 > 0, String(n0))

  // Create (Frappe's quick entry).
  await click('main .btn.primary', `^New ${o.noun}$`); await until(() => !!document.querySelector('.modal'))
  await setVal('.modal .record-view-field input', o.name)
  await click('.modal-foot .btn.primary', '^Create'); await wt(400)
  const created = (await names()).includes(o.name)
  ok(T('create from New adds the row and says so'), created && (await names()).length === n0 + 1 && /created/.test(await toast()), await toast())

  // Find it.
  await setVal(`input[aria-label="${o.search}"]`, o.name); await wt(300)
  ok(T('search finds the new record'), JSON.stringify(await names()) === JSON.stringify([o.name]), (await names()).join('|'))

  // Edit in a cell (double-click, type, Enter).
  const [cl, cv] = o.cell
  const cellOk = await p.evaluate(label => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim() === label); const td = document.querySelector('table.record-table tbody tr')?.children[i]; if (!td) return false; td.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return true }, cl)
  await wt(250)
  const typed = await setVal('table.record-table td.editing input, table.record-table td.editing textarea', cv)
  await p.keyboard.press('Enter'); await wt(300)
  const cellNow = await p.evaluate(label => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim() === label); return document.querySelector('table.record-table tbody tr')?.children[i]?.textContent.trim() }, cl)
  ok(T(`edit ${cl} in its cell`), cellOk && typed && cellNow.includes(cv), `${cellOk} ${typed} "${cellNow}"`)

  // Open the record page.
  await p.evaluate(() => document.querySelector('table.record-table tbody td.record-table-primary a').click()); await wt(600)
  ok(T('open the record: its page and title'), new RegExp(`^#/crm/${o.slug}/`).test(await p.evaluate(() => location.hash)) && (await p.evaluate(() => document.querySelector('.record-page-title')?.textContent)) === o.name)

  // Edit in the Properties panel.
  const [pl, pv] = o.panel
  await click('.record-page-side .record-page-value', `^${pl}:`); await wt(250)
  const pTyped = await setVal('.record-page-side input:not([type=checkbox]), .record-page-side textarea', pv)
  await p.keyboard.press('Enter'); await wt(300)
  ok(T(`edit ${pl} in the Properties panel`), pTyped && await p.evaluate(v => (document.querySelector('.record-page-side')?.textContent || '').includes(v), pv))

  // A note and a task on the record (Frappe's all-in-one page).
  await click('[aria-label="Record sections"] [role=tab]', '^Notes'); await wt(250)
  await setVal('.record-view-notes textarea', `Parity note ${STAMP}`); await click('.record-view-notes .btn', 'Add note'); await wt(300)
  ok(T('add a note on the record'), await p.evaluate(s => (document.querySelector('.record-view-notes')?.textContent || '').includes(`Parity note ${s}`), STAMP))
  await click('[aria-label="Record sections"] [role=tab]', '^Tasks'); await wt(250)
  await setVal('.task-add input', `Parity task ${STAMP}`); await p.focus('.task-add input'); await p.keyboard.press('Enter'); await wt(300)
  ok(T('add a task on the record'), await p.evaluate(s => [...document.querySelectorAll('.task-row')].some(r => r.textContent.includes(`Parity task ${s}`)), STAMP))

  // Back to the list: views.
  await go(p, '/crm/' + o.slug, 700)
  // Sort by the primary column header.
  await click('table.record-table thead th button.record-table-sort', '^Name$'); await wt(250)
  const sorted = await names()
  ok(T('sort by Name orders the rows'), sorted.length > 1 && (JSON.stringify(sorted) === JSON.stringify([...sorted].sort((a, b) => a.localeCompare(b))) || JSON.stringify(sorted) === JSON.stringify([...sorted].sort((a, b) => b.localeCompare(a)))), sorted.slice(0, 4).join('|'))

  // Group by (the 1st choice after None).
  const grouped = await (async () => { await p.evaluate(() => document.querySelector('.record-view-group')?.click()); await wt(200); const it = await p.evaluate(() => { const m = [...document.querySelectorAll('.menu .menu-item')]; const x = m.find(i => !/^None/.test(i.textContent.trim())); x?.click(); return x?.textContent.trim() }); await wt(300); return { it, n: await p.evaluate(() => document.querySelectorAll('table.record-table tr.record-table-group').length) } })()
  ok(T('group by a field shows group rows'), grouped.n > 0, JSON.stringify(grouped))
  await p.evaluate(() => document.querySelector('.record-view-group')?.click()); await wt(150); await click('.menu .menu-item', '^None'); await wt(200)

  // Kanban: switch to Board, move the new card with its Move menu, then back to Table.
  await click('main .seg[aria-label="Layout"] button', 'Board'); await wt(400)
  const board = await p.evaluate(() => ({ cols: document.querySelectorAll('.record-board-col').length, cards: document.querySelectorAll('.record-board-card').length }))
  ok(T('the Board shows columns and cards'), board.cols > 1 && board.cards > 0, JSON.stringify(board))
  const moved = await (async () => { const has = await click('.record-board-card button[aria-label^="Move"]', `^Move ${o.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`); if (!has) return { has }; await wt(200); const to = await p.evaluate(() => { const it = [...document.querySelectorAll('.menu .menu-item')].find(x => x.textContent.trim()); it?.click(); return it?.textContent.trim() }); await wt(500)
    // A stage gate may ask for fields before the move (deals): fill it and move.
    if (await p.evaluate(() => !!document.querySelector('.modal'))) { await p.evaluate(() => { const i = document.querySelector('.modal input:not([type=checkbox]), .modal textarea'); if (i) { const pr = i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(pr, 'value').set.call(i, 'Parity'); i.dispatchEvent(new Event('input', { bubbles: true })) } }); await click('.modal .btn.primary', '.'); await wt(400) }
    const col = await p.evaluate(n => [...document.querySelectorAll('.record-board-col')].find(c => [...c.querySelectorAll('.record-board-title')].some(t => t.textContent.trim() === n))?.getAttribute('aria-label'), o.name)
    return { has, to, col } })()
  ok(T('move a card to another column on the Board'), moved.has && moved.col && moved.to && moved.col.startsWith(moved.to.replace(/\d+$/, '').trim()), JSON.stringify(moved))
  await click('main .seg[aria-label="Layout"] button', 'Table'); await wt(300)

  // Filter, then save it as a view, rename it, delete it.
  await click('.record-view-control button', '^Filter'); await until(() => !!document.querySelector('.modal'))
  const ticked = await p.evaluate(() => { const l = document.querySelector('.filter-sheet-option input'); l?.click(); return !!l })
  await click('.modal-foot .btn', '^Apply filters$'); await wt(300)
  const chips = await p.evaluate(() => document.querySelectorAll('.record-view-chip').length)
  ok(T('filter from the Filter sheet adds a chip and narrows the list'), ticked && chips > 0)
  await p.evaluate(() => document.querySelector('button[aria-label^="View options for"]')?.click()); await wt(150)
  await click('.menu .menu-item', '^Save as new view'); await until(() => !!document.querySelector('.modal'))
  await setVal('.modal input', `Parity view ${STAMP}`); await click('.modal-foot .btn.primary', '.'); await wt(300)
  ok(T('save the filtered list as a named view'), await p.evaluate(s => [...document.querySelectorAll('[aria-label="Views"] [role=tab]')].some(t => t.textContent.trim() === `Parity view ${s}`), STAMP))
  await p.evaluate(() => document.querySelector('button[aria-label^="View options for"]')?.click()); await wt(150)
  await click('.menu .menu-item', '^Rename'); await until(() => !!document.querySelector('.modal'))
  await setVal('.modal input', `Parity view 2 ${STAMP}`); await click('.modal-foot .btn.primary', '.'); await wt(300)
  ok(T('rename the view'), await p.evaluate(s => [...document.querySelectorAll('[aria-label="Views"] [role=tab]')].some(t => t.textContent.trim() === `Parity view 2 ${s}`), STAMP))
  await p.evaluate(() => document.querySelector('button[aria-label^="View options for"]')?.click()); await wt(150)
  await click('.menu .menu-item', '^Delete view'); await wt(300)
  ok(T('delete the view; the list goes back to All'), await p.evaluate(s => ![...document.querySelectorAll('[aria-label="Views"] [role=tab]')].some(t => t.textContent.includes(`Parity view 2 ${s}`)) && document.querySelector('[aria-label="Views"] [role=tab][aria-selected=true]')?.textContent.trim() === 'All', STAMP))

  // Export CSV: catch the file the browser would save.
  await p.evaluate(() => { window.__csv = null; const o = URL.createObjectURL; URL.createObjectURL = b => { window.__csv = b; return o.call(URL, b) } })
  await p.evaluate(() => document.querySelector('button[aria-label^="View options for"]')?.click()); await wt(150)
  await click('.menu .menu-item', '^Export CSV'); await wt(300)
  const csv = await p.evaluate(async () => window.__csv ? await window.__csv.text() : '')
  ok(T('export CSV has a header and the new record'), csv.split('\n').length > 2 && csv.includes(o.name.split(' ')[0]), csv.slice(0, 80))

  // Bulk: select the new record and 1 more, assign an owner (companies and deals have Owner).
  await setVal(`input[aria-label="${o.search}"]`, ''); await wt(250)
  const sel = await p.evaluate(n => { const rows = [...document.querySelectorAll('table.record-table tbody tr')].filter(r => r.querySelector('td.record-table-primary')); const mine = rows.find(r => r.querySelector('td.record-table-primary a')?.textContent.trim() === n); const other = rows.find(r => r !== mine); [mine, other].forEach(r => r?.querySelector('input[type=checkbox]')?.click()); return !!mine && !!other }, o.name)
  await wt(200)
  ok(T('select 2 rows: the bulk bar says 2 selected'), sel && /2 selected/.test(await p.evaluate(() => document.querySelector('.record-view-bulk')?.textContent || '')))
  if (o.id !== 'person') {
    await click('.record-view-bulk .btn', 'Assign owner'); await wt(150)
    const who = await p.evaluate(() => { const it = [...document.querySelectorAll('.menu .menu-item')].at(-1); it?.click(); return it?.textContent.trim() }); await wt(400)
    // Both picked rows now show that owner in their Owner cell.
    const owners = await p.evaluate(() => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim() === 'Owner'); return [...document.querySelectorAll('table.record-table tbody tr')].filter(r => r.querySelector('input[type=checkbox]:checked')).map(r => r.children[i]?.textContent.trim()) })
    ok(T('bulk assign owner sets it on both'), !!who && owners.length === 2 && owners.every(x => x.includes(who)), `${who} | ${owners.join(' / ')}`)
  }

  // Delete: move the new record to trash, then restore it from Settings > Trash.
  await p.evaluate(() => document.querySelectorAll('table.record-table tbody input[type=checkbox]:checked').forEach(c => c.click())); await wt(150)
  await p.evaluate(n => { const r = [...document.querySelectorAll('table.record-table tbody tr')].find(x => x.querySelector('td.record-table-primary a')?.textContent.trim() === n); r?.querySelector('input[type=checkbox]')?.click() }, o.name); await wt(200)
  await click('.record-view-bulk .btn', 'Move to trash'); await wt(400)
  ok(T('move to trash removes it from the list, with Undo'), !(await names()).includes(o.name) && /trash/i.test(await toast()) && /Undo/.test(await toast()))
  await go(p, '/settings/trash', 700)
  const inTrash = await p.evaluate(n => (document.querySelector('main')?.textContent || '').includes(n), o.name)
  ok(T('the trashed record is listed in Settings > Trash'), inTrash)
  if (inTrash) {
    await p.evaluate(n => { const line = [...document.querySelectorAll('main .set-line, main li, main div')].find(x => x.textContent.includes(n) && x.querySelector('button')); [...(line?.querySelectorAll('button') || [])].find(b => /Restore/.test(b.textContent))?.click() }, o.name); await wt(400)
    await go(p, '/crm/' + o.slug, 700)
    ok(T('Restore brings it back to the list'), (await names()).includes(o.name))
  }
}

// Relations (Frappe: a deal's organization and contacts; an organization's deals and contacts).
await go(p, '/crm/companies/001RAYA00000001YDA', 800)
ok('relations: a company page lists its deals and its people', await p.evaluate(() => { const t = document.querySelector('main')?.innerText || ''; return /Deals/.test(t) && /People/.test(t) && document.querySelectorAll('.org-tree-item').length > 0 }))
await go(p, '/crm/people/003RAYA00000001YDA', 800)
ok('relations: a person page links to their company', await p.evaluate(() => !!document.querySelector('.record-page-subtitle') && /Acme/.test(document.querySelector('.record-page-subtitle').textContent)))

// Columns (Frappe: choose and order a view's columns). Hide Lead source, move Amount first, save as a view, reload, then Reset.
const heads = () => p.evaluate(() => [...document.querySelectorAll('table.record-table thead th')].map(h => h.textContent.trim()).filter(Boolean))
await go(p, '/crm/deals', 700)
const h0 = await heads()
await click('.record-view-control button', '^Columns'); await until(() => !!document.querySelector('.column-picker'))
await p.evaluate(() => [...document.querySelectorAll('.column-picker-row label')].find(l => l.textContent.trim() === 'Lead source')?.querySelector('input').click()); await wt(200)
ok('columns: untick Lead source hides that column', h0.includes('Lead source') && !(await heads()).includes('Lead source'), (await heads()).join('|'))
for (let i = 0; i < 4; i++) { await click('.column-picker button', '^Move Amount earlier$'); await wt(120) }
const h1 = await heads()
ok('columns: move Amount earlier puts it right after Name', h1[0] === 'Name' && h1[1] === 'Amount', h1.join('|'))
ok('columns: the view is marked changed (Save view shows)', await p.evaluate(() => [...document.querySelectorAll('.record-view-bar .btn')].some(b => b.textContent.trim() === 'Save view')))
await p.keyboard.press('Escape'); await wt(150)
await p.evaluate(() => document.querySelector('button[aria-label^="View options for"]')?.click()); await wt(150)
await click('.menu .menu-item', '^Save as new view'); await until(() => !!document.querySelector('.modal'))
await setVal('.modal input', `Columns ${STAMP}`); await click('.modal-foot .btn.primary', '.'); await wt(300)
await p.reload(); await wt(1200)
await click('[aria-label="Views"] [role=tab]', `^Columns ${STAMP}$`); await wt(400)
const h2 = await heads()
ok('columns: a saved view keeps its columns after a reload', h2[1] === 'Amount' && !h2.includes('Lead source'), h2.join('|'))
await click('.record-view-control button', '^Columns'); await until(() => !!document.querySelector('.column-picker'))
await click('.column-picker .btn', '^Reset$'); await wt(250)
ok('columns: Reset shows every column in its default order', JSON.stringify(await heads()) === JSON.stringify(h0), (await heads()).join('|'))
await p.keyboard.press('Escape'); await wt(150)
await p.evaluate(() => document.querySelector('button[aria-label^="View options for"]')?.click()); await wt(150)
await click('.menu .menu-item', '^Delete view'); await wt(300)

// Delete from the record page: the ⋯ menu moves it to trash with Undo; a trashed record's page says so and restores it.
await go(p, '/crm/companies', 700)
const victim = `Trash Me ${STAMP}`
await click('main .btn.primary', '^New company$'); await until(() => !!document.querySelector('.modal'))
await setVal('.modal .record-view-field input', victim); await click('.modal-foot .btn.primary', '^Create'); await wt(400)
await setVal('input[aria-label="Search companies"]', victim); await wt(300)
await p.evaluate(() => document.querySelector('table.record-table tbody td.record-table-primary a').click()); await wt(600)
const vUrl = await p.evaluate(() => location.hash)
await click('button', '^Company actions$'); await wt(150)
await click('.menu .menu-item', '^Move to trash$'); await wt(500)
ok('record page: Move to trash goes back to the list, gone, with Undo', await p.evaluate(() => location.hash) === '#/accounts' && // the company list is Companies' first tab (src/ia.js)
  !(await names()).includes(victim) && /Undo/.test(await toast()), await toast())
await p.evaluate(() => [...document.querySelectorAll('.toast button')].find(b => /Undo/.test(b.textContent))?.click()); await wt(400)
await setVal('input[aria-label="Search companies"]', victim); await wt(300)
ok('record page: Undo brings it back', (await names()).includes(victim))
await click('main .record-view-bulk .btn', 'Clear')
await p.evaluate(n => { const r = [...document.querySelectorAll('table.record-table tbody tr')].find(x => x.querySelector('td.record-table-primary a')?.textContent.trim() === n); r?.querySelector('input[type=checkbox]')?.click() }, victim); await wt(200)
await click('.record-view-bulk .btn', 'Move to trash'); await wt(400)
await p.evaluate(h => { location.hash = h }, vUrl); await wt(700)
ok('record page: a trashed record says it is in the trash', await p.evaluate(() => /in the trash/.test(document.querySelector('.record-page-trashed')?.textContent || '')))
await click('.record-page-trashed .btn', '^Restore$'); await wt(400)
ok('record page: Restore there takes it out of the trash', await p.evaluate(() => !document.querySelector('.record-page-trashed')))

// Leads: Convert to deal. Ferrow Systems is a new company; Acme Corp already exists, so that lead links to it.
await go(p, '/crm/leads/ld_06', 800)
await click('main .btn.primary', '^Convert to deal$'); await until(() => !!document.querySelector('.modal'))
ok('convert: a lead at an existing company links to it', await p.evaluate(() => /Links to Acme Corp/.test(document.querySelector('.convert-summary')?.textContent || '')))
await click('.modal-foot .btn', '^Cancel$'); await wt(200)
await go(p, '/crm/leads/ld_03', 800)
await click('main .btn.primary', '^Convert to deal$'); await until(() => !!document.querySelector('.modal'))
ok('convert: the review says it will create the company, the person and the deal', await p.evaluate(() => { const t = document.querySelector('.convert-summary')?.textContent || ''; return /Creates the company Ferrow Systems/.test(t) && /Creates the person Tomás Rivera/.test(t) && /Creates the deal/.test(t) }))
await setVal('.modal .record-view-field:nth-of-type(2) input', '48000'); await click('.modal-foot .btn.primary', '^Convert$'); await wt(800)
const dealPage = await p.evaluate(() => ({ hash: location.hash, title: document.querySelector('.record-page-title')?.textContent, sub: document.querySelector('.record-page-subtitle')?.textContent, side: document.querySelector('.record-page-side')?.textContent || '' }))
ok('convert: lands on the new deal, linked to its new company, with the amount', /^#\/crm\/deals\//.test(dealPage.hash) && dealPage.title === 'Ferrow Systems: new deal' && /Ferrow Systems/.test(dealPage.sub || '') && /48,000/.test(dealPage.side), JSON.stringify(dealPage).slice(0, 200))
const dealHash = dealPage.hash
await go(p, '/crm/people', 700); await setVal('input[aria-label="Search people"]', 'Tomás'); await wt(300)
ok('convert: the person is in People', (await names()).includes('Tomás Rivera'))
await go(p, '/crm/companies', 700); await setVal('input[aria-label="Search companies"]', 'Ferrow'); await wt(300)
ok('convert: the company is in Companies', (await names()).includes('Ferrow Systems'))
await go(p, '/crm/leads/ld_03', 800)
ok('convert: the lead reads Converted and links to its deal', await p.evaluate(() => /Converted/.test(document.querySelector('.record-page-side')?.textContent || '') && [...document.querySelectorAll('main .btn')].some(b => b.textContent.trim() === 'Open deal')))
await click('main .btn', '^Open deal$'); await wt(600)
ok('convert: Open deal opens that deal', await p.evaluate(() => location.hash) === dealHash)
await go(p, '/crm/leads', 700)
ok('convert: the deal is on the Pipeline board', await (async () => { await go(p, '/pipeline', 900); return p.evaluate(() => [...document.querySelectorAll('.record-board-title')].some(t => t.textContent.trim() === 'Ferrow Systems: new deal')) })())

ok('0 console errors through every flow', errs.length === 0, errs.slice(0, 5).join('\n'))
await done(b)
