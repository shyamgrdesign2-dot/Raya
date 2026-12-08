import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BASE, ROUTES, launch, page as makePage } from './lib.mjs'

const viewports = process.argv.includes('--shell-widths')
  ? [[1440, 900], [1366, 768], [1280, 800], [1180, 820], [1024, 768], [768, 1024], [390, 844]]
  : [[1440, 900], [1280, 800], [1024, 768], [390, 844]]
const themes = ['light', 'dark']
const coreRoutes = ['/ds', '/home', '/inbox', '/pipeline', '/accounts', '/agents', '/crm/deals/006RAYA00000001YDA', '/settings/profile']
const screenshots = process.env.RAYA_QA_SHOTS
const allRoutes = process.argv.includes('--all')
const routeArgs = process.argv.filter(arg => arg.startsWith('--route=')).map(arg => arg.slice('--route='.length))
const routes = routeArgs.length ? routeArgs : allRoutes ? Array.from(new Set([...coreRoutes, ...ROUTES])) : coreRoutes
const shell = process.argv.includes('--legacy') ? '' : process.env.RAYA_QA_FLAGS || 'shell'
const results = []
const browser = await launch()

function layoutIssues(checkChrome) {
  const scope = document.querySelector('[data-raya-ds], [data-raya-shell]')
  const excluded = 'pre, code, [hidden], .sr-only, [aria-hidden="true"]'
  const findings = []
  const describe = element => element.getAttribute('aria-label') || element.textContent.trim().replace(/\s+/g, ' ').slice(0, 76) || element.localName
  const display = element => {
    if (element.closest(excluded)) return false
    const rect = element.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility === 'visible'
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) findings.push('Document has horizontal overflow')
  if (!scope) return findings
  const targets = [...scope.querySelectorAll('[data-raya-topbar], [data-raya-card], [data-ds-actions], [data-raya-composer-toolbar], [data-record-table-toolbar], [data-new-record-sheet]')]
  for (const target of targets.filter(display)) {
    if (/\b(?:aria-label|tabindex|class)=["']/.test(target.innerText)) findings.push('Raw markup in ' + describe(target))
    const rows = [...target.querySelectorAll('button:not([role="checkbox"]), a[href], [role="menuitem"], [data-action-detail], [data-header-status]')].filter(display)
    for (const el of rows) {
      const box = el.getBoundingClientRect()
      // Descendants may intentionally fit and scroll within table and menu surfaces.
      if (el.closest('[data-slot="table-container"], [data-slot="command-list"]')) continue
      const ellipsizedTitle = el.matches('.action-card-title[title]') && el.title === el.textContent.trim()
        && getComputedStyle(el).textOverflow === 'ellipsis'
      if (el.textContent.trim() && el.scrollWidth > el.clientWidth + 3 && !ellipsizedTitle && !el.querySelector('[style*="ellipsis"]') && !el.matches('[data-teammate-select]')) findings.push('Clipped label: ' + describe(el))
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const lines = new Set()
      while (text.nextNode()) {
        const node = text.currentNode
        if (!node.nodeValue.trim() || !display(node.parentElement)) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const rect of range.getClientRects()) {
          if (rect.width > 0) lines.add(Math.round((rect.top + rect.bottom) / 8) * 4)
        }
      }
      if (lines.size > 1 && Math.max(...lines) - Math.min(...lines) > 8) findings.push('Wrapped control: ' + describe(el))
      for (const other of rows) {
        if (other === el || other.contains(el) || el.contains(other) || other.parentElement !== el.parentElement) continue
        const candidate = other.getBoundingClientRect()
        if (box.left >= candidate.left) continue
        if (Math.min(box.bottom, candidate.bottom) - Math.max(box.top, candidate.top) < 3) continue
        if (box.right > candidate.left + 2) findings.push('Overlapping controls: ' + describe(el) + ' / ' + describe(other))
      }
    }
  }
  if (checkChrome && scope.matches('[data-raya-shell]')) {
    const active = scope.querySelectorAll('[data-sidebar="menu-button"][aria-current="page"]')
    if (active.length > 1) findings.push('More than one sidebar row is current')
  }
  return [...new Set(findings)]
}

try {
  if (screenshots) await mkdir(screenshots, { recursive: true })
  for (const theme of themes) {
    for (const [width, height] of viewports) {
      const browserPage = await makePage(browser, width, height)
      const errors = []
      browserPage.on('pageerror', error => errors.push(error.message))
      await browserPage.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ])
      await browserPage.evaluateOnNewDocument(() => localStorage.setItem('raya_no_starters', '1'))
      for (const route of routes) {
        errors.length = 0
        const url = new URL(BASE)
        url.searchParams.set('ui', shell)
        url.searchParams.set('qa', String(Math.random()))
        url.hash = route
        await browserPage.goto(url.href, { waitUntil: allRoutes ? 'domcontentloaded' : 'networkidle0', timeout: 45000 })
        await browserPage.waitForSelector('main, [role="main"], [data-raya-ds]', { timeout: 6000 }).catch(() => {})
        await browserPage.waitForFunction(() => !document.querySelector('main > .page-skeleton:only-child'), { timeout: 6000 }).catch(() => {})
        await browserPage.evaluate(async () => {
          await document.fonts.ready
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        })
        const issues = await browserPage.evaluate(layoutIssues, !!shell)
        if (shell && !(await browserPage.$('[data-raya-shell], [data-raya-ds], .auth-page'))) issues.push('Missing shell')
        results.push({ theme, width, height, route, issues, errors: [...errors] })
        if (screenshots && (width === 1440 || width === 390 || (process.argv.includes('--shell-widths') && route === '/home')) && (routeArgs.length || coreRoutes.includes(route))) {
          const slug = route.slice(1).replace(/[^a-z0-9-]/gi, '-')
          await browserPage.screenshot({ path: join(screenshots, slug + '-' + width + '-' + theme + '.png') })
        }
      }
      await browserPage.close()
    }
  }
} finally {
  await browser.close()
  if (screenshots) await writeFile(join(screenshots, 'layout.json'), JSON.stringify(results, null, 2) + '\n')
}
const failures = results.filter(result => result.issues.length || result.errors.length)
for (const failure of failures) console.log('FAIL', failure.width, failure.theme, failure.route, ...failure.issues, ...failure.errors)
console.log(`${results.length - failures.length}/${results.length} production layout cases passed`)
if (failures.length) process.exitCode = 1
