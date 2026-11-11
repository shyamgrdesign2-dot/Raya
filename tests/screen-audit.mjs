// Screen audit (10 Nov 2026, Mothi: "test entire app screen by screen to make it most purposeful, minimal, functional, reusable").
// Not a pass or fail suite: it measures every route and writes a scorecard, so the worst screens are named with numbers.
//   Purposeful: 1 h1, at most 1 primary action, and the page is not a redirect to somewhere else.
//   Minimal:    words, controls and sections on the first screen; screens far above the median are named.
//   Functional: console errors, sideways scroll, clipped buttons, controls with no name, empty main.
//   Reusable:   the share of controls that carry a design-system class, and the page's own one-off control classes.
// Run: BASE=http://localhost:5175/ node tests/screen-audit.mjs [out.json]
import { writeFileSync } from 'node:fs'
import { launch, page, go, fresh, ROUTES, errs } from './lib.mjs'
const out = process.argv[2] || 'tests/.artifacts/screen-audit.json'
const EXTRA = ['/connectors', '/connectors?cat=signals', '/automations?templates=signals', '/settings/profile', '/tasks', '/meetings']
const routes = [...new Set([...ROUTES, ...EXTRA])]
const b = await launch(); const rows = []
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(b, w, h); await fresh(p)
  for (const r of routes) {
    const e0 = errs.length
    try { await go(p, r, 550) } catch { rows.push({ w, r, crash: true }); continue }
    const m = await p.evaluate(() => {
      const vis = el => el.checkVisibility() && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0
      const main = document.querySelector('main') || document.body
      const DS = /\b(btn|icon-button|link-button|tab|chip|starter|menu-item|send|select-button|toast-button|nav-row|seg|toggle|check-box|list-card-title|action-card-title|data-table-header-cell|input)\b/
      const ctl = [...main.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="switch"]')].filter(vis)
      const cls = el => typeof el.className === 'string' ? el.className : ''
      const inSeg = el => !!el.closest('.seg, .tabs, .menu, .data-table-scroll, .record-table')
      const own = ctl.filter(el => el.tagName === 'BUTTON' && !DS.test(cls(el)) && !inSeg(el))
      const name = el => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.getAttribute('placeholder') || el.value || '').trim() || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.closest('label')?.textContent.trim() || el.getAttribute('aria-labelledby')
      const fold = [...main.querySelectorAll('*')].filter(el => vis(el) && el.getBoundingClientRect().top < innerHeight)
      const words = (main.innerText || '').trim().split(/\s+/).filter(Boolean).length
      return {
        hash: location.hash, h1: [...document.querySelectorAll('h1')].filter(vis).map(x => x.textContent.trim().slice(0, 40)),
        primary: [...new Set([...main.querySelectorAll('.btn.primary')].filter(vis).filter(x => !x.closest('[role="dialog"]')).map(x => (x.closest('li, tr, [role="row"], [role="listitem"]') ? 'row:' : '') + x.textContent.trim()))],
        words, controls: ctl.length, sections: [...main.querySelectorAll('section, .card, .set-block, .action-card')].filter(vis).length,
        ownControls: own.length, ownClasses: [...new Set(own.map(el => cls(el).split(' ')[0] || '(none)'))].slice(0, 8),
        unnamed: ctl.filter(el => !name(el)).map(el => el.tagName.toLowerCase() + '.' + cls(el).split(' ')[0]).slice(0, 5),
        clipped: ctl.filter(el => el.tagName === 'BUTTON' && /\bbtn\b/.test(cls(el)) && el.scrollWidth > el.clientWidth + 2).map(el => el.textContent.trim().slice(0, 24)).slice(0, 5),
        sideways: document.scrollingElement.scrollWidth > innerWidth + 1, empty: words < 3, foldEls: fold.length,
      }
    })
    rows.push({ w, r, ...m, redirected: m.hash.replace(/^#/, '') !== r, errors: errs.slice(e0).map(x => x.slice(0, 160)) })
  }
  await p.close()
}
await b.close()
writeFileSync(out, JSON.stringify(rows, null, 1))
console.log('screens measured', rows.length, '->', out)
