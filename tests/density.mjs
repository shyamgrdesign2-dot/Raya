// Text density (not a pass/fail suite): visible product words per route in the main pane at 1440, excluding user data (table bodies,
// what the user typed) and icon ligatures. Writes .artifacts/density-after.json and compares with tests/density-before.json
// (measured 18 Oct 2026 before the intuitive pass). `node tests/density.mjs shots` also saves 1440 and 390 screenshots.
import fs from 'fs'
import { launch, page, go, wt, fresh, newUser, ART } from './lib.mjs'
const shots = process.argv[2] === 'shots'
const IDS = { ':acc': '001RAYA00000001YDA', ':opp': '006RAYA00000001YDA', ':seq': 'seq_0000000000RAYASEED00000001', ':evt': '~EVRAYA000000014DA' }
const ROUTES = ['/home', '/brief', '/review', '/review?tab=approved', '/agents', '/agents/explore', '/agents/outbound', '/agents/runs', '/team/new', '/team/isha', '/team/sachin', '/team-thread', '/team-thread/new',
  '/accounts', '/accounts/:acc', '/contacts', '/sequences', '/sequences/:seq', '/opportunities', '/opportunities/:opp', '/settings/memory', '/sequences/seq_0000000000RAYASEED00000002',
  '/agents/new/outbound', '/agents/new/custom', '/agents/explore?a=renewals',
  '/settings', ...['profile', 'signin', 'team', 'connectors', 'notifications', 'org', 'access', 'mapping', 'rules', 'pause', 'audit', 'plans', 'billing', 'usage', 'privacy', 'support', 'sync', 'sending'].map(x => '/settings/' + x)]
const ALL = [...ROUTES.map(r => ['repeat', r]), ...['/home', '/agents', '/settings/connectors', '/review', '/brief', '/team-thread'].map(r => ['new', r]), ['out', '/signin'], ['out', '/invite/RAYADEMO']]
const count = p => p.evaluate(() => {
  const root = document.querySelector('main.main') || document.querySelector('.auth') || document.body
  const words = s => (s.match(/[A-Za-z0-9₹$][A-Za-z0-9'’.,:%₹$/-]*/g) || []).length
  const text = (el, w) => { const c = el.cloneNode(true); c.querySelectorAll('tbody, .bubble, textarea, input, script, style, svg, .icon-glyph').forEach(e => e.remove()); document.body.appendChild(c); c.style.cssText = `position:absolute;left:-99999px;top:0;width:${w}px`; const t = c.innerText; c.remove(); return t }
  const ov = [...document.querySelectorAll('.explore-panel, .drawer, .modal')].filter(e => !root.contains(e)).map(e => text(e, 480)).join('\n')
  return words(text(root, root.getBoundingClientRect().width)) + words(ov)
})
const slug = r => r.replace(/^\//, '').replace(/[/?=&:~]/g, '_') || 'root'
const b = await launch(), p = await page(b, 1440), m = shots ? await page(b, 390, 844) : null
const res = {}
let stage = null
for (const [s, r] of ALL) {
  if (s !== stage) {
    for (const pg of [p, m].filter(Boolean)) {
      if (s === 'repeat') await fresh(pg)
      if (s === 'new') await newUser(pg)
      if (s === 'out') { await fresh(pg); await pg.evaluate(() => { const x = JSON.parse(localStorage.getItem('raya_state_v1')); x.session = null; localStorage.setItem('raya_state_v1', JSON.stringify(x)) }) }
    }
    stage = s
  }
  const route = Object.entries(IDS).reduce((x, [k, v]) => x.replace(k, v), r)
  await go(p, route, 700)
  res[s + ' ' + r] = await count(p)
  if (shots) { await p.screenshot({ path: `${ART}after-${s}-${slug(r)}-1440.png` }); await go(m, route, 600); await m.screenshot({ path: `${ART}after-${s}-${slug(r)}-390.png` }) }
}
await b.close()
fs.writeFileSync(ART + 'density-after.json', JSON.stringify(res, null, 1))
const before = JSON.parse(fs.readFileSync(new URL('./density-before.json', import.meta.url)))
const keys = Object.keys(before), cut = k => 1 - (res[k] ?? 0) / before[k]
for (const k of keys) console.log(String(before[k]).padStart(5), String(res[k]).padStart(5), (Math.round(cut(k) * 100) + '%').padStart(5), k)
const sb = keys.reduce((t, k) => t + before[k], 0), sa = keys.reduce((t, k) => t + (res[k] || 0), 0)
console.log(`routes ${keys.length} · words ${sb} -> ${sa} · avg/screen ${Math.round(sb / keys.length)} -> ${Math.round(sa / keys.length)} · mean cut ${Math.round(keys.reduce((t, k) => t + cut(k), 0) / keys.length * 100)}% · total cut ${Math.round((1 - sa / sb) * 100)}%`)
