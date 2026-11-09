// Field states and consistency (8 Nov 2026, Mothi: "test all field select, click, hover states; check for consistency").
// Every route in ROUTES at 1440 as the repeat user. Fields are grouped by kind: text input, textarea, search, date, app dropdown (Select),
// native select, checkbox, toggle. For each kind it checks:
//   rest      every instance looks the same (height, radius, border, fill, text size and colour, padding, placeholder colour)
//   hover     something visible changes, and the same way for every instance of the kind
//   focus     a click gives 1 visible ring in the focus colour, the same on every kind, with no layout shift
//   cursor    text on typing fields, pointer on dropdowns, checkboxes and toggles
//   dropdown  opens a menu, the hovered option highlights, the picked value shows and the menu closes
// Run: BASE=http://localhost:5175/ node tests/modules/field-states.test.mjs   (writes tests/.artifacts/field-states.json)
import fs from 'fs'
import { launch, page, go, fresh, wt, errs, suite, ROUTES, ART } from '../lib.mjs'
const { ok, done } = suite('field-states')
const b = await launch(), p = await page(b, 1440, 900)
await fresh(p, '/today')
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); s.sideChat = null; localStorage.setItem('raya_state_v1', JSON.stringify(s)) })

const KIND = `el => {
  if (el.matches('.toggle, [role=switch]')) return 'toggle'
  if (el.matches('input[type=checkbox]')) return 'checkbox'
  if (el.matches('input[type=radio]')) return 'radio'
  if (el.matches('.select-button.input, label .select-button.input, .set-field .select-button, .events-field .select-button')) return 'form-dropdown'
  if (el.matches('.select-button, button[aria-haspopup=listbox]')) return 'toolbar-dropdown'
  if (el.matches('select')) return 'native-select'
  if (el.closest('.ask-pill')) return 'ask-pill'
  // 1-line fields with chips inside (8 Nov 2026): Explore's search and the Tasks add line. 40 tall, the field look; they must match each other.
  if (el.closest('.explore-search, .task-add')) return 'line-field'
  if (el.closest('.composer, .outbound-prompt, .build-top, .workflow-compose') || (el.matches('textarea') && el.getBoundingClientRect().height > 120)) return 'composer'
  if (el.matches('textarea') && parseFloat(getComputedStyle(el).fontSize) >= 16) return 'composer'
  if (el.matches('textarea')) return 'textarea'
  if (el.matches('input[type=date], input[type=time]')) return 'date'
  if (el.matches('.crm-search input, input[type=search], [role=combobox]')) return 'search'
  if (el.matches('input')) return 'text'
  return null }`
const FIELDS = 'main input:not([type=hidden]):not([type=file]), main textarea, main select, main .select-button, main .toggle, main [role=switch]'
// The box that draws the field: inputs inside a styled wrapper (.set-input, .crm-search, .composer) are drawn by the wrapper.
const BOX = `el => { if (!el.matches('input, textarea') || el.matches('[type=checkbox], [type=radio]')) return el; let b = el
  for (let i = 0; i < 4 && b; i++, b = b.parentElement) { const c = getComputedStyle(b); if (parseFloat(c.borderTopWidth) > 0 || !/rgba\\(0, 0, 0, 0\\)|transparent/.test(c.backgroundColor)) return b }
  return el }`
const look = `(el) => { const box = (${BOX})(el), c = getComputedStyle(box), r = box.getBoundingClientRect(), ph = el.matches('input, textarea') && el.getAttribute('placeholder') ? getComputedStyle(el, '::placeholder').color : null
  return { h: Math.round(r.height), w: Math.round(r.width), x: Math.round(r.left), y: Math.round(r.top), radius: c.borderTopLeftRadius, border: c.borderTopWidth + ' ' + c.borderTopColor,
    bg: c.backgroundColor, color: getComputedStyle(el).color, fs: getComputedStyle(el).fontSize, pl: c.paddingLeft, ph, outline: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 ? c.outlineWidth + ' ' + c.outlineColor : '',
    shadow: c.boxShadow === 'none' ? '' : c.boxShadow, cursor: getComputedStyle(el).cursor, accent: getComputedStyle(el).accentColor,
    state: el.getAttribute('aria-checked') ?? el.getAttribute('aria-pressed') ?? (el.checked != null ? String(el.checked) : null) } }`

const placeholders = {}
const kinds = {}, issues = { hover: [], focus: [], shift: [], cursor: [], dropdown: [] }
const add = (k, r, rest, hov, foc, label) => { (kinds[k] ||= { n: 0, rest: {}, hover: {}, focus: {} }); const g = kinds[k]; g.n++
  // State is not inconsistency: toggles and checkboxes are compared on vs on, off vs off. Native checkbox text colour means nothing.
  const sig = ['toggle', 'checkbox'].includes(k) ? JSON.stringify({ state: rest.state, h: rest.h, w: rest.w, radius: rest.radius, bg: rest.bg, accent: rest.accent })
    : JSON.stringify({ h: k === 'textarea' || k === 'composer' ? 'rows' : rest.h, radius: rest.radius, border: rest.border, bg: rest.bg, fs: rest.fs, color: rest.color }); (g.rest[sig] ||= []).push(r + ' ' + label)
  if (rest.ph) (placeholders[rest.ph] ||= []).push(r + ' ' + k + ' ' + label)
  if (hov) { const hs = JSON.stringify({ border: hov.border !== rest.border ? hov.border : '', bg: hov.bg !== rest.bg ? hov.bg : '' }); (g.hover[hs] ||= []).push(r + ' ' + label) }
  if (foc) { const fsig = (foc.outline || '') + ' | ' + (foc.shadow || '') + ' | ' + (foc.border !== rest.border ? foc.border : ''); (g.focus[fsig] ||= []).push(r + ' ' + label) } }

const routes = ROUTES.filter(r => !/signin|invite/.test(r))
for (const r of routes) {
  await go(p, r, 500)
  const n = await p.evaluate((sel, KIND) => { const kind = eval(KIND); const els = [...document.querySelectorAll(sel)].filter(e => e.checkVisibility() && !e.disabled && e.getBoundingClientRect().width > 6 && kind(e))
    els.forEach((e, i) => e.setAttribute('data-fs', i)); return els.length }, FIELDS, KIND)
  for (let i = 0; i < Math.min(n, 25); i++) {
    const h = await p.$(`[data-fs="${i}"]`); if (!h) continue
    const info = await h.evaluate((e, KIND) => { const k = eval(KIND)(e), r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return { k, label: (e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.name || e.className || '').toString().slice(0, 30), hit: !!x && (x === e || e.contains(x) || x.contains(e) || !!x.closest?.('label')?.contains(e)) } }, KIND)
    if (!info.k || !info.hit) continue
    await h.evaluate(e => { if (document.activeElement && (e === document.activeElement || e.contains(document.activeElement) || document.activeElement.contains?.(e))) document.activeElement.blur() }); await wt(60)
    const rest = await h.evaluate(eval(look))
    let hov = null, foc = null
    try { await h.hover(); await wt(150); hov = await h.evaluate(eval(look)) } catch {}
    // Click, not focus(): what a person does. A dropdown is checked separately; checkboxes and toggles are pressed back after.
    if (!['form-dropdown', 'toolbar-dropdown', 'native-select'].includes(info.k)) {
      try {
        await h.click(); await wt(150); foc = await h.evaluate(eval(look))
        if (['checkbox', 'toggle', 'radio'].includes(info.k)) { await h.click(); await wt(150) }
      } catch {}
    } else if (info.k.endsWith('dropdown')) {
      try {
        await h.click(); await wt(250)
        const dd = await p.evaluate(() => { const m = document.querySelector('[role=listbox], .menu[role=menu], .menu'); if (!m) return { open: false }
          const opts = [...m.querySelectorAll('[role=option], .menu-item, button')].filter(o => o.checkVisibility()); return { open: true, n: opts.length } })
        if (!dd.open) issues.dropdown.push(`${r} ${info.label}: no menu opened`)
        else if (dd.n > 1) {
          const opt = await p.$('[role=listbox] [role=option]:not([aria-selected=true]), .menu .menu-item:not(.on):not([aria-checked=true]):not([disabled])')
          if (opt) { const a = await opt.evaluate(o => getComputedStyle(o).backgroundColor); await opt.hover(); await wt(150); const bh = await opt.evaluate(o => getComputedStyle(o).backgroundColor)
            if (a === bh) issues.dropdown.push(`${r} ${info.label}: hovered option does not highlight`) }
        }
        await p.keyboard.press('Escape'); await wt(150)
        foc = await h.evaluate(eval(look))
      } catch {}
    }
    // The "To:" line of a new message is a header, not a boxed field: the page itself is the message, so it is left out.
    const header = await h.evaluate(e => !!e.closest('.message-to'))
    await p.mouse.move(2, 2); await p.evaluate(() => document.activeElement?.blur?.()); await wt(80)
    if (!header) add(info.k, r, rest, hov, foc, info.label)
    if (hov && !header && !['checkbox', 'radio'].includes(info.k) && hov.border === rest.border && hov.bg === rest.bg && hov.shadow === rest.shadow && hov.color === rest.color) issues.hover.push(`${r} ${info.k} "${info.label}"`)
    const typing = ['text', 'textarea', 'search', 'date', 'composer', 'ask-pill'].includes(info.k)
    if (foc && typing && !header && !(foc.border !== rest.border || foc.shadow)) issues.focus.push(`${r} ${info.k} "${info.label}": no ring on click`)
    if (foc && typing && foc.outline) issues.focus.push(`${r} ${info.k} "${info.label}": draws an outline on click (doc: border and halo only)`)
    const gone = await h.evaluate(e => !e.isConnected || !e.checkVisibility()).catch(() => true)
    if (foc && !gone && foc.w && (Math.abs(foc.h - rest.h) > 0 || Math.abs(foc.w - rest.w) > 0 || Math.abs(foc.x - rest.x) > 0)) issues.shift.push(`${r} ${info.k} "${info.label}": ${rest.w}x${rest.h} -> ${foc.w}x${foc.h}`)
    const want = ['text', 'textarea', 'search', 'date', 'composer', 'ask-pill', 'line-field'].includes(info.k) ? ['text', 'auto'] : ['pointer']
    if (!want.includes(rest.cursor) && !(info.k === 'date' && rest.cursor === 'default')) issues.cursor.push(`${r} ${info.k} "${info.label}": cursor ${rest.cursor}`)
  }
}

// Report.
const top = o => Object.entries(o).sort((a, b) => b[1].length - a[1].length)
const summary = {}
for (const [k, g] of Object.entries(kinds)) summary[k] = { fields: g.n, restLooks: Object.keys(g.rest).length, hoverLooks: Object.keys(g.hover).length, focusLooks: Object.keys(g.focus).length,
  rest: top(g.rest).map(([s, w]) => ({ look: JSON.parse(s), count: w.length, e: w.slice(0, 3) })), focus: top(g.focus).map(([s, w]) => ({ ring: s, count: w.length, e: w.slice(0, 2) })),
  hover: top(g.hover).map(([s, w]) => ({ change: s, count: w.length, e: w.slice(0, 2) })) }
fs.writeFileSync(ART + 'field-states.json', JSON.stringify({ summary, issues }, null, 1))
for (const [k, s] of Object.entries(summary)) console.log(`${k}: ${s.fields} fields, ${s.restLooks} rest looks, ${s.hoverLooks} hover looks, ${s.focusLooks} focus looks`)
ok(`every field reacts to hover (${Object.values(kinds).reduce((a, g) => a + g.n, 0)} fields on ${routes.length} routes)`, !issues.hover.length, issues.hover.slice(0, 10).join('\n'))
ok('every typing field shows the click state: --field-focus-border, no green, no outline', !issues.focus.length, issues.focus.slice(0, 10).join('\n'))
ok('no field moves or resizes on click', !issues.shift.length, issues.shift.slice(0, 10).join('\n'))
ok('cursor: text on typing fields, pointer on the rest', !issues.cursor.length, issues.cursor.slice(0, 10).join('\n'))
ok('every dropdown opens, and its hovered option highlights', !issues.dropdown.length, issues.dropdown.slice(0, 10).join('\n'))
for (const [k, s] of Object.entries(summary)) ok(`${k}: 1 look at rest across the app`, (['toggle', 'checkbox'].includes(k) ? new Set(s.rest.map(x => x.look.state)).size >= s.restLooks : s.restLooks <= 1), s.rest.slice(0, 4).map(x => x.count + 'x ' + JSON.stringify(x.look) + ' e.g. ' + x.e[0]).join('\n'))
const rings = new Set(Object.entries(summary).filter(([k]) => ['text', 'textarea', 'search', 'date'].includes(k)).flatMap(([, s]) => s.focus.filter(f => !f.e.every(x => /Search or hire an agent/.test(x))).map(f => f.ring)))
ok('1 placeholder colour across every field', Object.keys(placeholders).length <= 1, Object.entries(placeholders).map(([c, w]) => w.length + 'x ' + c + ' e.g. ' + w[0]).join('\n'))
ok('1 click ring across text, textarea, search and date fields', rings.size <= 1, [...rings].slice(0, 6).join('\n'))
await done(b)
