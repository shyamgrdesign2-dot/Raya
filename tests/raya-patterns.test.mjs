import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { BASE, launch, page as makePage } from './lib.mjs'

const browser = await launch()
const out = process.env.RAYA_QA_SHOTS
const load = async (page, hash) => {
  const url = new URL(BASE)
  url.searchParams.set('ui', 'shell')
  url.searchParams.set('qa', String(Math.random()))
  url.hash = hash
  await page.goto(url.href, { waitUntil: 'networkidle0', timeout: 45000 })
}
const save = async (page, selector, name) => {
  if (!out) return
  await page.$eval(selector, element => element.scrollIntoView({ block: 'start' }))
  await page.screenshot({ path: join(out, name + '.png') })
}
const hasPlaceholder = async page => page.evaluate(() => /Record unavailable|This page hit a problem/.test(document.body.innerText))

try {
  if (out) await mkdir(out, { recursive: true })
  for (const width of [1440, 390]) {
    for (const theme of ['light', 'dark']) {
      const page = await makePage(browser, width, width === 390 ? 844 : 900)
      await page.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ])
      await load(page, '/ds')
      await page.waitForSelector('[data-number-field]')
      const currency = '[data-number-field] input:not([role])'
      const numeric = '[data-number-field] input[role="spinbutton"]'
      await page.focus(currency)
      await page.waitForFunction(selector => document.querySelector(selector)?.value === '180000', {}, currency)
      await page.$eval(currency, input => input.select())
      await page.keyboard.type('250k')
      assert.match(await page.$eval('[data-number-field] small', span => span.textContent), /2,50,000/)
      await page.keyboard.press('Tab')
      assert.equal(await page.$eval(currency, input => input.value), '2,50,000')
      await page.focus(numeric)
      await page.keyboard.down('Shift')
      await page.keyboard.press('ArrowUp')
      await page.keyboard.up('Shift')
      assert.equal(await page.$eval(numeric, input => input.value), '40')
      assert.equal(await page.$eval('[data-people-stack]', stack => stack.getAttribute('aria-label')),
        'Jordan Blake, Anika Rao, Maya Reeves, Ron Blankfield')
      assert.ok(await page.$('[role="meter"]'))
      assert.ok(await page.$('[data-progress-history="stepper"] [aria-current="step"]'))
      assert.equal(await page.$eval('[data-raya-ds]', root => root.scrollWidth > root.clientWidth + 1), false)
      for (const [selector, name] of [['#ds-record-fields', 'fields'], ['#ds-performance', 'metrics'], ['#ds-page-frames', 'frames']]) {
        await save(page, selector, `${name}-${width}-${theme}`)
      }
      console.log(`PASS merged field, chart and frame patterns at ${width} ${theme}`)
      await page.close()
    }
  }

  const page = await makePage(browser, 1440)
  await load(page, '/pipeline?layout=board')
  const search = '[data-raya-topbar] button[aria-label="Search"]'
  await page.waitForSelector(search)
  await page.click(search)
  await page.waitForSelector('[cmdk-input]')
  await page.type('[cmdk-input]', '#Acme')
  await page.waitForSelector('[cmdk-item][data-selected="true"]')
  await page.keyboard.down('Shift')
  await page.keyboard.press('Enter')
  await page.keyboard.up('Shift')
  await page.waitForSelector('[data-record-peek][data-peek-level="1"]', { visible: true })
  assert.equal(await hasPlaceholder(page), false)
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-record-peek]', { hidden: true })
  await page.waitForFunction(() => location.hash === '#/pipeline?layout=board')

  await load(page, '/pipeline?layout=board&peek=deal:006RAYA00000001YDA')
  await page.waitForSelector('[data-record-peek-fields] a[href^="#/crm/companies/"]')
  await page.click('[data-record-peek-fields] a[href^="#/crm/companies/"]')
  await page.waitForSelector('[data-record-peek][data-peek-level="2"]')
  assert.equal(await hasPlaceholder(page), false)
  await save(page, '[data-record-peek]', 'record-peek-level-2-1440-light')
  await page.evaluate(() => history.back())
  await page.waitForSelector('[data-record-peek][data-peek-level="1"]')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => location.hash === '#/pipeline?layout=board')

  await load(page, '/pipeline?inbox=needs&scope=deal')
  await page.waitForSelector('[data-raya-inbox] [data-inbox-queue] .approval-feed-rec')
  await page.click('[data-raya-inbox] [data-inbox-queue] .approval-feed-rec')
  await page.waitForSelector('[data-raya-inbox][data-inbox-level="2"]')
  assert.equal(await hasPlaceholder(page), false)
  await save(page, '[data-raya-inbox]', 'inbox-record-level-2-1440-light')
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-raya-inbox][data-inbox-level="1"]')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => location.hash === '#/pipeline')
  console.log('PASS nested peeks preserve the board, URL and Inbox queue')
} finally {
  await browser.close()
}
