// Review harness: full-section screenshots + layout lint (overflow, overlap, clipping) per theme and width.
// node review.mjs <outDir> [widths=1440,1280,1024,390] [themes=light,dark] [sections=all]
import fs from 'fs'
const PPTR = '/Users/shyamsundar/Documents/work-tp/raya-app/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js'
const { default: puppeteer } = await import(PPTR)
const URL0 = 'file:///Users/shyamsundar/Documents/work-tp/raya-app/docs/frontend-foundation/foundations/index.html'
const [out = 'out', w = '1440,1280,1024,390', th = 'light,dark', secArg = 'all', shoot = '1'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const SECS = ['overview', 'color', 'typography', 'spacing', 'radius', 'motion', 'icons', 'theming', 'components']
const secs = secArg === 'all' ? SECS : secArg.split(',')
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
for (const width of w.split(',').map(Number)) for (const theme of th.split(',')) {
  const p = await b.newPage()
  const errs = []
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  p.on('pageerror', e => errs.push(String(e)))
  await p.setViewport({ width, height: 900, deviceScaleFactor: 1 })
  await p.goto(URL0 + '?theme=' + theme, { waitUntil: 'networkidle0' })
  await p.evaluate(() => document.fonts.ready)
  const lint = await p.evaluate(() => {
    const issues = []
    const sw = document.documentElement.scrollWidth
    if (sw > innerWidth) issues.push('page overflow-x ' + sw)
    // text clipping: elements whose scrollWidth > clientWidth without ellipsis intent
    document.querySelectorAll('.btn, .tag, .rcard-title, .tok-name, .sub-title, .sec-title, .nav-link, .mi, .banner-title, .kbd, .caption, p, span').forEach(el => {
      const cs = getComputedStyle(el)
      if (el.closest('.matrix-wrap, .sidenav, .table-card, .code, .tip, .sheen, .sec-index')) return
      if (el.offsetParent === null) return
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis' && el.clientWidth > 0) issues.push('clip: ' + el.className + ' "' + el.textContent.trim().slice(0, 40) + '"')
    })
    document.querySelectorAll('.content *').forEach(el => {
      if (!el.offsetParent || el.closest('.matrix-wrap, .table-card, .code, .tip, .sidenav, .grid-overlay, .stage, .av-stack')) return
      const box = el.parentElement.closest('.cp, .card, .tier, .banner, .menu, .dialog, .feed, .pair > div, .tok-table, .content')
      if (!box) return
      const r = el.getBoundingClientRect(), br = box.getBoundingClientRect()
      if (r.width && (r.right > br.right + 1 || r.left < br.left - 1)) issues.push('escapes ' + box.className + ': ' + el.tagName + '.' + el.className + ' by ' + Math.round(Math.max(r.right - br.right, br.left - r.left)))
    })
    // sibling overlap among interactive controls and tags within same parent
    const els = [...document.querySelectorAll('.btn, .tag, .ibtn, .kbd, .av, .seg, .switch, .ai-chip, .glass')].filter(e => e.offsetParent && !e.closest('.av-stack, .tip, .seg'))
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = els[i], c = els[j]
      if (a.contains(c) || c.contains(a)) continue
      const r1 = a.getBoundingClientRect(), r2 = c.getBoundingClientRect()
      const ox = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left), oy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top)
      if (ox > 1 && oy > 1) issues.push('overlap: ' + a.className + ' "' + a.textContent.trim().slice(0, 20) + '" x ' + c.className + ' "' + c.textContent.trim().slice(0, 20) + '"')
    }
    return issues
  })
  console.log(`== ${width} ${theme}: errors ${errs.length}${errs.length ? ' ' + errs.join(' | ') : ''}; lint ${lint.length}`)
  lint.slice(0, 40).forEach(l => console.log('   ' + l))
  if (shoot === '1') for (const s of secs) {
    const hgt = await p.evaluate(id => document.getElementById(id).getBoundingClientRect().height + document.getElementById('main').getBoundingClientRect().top + 200, s)
    await p.setViewport({ width, height: Math.ceil(hgt), deviceScaleFactor: 1 })
    await p.evaluate(id => { document.getElementById(id).scrollIntoView({ block: 'start' }) }, s)
    const el = await p.$('#' + s)
    await new Promise(r => setTimeout(r, 150))
    await el.screenshot({ path: `${out}/${s}-${width}-${theme}.png` })
    await p.setViewport({ width, height: 900, deviceScaleFactor: 1 })
  }
  await p.close()
}
await b.close()
