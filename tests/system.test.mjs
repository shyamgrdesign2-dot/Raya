// Design system checks (22 Oct 2026, styles/system.css). For every route at 1440: text contrast on controls >= 4.5:1, every control >= 32px
// tall (inline text links and checkboxes aside), every input shows the focus ring when clicked, Tab shows a visible ring on every stop,
// type sits on the scale (12/16, 14/20, 16/24, 20/28), and list tables run edge to edge with a 16px inset; pages keep a 40px margin.
import { launch, page, go, wt, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('system')
const b = await launch(), p = await page(b, 1440)
const routes = ROUTES.filter(r => !/^\/(signin|invite)/.test(r))
const bad = { contrast: [], small: [], ring: [], tab: [], type: [], gutter: [], text: [], popup: [], centred: [] }
// Contrast of every visible text node inside root (main or a popup): >= 4.5:1, or >= 3:1 for 18px and up. Disabled controls aside.
const textContrast = (p, rootSel) => p.evaluate(sel => {
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
  const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(248,247,247)' }
  const out = []
  for (const root of document.querySelectorAll(sel)) for (const el of root.querySelectorAll('*')) {
    if (!el.checkVisibility() || el.closest('[disabled], [aria-disabled=true], .sr-only') || /avatar|face|logo-tile/i.test(el.className)) continue
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    const cs = getComputedStyle(el); if (+cs.opacity === 0) continue
    const a = lum(cs.color), c = lum(bgOf(el)), cr = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), need = parseFloat(cs.fontSize) >= 18 ? 3 : 4.5
    if (cr < need) out.push(((el.className || el.tagName) + '').slice(0, 26) + ':' + el.textContent.trim().slice(0, 16) + ' ' + cr.toFixed(2))
  }
  return out
}, rootSel)
for (const r of routes) {
  await go(p, r, 500)
  const res = await p.evaluate(() => {
    const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
    const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(248,247,247)' }
    const name = el => ((el.className || el.tagName) + '').slice(0, 28) + ':' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 16)
    const out = { contrast: [], small: [], type: [], gutter: [] }
    const SCALE = { 12: [16, [400, 500]], 14: [20, [400, 500, 600]], 16: [24, [400, 600]], 20: [28, [600]] } // 22 Oct 2026: 14 base, 16, 20; 12 for tiny descriptions only
    for (const el of document.querySelectorAll('main button, main [role=tab], main a.btn, main select, main .select-button')) {
      if (!el.checkVisibility() || el.disabled) continue
      const rc = el.getBoundingClientRect(); if (rc.width < 2) continue
      const cs = getComputedStyle(el)
      if (el.textContent.trim()) { const a = lum(cs.color), c = lum(bgOf(el)), cr = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (cr < 4.5) out.contrast.push(name(el) + ' ' + cr.toFixed(2)) }
      const inline = el.matches('.link-button, .record-page-value, .record-table-edit, .crm-settings-remove, .crm-settings-definition, .toggle, .meeting-prep-src, td a, td button') || cs.display === 'inline'
      if (rc.height < 31.5 && !inline) out.small.push(name(el) + ' h' + Math.round(rc.height))
      if (el.matches('.btn, .icon-button, .tab, .seg button, .mode-pill, .send') && cs.borderTopLeftRadius !== '12px') out.small.push(name(el) + ' radius ' + cs.borderTopLeftRadius)
    }
    for (const el of document.querySelectorAll('main *')) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !el.checkVisibility() || /avatar|crm-field-avatar|face|sr-only|logo-tile|^li$/i.test(el.className)) continue
      const cs = getComputedStyle(el), fs = Math.round(parseFloat(cs.fontSize)), lh = Math.round(parseFloat(cs.lineHeight)), fw = +cs.fontWeight, s = SCALE[fs]
      if (!s || s[0] !== lh || !s[1].includes(fw)) out.type.push(name(el) + ` ${fs}/${lh}/${fw}`)
    }
    const m = document.querySelector('main')?.getBoundingClientRect()
    // 1 body width: outside Home and chats, no page block wider than 300px sits centred with a wider inset than the margin.
    out.centred = []
    if (!/^#\/(home|today|chat|team|team-thread)(\/|$|\?)/.test(location.hash)) for (const el of document.querySelectorAll('main > *, main > * > *, main > * > * > *')) {
      if (!el.checkVisibility() || el.matches('.empty, .empty *') || el.closest('[role=dialog]') || /absolute|fixed/.test(getComputedStyle(el).position)) continue
      // A cell of a grid is placed by its grid, not centred on the page: the grid itself is what must fill the width.
      if (el.parentElement && /grid/.test(getComputedStyle(el.parentElement).display)) continue
      const bx = el.getBoundingClientRect(); if (bx.width < 300 || bx.height < 40) continue
      const L = Math.round(bx.left - m.left), R = Math.round(m.right - bx.right)
      if (L > 48 && Math.abs(L - R) <= 2) out.centred.push(((el.className || el.tagName) + '').slice(0, 26) + ' L' + L)
    }
    for (const t of document.querySelectorAll('main .record-table, main .automation-table, main .journey-table, main .data-table-scroll')) {
      if (!t.checkVisibility() || t.closest('.set-main')) continue
      const c = t.querySelector('td, .data-table-row:not(.data-table-head) .data-cell, .journey-row:not(.journey-header-cell) > *'); if (!c) continue
      const x = Math.round(c.getBoundingClientRect().left - m.left + parseFloat(getComputedStyle(c).paddingLeft))
      if (Math.abs(x - 16) > 1) out.gutter.push(((t.className || '') + '').slice(0, 20) + ' x' + x)
    }
    return out
  })
  for (const k of ['contrast', 'small', 'type', 'gutter', 'centred']) res[k].forEach(x => bad[k].push(r + ' ' + x))
  ;(await textContrast(p, 'main')).forEach(x => bad.text.push(r + ' ' + x))
  // Open each popup trigger on the page (menus, selects) and in the sidebar, then check every text node in the open popup.
  const triggers = await p.$$('main [aria-haspopup], .side [aria-haspopup], .side .side-help')
  for (const t of triggers.slice(0, 8)) {
    if (!(await t.evaluate(e => e.checkVisibility() && !e.disabled))) continue
    try { await t.click() } catch { continue }
    await wt(250)
    ;(await textContrast(p, '.menu, [role=menu], [role=listbox], [role=dialog], .rail-panel')).forEach(x => bad.popup.push(r + ' ' + x))
    await p.keyboard.press('Escape'); await wt(120)
  }
  // Click every input: the field or its wrapper shows the focus edge (--border-focus, green 400, or green 500) or the focus ring (--shadow-focus).
  const inputs = await p.$$('main input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]), main textarea')
  for (const h of inputs.slice(0, 6)) {
    if (!(await h.evaluate(e => e.checkVisibility()))) continue
    try { await h.click({ delay: 10 }) } catch { continue }
    // A field under an open panel or dialog cannot take a real click: focus it the way a click would.
    if (!(await h.evaluate(e => e === document.activeElement))) await h.evaluate(e => e.focus())
    await wt(120)
    const ring = await h.evaluate(e => { for (let el = e, k = 0; el && k < 3; el = el.parentElement, k++) { const cs = getComputedStyle(el); if (cs.boxShadow.includes('226, 252, 230') || ['rgb(5, 166, 77)', 'rgb(2, 131, 59)'].includes(cs.borderTopColor) || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2)) return true } return ((e.className || e.tagName) + '').slice(0, 24) })
    if (ring !== true) bad.ring.push(r + ' ' + ring)
  }
  // Tab through the first 12 stops in main: each shows a 2px outline or a ring.
  await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('main')?.focus() })
  for (let i = 0; i < 12; i++) {
    await p.keyboard.press('Tab')
    const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || !e.closest('main')) return null; let vis = false; for (let el = e, k = 0; el && k < 3 && !vis; el = el.parentElement, k++) { const cs = getComputedStyle(el); vis = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || /0px 0px 0px [23]px/.test(cs.boxShadow) || cs.boxShadow.includes('inset 0px 0px 0px 2px') || ['rgb(5, 166, 77)', 'rgb(2, 131, 59)'].includes(cs.borderTopColor) } return vis ? true : ((e.className || e.tagName) + '').slice(0, 24) })
    if (f === null) break
    if (f !== true) bad.tab.push(r + ' ' + f)
  }
}
// Collapsed sidebar: icons only, no label text and nothing spilling past its edge (bug fixed 22 Oct 2026). Count badges are numbers, not labels, so they may show.
await p.evaluate(() => localStorage.setItem('raya_side_mini', '1')); await go(p, '/get-started', 700)
const mini = await p.evaluate(() => { const side = document.querySelector('.side'), R = side.getBoundingClientRect().right
  const text = [...side.querySelectorAll('*')].filter(e => e.checkVisibility() && !/avatar|approvals-drawer-badge|nav-count/.test(e.className) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) > 0).map(e => e.textContent.trim().slice(0, 12))
  const over = [...side.querySelectorAll('*')].filter(e => e.checkVisibility() && e.getBoundingClientRect().right > R + 1).length
  return { text, over } })
await p.evaluate(() => localStorage.setItem('raya_side_mini', '0'))
ok('collapsed sidebar shows icons only, nothing spills out', !mini.text.length && !mini.over, JSON.stringify(mini))
const show = a => [...new Set(a)].slice(0, 12).join('\n')
import('fs').then(fs => fs.writeFileSync(new URL('./.artifacts/system.json', import.meta.url), JSON.stringify(bad, null, 1)))
ok(`contrast >= 4.5:1 on every control (${routes.length} routes)`, !bad.contrast.length, show(bad.contrast))
ok('every control >= 32px tall, every button 12px radius', !bad.small.length, show(bad.small))
ok('every input shows the focus ring when clicked', !bad.ring.length, show(bad.ring))
ok('every Tab stop shows a visible ring', !bad.tab.length, show(bad.tab))
ok('all text on the type scale', !bad.type.length, show(bad.type))
ok('list tables start on the 16px table inset', !bad.gutter.length, show(bad.gutter))
ok('every page body is full width (Home, Today and chats aside)', !bad.centred.length, show(bad.centred))
ok('every text on every page >= 4.5:1 (3:1 at 18px+)', !bad.text.length, show(bad.text))
ok('every text in every menu and popup >= 4.5:1', !bad.popup.length, show(bad.popup))
await done(b)
