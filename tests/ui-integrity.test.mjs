// UI integrity (23 Oct 2026), on every route at phone (375), tablet (768) and desktop (1440) widths:
//   1. no inline CSS: a style attribute may only set custom properties (--name), the runtime values a design-system class reads
//   2. no dead elements: every button, link and clickable-looking element does something
//   3. no horizontal page scroll, and nothing pokes past the screen edge outside a scrolling container
// Writes tests/.artifacts/ui-integrity.json. Run: node tests/ui-integrity.test.mjs [--only=375]
import fs from 'fs'
import { launch, page, go, wt, suite, ROUTES, ART } from './lib.mjs'
const { ok, done } = suite('ui-integrity')
const EXTRA = ['/knowledge', '/tokens', '/plays', '/journeys', '/files', '/cycle', '/autofill', '/calls', '/preferences', '/chats', '/welcome', '/settings/plugins']
const routes = [...new Set([...ROUTES, ...EXTRA])].filter(r => !/^\/(signin|invite)/.test(r))
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7)
const SIZES = [[375, 812], [768, 1024], [1440, 900]].filter(([w]) => !only || String(w) === only)

function scan() {
  const out = { inline: [], dead: [], overflow: [] }
  const name = el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '') + ` "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}"`
  // 1. inline style: only custom properties
  for (const el of document.querySelectorAll('[style]')) {
    const bad = [...el.style].filter(p => !p.startsWith('--'))
    if (bad.length) out.inline.push(name(el) + ' ' + bad.join(','))
  }
  // 2. dead elements
  const props = el => { const k = Object.keys(el).find(x => x.startsWith('__reactProps$')); return k ? el[k] : null }
  const acts = ['onClick', 'onMouseDown', 'onPointerDown', 'onKeyDown', 'onChange', 'onSubmit', 'onMouseEnter', 'onFocus']
  const handled = el => { for (let e = el, i = 0; e && i < 5; e = e.parentElement, i++) { const p = props(e); if (p && acts.some(a => typeof p[a] === 'function')) return true } return false }
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
  const cands = new Set([...document.querySelectorAll('button, a, [role=button], [role=tab], [role=menuitem], [role=link], [role=option], [role=switch], [role=checkbox], [role=radio]')])
  // A pointer cursor counts where it starts (children inherit it), and outside native controls.
  const ptr = el => getComputedStyle(el).cursor === 'pointer'
  for (const el of document.querySelectorAll('body *')) if (ptr(el) && !(el.parentElement && ptr(el.parentElement)) && !el.closest('button, a, label, summary, input, select, textarea, [role]')) cands.add(el)
  // A card can be clicked through a control inside it (a stretched button): that counts as handled.
  const inner = el => [...el.querySelectorAll('button, a[href], [role=button]')].some(x => handled(x) || x.matches('a[href]'))
  for (const el of cands) {
    if (!visible(el) || el.disabled || el.getAttribute('aria-disabled') === 'true') continue
    if (el.matches('a[href]') || el.closest('summary, label') || el.matches('[type=submit]') && el.closest('form')) continue
    if (el.matches('[role=option]') && el.closest('[role=listbox]') && handled(el.closest('[role=listbox]'))) continue
    if (!handled(el) && !(el.matches('div, span, li, section, article') && inner(el))) out.dead.push(name(el))
  }
  // 3. overflow
  const vw = innerWidth
  if (document.documentElement.scrollWidth > vw + 1) out.overflow.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px wide`)
  const clipped = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll|hidden|clip)/.test(s.overflowX) || s.position === 'fixed') return true } return false }
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || el.closest('[aria-hidden=true], .demo-stage')) continue
    const r = el.getBoundingClientRect()
    if ((r.right > vw + 1 || r.left < -1) && !clipped(el) && getComputedStyle(el).position !== 'fixed') { out.overflow.push(name(el) + ` x ${Math.round(r.left)}..${Math.round(r.right)}`); if (out.overflow.length > 8) break }
  }
  return out
}

const b = await launch(), report = {}
for (const [w, h] of SIZES) {
  const p = await page(b, w, h)
  for (const r of routes) {
    await go(p, r, 500)
    const res = await p.evaluate(scan)
    for (const k of Object.keys(res)) for (const x of res[k]) ((report[k] ||= {})[x] ||= []).push(`${w} ${r}`)
  }
  await p.close()
}
fs.writeFileSync(ART + 'ui-integrity.json', JSON.stringify(report, null, 1))
const show = k => Object.entries(report[k] || {}).slice(0, 25).map(([x, where]) => `  ${x}  (${where.length}x, e.tone-good. ${where[0]})`).join('\n')
ok(`no inline CSS other than --variables (${routes.length} routes x ${SIZES.length} widths)`, !Object.keys(report.inline || {}).length, show('inline'))
ok('no dead buttons, links or clickable elements', !Object.keys(report.dead || {}).length, show('dead'))
ok('nothing scrolls sideways or pokes past the screen edge', !Object.keys(report.overflow || {}).length, show('overflow'))
await done(b)
