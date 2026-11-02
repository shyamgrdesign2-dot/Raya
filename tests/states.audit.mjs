// Interaction state audit (22 Oct 2026): for every route at 1440, every visible button-like control is grouped by its class signature.
// For each group it checks: the rest look is the same across instances (bg, border, text colour, radius, height, font), and hovering changes
// something visible (bg, border or text colour). Reports groups that break either rule. Run: BASE=http://localhost:5175/ node tests/states.audit.mjs
import fs from 'fs'
import { launch, page, go, wt, ROUTES, ART } from './lib.mjs'
const b = await launch(), p = await page(b, 1440, 900)
const groups = {}
const SEL = 'main button, main [role=button], main [role=tab], main a.btn, .side button, .menu button'
for (const r of ROUTES.filter(x => !/signin|invite/.test(x))) {
  await go(p, r, 400)
  const n = await p.evaluate(sel => { const els = [...document.querySelectorAll(sel)].filter(e => e.checkVisibility() && !e.disabled && e.getBoundingClientRect().width > 8); els.forEach((e, i) => e.setAttribute('data-aud', i)); return els.length }, SEL)
  for (let i = 0; i < Math.min(n, 60); i++) {
    const h = await p.$(`[data-aud="${i}"]`); if (!h) continue
    const look = () => h.evaluate(e => { const c = getComputedStyle(e); return { bg: c.backgroundColor, bd: c.borderTopColor + ' ' + c.borderTopWidth, fg: c.color, r: c.borderTopLeftRadius, h: Math.round(e.getBoundingClientRect().height), f: c.fontSize + '/' + c.fontWeight, sh: c.boxShadow.slice(0, 30), td: c.textDecorationLine + " " + c.textDecorationColor } })
    const sig = await h.evaluate(e => { const cls = ((e.className || '') + '').split(/\s+/).filter(c => c && !/^(on|grow|min0|clip|row|gap\d+|mt\d+|sm|lg)$/.test(c)).sort().join('.'); return (e.tagName.toLowerCase() + (cls ? '.' + cls : '')).slice(0, 48) })
    // Skip a control covered by an open panel or dialog: a real pointer cannot hover it either.
    if (!(await h.evaluate(e => { const r = e.getBoundingClientRect(), x = e.ownerDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (x === e || e.contains(x)) }))) continue
    const rest = await look()
    let hov = null
    try { await h.hover(); await wt(180); hov = await look(); await p.mouse.move(2, 2) } catch {}
    const g = groups[sig] = groups[sig] || { n: 0, looks: new Set(), noHover: 0, ex: r }
    g.n++; g.looks.add(JSON.stringify({ bg: rest.bg, bd: rest.bd, fg: rest.fg, r: rest.r, h: rest.h, f: rest.f }))
    if (hov && hov.bg === rest.bg && hov.bd === rest.bd && hov.fg === rest.fg && hov.sh === rest.sh && hov.td === rest.td) g.noHover++
  }
}
const out = Object.entries(groups).map(([k, g]) => ({ k, n: g.n, looks: g.looks.size, noHover: g.noHover, ex: g.ex, sample: [...g.looks].slice(0, 2) }))
fs.writeFileSync(ART + 'states-audit.json', JSON.stringify(out, null, 1))
const bad = out.filter(x => x.looks > 1 || x.noHover > 0).sort((a, z) => z.n - a.n)
console.log(`${out.length} control types, ${bad.length} with an issue`)
for (const x of bad.slice(0, 60)) console.log(`${x.n}x ${x.k}  looks=${x.looks} noHover=${x.noHover}  e.tone-good. ${x.ex}`)
await b.close()
