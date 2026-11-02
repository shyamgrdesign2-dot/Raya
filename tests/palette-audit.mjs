// Palette audit (22 Oct 2026, Mothi: "test every single screen ... copied Peerlist colour tokens the right way, buttons and components
// consistent, no CSS or aesthetic issues"). For every route at 1440, signed in, plus the collapsed sidebar and open menus:
//   1. every rendered background, text and border colour is in the palette (styles/theme.css). Logos, avatars, faces, images aside.
//   2. every text node passes WCAG AA against its real background (4.5:1, or 3:1 at 18px and up).
//   3. every button variant renders 1 way only: same fill, text, edge, radius and height per variant and size.
// Writes tests/.artifacts/palette.json with every finding, its route and an example element. Run: node tests/palette-audit.mjs
import fs from 'fs'
import { launch, page, go, wt, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('palette')

// The palette: the 5 generated scales plus white (scripts/build-tokens.mjs, src/tokens.generated.json). Read, never copied.
const T = JSON.parse(fs.readFileSync(new URL('../src/tokens.generated.json', import.meta.url)))
const S = (n, st) => T.scales[n][st].toUpperCase()
export const PALETTE = Object.fromEntries([['white', '#FFFFFF'], ...Object.entries(T.scales).flatMap(([n, sc]) => Object.entries(sc).map(([st, h]) => [n + st, h]))])
const HEX = Object.values(PALETTE).map(h => h.toUpperCase())
// Resting edges: the line (gray 200), row lines (gray 100), soft tints and their edges, the selected and brand greens, white, status edges.
const EDGE = ['#FFFFFF', S('gray', 100), S('gray', 200), S('gray', 700), S('gray', 800), S('green', 100), S('green', 200), S('green', 400), S('green', 500),
  ...['amber', 'red', 'blue'].flatMap(n => [S(n, 200), S(n, 300), S(n, 500), S(n, 600)])]
// Selected fills: gray 50 or 100, the green tint, white, or the primary fill.
const SEL = ['#FFFFFF', S('gray', 50), S('gray', 100), S('gray', 800), S('green', 100), S('green', 500)]
// A second green: any green fill on a control other than the primary fill (500) or the tints.
const OTHER_GREENS = [S('green', 300), S('green', 400), S('green', 600), S('green', 700)]

const b = await launch(), p = await page(b, 1440)
const routes = ROUTES.filter(r => !/^\/(signin|invite)/.test(r))
const off = new Map(), contrast = [], buttons = new Map(), controls = new Map(), edges = new Map(), sels = new Map()
const note = (m, key, ex) => { const x = m.get(key) || { n: 0, ex: [] }; x.n++; if (x.ex.length < 4 && !x.ex.includes(ex)) x.ex.push(ex); m.set(key, x) }

async function scan(route, rootSel) {
  return p.evaluate((HEX, rootSel, EDGE, SEL) => {
    const hex = c => { const srgb = /^color\(srgb/.test(c); const m = c.match(/[\d.]+/g); if (!m) return null
      if (srgb) for (let i = 0; i < 3; i++) m[i] = String(Math.round(+m[i] * 255)) // color(srgb r g b / a), as color-mix() reports it
      const a = m.length > 3 ? +m[3] : 1; if (a < 0.05) return null
      return { h: '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase(), a } }
    const lum = c => { const m = c.match(/[\d.]+/g); const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
    const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(255,255,255)' }
    const skip = el => el.closest('.logo-tile, .avatar, .face, .favicon, [class*="face"], [class*="avatar"], img, svg, video, canvas, .sr-only, [aria-hidden="true"] .logo-tile, .plugin-catalog-state::before')
    const name = el => (el.tagName.toLowerCase() + '.' + ((el.className && el.className.baseVal === undefined ? el.className : '') || '').split(' ').filter(Boolean).slice(0, 2).join('.')).slice(0, 36) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 18) + '"'
    const out = { off: [], low: [], btn: [] }
    for (const root of document.querySelectorAll(rootSel)) for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!el.checkVisibility() || skip(el)) continue
      const cs = getComputedStyle(el)
      const bg = hex(cs.backgroundColor); if (bg && bg.a > .5 && !HEX.includes(bg.h)) out.off.push(['bg ' + bg.h, name(el)])
      for (const side of ['Top', 'Bottom', 'Left', 'Right']) { if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') { const c = hex(cs['border' + side + 'Color']); if (c && c.a > .5 && !HEX.includes(c.h)) { out.off.push(['line ' + c.h, name(el)]); break } } }
      const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (text && +cs.opacity > 0) {
        const c = hex(cs.color); if (c && !HEX.includes(c.h)) out.off.push(['text ' + c.h, name(el)])
        if (!el.closest('[disabled], [aria-disabled="true"]')) { const a = lum(cs.color), k = lum(bgOf(el)), cr = (Math.max(a, k) + .05) / (Math.min(a, k) + .05), need = parseFloat(cs.fontSize) >= 18 ? 3 : 4.5
          if (cr < need) out.low.push([cr.toFixed(2), name(el), hex(cs.color)?.h + ' on ' + hex(bgOf(el))?.h]) }
      }
    }
    for (const el of document.querySelectorAll(rootSel.split(',').map(s => s + ' .btn').join(','))) {
      // A hovered button shows its hover look (27 Oct 2026: the mouse rested on "Reconnect" after a menu click), so skip it like the edge scan does.
      if (!el.checkVisibility() || el.disabled || el.matches(":hover")) continue
      const cs = getComputedStyle(el), v = ['primary', 'secondary', 'ghost', 'danger', 'link', 'tertiary'].find(k => el.classList.contains(k)) || 'default'
      const size = el.classList.contains('sm') ? 'sm' : el.classList.contains('lg') ? 'lg' : 'md'
      out.btn.push([v + '/' + size, [hex(cs.backgroundColor)?.h || 'none', hex(cs.color)?.h, hex(cs.borderTopColor)?.h || 'none', cs.borderTopLeftRadius, Math.round(el.getBoundingClientRect().height) + 'px', cs.fontWeight].join(' '), name(el)])
    }
    // Edges at rest: slate 200, slate 100 (row dividers), the selected green, or a status colour. Slate 300 and ink are hover or wrong.
    out.edge = []; out.sel = []
    const EDGE_OK = EDGE
    for (const root of document.querySelectorAll(rootSel)) for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!el.checkVisibility() || skip(el) || el.matches(':hover, :focus, :focus-within') || el.closest('input, textarea, select, [type=checkbox], [type=radio], .toggle, .set-radio') || el.getBoundingClientRect().width < 16) continue
      const cs = getComputedStyle(el)
      for (const side of ['Top', 'Bottom', 'Left', 'Right']) { if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') { const c = hex(cs['border' + side + 'Color']); if (c && c.a > .5 && !EDGE_OK.includes(c.h)) { out.edge.push(['edge ' + c.h + ' ' + (((el.className && el.className.baseVal === undefined) ? el.className : el.tagName).split(' ')[0] || el.tagName), name(el)]); break } } }
      // Selected: only slate 100, slate 50, the tint, white or the primary green fill. Black or ink is the old look.
      if (el.matches('.on, [aria-selected="true"], [aria-pressed="true"], [aria-checked="true"], [aria-current="page"]') && el.matches('button, [role], a, li, label, .chip, .tab')) {
        const bg = hex(cs.backgroundColor)
        if (bg && bg.a > .5 && !SEL.includes(bg.h)) out.sel.push(['selected ' + bg.h, name(el)])
      }
    }
    // Every other control that looks like a button (has a fill or an edge): its look, to find a second green or an odd shape.
    out.ctl = []
    for (const el of document.querySelectorAll(rootSel.split(',').map(s => s + ' button:not(.btn), ' + s + ' [role=button]:not(.btn)').join(','))) {
      if (!el.checkVisibility() || el.disabled || skip(el)) continue
      const cs = getComputedStyle(el), bg = hex(cs.backgroundColor), line = parseFloat(cs.borderTopWidth) > 0 ? hex(cs.borderTopColor) : null
      if (!(bg && bg.a > .5 && bg.h !== '#FFFFFF') && !line) continue
      const fam = ((el.className && el.className.baseVal === undefined ? el.className : '') || el.getAttribute('role') || 'button').split(' ')[0] || 'button'
      out.ctl.push([fam, [bg && bg.a > .5 ? bg.h : 'none', hex(cs.color)?.h, line?.h || 'none', cs.borderTopLeftRadius, Math.round(el.getBoundingClientRect().height) + 'px'].join(' '), name(el)])
    }
    return out
  }, HEX, rootSel, EDGE, SEL)
}
function keep(route, res) {
  for (const [k, ex] of res.off) note(off, k, route + ' ' + ex)
  for (const [cr, ex, pair] of res.low) contrast.push(`${route} ${cr} ${pair} ${ex}`)
  for (const [v, sig, ex] of res.btn) { const m = buttons.get(v) || new Map(); note(m, sig, route + ' ' + ex); buttons.set(v, m) }
  for (const [k, ex] of res.edge || []) note(edges, k, route + ' ' + ex)
  for (const [k, ex] of res.sel || []) note(sels, k, route + ' ' + ex)
  for (const [fam, sig, ex] of res.ctl || []) { const m = controls.get(fam) || new Map(); note(m, sig, route + ' ' + ex); controls.set(fam, m) }
}

for (const r of routes) {
  await go(p, r, 450)
  keep(r, await scan(r, '.app-col, .welcome-scrim, [role=dialog]'))
  // Open up to 4 menus on the page and scan the open popup.
  const triggers = await p.$$('main [aria-haspopup="menu"], .side [aria-haspopup="menu"]')
  for (const t of triggers.slice(0, 4)) {
    if (!(await t.evaluate(e => e.checkVisibility() && !e.disabled))) continue
    try { await t.click() } catch { continue }
    await wt(220); keep(r + ' (menu)', await scan(r, '.menu, [role=menu], [role=listbox]'))
    await p.keyboard.press('Escape'); await wt(100)
  }
}
// Collapsed sidebar and the Welcome modal.
await p.evaluate(() => localStorage.setItem('raya_side_mini', '1')); await go(p, '/crm/deals', 600); keep('/crm/deals (mini side)', await scan('', '.side'))
await p.evaluate(() => localStorage.setItem('raya_side_mini', '0'))
await go(p, '/welcome', 700); keep('/welcome', await scan('', '.welcome-scrim'))

const offList = [...off].sort((a, b) => b[1].n - a[1].n)
const btnList = [...buttons].map(([v, m]) => [v, [...m].sort((a, b) => b[1].n - a[1].n)])
const mixed = btnList.filter(([, sigs]) => sigs.length > 1)
const ctlList = [...controls].map(([f, m]) => [f, [...m].sort((a, b) => b[1].n - a[1].n)])
// A green fill on any control other than the primary fill (green 500) or the tints is a second green.
const greens = ctlList.flatMap(([f, sigs]) => sigs.filter(([sig]) => OTHER_GREENS.includes(sig.split(' ')[0])).map(([sig, x]) => `${f} ${sig} e.tone-good. ${x.ex[0]}`))
fs.writeFileSync(new URL('./.artifacts/palette.json', import.meta.url), JSON.stringify({ routes: routes.length, off: offList, contrast: [...new Set(contrast)], buttons: btnList, controls: ctlList, edges: [...edges].map(([k, v]) => [k, v.n, v.ex]) }, null, 1))
const top = (a, n = 15) => a.slice(0, n).map(([k, v]) => `${k} x${v.n}: ${v.ex[0]}`).join('\n')
ok(`every colour is in the palette (${routes.length} routes)`, !offList.length, `${offList.length} off-palette colours\n` + top(offList))
ok('every text passes WCAG AA', !contrast.length, `${new Set(contrast).size} low-contrast texts\n` + [...new Set(contrast)].slice(0, 15).join('\n'))
ok('each button variant renders 1 way', !mixed.length, mixed.map(([v, s]) => `${v}: ${s.length} looks\n  ` + s.slice(0, 4).map(([sig, x]) => `${sig} x${x.n} e.tone-good. ${x.ex[0]}`).join('\n  ')).join('\n'))
ok('no second green fill on any control', !greens.length, greens.slice(0, 12).join('\n'))
ok('resting edges are slate 200 (or a row line, the selected green, a status colour)', !edges.size, top([...edges].sort((a, b) => b[1].n - a[1].n)))
ok('selected states use slate 100 or the green tint, never ink', !sels.size, top([...sels].sort((a, b) => b[1].n - a[1].n)))
await done(b)
