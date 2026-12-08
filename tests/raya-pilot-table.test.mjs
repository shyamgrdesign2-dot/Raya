import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { BASE, launch, page as makePage } from './lib.mjs'

const browser = await launch()
const output = process.env.RAYA_QA_SHOTS
const storageKey = 'raya_state_v1'
const wrapper = '[data-virtual-record-table]'
const grid = '.record-table[role="grid"]'
const url = new URL(BASE)
url.searchParams.set('ui', 'shell,deals,records')
url.hash = '/pipeline?layout=table'

try {
  if (output) await mkdir(output, { recursive: true })
  for (const [width, theme] of [[1440, 'light'], [390, 'dark']]) {
    const page = await makePage(browser, width, width === 1440 ? 900 : 844)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ])
    await page.evaluateOnNewDocument(() => localStorage.setItem('raya_no_starters', '1'))
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector(grid)
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key) || 'null')?.opps?.length > 0, {}, storageKey)
    await page.evaluate(key => {
      const state = JSON.parse(localStorage.getItem(key))
      const template = state.opps.find(deal => !deal.IsClosed)
      const rows = Array.from({ length: 150 }, (_, i) => ({ ...template,
        Id: `006VIRTUAL${String(i).padStart(8, '0')}`, Name: `Virtual deal ${String(i).padStart(3, '0')}`, activity: [] }))
      localStorage.setItem(key, JSON.stringify({ ...state, opps: rows }))
    }, storageKey)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector(wrapper)
    await page.waitForSelector('[data-cell="0-0"]')
    const total = await page.$eval(grid, element => Number(element.getAttribute('aria-rowcount')))
    assert.ok(total >= 151, `accessible total ${total}`)
    assert.ok(await page.$$eval(`${wrapper} tbody tr[data-index]`, elements => elements.length < 65), 'the grid mounts a bounded range')
    await page.focus('[data-cell="0-0"]')
    for (let i = 1; i <= 42; i++) {
      await page.keyboard.press('ArrowDown')
      await page.waitForFunction(index => document.activeElement?.getAttribute('data-cell') === `${index}-0`, {}, i)
    }
    assert.ok(await page.$eval(wrapper, element => element.scrollTop > 600))
    await page.keyboard.press('x')
    await page.waitForSelector('[data-cell="42-0"]', { visible: true })
    assert.equal(await page.$eval('[data-cell="42-0"]', element => element.closest('tr').getAttribute('aria-selected')), 'true')
    await page.keyboard.press('x')
    await page.waitForFunction(() => document.querySelector('[data-cell="42-0"]')?.closest('tr').getAttribute('aria-selected') === 'false')
    if (output) await page.screenshot({ path: join(output, `deals-virtual-${width}-${theme}.png`) })
    const search = '[data-deals-search]'
    await page.type(search, 'Virtual deal 149')
    await page.waitForFunction(() => document.querySelector('.record-table')?.getAttribute('aria-rowcount') === '2')
    assert.equal(await page.$(wrapper), null, 'virtualization stops when search reduces the dataset')
    assert.deepEqual(errors, [])
    console.log(`PASS ${width} ${theme}: 150 deals, bounded rendering, focus through row 43, selection, search and no browser errors`)
    await page.close()
  }
} finally {
  await browser.close()
}
