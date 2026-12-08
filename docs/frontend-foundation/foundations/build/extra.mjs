// Mobile viewport shots (Chrome CLI cannot size a window under ~500px) and keyboard focus checks.
const { default: puppeteer } = await import('/Users/shyamsundar/Documents/work-tp/raya-app/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')
const URL0 = 'file:///Users/shyamsundar/Documents/work-tp/raya-app/docs/frontend-foundation/foundations/index.html'
const OUT = '/Users/shyamsundar/Documents/work-tp/raya-app/docs/frontend-foundation/foundations/shots'
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
const settle = p => p.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))))
for (const t of ['light', 'dark']) {
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
  await p.goto(URL0 + '?theme=' + t, { waitUntil: 'networkidle0' }); await settle(p)
  await p.screenshot({ path: `${OUT}/mobile-390-${t}.png` })
  await p.goto(URL0 + '?theme=' + t + '#components', { waitUntil: 'networkidle0' }); await settle(p)
  await p.screenshot({ path: `${OUT}/mobile-390-components-${t}.png` })
  // Keyboard: focus the first quick action in the feed, then Tab through the block
  const p2 = await b.newPage(); await p2.setViewport({ width: 1440, height: 1000 })
  await p2.goto(URL0 + '?theme=' + t, { waitUntil: 'networkidle0' }); await settle(p2)
  await p2.evaluate(() => { document.querySelector('#feed').closest('.sub').scrollIntoView({ block: 'start' }); const m = document.querySelectorAll('#menu .mi'); m.forEach(x => x.tabIndex = -1); m[m.length - 1].tabIndex = 0; m[m.length - 1].focus() })
  await p2.keyboard.press('Tab'); await p2.keyboard.press('Tab')
  await new Promise(r => setTimeout(r, 300))
  await p2.screenshot({ path: `${OUT}/focus-actions-${t}.png` })
  const info = await p2.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return a.getAttribute('aria-label') + ' ' + getComputedStyle(a).outlineStyle + ' ' + getComputedStyle(a).outlineColor })
  console.log(t, 'focused:', info)
  await p.close(); await p2.close()
}
await b.close()
