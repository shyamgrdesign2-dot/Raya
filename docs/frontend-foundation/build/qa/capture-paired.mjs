import { mkdir, writeFile } from 'node:fs/promises'
import puppeteer from '../../../../node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js'

const [baseline, candidate, output] = process.argv.slice(2)
if (!baseline || !candidate || !output) {
  throw new Error('Use: node capture-paired.mjs <baseline URL> <candidate URL> <output directory>')
}

const routes = [
  '/home', '/pipeline', '/pipeline?layout=table', '/accounts', '/agents', '/automations',
  '/knowledge', '/artifacts', '/connectors', '/settings', '/crm/deals/006RAYA00000001YDA',
  '/accounts/001RAYA00000001YDA', '/automations/a1',
]
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-first-run', '--disable-features=RenderDocument,BackForwardCache'],
})
const target = output
const fixedTime = new Date('2026-12-07T12:33:00+05:30').getTime()
const results = []
try {
  for (const [name, base] of [['baseline', baseline], ['phase0', candidate]]) {
    const dir = `${target}/${name}`
    await mkdir(dir, { recursive: true })
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await browser.newPage()
      await page.setViewport({ width, height, deviceScaleFactor: 1 })
      const origin = new URL(base).origin
      await page.setRequestInterception(true)
      page.on('request', request => {
        const url = request.url()
        if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) return request.continue()
        return request.respond({ contentType: /\.css|css2/.test(url) ? 'text/css' : 'text/plain', body: '' })
      })
      await page.evaluateOnNewDocument(now => {
        const RealDate = window.Date
        window.Date = new Proxy(RealDate, {
          construct(target, args) { return Reflect.construct(target, args.length ? args : [now]); },
          apply() { return new RealDate(now).toString(); },
          get(target, property) { return property === 'now' ? () => now : Reflect.get(target, property); },
        })
        let random = 123
        Math.random = () => {
          random = (random * 16807) % 2147483647
          return random / 2147483647
        }
        localStorage.setItem('raya_no_starters', '1')
      }, fixedTime)
      for (const theme of ['light', 'dark']) {
        await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }])
        for (const route of routes) {
          await page.goto(`${origin}/?capture=${theme}#${route}`, { waitUntil: 'networkidle0' })
          await new Promise(resolve => setTimeout(resolve, 900))
          await page.waitForSelector('.page-skeleton', { hidden: true })
          await page.evaluate(() => document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))))
          await page.addStyleTag({ content: '* { caret-color: transparent !important }' })
          const controls = route === '/automations/a1' ? await page.$$eval('.react-flow__controls-button', buttons => buttons.map(button => {
            const style = getComputedStyle(button)
            return [style.backgroundColor, style.borderBottomColor, style.borderBottomWidth]
          })) : undefined
          const file = `${route.slice(1).replace(/[/?=&:~]/g, '_')}-${width}x${height}-${theme}.png`
          await page.screenshot({ path: `${dir}/${file}` })
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
          results.push({ name, route, theme, width, height, file, overflow, controls })
        }
      }
      await page.close()
    }
  }
} finally {
  await browser.close()
}
await writeFile(`${target}/manifest.json`, JSON.stringify(results, null, 2) + '\n')
