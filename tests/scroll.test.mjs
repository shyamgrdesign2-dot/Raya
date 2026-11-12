// Scroll (9 Nov 2026, Mothi: "why some screens are unable to scroll"). <main> clips, so every page must bring its own scroller. For every
// route at 1440x683 and 390x700, content taller than <main> must be reachable: a scroller inside <main> (or the page) has room to scroll.
// Run: BASE=http://localhost:5175/ node tests/scroll.test.mjs
import { launch, page, go, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('scroll')
const extra = ['/meetings/m1', '/meetings/m3', '/meetings/m4', '/tasks', '/brief', '/events/ev-chicago', '/automations/a1', '/settings/workspace', '/crm/deals/006RAYA00000001YDA']
const b = await launch()
for (const [w, h] of [[1440, 683], [390, 700]]) {
  const p = await page(b, w, h), stuck = []
  for (const r of [...new Set([...ROUTES, ...extra])]) {
    await go(p, r, 450)
    const x = await p.evaluate(() => {
      const main = document.querySelector('main'); if (!main) return null
      const mr = main.getBoundingClientRect(); let bottom = 0
      for (const el of main.querySelectorAll('*')) { const q = el.getBoundingClientRect(); if (q.height > 0 && q.width > 0 && getComputedStyle(el).position !== 'fixed') bottom = Math.max(bottom, q.bottom) }
      const scrollers = [main, ...main.querySelectorAll('*')].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1)
      return { hidden: Math.round(bottom - mr.bottom), scrollers: scrollers.length, doc: document.scrollingElement.scrollHeight > innerHeight + 1 }
    })
    if (x && x.hidden > 8 && !x.scrollers && !x.doc) stuck.push(`${r} ${x.hidden}px`)
  }
  ok(`${w}: every route can scroll to its last line`, !stuck.length, stuck.join(' | '))
  await p.close()
}
await done(b)
