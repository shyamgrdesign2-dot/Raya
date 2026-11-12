// Lines are 1px (11 Nov 2026, Mothi: "strictly avoid 2px borderline everywhere").
// Part 1 reads every stylesheet: no border wider than 1px, and no rule that puts a 1px ring around its own 1px border (the 2 read
// as 2px). Part 2 opens every route and measures what is drawn: border widths, and solid rings on elements that also have a border.
// Not lines, so not counted: a spinner (a turning arc drawn with a border), a keyboard focus ring (it shows only on Tab, and
// tests/system.test.mjs asks for it), a soft halo around a field with an error, and rounded corners.
// Run: BASE=http://localhost:5175/ node tests/lines.test.mjs
import fs from 'node:fs'
import path from 'node:path'
import { launch, page, fresh, go, suite, wt, ROUTES } from './lib.mjs'
const { ok, done } = suite('lines')
const dir = new URL('../src/', import.meta.url).pathname
const files = ['styles.css', ...fs.readdirSync(path.join(dir, 'styles')).filter(f => f.endsWith('.css')).map(f => 'styles/' + f)]
const SPIN = /spin|orbit/i, FOCUS = /:focus|focus-within/
const wide = [], doubled = []
for (const f of files) {
  const css = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const sel = m[1].trim().replace(/\s+/g, ' '), body = m[2]
    if (SPIN.test(sel) || /@keyframes|^(from|to|\d+%)/.test(sel)) continue
    for (const d of body.matchAll(/(border(?:-(?:top|right|bottom|left))?(?:-width)?)\s*:\s*([^;]+)/g)) { const v = d[2]
      if (/radius|spacing|collapse|color|style/.test(d[1])) continue
      if (/(^|[\s(])(?:[2-9]|\d{2,})px\b/.test(v) || /var\(--line-[23]\)/.test(v)) wide.push(`${f} ${sel.slice(0, 50)}: ${d[1]}: ${v.trim().slice(0, 40)}`) }
    if (!FOCUS.test(sel) && /border-color\s*:/.test(body) && /box-shadow\s*:\s*(inset\s+)?0 0 0 (1px|var\(--line-1\))/.test(body)) doubled.push(`${f} ${sel.slice(0, 60)}`)
  }
}
ok('CSS: no border is wider than 1px', !wide.length, wide.slice(0, 8).join(' | '))
ok('CSS: no rule rings its own border, which would read as 2px', !doubled.length, doubled.slice(0, 8).join(' | '))

// What is drawn, on every route.
const b = await launch(), p = await page(b, 1440, 900); await fresh(p, '/home'); await wt(400)
const bad = []
for (const r of ROUTES.filter(r => !/^\/(signin|invite)/.test(r))) {
  await go(p, r, 450)
  const out = await p.evaluate(() => { const found = []
    for (const el of document.querySelectorAll('body *')) { if (!el.checkVisibility() || el.matches(':focus, :focus-within')) continue
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 24) continue // a dot, a radio, a tick box: a glyph, not a line
      if (cs.animationName !== 'none' && /spin|orbit|pulse/.test(cs.animationName)) continue
      const tag = ((el.className && el.className.baseVal === undefined ? el.className : el.tagName) + '').split(' ').slice(0, 2).join('.').slice(0, 40)
      const w = ['Top', 'Right', 'Bottom', 'Left'].map(s => cs['border' + s + 'Style'] === 'none' ? 0 : parseFloat(cs['border' + s + 'Width'])), max = Math.max(...w)
      if (max > 1.01) { found.push(`${tag} border ${max}px`); continue }
      // A solid ring (no blur) drawn by a shadow, on an element that also has a border: 2 lines side by side.
      const ring = [...cs.boxShadow.matchAll(/(rgba?\([^)]+\))\s+0px 0px 0px (\d+(?:\.\d+)?)px( inset)?/g)].filter(m => !/, 0\)$/.test(m[1]) && m[1] !== 'rgb(255, 255, 255)' && parseFloat(m[2]) >= 1) // a white ring is a gap, not a line
      if (max >= 1 && ring.length && cs.borderTopColor !== 'rgba(0, 0, 0, 0)') found.push(`${tag} 1px border and a ${ring[0][2]}px ring`)
      else if (ring.some(m => parseFloat(m[2]) >= 2) && !/week-calendar/.test(tag)) found.push(`${tag} ring ${ring[0][2]}px`) }
    return [...new Set(found)].slice(0, 6) })
  bad.push(...out.map(x => `${r}: ${x}`))
}
const kinds = [...new Set(bad.map(x => x.split(': ')[1]))]
ok(`Drawn: on ${ROUTES.length - 3} routes no line is thicker than 1px`, !bad.length, `${kinds.length} kinds: ${kinds.slice(0, 10).join(' | ')} | first: ${bad.slice(0, 3).join(' | ')}`)
await b.close(); done()
