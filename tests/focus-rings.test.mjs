// Focus rings (26 Oct 2026, Mothi: a field inside the Ask pill and every table edit field showed a box inside a box).
// The rule (styles/focus.css): 1 ring per control. A field inside a box shows no ring; the box shows it.
// On every route at 1440, each visible text field, select and textarea is focused, then:
//   1. double: the field draws a ring AND 1 of its 3 nearest ancestors starts drawing one too
//   2. hidden: an ancestor draws its ring as an inset shadow while the field, with a background, covers it (the ring shows as side bars)
// Table cells are opened for editing (double click) on the CRM lists, since their editors only exist while editing.
// Run: node tests/focus-rings.test.mjs (BASE defaults to the dev server).
import { ROUTES, go, launch, page, suite, wt } from './lib.mjs'

const { ok, done } = suite('focus-rings')
const b = await launch(), p = await page(b, 1440)
await go(p, '/home', 900)

// In the page: focus each field and compare its own and its ancestors' ring before and after.
const probe = () => {
  const ring = e => { const c = getComputedStyle(e); return [c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 ? c.outlineColor + c.outlineWidth : '', c.boxShadow, c.borderTopColor].join('|') }
  const own = (before, after) => before !== after
  const name = e => (e.tagName + '.' + String(e.className || '').trim().split(/\s+/).slice(0, 2).join('.')).slice(0, 60)
  const fields = [...document.querySelectorAll('input, select, textarea')].filter(e => e.checkVisibility() && !['checkbox', 'radio', 'file', 'hidden', 'range', 'color'].includes(e.type) && !e.disabled)
  const out = []
  for (const f of fields.slice(0, 40)) {
    const anc = []; let a = f.parentElement; for (let i = 0; i < 3 && a && a !== document.body; i++) { anc.push(a); a = a.parentElement }
    const fb = ring(f), ab = anc.map(ring)
    f.focus({ preventScroll: true })
    if (document.activeElement !== f) continue
    const fa = ring(f), aa = anc.map(ring)
    const fieldRing = own(fb, fa) && /(\d|px)/.test(getComputedStyle(f).outlineWidth + getComputedStyle(f).boxShadow) && (getComputedStyle(f).outlineStyle !== 'none' || getComputedStyle(f).boxShadow !== 'none')
    const boxIdx = aa.findIndex((x, i) => x !== ab[i])
    if (fieldRing && boxIdx >= 0) out.push('double: ' + name(f) + ' in ' + name(anc[boxIdx]))
    if (boxIdx >= 0) {
      const box = anc[boxIdx], bs = getComputedStyle(box).boxShadow, bg = getComputedStyle(f).backgroundColor
      const opaque = bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)
      if (/inset/.test(bs) && getComputedStyle(box).outlineStyle === 'none' && opaque && f.getBoundingClientRect().height >= box.getBoundingClientRect().height - 6) out.push('hidden: ' + name(f) + ' covers the ring of ' + name(box))
    }
    f.blur()
  }
  return out
}

const bad = []
for (const r of ROUTES) {
  await go(p, r, 400)
  for (const x of await p.evaluate(probe)) bad.push(r + ' ' + x)
}
// Table editors: open each editable cell in the first row, then probe.
for (const r of ['/crm/deals', '/crm/companies', '/crm/people']) {
  await go(p, r, 600)
  const n = await p.evaluate(() => document.querySelectorAll('.record-table tbody tr:first-child td').length)
  for (let i = 1; i < n; i++) {
    const res = await p.evaluate(async i => {
      const td = document.querySelectorAll('.record-table tbody tr:first-child td')[i]; if (!td) return []
      td.click(); await new Promise(r => setTimeout(r, 80)); td.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); await new Promise(r => setTimeout(r, 200))
      const f = document.activeElement; if (!f || !td.contains(f) || !/INPUT|SELECT|TEXTAREA/.test(f.tagName)) return []
      const cs = getComputedStyle(f), tcs = getComputedStyle(td), out = []
      const fieldRing = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'
      const cellRing = (tcs.outlineStyle !== 'none' && parseFloat(tcs.outlineWidth) > 0) || tcs.boxShadow !== 'none'
      if (fieldRing && cellRing) out.push('double: cell ' + i)
      if (!cellRing && !fieldRing) out.push('no ring: cell ' + i)
      if (/inset/.test(tcs.boxShadow) && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) out.push('hidden: cell ' + i)
      f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); f.blur()
      return out
    }, i)
    for (const x of res) bad.push(r + ' ' + x)
    await wt(60)
  }
}
const list = [...new Set(bad)]
ok(`1 focus ring per field: no double rings (${ROUTES.length} routes, 3 tables)`, !list.some(x => / double:/.test(x)), list.filter(x => / double:/.test(x)).slice(0, 15).join('\n'))
ok('no ring hidden under its own field (box in a box)', !list.some(x => / hidden:/.test(x)), list.filter(x => / hidden:/.test(x)).slice(0, 15).join('\n'))
ok('every table editor shows a ring', !list.some(x => / no ring:/.test(x)), list.filter(x => / no ring:/.test(x)).slice(0, 15).join('\n'))
await done(b)
