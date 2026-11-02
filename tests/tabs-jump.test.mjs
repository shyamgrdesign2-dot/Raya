// Tab jump check (24 Oct 2026): every tab strip must stay put when the tab changes.
// Measures the tab strip and the page body before and after each switch, at desktop and phone widths.
import { launch, page, go, wt, errs } from './lib.mjs'

const SETS = [
  { name: 'Agents', start: '/agents', tabs: ['Agents', 'Skills', 'Connectors', 'Jobs', 'Runs'] },
  { name: 'Accounts', start: '/accounts', tabs: ['Companies', 'People', 'Meetings'] },
]
const WIDTHS = [1280, 390]
const JUMP = 1

const measure = p => p.evaluate(() => {
  const strip = document.querySelector('.tabs')
  const body = document.querySelector('.page-body, .crm-body, .meeting-body') || document.querySelector('#main > *:last-child')
  const hero = document.querySelector('.page-hero')
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top), left: Math.round(b.left), h: Math.round(b.height) } }
  return { strip: r(strip), hero: r(hero), body: r(body), docH: document.getElementById('main')?.scrollHeight ?? document.documentElement.scrollHeight, scrollY: Math.round(document.getElementById('main')?.scrollTop ?? window.scrollY) }
})

const b = await launch()
const out = []
let fails = 0
for (const w of WIDTHS) for (const set of SETS) {
  const p = await page(b, w, 900)
  await go(p, set.start, 900)
  for (const label of set.tabs) {
    const before = await measure(p)
    await p.evaluate(l => { const t = [...document.querySelectorAll('.tabs [role="tab"]')].find(x => x.textContent.trim().startsWith(l)); t?.click() }, label)
    await wt(700)
    const after = await measure(p)
    const dTop = Math.abs((after.strip?.top ?? 0) - (before.strip?.top ?? 0))
    const dLeft = Math.abs((after.strip?.left ?? 0) - (before.strip?.left ?? 0))
    const dHero = Math.abs((after.hero?.top ?? 0) - (before.hero?.top ?? 0))
    const bad = dTop > JUMP || dLeft > JUMP || dHero > JUMP
    if (bad) fails++
    out.push(`${bad ? 'JUMP' : 'ok  '} ${w} ${set.name} -> ${label}: strip top ${before.strip?.top}->${after.strip?.top}, left ${before.strip?.left}->${after.strip?.left}, hero ${before.hero?.top}->${after.hero?.top}, body h ${before.body?.h}->${after.body?.h}, scrollY ${after.scrollY}`)
  }
  await p.close()
}
await b.close()
console.log(out.join('\n'))
console.log(fails ? `FAIL ${fails} tab switches moved the layout` : 'PASS no tab switch moved the layout')
if (errs.length) console.log('console errors:\n' + errs.slice(0, 10).join('\n'))
process.exit(fails ? 1 : 0)
