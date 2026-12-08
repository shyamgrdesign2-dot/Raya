// Baseline and gate screenshots of the key routes, light mode, seeded repeat user (fresh() from tests/lib.mjs).
// Usage: node docs/frontend-foundation/build/qa/capture.mjs <baseUrl> <outDir> [--widths 1440x900,390x844] [--theme light|dark]
//   e.g. node docs/frontend-foundation/build/qa/capture.mjs http://localhost:4179/ docs/frontend-foundation/build/qa/baseline/shots
// Files: <outDir>/<slug>-<w>x<h>-<theme>.png plus manifest.json (route, size, file, scrollWidth, console errors).
// Each shot waits for network idle, document.fonts.ready and two animation frames (PLAN 12.1 R6) before capture.
// Needs PUPPETEER_CORE and CHROME in the environment (see HARNESS.md). Other hosts (Google Fonts) get an empty answer, as in the suites.
import fs from 'fs'
import path from 'path'
const [baseArg, outArg, ...rest] = process.argv.slice(2)
if (!baseArg || !outArg) { console.error('usage: capture.mjs <baseUrl> <outDir> [--widths WxH,...] [--theme light|dark]'); process.exit(2) }
process.env.BASE = baseArg.endsWith('/') ? baseArg : baseArg + '/'
const flag = n => { const i = rest.indexOf(n); return i < 0 ? null : rest[i + 1] }
const SIZES = (flag('--widths') || '1440x900,390x844').split(',').map(s => s.split('x').map(Number))
const THEME = flag('--theme') || 'light'
const { launch, page, go, fresh, wt, errs } = await import('../../../../tests/lib.mjs')
export const ROUTES = ['/home', '/pipeline', '/pipeline?layout=table', '/accounts', '/agents', '/automations', '/knowledge', '/artifacts',
  '/connectors', '/settings', '/crm/deals/006RAYA00000001YDA', '/accounts/001RAYA00000001YDA']
const slug = r => r.replace(/^\//, '').replace(/[/?=&:~]/g, '_') || 'root'
const out = path.resolve(outArg); fs.mkdirSync(out, { recursive: true })
const settle = p => p.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))))
const b = await launch()
const manifest = []
try {
  for (const [w, h] of SIZES) {
    const p = await page(b, w, h)
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: THEME }])
    await fresh(p)
    for (const r of ROUTES) {
      const before = errs.length
      await go(p, r, 900); await settle(p); await wt(200)
      const file = `${slug(r)}-${w}x${h}-${THEME}.png`
      await p.screenshot({ path: path.join(out, file) })
      const sw = await p.evaluate(() => document.documentElement.scrollWidth)
      manifest.push({ route: '#' + r, size: `${w}x${h}`, theme: THEME, file, scrollWidth: sw, overflowX: sw > w, consoleErrors: errs.slice(before) })
      console.log(`${file}${sw > w ? `  (scrollWidth ${sw})` : ''}${errs.length > before ? `  (${errs.length - before} console errors)` : ''}`)
    }
    await p.close()
  }
} finally { await b.close() }
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 1))
console.log(manifest.length, 'shots ->', out)
