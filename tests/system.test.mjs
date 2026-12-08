// Design system checks (22 Oct 2026, styles/system.css). For every route at 1440: text contrast on controls >= 3:1, every control >= 32px
// tall (inline text links and checkboxes aside), every input shows the focus ring when clicked, Tab shows a visible ring on every stop,
// type sits on the scale (12/16, 14/20, 16/24, 20/28), and list tables run edge to edge with a 16px inset; pages keep a 40px margin.
import { launch, page, go, wt, suite, ROUTES, ART } from './lib.mjs'
const { ok, done } = suite('system')
const b = await launch(), p = await page(b, 1440)
const routes = ROUTES.filter(r => !/^\/(signin|invite)/.test(r))
const bad = { contrast: [], small: [], ring: [], tab: [], type: [], gutter: [], text: [], popup: [], centred: [], grid: [], icon: [], lines: [] }
// Contrast of every visible text node inside root (main or a popup): >= 3:1 at every size (10 Nov 2026, Mothi's call; 4.5:1 before,
// which is WCAG AA for text under 18px). Disabled controls aside.
const textContrast = (p, rootSel) => p.evaluate(sel => {
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
  const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(248,247,247)' }
  const out = []
  for (const root of document.querySelectorAll(sel)) for (const el of root.querySelectorAll('*')) {
    if (!el.checkVisibility() || el.closest('[disabled], [aria-disabled=true], .sr-only') || /avatar|face|logo-tile/i.test(el.className)) continue
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    const cs = getComputedStyle(el); if (+cs.opacity === 0) continue
    const a = lum(cs.color), c = lum(bgOf(el)), cr = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), need = 3
    if (cr < need) out.push(((el.className || el.tagName) + '').slice(0, 26) + ':' + el.textContent.trim().slice(0, 16) + ' ' + cr.toFixed(2))
  }
  return out
}, rootSel)
for (const r of routes) {
  await go(p, r, 500)
  // 4px grid (8 Nov 2026): every rendered padding, margin and gap is a multiple of 4. 1px and 2px hairlines are allowed.
  // Auto layout (10 Nov 2026): a 24, 32 or 40px control's vertical padding is derived, (height - line height - border) / 2, so it may be 3 or 5px.
  const grid = await p.evaluate(() => { const out = []; for (const el of document.querySelectorAll('main *, .side *, .side-chat *')) { if (!el.getBoundingClientRect().width) continue; const cs = getComputedStyle(el)
    // margin: auto reports the leftover space (e.g. 9px), so an auto margin from any matching rule is not spacing and is skipped.
    const autoM = side => { for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules } catch { continue } const walk = R => { for (const r of R) { if (r.cssRules && !r.selectorText) { if (walk(r.cssRules)) return true } else if (r.selectorText && /auto/.test(r.style.getPropertyValue('margin-' + side) || r.style.getPropertyValue('margin')) && el.matches(r.selectorText)) return true } return false }; if (walk(rs)) return true } return false }
    const derived = k => (k === 'paddingTop' || k === 'paddingBottom') && [24, 32, 40].includes(Math.round(el.getBoundingClientRect().height)) && Math.abs(parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.lineHeight) - el.getBoundingClientRect().height) <= 1
    for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) { const v = parseFloat(cs[k]); if (v && Math.abs(v) > 2 && Math.abs(v) % 4 && !derived(k) && !(k.startsWith('margin') && autoM(k === 'marginTop' ? 'top' : 'bottom'))) out.push(((el.className || el.tagName) + '').split(' ')[0].slice(0, 28) + ' ' + k + ' ' + v) } } return out })
  bad.grid.push(...grid.map(x => r + ' ' + x))
  // Icon scale (8 Nov 2026): 16, 20 or 24 only; every icon button in the page and panel draws 16. Logos keep their own size.
  const icon = await p.evaluate(() => { const out = []; for (const g of document.querySelectorAll('.icon-glyph')) { const w = Math.round(g.getBoundingClientRect().width); if (!w || g.closest('.logo-box')) continue
    const where = ((g.parentElement.className || g.parentElement.tagName) + '').split(' ')[0].slice(0, 28)
    if (![16, 20, 24].includes(w)) out.push(where + ' ' + w + 'px'); else if (w !== 16 && g.closest('.shell .icon-button')) out.push(where + ' icon button ' + w + 'px') } return out })
  bad.icon.push(...icon.map(x => r + ' ' + x))
  // Divider lines (8 Nov 2026): outside data tables a screen draws at most 3 horizontal rules (header, tabs, 1 more). Space does the rest.
  // A ranked list (<ListCard ranked>, 11 Nov 2026, Mothi: "Yes, exempt it") counts as a data table: its rows grow with the data.
  // A dialog (modal, side panel with role=dialog) is its own surface and is counted on its own terms, not the page's.
  // Section labels (<SectionLabel>, 8 Nov 2026, Mothi asked for AutoSend's label-and-rule) are exempt: their rule is a filled span that
  // names a section, not a border between rows, so it is not counted here.
  const lines = await p.evaluate(() => { const ys = new Set(), who = []; for (const el of document.querySelectorAll('main *, .side-chat *')) { const b = el.getBoundingClientRect(); if (b.width < 160 || !b.height || el.closest('table, .data-table, [role="grid"], [data-ranked], .modal, [role="dialog"]')) continue
    const cs = getComputedStyle(el); if (['Left', 'Right'].every(s => parseFloat(cs['border' + s + 'Width']) > 0)) continue
    for (const s of ['Top', 'Bottom']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') { const y = Math.round(s === 'Top' ? b.top : b.bottom); if (!ys.has(y)) { ys.add(y); who.push(((el.className || el.tagName) + '').split(' ')[0]) } } }
    return ys.size > 3 ? [ys.size + ' lines: ' + who.join(', ')] : [] })
  bad.lines.push(...lines.map(x => r + ' ' + x))
  const res = await p.evaluate(() => {
    const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
    const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(248,247,247)' }
    const name = el => ((el.className || el.tagName) + '').slice(0, 28) + ':' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 16)
    const out = { contrast: [], small: [], type: [], gutter: [] }
    const SCALE = { 12: [16, [400, 600]], 14: [20, [400, 500, 600]], 16: [24, [400, 600]], 20: [28, [600]] } // 22 Oct 2026: 14 base, 16, 20; 12 for tiny descriptions only. 10 Nov 2026: 12px weights are 400 and 600 (Mothi's type-scale reference)
    for (const el of document.querySelectorAll('main button, main [role=tab], main a.btn, main select, main .select-button')) {
      if (!el.checkVisibility() || el.disabled) continue
      const rc = el.getBoundingClientRect(); if (rc.width < 2) continue
      const cs = getComputedStyle(el)
      if (el.textContent.trim()) { const a = lum(cs.color), c = lum(bgOf(el)), cr = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (cr < 3) out.contrast.push(name(el) + ' ' + cr.toFixed(2)) }
      const inline = el.matches('.link-button, .org-tree-title, .record-page-value, .record-table-edit, .pill-x, .pill-plus, .crm-settings-remove, .crm-settings-definition, .toggle, .meeting-prep-src, td a, td button') || cs.display === 'inline'
      if (rc.height < 31.5 && !inline) out.small.push(name(el) + ' h' + Math.round(rc.height))
      // Line tabs (Tabs, 8 Nov 2026) are text on a rule: no box, so no radius.
      if (el.matches('.btn, .icon-button, .tab, .seg button, .mode-pill, .send') && !el.closest('.tabs-line') && cs.borderTopLeftRadius !== '12px') out.small.push(name(el) + ' radius ' + cs.borderTopLeftRadius)
    }
    for (const el of document.querySelectorAll('main *')) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !el.checkVisibility() || /avatar|crm-field-avatar|face|sr-only|logo-tile|^li$/i.test(el.className)) continue
      const cs = getComputedStyle(el), fs = Math.round(parseFloat(cs.fontSize)), lh = Math.round(parseFloat(cs.lineHeight)), fw = +cs.fontWeight, s = SCALE[fs]
      // Line tab labels are 12/16 semibold capitals (8 Nov 2026): the 1 place 12px takes 600.
      const tabLine = fs === 12 && lh === 16 && fw === 600 && el.closest('.tabs-line')
      if (!tabLine && (!s || s[0] !== lh || !s[1].includes(fw))) out.type.push(name(el) + ` ${fs}/${lh}/${fw}`)
    }
    const m = document.querySelector('main')?.getBoundingClientRect()
    // 1 body width: outside Home and chats, no page block wider than 300px sits centred with a wider inset than the margin.
    out.centred = []
    if (!/^#\/(home|today|chats?|team|team-thread)(\/|$|\?)/.test(location.hash)) for (const el of document.querySelectorAll('main > *, main > * > *, main > * > * > *')) {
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
    // 8 Nov 2026: a clicked field shows --field-focus-border (neutral), read from the page so the test follows the token.
    const ring = await h.evaluate(e => { const pr = document.createElement('i'); pr.style.setProperty('color', 'var(--field-focus-border)'); document.body.appendChild(pr); const ff = getComputedStyle(pr).color; pr.remove()
      for (let el = e, k = 0; el && k < 3; el = el.parentElement, k++) { const cs = getComputedStyle(el); if (cs.borderTopColor === ff || cs.boxShadow.includes('226, 252, 230') || ['rgb(5, 166, 77)', 'rgb(2, 131, 59)'].includes(cs.borderTopColor) || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2)) return true } return ((e.className || e.tagName) + '').slice(0, 24) })
    if (ring !== true) bad.ring.push(r + ' ' + ring)
  }
  // Tab through the first 12 stops in main: each shows a 2px outline or a ring.
  await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('main')?.focus() })
  for (let i = 0; i < 12; i++) {
    await p.keyboard.press('Tab')
    const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || !e.closest('main')) return null; const pr = document.createElement('i'); pr.style.setProperty('color', 'var(--field-focus-border)'); document.body.appendChild(pr); const ff = getComputedStyle(pr).color; pr.remove(); let vis = false; for (let el = e, k = 0; el && k < 3 && !vis; el = el.parentElement, k++) { const cs = getComputedStyle(el); vis = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || /0px 0px 0px [23]px/.test(cs.boxShadow) || cs.boxShadow.includes('inset 0px 0px 0px 2px') || ['rgb(5, 166, 77)', 'rgb(2, 131, 59)', ff].includes(cs.borderTopColor) } return vis ? true : ((e.className || e.tagName) + '').slice(0, 24) })
    if (f === null) break
    if (f !== true) bad.tab.push(r + ' ' + f)
  }
}
// Both sidebar recipes must keep their contents within the collapsed rail.
await go(p, '/get-started', 700)
const toggle = await p.$('[data-sidebar-toggle]')
if (toggle) {
  const expanded = await toggle.evaluate(button => button.getAttribute('aria-expanded') === 'true')
  if (expanded) await toggle.click()
  try {
    await p.waitForSelector('[data-collapsible="icon"] [data-slot="sidebar-container"]', { timeout: 3000 })
    await p.evaluate(async () => {
      const rail = document.querySelector('[data-collapsible="icon"] [data-slot="sidebar-container"]')
      await Promise.all(rail.getAnimations().map(animation => animation.finished.catch(() => {})))
    })
    const mini = await p.evaluate(() => {
      const rail = document.querySelector('[data-collapsible="icon"] [data-slot="sidebar-container"]')
      if (!rail) return null
      const edge = rail.getBoundingClientRect()
      const rows = [...rail.querySelectorAll('[data-sidebar="menu-button"]:has([data-nav-icon])')].filter(row => row.checkVisibility())
      const centre = element => { const box = element.getBoundingClientRect(); return (box.left + box.right) / 2 }
      const offRail = rows.filter(row => {
        const box = row.getBoundingClientRect()
        const icon = row.querySelector('[data-nav-icon]')
        const label = row.querySelector('[data-rail-label]')
        return box.left < edge.left - 1 || box.right > edge.right + 1 || !label?.checkVisibility()
          || Math.abs(centre(row) - centre(icon)) > 1 || Math.abs(centre(icon) - centre(label)) > 1
      }).map(row => row.textContent.trim())
      return { rows: rows.length, offRail }
    })
    ok('collapsed sidebar centers its icons and labels inside the rail', mini?.rows > 0 && !mini.offRail.length, JSON.stringify(mini))
  } finally {
    if (expanded) await toggle.click()
  }
} else {
  await p.evaluate(() => localStorage.setItem('raya_side_mini', '1'))
  await go(p, '/get-started', 700)
  const mini = await p.evaluate(() => {
    const side = document.querySelector('.side')
    if (!side) return null
    const right = side.getBoundingClientRect().right
    const nodes = [...side.querySelectorAll('*')].filter(e => e.checkVisibility())
    const text = nodes.filter(e => !/avatar|approvals-drawer-badge|nav-count/.test(e.className) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) > 0).map(e => e.textContent.trim().slice(0, 12))
    const over = nodes.filter(e => e.getBoundingClientRect().right > right + 1).length
    return { text, over }
  })
  await p.evaluate(() => localStorage.setItem('raya_side_mini', '0'))
  ok('collapsed sidebar shows icons only, nothing spills out', mini && !mini.text.length && !mini.over, JSON.stringify(mini))
}
const show = a => [...new Set(a)].slice(0, 12).join('\n')
import('fs').then(fs => fs.writeFileSync(ART + 'system.json', JSON.stringify(bad, null, 1)))
ok(`contrast >= 3:1 on every control (${routes.length} routes)`, !bad.contrast.length, show(bad.contrast))
ok('every control >= 32px tall, every button 12px radius', !bad.small.length, show(bad.small))
ok('every input shows the focus ring when clicked', !bad.ring.length, show(bad.ring))
ok('every Tab stop shows a visible ring', !bad.tab.length, show(bad.tab))
ok('all text on the type scale', !bad.type.length, show(bad.type))
ok('list tables start on the 16px table inset', !bad.gutter.length, show(bad.gutter))
ok('every padding, margin and gap on the 4px grid', !bad.grid.length, show(bad.grid))
ok('every icon 16, 20 or 24px; 16 in every icon button', !bad.icon.length, show(bad.icon))
ok('at most 3 divider lines per screen outside data tables', !bad.lines.length, show(bad.lines))
ok('every page body is full width (Home, Today and chats aside)', !bad.centred.length, show(bad.centred))
ok('every text on every page >= 3:1', !bad.text.length, show(bad.text))
ok('every text in every menu and popup >= 3:1', !bad.popup.length, show(bad.popup))
// 100% tokens in CSS rules (8 Nov 2026): no raw colour, px font size or line height, numeric weight, px radius over 2px, or px spacing
// over 2px in any rule. Tokens are defined with raw values (--x: #FFF); rules use var(). 0, 1px, 2px, % and var() fallbacks are allowed.
{
  const fs = await import('fs'), path = await import('path')
  const dir = new URL('../src/', import.meta.url).pathname
  const files = [path.join(dir, 'styles.css'), ...fs.readdirSync(path.join(dir, 'styles')).filter(f => f.endsWith('.css')).map(f => path.join(dir, 'styles', f))]
  const raw = []
  for (const f of files) {
    // Media query conditions cannot use var(): they keep px. :root holds the token definitions.
    const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '').replace(/@(media|container)[^{]*/g, '@$1').replace(/:root\s*\{[^}]*\}/g, '')
    for (const m of t.matchAll(/(?<![\w-])([a-z][a-z-]*)\s*:\s*([^;{}]+)/g)) {
      const [, prop, v0] = m; const v = v0.replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, '')
      const hit = (/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(v) && !/url\(/.test(v0) && 'colour')
        || (/^(font-size|line-height)$/.test(prop) && /\d+px/.test(v) && prop)
        || (prop === 'font-weight' && /\b\d{3}\b/.test(v) && 'weight')
        || (/radius$/.test(prop) && /(?<![\d.])([3-9]|\d{2,})(\.\d+)?px/.test(v) && 'radius')
        || (/^(padding|margin|gap|row-gap|column-gap)/.test(prop) && [...v.matchAll(/(?<![\w.-])(\d*\.?\d+)px/g)].some(x => +x[1] > 2) && 'spacing')
        // Sizes too (8 Nov 2026): width, height, positions, grid tracks, shadows, offsets. Over 2px is a token (--s-N, --line-3, --bar-h).
        || (!/url\(/.test(v0) && [...v.matchAll(/(?<![\w.#-])(\d*\.?\d+)px/g)].some(x => +x[1] > 2) && 'size')
      if (hit) raw.push(`${path.basename(f)} ${hit}: ${prop}: ${v0.trim().slice(0, 50)}`)
    }
  }
  ok('every colour, type size, weight, radius, spacing and size in CSS rules is a token', !raw.length, raw.slice(0, 12).join('\n'))
  // 1 segmented control (8 Nov 2026): every switch of 2 to 5 options is <Segmented> (ui.jsx); no file builds its own .seg.
  const segs = []
  const walkSeg = d => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const fp = path.join(d, n.name); if (n.isDirectory()) walkSeg(fp)
    else if (/\.jsx$/.test(n.name) && n.name !== 'ui.jsx' && /className=["'{`]+seg(\s|["'`])/.test(fs.readFileSync(fp, 'utf8'))) segs.push(path.relative(dir, fp)) } }
  walkSeg(dir)
  ok('every segmented control is <Segmented>', !segs.length, segs.join(', '))
  // 2 radii (8 Nov 2026, Mothi): --radius-12 and --radius-pill are the only radius tokens; the checkbox's 4px (--check-radius) is the 1 exception.
  const radii = [...fs.readFileSync(path.join(dir, 'styles.css'), 'utf8').matchAll(/^\s*(--radius-[\w-]+):/gm)].map(m => m[1])
  // No aliases either: every border-radius in a rule is var(--radius-12), var(--radius-pill), var(--check-radius), 0 or inherit.
  const radiusUses = []
  for (const f of files) { const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const m of t.matchAll(/(?<![\w-])border(?:-[a-z]+)*-radius\s*:\s*([^;{}]+)/g)) { const v = m[1].replace(/var\(--(radius-12|radius-pill|check-radius)\)|\b0\b|inherit|!important/g, '').trim(); if (v) radiusUses.push(path.basename(f) + ': ' + m[1].trim().slice(0, 50)) } }
  ok('only 2 radius tokens: --radius-12 and --radius-pill (checkbox 4px)', radii.length === 2 && radii.includes('--radius-12') && radii.includes('--radius-pill') && !radiusUses.length, radii.join(', ') + ' ' + radiusUses.slice(0, 8).join(' | '))
  // No colours in JS (8 Nov 2026): components and data name a token (var(--face-skin-tan)), never a hex. The tokens page reads
  // token definitions (tokens.js, pages/Tokens.jsx) and the generated icon file are the exceptions.
  const jsHex = []
  const walkJs = d => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const fp = path.join(d, n.name); if (n.isDirectory()) walkJs(fp)
    else if (/\.(jsx?)$/.test(n.name) && !/generated|tokens\.js$|Tokens\.jsx$/.test(n.name)) { const t = fs.readFileSync(fp, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
      for (const m of t.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}(?=['"])|rgba?\(/g)) jsHex.push(path.relative(dir, fp) + ': ' + t.slice(Math.max(0, m.index - 30), m.index + 10).replace(/\s+/g, ' ')) } } }
  walkJs(dir)
  ok('no hard-coded colours in JS: components and data name a token', !jsHex.length, jsHex.slice(0, 10).join('\n'))
  // 1 place for root tokens (8 Nov 2026): the Tokens block at the top of styles.css. Other files may only re-point tokens in a scope
  // (.side-dark and others) or inside @media.
  const roots = []
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); let d = 0, sel = ''
    for (const m of t.matchAll(/[{}]|[^{}]+/g)) { const k = m[0]
      if (k === '{') { if (d === 0 && /^\s*(:root|html)\s*$/.test(sel)) { const body = t.slice(m.index + 1, t.indexOf('}', m.index)); if (/--[a-z0-9-]+\s*:/.test(body)) roots.push(path.basename(f)) } d++ }
      else if (k === '}') { d--; sel = '' } else if (d === 0) sel = k }
  }
  // Zero inline styles (8 Nov 2026, Mothi): no style prop and no style="" anywhere in src. Runtime numbers go through cssVars() (ui.jsx).
  const jsx = []
  const walkSrc = d => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const fp = path.join(d, n.name); if (n.isDirectory()) walkSrc(fp); else if (/\.(jsx|js)$/.test(n.name)) {
    const t = fs.readFileSync(fp, 'utf8'); for (const m of t.matchAll(/\sstyle=(\{|")([^\n]{0,40})/g)) jsx.push(path.relative(dir, fp) + ': style=' + m[1] + m[2]) } } }
  walkSrc(dir)
  ok('zero inline styles: no style prop or style attribute in src', !jsx.length, jsx.slice(0, 10).join('\n'))
  ok('root tokens are defined in 1 block (styles.css Tokens)', roots.length === 1 && roots[0] === 'styles.css', roots.join(', '))
}
await done(b)
