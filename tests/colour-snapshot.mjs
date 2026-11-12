// Colour snapshot (9 Nov 2026, colour-token cleanup). Records every element's resolved colours on every route, plus the 1440 sidebar and
// open menus, so a token refactor can be checked for "nothing changed" without screenshots.
// Run: BASE=http://localhost:5175/ node tests/colour-snapshot.mjs <name>   -> tests/.artifacts/colours/<name>.json
// Compare: node tests/colour-snapshot.mjs --diff before after
import fs from 'fs'
import { launch, page, go, ROUTES, ART } from './lib.mjs'
const dir = ART + 'colours/'; fs.mkdirSync(dir, { recursive: true })
if (process.argv[2] === '--diff') {
  const [a, b] = process.argv.slice(3).map(n => JSON.parse(fs.readFileSync(dir + n + '.json', 'utf8')))
  const out = {}; let n = 0
  for (const r of Object.keys(a)) { if (!b[r]) { console.log('missing route', r); continue }
    for (const k of Object.keys(a[r])) if (a[r][k] !== b[r][k]) { n++; const key = `${a[r][k]}  ->  ${b[r][k]}`; (out[key] ||= []).push(`${r} ${k}`) } }
  for (const [k, v] of Object.entries(out).sort((x, y) => y[1].length - x[1].length)) console.log(v.length, k, '\n    e.g.', v.slice(0, 3).join(' | '))
  console.log(n, 'changed values')
  process.exit(0)
}
const PROPS = ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'fill', 'stroke', 'box-shadow', 'text-decoration-color', 'background-image', 'caret-color']
const grab = () => p.evaluate(PROPS => {
  const out = {}, path = el => { const a = []; for (let e = el; e && e !== document.body; e = e.parentElement) { const i = e.parentElement ? [...e.parentElement.children].indexOf(e) : 0; a.unshift(e.tagName.toLowerCase() + i) } return a.join('/') }
  for (const el of document.querySelectorAll('body *')) { if (el.closest('svg') && el.tagName !== 'svg') continue
    const cs = getComputedStyle(el); const k = path(el); const v = PROPS.map(pr => cs.getPropertyValue(pr)).join('|'); out[k] = v }
  return out }, PROPS)
const b = await launch(), p = await page(b, 1440, 900)
const res = {}
for (const r of ROUTES) { await go(p, r, 500); res[r] = await grab() }
// Menus opened from the sidebar (it switches back to the light set inside them), and hovered sidebar rows.
for (const r of ['/home', '/settings']) {
  await go(p, r, 600)
  const n = await p.evaluate(() => document.querySelectorAll('aside.side button[aria-haspopup], aside.side button[aria-expanded]').length)
  for (let i = 0; i < n; i++) {
    await go(p, r, 400)
    const opened = await p.evaluate(i => { const btn = document.querySelectorAll('aside.side button[aria-haspopup], aside.side button[aria-expanded]')[i]; btn?.click(); return btn?.getAttribute('aria-label') || btn?.textContent.trim().slice(0, 30) }, i)
    await new Promise(x => setTimeout(x, 300)); res[`${r} menu ${i} ${opened}`] = await grab()
  }
  await go(p, r, 400)
  const rows = await p.$$('aside.side .nav-row')
  for (const [i, row] of rows.slice(0, 3).entries()) { await row.hover(); await new Promise(x => setTimeout(x, 150)); res[`${r} hover ${i}`] = await grab() }
}
await b.close()
fs.writeFileSync(dir + process.argv[2] + '.json', JSON.stringify(res))
console.log(ROUTES.length, 'routes,', Object.values(res).reduce((t, x) => t + Object.keys(x).length, 0), 'elements ->', dir + process.argv[2] + '.json')
