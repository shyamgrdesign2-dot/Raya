// Design system alignment of the onboarding, step by step (11 Nov 2026, Mothi: "test for design system alignment with padding etc").
// tests/system.test.mjs checks every route as it opens. The onboarding is 1 route with many states, so this suite walks the states
// and applies the same rules to each one, at 1440 and at 375. Same thresholds as system.test.mjs, so the 2 suites cannot disagree:
//   Spacing    every padding, margin and gap is a multiple of 4 (1 and 2px hairlines aside; a 24, 32 or 40px control's own padding aside).
//   Type       every text is on the scale: 12/16, 14/20, 16/24, 20/28, at the weights that size allows.
//   Icons      16, 20 or 24px.
//   Controls   32px tall or more, 12px radius. Inline links and checkboxes aside.
//   Contrast   every text 3:1 or more against what is behind it.
//   Lines      at most 3 divider lines outside tables.
//   No inline  no element carries a style of its own (CSS variables set by the app aside).
//   Rhythm     the thread's blocks are spaced by the column's gap and nothing else.
//   Alignment  Raya's blocks share 1 left edge; your messages share 1 right edge; the box and the nudges sit inside the column's width.
//   Fit        nothing is wider than the screen, and nothing in main is cut off at its right.
//   Targets    every control you tick or press is 32px or more on its short side, and every text link has a tap area 38px tall or more.
//   Focus      Tab shows a visible ring on every stop.
// Run: BASE=http://localhost:5175/ node tests/build-system.test.mjs
import { launch, page, fresh, go, suite, wt } from './lib.mjs'
const { ok, done } = suite('build-system')
const b = await launch()
// Sample files to drop in: a text doc, a sheet, and 2 that cannot be read (the image and the PDF are 4 bytes each, not real ones).
const DROP = new URL('./fixtures/drop', import.meta.url).pathname
const RULES = ['spacing', 'type', 'icons', 'controls', 'contrast', 'lines', 'inline', 'rhythm', 'alignment', 'fit', 'targets', 'focus']
const bad = Object.fromEntries(RULES.map(k => [k, []])), seen = []
let broke = []

const audit = (p, label) => p.evaluate(label => {
  const out = { spacing: [], type: [], icons: [], controls: [], contrast: [], lines: [], inline: [], rhythm: [], alignment: [], fit: [], targets: [] }
  const tag = el => ((el.className && el.className.baseVal === undefined ? el.className : el.tagName) + '').split(' ')[0].slice(0, 28)
  const name = el => tag(el) + ':' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 18)
  const main = document.querySelector('main'), all = [...main.querySelectorAll('*')].filter(el => el.getBoundingClientRect().width)
  // Spacing, as system.test.mjs: a margin set to auto by any matching rule is not spacing; a 24, 32 or 40px control derives its padding.
  const autoM = (el, side) => { for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules } catch { continue } const walk = R => { for (const r of R) { if (r.cssRules && !r.selectorText) { if (walk(r.cssRules)) return true } else if (r.selectorText && /auto/.test(r.style.getPropertyValue('margin-' + side) || r.style.getPropertyValue('margin')) && el.matches(r.selectorText)) return true } return false }; if (walk(rs)) return true } return false }
  for (const el of all) { const cs = getComputedStyle(el), h = el.getBoundingClientRect().height
    const derived = k => (k === 'paddingTop' || k === 'paddingBottom') && [24, 32, 40].includes(Math.round(h)) && Math.abs(parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.lineHeight) - h) <= 1
    for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) { const v = parseFloat(cs[k])
      if (v && Math.abs(v) > 2 && Math.abs(v) % 4 && !derived(k) && !(k.startsWith('margin') && autoM(el, k === 'marginTop' ? 'top' : 'bottom'))) out.spacing.push(`${tag(el)} ${k} ${v}`) } }
  // Type scale.
  const SCALE = { 12: [16, [400, 600]], 14: [20, [400, 500, 600]], 16: [24, [400, 600]], 20: [28, [600]] }
  for (const el of all) { if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !el.checkVisibility() || /avatar|face|sr-only|logo-tile/i.test(el.className)) continue
    const cs = getComputedStyle(el), fs = Math.round(parseFloat(cs.fontSize)), lh = Math.round(parseFloat(cs.lineHeight)), fw = +cs.fontWeight, s = SCALE[fs]
    if (!s || s[0] !== lh || !s[1].includes(fw)) out.type.push(`${name(el)} ${fs}/${lh}/${fw}`) }
  // Icons. The laid-out size, not the drawn one: the step Raya is on pulses its icon, and a scaled box would read as 9 to 13px.
  for (const g of main.querySelectorAll('.icon-glyph')) { const w = g.offsetWidth; if (w && ![16, 20, 24].includes(w)) out.icons.push(`${tag(g.parentElement)} ${w}px`) }
  // Controls: height and radius. Contrast: every text node.
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [R, G, B] = m.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * R + .7152 * G + .0722 * B }
  const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .5)) return c; el = el.parentElement } return 'rgb(248,247,247)' }
  for (const el of main.querySelectorAll('button, [role=tab], a.btn, select, .select-button')) { if (!el.checkVisibility() || el.disabled) continue
    const rc = el.getBoundingClientRect(), cs = getComputedStyle(el); if (rc.width < 2) continue
    const inline = el.matches('.link-button, .pill-x, .pill-plus, .toggle') || cs.display === 'inline'
    if (rc.height < 31.5 && !inline) out.controls.push(`${name(el)} h${Math.round(rc.height)}`)
    if (el.matches('.btn, .icon-button, .send') && cs.borderTopLeftRadius !== '12px') out.controls.push(`${name(el)} radius ${cs.borderTopLeftRadius}`) }
  for (const el of all) { if (!el.checkVisibility() || el.closest('[disabled], [aria-disabled=true], .sr-only') || /avatar|face|logo-tile/i.test(el.className)) continue
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    const cs = getComputedStyle(el); if (+cs.opacity === 0) continue
    const a = lum(cs.color), c = lum(bgOf(el)), cr = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (cr < 3) out.contrast.push(`${name(el)} ${cr.toFixed(2)}`) }
  // Divider lines.
  { const ys = new Set(), who = []; for (const el of all) { const r = el.getBoundingClientRect(); if (r.width < 160 || !r.height || el.closest('table, .data-table, [role="grid"], [data-ranked], .modal, [role="dialog"]')) continue
      const cs = getComputedStyle(el); if (['Left', 'Right'].every(s => parseFloat(cs['border' + s + 'Width']) > 0)) continue
      for (const s of ['Top', 'Bottom']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') { const y = Math.round(s === 'Top' ? r.top : r.bottom); if (!ys.has(y)) { ys.add(y); who.push(tag(el)) } } }
    if (ys.size > 3) out.lines.push(`${ys.size} lines: ${who.join(', ')}`) }
  // No inline styles: only CSS variables, which the app sets for run-time numbers.
  for (const el of all) for (let i = 0; i < el.style.length; i++) if (!el.style[i].startsWith('--')) out.inline.push(`${tag(el)} ${el.style[i]}`)
  // Rhythm and alignment, in the conversation.
  const col = main.querySelector('.thread-col'), foot = main.querySelector('.chat-foot')
  if (col) { const kids = [...col.children].filter(el => el.getBoundingClientRect().height > 0), gap = parseFloat(getComputedStyle(col).rowGap), C = col.getBoundingClientRect(), padL = parseFloat(getComputedStyle(col).paddingLeft), padR = parseFloat(getComputedStyle(col).paddingRight)
    for (let i = 1; i < kids.length; i++) { const d = Math.round(kids[i].getBoundingClientRect().top - kids[i - 1].getBoundingClientRect().bottom); if (Math.abs(d - gap) > 1) out.rhythm.push(`${tag(kids[i - 1])} to ${tag(kids[i])}: ${d}px, the column's gap is ${gap}px`) }
    for (const el of kids) { const r = el.getBoundingClientRect(), mine = el.matches('.bubble, .bubble-wrap')
      if (mine ? Math.abs(r.right - (C.right - padR)) > 1 : Math.abs(r.left - (C.left + padL)) > 1) out.alignment.push(`${tag(el)} ${mine ? 'right ' + Math.round(C.right - padR - r.right) : 'left ' + Math.round(r.left - C.left - padL)}px off the column`)
      if (r.right > C.right - padR + 1) out.alignment.push(`${tag(el)} runs ${Math.round(r.right - C.right + padR)}px past the column`) }
    // Inside a block: every direct child starts at the block's left edge.
    for (const blk of col.querySelectorAll(':scope > .answer')) for (const el of blk.querySelectorAll(':scope > *, :scope > .stack16 > *')) { const r = el.getBoundingClientRect(); if (r.width && Math.abs(r.left - blk.getBoundingClientRect().left) > 1) out.alignment.push(`${tag(el)} in a reply starts ${Math.round(r.left - blk.getBoundingClientRect().left)}px in`) }
    if (foot) { const box = foot.querySelector('.composer')?.getBoundingClientRect(), chips = foot.querySelector('.agent-chat-chips')?.getBoundingClientRect(), W = C.width - padL - padR
      if (box && (Math.abs(box.left - (C.left + padL)) > 1 || Math.abs(box.width - W) > 1)) out.alignment.push(`the box is ${Math.round(box.width)}px at ${Math.round(box.left)}, the column is ${Math.round(W)}px at ${Math.round(C.left + padL)}`)
      if (chips && (chips.left < C.left + padL - 1 || chips.right > C.right - padR + 1)) out.alignment.push('the nudges run outside the column') } }
  else { const hero = main.querySelector('.hero'); if (hero) { const mid = x => { const r = x.getBoundingClientRect(); return r.left + r.width / 2 }, H = mid(hero)
    for (const el of hero.children) if (el.getBoundingClientRect().width && Math.abs(mid(el) - H) > 1) out.alignment.push(`${tag(el)} is ${Math.round(mid(el) - H)}px off the centre line`) } }
  // Targets: anything ticked or pressed, checkboxes included. A bare 16px checkbox fails here even though the control rule lets it by.
  for (const el of main.querySelectorAll('button, input[type=checkbox], input[type=radio], [role=checkbox], [role=radio]')) { if (!el.checkVisibility() || el.disabled) continue
    const r = el.getBoundingClientRect(), link = el.matches('.link-button'), side = Math.round(link ? r.height : Math.min(r.width, r.height)); if (side && side < (link ? 38 : 32)) out.targets.push(`${name(el)} ${side}px`) }
  // Fit.
  if (document.documentElement.scrollWidth > innerWidth + 1) out.fit.push(`the page is ${document.documentElement.scrollWidth}px wide on a ${innerWidth}px screen`)
  const M = main.getBoundingClientRect(); for (const el of all) { if (!el.checkVisibility() || el.closest('.sr-only')) continue; const r = el.getBoundingClientRect(); if (r.right > M.right + 1 && r.width < M.width + 40) { out.fit.push(`${name(el)} runs ${Math.round(r.right - M.right)}px past the right edge`); break } }
  return { label, out, n: all.length }
}, label)

// Tab through the stops in main: each shows a 2px outline, a ring, or the focus border (the rule in system.test.mjs).
async function focusRing(p, label) {
  await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('main')?.focus() })
  for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab')
    const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || !e.closest('main')) return null; const pr = document.createElement('i'); pr.style.setProperty('color', 'var(--field-focus-border)'); document.body.appendChild(pr); const ff = getComputedStyle(pr).color; pr.remove(); let vis = false
      for (let el = e, k = 0; el && k < 3 && !vis; el = el.parentElement, k++) { const cs = getComputedStyle(el); vis = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || /0px 0px 0px [23]px/.test(cs.boxShadow) || cs.boxShadow.includes('inset 0px 0px 0px 2px') || ['rgb(5, 166, 77)', 'rgb(2, 131, 59)', ff].includes(cs.borderTopColor) }
      return vis ? true : ((e.className || e.tagName) + '').slice(0, 24) + ':' + (e.textContent || '').trim().slice(0, 14) })
    if (f === null) break; if (f !== true) bad.focus.push(`${label} ${f}`) }
}

for (const w of [1440, 375]) {
  const p = await page(b, w, 900); await fresh(p, '/build'); await wt(700)
  const press = async (scope, re) => { await p.evaluate((c, r) => [...document.querySelectorAll(c + ' button')].find(x => new RegExp(r).test(x.textContent.trim()))?.click(), scope, re); await wt(450) }
  const settle = async () => { for (let i = 0; i < 40; i++) { if (!(await p.evaluate(() => /Building ·/.test(document.querySelector('.thread-col')?.innerText || '')))) return; await wt(150) } }
  const step = async name => { const label = `${w} ${name}`, r = await audit(p, label); seen.push(`${label} (${r.n})`); for (const k of Object.keys(r.out)) bad[k].push(...r.out[k].map(x => `${label}: ${x}`)); await focusRing(p, label) }
  await step('research, before anything is asked')
  await press('.thread-col', '^Not quite$')
  await step('start')
  await p.click('main textarea'); await p.keyboard.type('We sell per seat software. Mostly inbound.'); await p.keyboard.press('Enter'); await wt(700)
  await step('question, 1 answer')
  await press('.thread-col', 'A small team'); await press('.thread-col', '^Continue$')
  await press('.thread-col', 'Failed payments'); await press('.thread-col', 'Renewals that come')
  await step('question, several answers, 2 ticked')
  await press('.thread-col', '^Continue$')
  await step('the setup and its card')
  await p.evaluate(() => document.querySelector('.thread-col .choice[role=checkbox]')?.click()); await wt(300)
  await step('1 change unticked')
  await p.evaluate(() => document.querySelector('.thread-col .choice[role=checkbox]')?.click()); await wt(300)
  await press('.thread-col', '^Build it$'); await wt(120)
  await step('building')
  await settle(); await wt(300)
  await step('built, with nudges')
  await press('.chat-foot', '^Bring my data$')
  await p.evaluate(() => { const el = document.querySelector('.chat-foot textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, 'Name,Email,Plan\nJane Doe,jane@yourco.com,Pro\nRavi K,ravi@yourco.com,Starter'); el.dispatchEvent(new Event('input', { bubbles: true })) }); await wt(200); await p.click('.chat-foot .send'); await wt(600)
  await step('a sheet read')
  await press('.thread-col', '^Not now$')
  await step('put off')
  await press('main', '^Start again$')
  { const input = await p.$('main .composer input[type=file]'); await input.uploadFile(...['how-we-sell.md', 'pricing-page.png', 'deck.pdf'].map(x => `${DROP}/${x}`)); await wt(500); await p.click('main .composer .send'); await wt(700) }
  await step('files dropped: a doc, an image, a PDF')
  await press('main', '^Start again$'); await press('main', '^SDR$')
  await step('start, as an SDR')
  await press('main', 'Free trials'); await wt(500)
  await step('SDR, needs an admin')
  /* Can this suite fail? Break 5 things on purpose and audit once more. Each must be caught, or a pass above means nothing. */
  if (w === 1440) { await p.evaluate(() => { const col = document.querySelector('.thread-col'), a = col.querySelector('.answer'), w = col.querySelector('.work')
      a.style.paddingLeft = '5px'; a.style.fontSize = '13px'; w.style.marginLeft = '10px'; col.children[1].style.marginTop = '8px'; col.querySelector('.bubble').style.color = '#d9dde3' })
    const r = (await audit(p, 'broken')).out; broke = ['spacing', 'type', 'inline', 'alignment', 'rhythm', 'contrast'].filter(k => r[k].length) }
  await p.close()
}

const show = list => { const u = [...new Set(list)]; return u.slice(0, 8).join(' | ') + (u.length > 8 ? ` | and ${u.length - 8} more` : '') }
ok(`Walked ${seen.length} states at 2 widths`, seen.length === 26, seen.join(', '))
ok('Spacing: every padding, margin and gap is on the 4px grid', !bad.spacing.length, show(bad.spacing))
ok('Type: every text is on the scale', !bad.type.length, show(bad.type))
ok('Icons: 16, 20 or 24px', !bad.icons.length, show(bad.icons))
ok('Controls: 32px tall or more, 12px radius', !bad.controls.length, show(bad.controls))
ok('Contrast: every text 3:1 or more', !bad.contrast.length, show(bad.contrast))
ok('Lines: at most 3 divider lines', !bad.lines.length, show(bad.lines))
ok('No inline styles', !bad.inline.length, show(bad.inline))
ok('Rhythm: the thread is spaced by its gap and nothing else', !bad.rhythm.length, show(bad.rhythm))
ok('Alignment: 1 left edge for Raya, 1 right edge for you, the box and nudges inside the column', !bad.alignment.length, show(bad.alignment))
ok('Fit: nothing wider than the screen', !bad.fit.length, show(bad.fit))
ok('Targets: every control is 32px or more, and every text link has a 38px tap area', !bad.targets.length, show(bad.targets))
ok('Focus: Tab shows a ring on every stop', !bad.focus.length, show(bad.focus))
ok('The suite can fail: 6 rules each catch a fault put in on purpose', broke.join() === 'spacing,type,inline,alignment,rhythm,contrast', broke.join())
await b.close(); done()
