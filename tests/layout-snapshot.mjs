// Layout snapshot (9 Nov 2026, spacing on multiples of 8). Records every element's box on every route at 1440, and whether the page
// scrolls sideways, so a spacing change can be checked: which boxes moved, by how much, and nothing overflowing that did not before.
// Run: BASE=http://localhost:5175/ node tests/layout-snapshot.mjs <name>   -> tests/.artifacts/layout/<name>.json
// Compare: node tests/layout-snapshot.mjs --diff before after
import fs from 'fs'
import { launch, page, go, ROUTES, ART } from './lib.mjs'
const dir = ART + 'layout/'; fs.mkdirSync(dir, { recursive: true })
if (process.argv[2] === '--diff') {
  const [a, b] = process.argv.slice(3).map(n => JSON.parse(fs.readFileSync(dir + n + '.json', 'utf8')))
  let moved = 0, big = []
  const sizes = {}
  for (const r of Object.keys(a)) {
    if (!b[r]) continue
    if (!a[r].overflow && b[r].overflow) console.log('NEW SIDEWAYS SCROLL', r, b[r].overflow)
    for (const k of Object.keys(a[r].boxes)) {
      const x = a[r].boxes[k], y = b[r].boxes[k]; if (!y) continue
      const dw = y[2] - x[2], dh = y[3] - x[3]
      if (dw || dh) { moved++; const key = `w${dw > 0 ? '+' : ''}${dw} h${dh > 0 ? '+' : ''}${dh}`; sizes[key] = (sizes[key] || 0) + 1
        if (Math.abs(dw) > 16 || Math.abs(dh) > 16) big.push(`${r} ${k} ${x[2]}x${x[3]} -> ${y[2]}x${y[3]}`) }
    }
  }
  console.log(moved, 'boxes changed size'); console.log(Object.entries(sizes).sort((p, q) => q[1] - p[1]).slice(0, 15).map(([k, n]) => `${n} ${k}`).join('\n'))
  console.log(big.length, 'changed by more than 16px'); console.log(big.slice(0, 25).join('\n'))
  process.exit(0)
}
const b = await launch(), p = await page(b, 1440, 900)
const res = {}
for (const r of ROUTES) {
  await go(p, r, 500)
  res[r] = await p.evaluate(() => {
    const boxes = {}, path = el => { const a = []; for (let e = el; e && e !== document.body; e = e.parentElement) { const i = e.parentElement ? [...e.parentElement.children].indexOf(e) : 0; a.unshift(e.tagName.toLowerCase() + i) } return a.join('/') }
    for (const el of document.querySelectorAll('body *')) { if (el.closest('svg')) continue; const q = el.getBoundingClientRect(); if (!q.width && !q.height) continue
      boxes[path(el)] = [Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)] }
    const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth
    return { boxes, overflow: sw > cw ? `${sw} > ${cw}` : null }
  })
}
await b.close()
fs.writeFileSync(dir + process.argv[2] + '.json', JSON.stringify(res))
console.log(ROUTES.length, 'routes ->', dir + process.argv[2] + '.json')
