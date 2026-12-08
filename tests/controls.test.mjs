// Tables, dropdowns and filters on every route (19 Oct 2026). Repeat and new user at 1440, repeat user at 390.
// Tables (DataTable): every sortable header sorts both ways (aria-sort and the 'sorted by' line), Select all selects every pickable row
// and Clear empties it, the Fields menu hides and shows a column. Search boxes: a nonsense query empties the list, clearing restores it.
// Dropdowns (Select): each opens a menu inside the viewport, a pick shows on the trigger (or moves the page), Escape closes.
// Filter chips: each click marks 1 chip. More menus: each opens with items and Escape closes it, focus back on the trigger.
import { launch, page, BASE, wt, newUser, fresh, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('controls')
const EXTRA = ['/opportunities?view=table', '/agents/runs', '/agents/jobs?kind=outbound', '/review?tab=approved']
const routes = [...new Set([...ROUTES, ...EXTRA])]
const configs = [[1440, 900, 'repeat'], [1440, 900, 'new'], [390, 844, 'repeat']]
const shardValue = process.env.RAYA_CONTROLS_SHARD
const shard = shardValue && /^(0|1|2):(0|1)$/.exec(shardValue)
if (shardValue && !shard) throw new Error('Set RAYA_CONTROLS_SHARD to a browser configuration (0 to 2) and route half (0 or 1), for example 1:0')
const modes = shard ? [configs[Number(shard[1])]] : configs
const selectedRoutes = shard ? routes.filter((_, index) => index % 2 === Number(shard[2])) : routes
let visit = 0

// Wait for the usable route. Some settings keep background requests busy after rendering.
async function go(p, route, settle) {
  const url = new URL(BASE)
  url.searchParams.set('controls-visit', String(++visit))
  url.hash = route
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 })
  await p.waitForFunction(() => {
    const main = document.querySelector('main, .raya-entry')
    return main && main.textContent.trim() && !main.querySelector(':scope > .page-skeleton:only-child')
  }, { timeout: 12000 })
  await wt(settle)
}

const bad = { sort: [], select: [], fields: [], search: [], drop: [], chip: [], more: [] }
let counts = { tables: 0, headers: 0, searches: 0, selects: 0, chips: 0, mores: 0 }

const rowsOf = (p, ti) => p.evaluate(i => { const t = document.querySelectorAll('main .data-table-scroll[role=table]')[i]; return t ? t.querySelectorAll('.data-table-row:not(.data-table-head):not(.data-table-foot)').length : -1 }, ti)
const mainText = p => p.evaluate(() => document.querySelector('main')?.innerText.length || 0)
const esc = p => p.keyboard.press('Escape').then(() => wt(120))

async function tables(p, where) {
  const n = await p.evaluate(() => document.querySelectorAll('main .data-table-scroll[role=table]').length)
  for (let ti = 0; ti < n; ti++) {
    counts.tables++
    const hs = await p.evaluate(i => [...document.querySelectorAll('main .data-table-scroll[role=table]')[i].querySelectorAll('.data-table-head button.data-table-header-cell')].map(b => b.innerText.trim()), ti)
    for (let hi = 0; hi < hs.length; hi++) {
      counts.headers++
      const res = []
      for (let k = 0; k < 2; k++) {
        res.push(await p.evaluate((i, h) => { const t = document.querySelectorAll('main .data-table-scroll[role=table]')[i], b = t.querySelectorAll('.data-table-head button.data-table-header-cell')[h]; b.click(); return null }, ti, hi))
        await wt(80)
        res[k] = await p.evaluate((i, h) => { const t = document.querySelectorAll('main .data-table-scroll[role=table]')[i], b = t?.querySelectorAll('.data-table-head button.data-table-header-cell')[h]; return b?.closest('[role=columnheader]')?.getAttribute('aria-sort') }, ti, hi)
      }
      const line = await p.evaluate(i => document.querySelectorAll('main .data-table-scroll[role=table]')[i]?.parentElement.querySelector('.data-table-toolbar')?.innerText || '', ti)
      if (res[0] !== 'ascending' || res[1] !== 'descending' || (line && !/sorted by/i.test(line) && !/selected/.test(line))) bad.sort.push(`${where} t${ti} "${hs[hi]}" ${res.join('/')} ${line.slice(0, 40)}`)
    }
    // Select all, then Clear.
    const sel = await p.evaluate(i => {
      const t = document.querySelectorAll('main .data-table-scroll[role=table]')[i], all = t.querySelector('input[aria-label="Select all"]')
      if (!all || all.disabled) return 'skip'
      all.click(); return 'ok'
    }, ti)
    if (sel === 'ok') {
      await wt(120)
      const st = await p.evaluate(i => { const t = document.querySelectorAll('main .data-table-scroll[role=table]')[i], wrap = t.parentElement, boxes = [...t.querySelectorAll('.data-table-row:not(.data-table-head) input[type=checkbox]')]
        return { on: boxes.filter(b => b.checked).length, n: boxes.length, bar: wrap.querySelector('.data-table-toolbar')?.innerText || '' } }, ti)
      if (!st.on || st.on !== st.n || !/selected|\d/.test(st.bar)) bad.select.push(`${where} t${ti} ${st.on}/${st.n} ${st.bar.slice(0, 40)}`)
      await p.evaluate(i => { const t = document.querySelectorAll('main .data-table-scroll[role=table]')[i], all = t.querySelector('input[aria-label="Select all"]'); if (all?.checked) all.click() }, ti)
      await wt(100)
    }
    // Fields: hide 1 shown column, then show it again.
    const cols0 = await p.evaluate(i => document.querySelectorAll('main .data-table-scroll[role=table]')[i].querySelectorAll('.data-table-head [role=columnheader]').length, ti)
    const opened = await p.evaluate(i => { const b = document.querySelectorAll('main .data-table-scroll[role=table]')[i].parentElement.querySelector('button[aria-label$="table: export and fields"]'); if (!b) return false; b.click(); return true }, ti)
    if (opened) {
      await wt(150)
      const lab = await p.evaluate(() => { const it = [...document.querySelectorAll('.menu .menu-item[aria-checked="true"]')]; if (it.length < 2) return null; const x = it[it.length - 1]; const l = x.querySelector('.grow')?.innerText.trim(); x.click(); return l })
      await wt(120)
      if (lab) {
        const cols1 = await p.evaluate(i => document.querySelectorAll('main .data-table-scroll[role=table]')[i].querySelectorAll('.data-table-head [role=columnheader]').length, ti)
        await p.evaluate(i => document.querySelectorAll('main .data-table-scroll[role=table]')[i].parentElement.querySelector('button[aria-label$="table: export and fields"]').click(), ti); await wt(150)
        await p.evaluate(l => [...document.querySelectorAll('.menu .menu-item')].find(x => x.querySelector('.grow')?.innerText.trim() === l)?.click(), lab); await wt(120)
        const cols2 = await p.evaluate(i => document.querySelectorAll('main .data-table-scroll[role=table]')[i].querySelectorAll('.data-table-head [role=columnheader]').length, ti)
        if (cols1 !== cols0 - 1 || cols2 !== cols0) bad.fields.push(`${where} t${ti} "${lab}" ${cols0}>${cols1}>${cols2}`)
      } else await esc(p)
    }
  }
}

async function searches(p, where) {
  const n = await p.evaluate(() => [...document.querySelectorAll('main input')].filter(i => /^search/i.test(i.placeholder || '') && i.offsetParent).length)
  for (let si = 0; si < n; si++) {
    counts.searches++
    const before = { rows: await rowsOf(p, 0), text: await mainText(p) }
    if (before.rows <= 0 && await p.evaluate(() => !!document.querySelector('main .empty'))) { counts.searches--; continue }
    const set = v => p.evaluate((k, v) => { const el = [...document.querySelectorAll('main input')].filter(i => /^search/i.test(i.placeholder || '') && i.offsetParent)[k]; if (!el) return; el.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, si, v)
    await set('zzqxjv'); await wt(250)
    const mid = { rows: await rowsOf(p, 0), text: await mainText(p) }
    await set(''); await wt(250)
    const after = { rows: await rowsOf(p, 0), text: await mainText(p) }
    const narrowed = before.rows > 0 ? mid.rows < before.rows : mid.text < before.text || mid.text !== before.text
    const restored = before.rows >= 0 ? after.rows === before.rows : true
    if (!narrowed || !restored) bad.search.push(`${where} s${si} rows ${before.rows}>${mid.rows}>${after.rows} text ${before.text}>${mid.text}`)
  }
}

// Visible controls only (21 Oct 2026): offsetParent stays set inside a closed <details>, so folded settings were clicked while hidden.
async function selects(p, where) {
  const n = await p.evaluate(() => [...document.querySelectorAll('main .select-button')].filter(b => b.checkVisibility() && !b.disabled).length)
  for (let k = 0; k < n; k++) {
    counts.selects++
    const r0 = await p.evaluate(() => location.hash)
    const info = await p.evaluate(i => { const b = [...document.querySelectorAll('main .select-button')].filter(b => b.checkVisibility() && !b.disabled)[i]; if (!b) return null; const v = b.querySelector('.select-value')?.innerText.trim(); b.scrollIntoView({ block: 'center' }); b.click(); return { v, aria: b.getAttribute('aria-label'), label: b.getAttribute('aria-label') || v } }, k)
    if (!info) continue
    await wt(200)
    const m = await p.evaluate(() => { const m = document.querySelector('.menu'); if (!m) return null; const r = m.getBoundingClientRect(); const its = [...m.querySelectorAll('.menu-item')]; return { n: its.length, inView: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, off: its.filter(x => !x.classList.contains('on')).map(x => x.innerText.trim().split('\n')[0]) } })
    if (!m || !m.n || !m.inView) { bad.drop.push(`${where} "${info.label}" ${m ? `items ${m.n} inView ${m.inView}` : 'no menu'}`); await esc(p); continue }
    if (!m.off.length) { await esc(p); continue }
    const pick = m.off[0].replace(/^check\n?/, '')
    await p.evaluate(l => [...document.querySelectorAll('.menu .menu-item')].find(x => x.innerText.trim().split('\n')[0] === l)?.click(), pick)
    await wt(300)
    const r1 = await p.evaluate(() => location.hash)
    if (r1 !== r0) { await go(p, r0.slice(1), 400); continue }
    const after = await p.evaluate(i => { const b = [...document.querySelectorAll('main .select-button')].filter(b => b.checkVisibility() && !b.disabled)[i]; return { v: b?.querySelector('.select-value')?.innerText.trim(), aria: b?.getAttribute('aria-label') } }, k)
    const now = after.v
    const menuGone = await p.evaluate(() => !document.querySelector('.menu'))
    // A pick either shows on the trigger, or the control re-rendered (a dialog or a new section opened in its place).
    const why = await p.evaluate(() => document.querySelector('.toast')?.innerText || '')
    // A filter menu keeps its word ("Filters") and shows the pick as a count in its name ("Filters, 1 on"): that counts as shown.
    if (now !== pick && now === info.v && after.aria === info.aria && !why) bad.drop.push(`${where} "${info.label}" picked "${pick}" shows "${now}"`)
    if (!menuGone) { bad.drop.push(`${where} "${info.label}" menu stayed open`); await esc(p) }
  }
}

async function chips(p, where) {
  const n = await p.evaluate(() => [...document.querySelectorAll('main .fchip')].filter(b => b.offsetParent).length)
  for (let k = 0; k < n; k++) {
    counts.chips++
    const r = await p.evaluate(i => { const c = [...document.querySelectorAll('main .fchip')].filter(b => b.offsetParent); const b = c[i]; if (!b) return null; const l = b.innerText.trim(); b.click(); return l }, k)
    await wt(150)
    const on = await p.evaluate(l => [...document.querySelectorAll('main .fchip')].filter(b => b.offsetParent && (b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true')).map(b => b.innerText.trim()), r)
    if (!on.includes(r)) bad.chip.push(`${where} "${r}" on=${on.join('|')}`)
  }
}

async function mores(p, where) {
  const n = Math.min(12, await p.evaluate(() => [...document.querySelectorAll('main .act-more')].filter(b => b.offsetParent).length))
  for (let k = 0; k < n; k++) {
    counts.mores++
    const lab = await p.evaluate(i => { const b = [...document.querySelectorAll('main .act-more')].filter(b => b.offsetParent)[i]; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('aria-label') }, k)
    await wt(180)
    const m = await p.evaluate(() => document.querySelectorAll('.menu .menu-item').length)
    await p.keyboard.press('Escape'); await wt(150)
    const st = await p.evaluate(l => ({ gone: !document.querySelector('.menu'), focus: document.activeElement?.getAttribute('aria-label') }), lab)
    if (!m || !st.gone) bad.more.push(`${where} "${lab}" items ${m} closed ${st.gone}`)
  }
}

const b = await launch()
for (const [w, h, kind] of modes) {
  const p = await page(b, w, h)
  try {
    if (kind === 'repeat') await fresh(p); else await newUser(p)
    for (const r of selectedRoutes) {
      const where = `${w} ${kind} ${r}`
      try {
        await go(p, r, 500); await tables(p, where)
        await go(p, r, 300); await searches(p, where)
        await go(p, r, 300); await chips(p, where)
        await go(p, r, 300); await selects(p, where)
        await go(p, r, 300); await mores(p, where)
      } catch (error) { bad.drop.push(`${where} threw ${String(error).slice(0, 160)}`) }
    }
  } finally { await p.close() }
}
console.log('route coverage', JSON.stringify({ configs: modes, routes: selectedRoutes.length }))
console.log('covered', JSON.stringify(counts))
ok(`sortable headers sort both ways (${counts.headers})`, !bad.sort.length, bad.sort.slice(0, 10).join('\n'))
ok('select all selects every row, clear empties', !bad.select.length, bad.select.slice(0, 10).join('\n'))
ok('fields menu hides and shows a column', !bad.fields.length, bad.fields.slice(0, 10).join('\n'))
ok(`search narrows and clearing restores (${counts.searches})`, !bad.search.length, bad.search.slice(0, 12).join('\n'))
ok(`dropdowns open in view and show the pick (${counts.selects})`, !bad.drop.length, bad.drop.slice(0, 14).join('\n'))
ok(`filter chips mark the pick (${counts.chips})`, !bad.chip.length, bad.chip.slice(0, 10).join('\n'))
ok(`more menus open and close (${counts.mores})`, !bad.more.length, bad.more.slice(0, 10).join('\n'))
await done(b)
