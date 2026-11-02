// Every hash route, repeat and new user, at 1440 and 390: 0 console errors, no horizontal scroll at 390, and no banned words
// (agent, OK, em dash, exclamation mark, reference-product names) in visible text, tooltips, labels or placeholders.
import { launch, page, go, wt, newUser, fresh, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('sweep')
const BAD = [/\bOK\b/, /—/, /!/, /\bGrok\b/i, /\bxAI\b/, /Mavis/i, /\bRox\b/, /Cashfree/i, /Super Agent/i]
const grab = p => p.evaluate(() => {
  const out = [document.body.innerText]
  document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => ['aria-label', 'title', 'placeholder'].forEach(a => e.getAttribute(a) && out.push(e.getAttribute(a))))
  return out.join('\n')
})
const hits = new Map()
const scan = (where, txt) => { for (const line of txt.split('\n')) for (const r of BAD) if (r.test(line) && !/<TBD/.test(line)) { const k = r + ' | ' + line.trim().slice(0, 120); if (!hits.has(k)) hits.set(k, where) } }
const b = await launch()
const over = []
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(b, w, h)
  for (const kind of ['repeat', 'new']) {
    if (kind === 'repeat') await fresh(p); else await newUser(p)
    for (const r of ROUTES) {
      await go(p, r, 450)
      scan(`${w} ${kind} ${r}`, await grab(p))
      if (w === 390 && await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) over.push(`${kind} ${r}`)
    }
    for (const lab of ["What's new", 'Help']) { await go(p, '/home', 300); await p.evaluate(l => [...document.querySelectorAll('.side-help')].find(x => (x.getAttribute('aria-label') || x.textContent).startsWith(l))?.click(), lab); await wt(300); scan(`${w} ${kind} ${lab}`, await grab(p)) }
  }
  await go(p, '/invite/RAYADEMO'); scan(w + ' invite', await grab(p))
  await p.close()
}
ok(`${ROUTES.length} routes x 2 users x 2 widths: no banned words`, hits.size === 0, [...hits].slice(0, 8).map(([k, v]) => v + ' ' + k).join('\n'))
ok('no horizontal scroll at 390', over.length === 0, over.join(', '))
await done(b)
