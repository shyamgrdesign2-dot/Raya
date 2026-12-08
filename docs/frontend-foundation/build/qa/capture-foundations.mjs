import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

const [base, output] = process.argv.slice(2)
if (!base || !output) throw new Error('Use: node capture-foundations.mjs <preview URL> <output directory>')
const sections = ['overview', 'color', 'typography', 'spacing', 'radius', 'motion', 'icons', 'theming', 'components']
const origin = new URL(base).origin
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-first-run'],
})
const reports = []
const errors = []
await mkdir(output, { recursive: true })

try {
  for (const theme of ['light', 'dark']) {
    for (const [width, height] of [[1440, 900], [1280, 800], [1024, 768], [390, 844]]) {
      const page = await browser.newPage()
      await page.setViewport({ width, height })
      await page.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ])
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => {
        if (response.url().startsWith(origin) && response.status() >= 400) errors.push(response.url())
      })
      await page.goto(new URL('/#/ds/foundations', base).href, { waitUntil: 'networkidle0' })
      const frameElement = await page.waitForSelector('iframe[title="Raya foundations"]')
      const frame = await frameElement.contentFrame()
      await frame.waitForSelector('#overview .stats > *')
      await frame.waitForFunction(expected => document.documentElement.dataset.theme === expected, {}, theme)
      await frame.evaluate(() => document.fonts.ready)
      const conditions = await frame.evaluate(ids => {
        const prose = document.body.cloneNode(true)
        prose.querySelectorAll('pre, code, .code, script, style, template').forEach(node => node.remove())
        return ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        sections: ids.map(id => [id, document.getElementById(id)?.innerText.trim().length > 0]),
        fonts: [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family),
        rawMarkup: /(?:^|\s)(?:aria-[a-z-]+=|class="[^"]*"|<div\s)/m.test(prose.textContent ?? ''),
        })
      }, sections)
      reports.push({ width, height, theme, ...conditions })
      if (width === 1440 || width === 390) {
        for (const id of sections) {
          if (id === 'overview') await frame.evaluate(() => window.scrollTo(0, 0))
          else await frame.$eval('#' + id, item => item.scrollIntoView({ block: 'start', behavior: 'instant' }))
          await page.screenshot({ path: join(output, `${id}-${width}-${theme}.png`) })
        }
      }
      if (width === 1440) {
        const other = theme === 'light' ? 'dark' : 'light'
        const opposite = `[data-ctl="theme"] [data-v="${other}"]`
        await frame.click(opposite)
        await page.waitForFunction(expected => document.querySelector('#raya-foundations')?.dataset.theme === expected, {}, other)
        await frame.click('[data-ctl="theme"] [data-v="system"]')
        await frame.click('[data-ctl="density"] [data-v="compact"]')
        await page.waitForFunction(() => document.querySelector('#raya-foundations')?.dataset.density === 'compact')
        await frame.click('[data-ctl="density"] [data-v="default"]')
      }
      await page.close()
    }
  }
} finally {
  await browser.close()
}

await writeFile(join(output, 'report.json'), JSON.stringify({ reports, errors }, null, 2) + '\n')
if (errors.length || reports.some(item => item.overflow || item.rawMarkup || item.sections.some(([, ok]) => !ok))) process.exitCode = 1
console.log(`${reports.length} viewport checks, ${errors.length} browser errors`)
