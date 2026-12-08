import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { ALL_FLAGS, ART, BASE, launch, page } from '../../../../../tests/lib.mjs'

const dest = process.env.RAYA_PALETTE_PROOF || ART + 'phase6-palette-states'
await mkdir(dest, { recursive: true })
const require = createRequire(import.meta.url)
const axe = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8')
const browser = await launch()
const result = []
try {
  for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
    const p = await page(browser, width, width === 390 ? 844 : 900)
    try {
      await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }])
      const url = new URL(BASE)
      url.searchParams.set('ui', ALL_FLAGS)
      url.hash = '/home'
      await p.goto(url.href, { waitUntil: 'domcontentloaded' })
      await p.waitForSelector('[data-raya-shell] main h1', { visible: true })
      await p.evaluate(axe)
      const grab = async (name, selector) => {
        const handle = await p.waitForSelector(selector, { visible: true, timeout: 5000 })
        const { colors, violations } = await handle.evaluate(async element => {
          const colorValues = el => {
            const style = getComputedStyle(el)
            return { foreground: style.color, background: style.backgroundColor, image: style.backgroundImage, border: style.borderColor }
          }
          const values = [element, ...element.querySelectorAll('a, button, input, [role="menuitem"], [role="menuitemradio"]')]
            .filter(el => el.checkVisibility()).slice(0, 24)
            .map(el => ({ name: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 45), ...colorValues(el) }))
          const audit = await window.axe.run(element, { runOnly: { type: 'rule', values: ['color-contrast'] }, resultTypes: ['violations'] })
          return { colors: values, violations: audit.violations.map(rule => ({ id: rule.id, nodes: rule.nodes.map(node => ({ target: node.target, detail: node.failureSummary })) })) }
        })
        await handle.dispose()
        result.push({ width, theme, name, colors, violations })
        await p.screenshot({ path: dest + '/' + name + '-' + width + '-' + theme + '.png' })
        console.log(width, theme, name, violations.reduce((total, rule) => total + rule.nodes.length, 0), 'contrast findings')
      }
      const open = async (name, button, root) => {
        await p.click(button)
        await grab(name, root)
        await p.keyboard.press('Escape')
        await p.waitForSelector(root, { hidden: true, timeout: 5000 })
      }
      if (width < 768) await p.click('[aria-label="Open navigation"]')
      const nav = '[data-sidebar="menu-button"][aria-current="page"]'
      await p.hover(nav)
      await grab('active-nav', nav)
      if (width < 768) await p.keyboard.press('Escape')
      await open('profile-menu', '[data-topbar-profile]', '[role="menu"]')
      await open('search', '[data-topbar-search]', '[data-raya-command-palette]')
      await open('notifications', '[data-topbar-notifications]', '[data-raya-inbox]')
      await open('settings', '[data-topbar-utility="settings"]', '[data-workspace-drawer="settings"]')
    } catch (error) {
      result.push({ width, theme, error: error.message })
      console.log(width, theme, error.message)
    } finally { await p.close() }
  }
} finally {
  await browser.close()
  await writeFile(dest + '/results.json', JSON.stringify(result, null, 2) + '\n')
}
if (result.some(item => item.error || item.violations.length)) process.exitCode = 1
