import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ALL_FLAGS, ART, BASE, errs, launch, page, st } from './lib.mjs'

const dir = process.env.RAYA_RECORD_PROOF || resolve(ART, 'record-cutover')
const dealId = '006RAYA00000001YDA'
let navigation = 0
async function go(p, route) {
  const url = new URL(BASE)
  url.searchParams.set('ui', ALL_FLAGS)
  url.searchParams.set('record-cutover', String(++navigation))
  url.hash = route
  await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 14000 })
}

const rowSelector = 'table.record-table tbody tr:not(.record-table-group,.record-table-spacer)'
const cases = [
  ['deals-table', '/pipeline?layout=table', 'Deals', 'table.record-table'],
  ['deals-open', '/pipeline?view=v_open', 'Deals', '[data-deal-board]'],
  ['deals-closing', '/pipeline?view=v_30', 'Deals', 'table.record-table'],
  ['companies', '/accounts', 'Companies', 'table.record-table'],
  ['people', '/accounts?tab=people', 'People', 'table.record-table'],
  ['leads', '/accounts?tab=leads', 'Leads', 'table.record-table'],
  ['renewals', '/accounts?tab=renewal', 'Renewals', 'table.record-table'],
  ['events', '/events', 'Events', '[data-events-page]'],
  ['attendance', '/events?tab=attendance&layout=table', 'Events', 'table.record-table'],
  ['event-detail', '/events/ev-chicago', 'RevOps Summit Chicago', '[data-events-page]'],
  ['deal-detail', '/crm/deals/' + dealId, 'Acme Corp, Platform expansion', '[data-page-frame=header]'],
  ['company-detail', '/crm/companies/001RAYA00000001YDA', 'Acme Corp', '[data-page-frame=header]'],
  ['data-model', '/settings/data-model', 'Data model', 'main table'],
  ['import', '/import?object=deal', 'Import deals', '[data-import-flow]'],
]

async function click(p, scope, label, selector = 'button') {
  const target = await p.waitForFunction((query, text) =>
    [...document.querySelectorAll(query)].find(el => el.checkVisibility() && !el.disabled &&
      (el.getAttribute('aria-label') === text || el.textContent.trim() === text)),
  { timeout: 5500 }, `${scope} ${selector}`, label)
  await target.asElement().click().catch(error => {
    throw new Error(`Could not click "${label}" in ${scope}: ${error.message}`)
  })
}

const wait = (p, selector) => p.waitForSelector(selector, { visible: true, timeout: 10000 })
const rows = p => p.$$eval(rowSelector, list => list.length)
const snapshot = (p, label) => p.screenshot({ path: resolve(dir, label + '.png') })
async function geometry(p, scheme, heading) {
  const measurements = await p.evaluate(() => ({
    h1: [...document.querySelectorAll('main h1')].filter(node => node.checkVisibility()).map(node => node.textContent.trim()),
    width: innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    clip: document.querySelector('main')?.getBoundingClientRect().right,
    surfaceTheme: document.querySelector('[data-raya-shell]')?.getAttribute('data-theme'),
    markup: /(?:aria-label=["']|class=["'])/.test(document.querySelector('main')?.innerText),
  }))
  assert.deepEqual(measurements.h1, [heading])
  assert.equal(measurements.surfaceTheme, scheme)
  assert.ok(measurements.documentWidth <= measurements.width + 1 && measurements.clip <= measurements.width + 1, JSON.stringify(measurements))
  assert.equal(measurements.markup, false)
}

function tapHash(p, href) {
  return p.evaluate(destination => {
    // Activate a shared hash link through the same document handler as in-app links.
    const link = document.createElement('a')
    link.href = '#' + destination
    document.body.append(link)
    link.click()
    link.remove()
  }, href)
}

async function addStageFilter(p) {
  await p.locator('[data-record-filter] > button').click()
  await wait(p, '[data-record-filter-panel]')
  for (const value of ['StageName', 'is', 'Proposal']) {
    await p.locator(`[data-record-filter-panel] [role="option"][data-value="choice:${value}"]`).setTimeout(5500).click()
  }
  await wait(p, '[data-record-filter-draft]')
}

async function viewTransitions(p, width, label) {
  await go(p, '/pipeline?layout=table&q=Acme')
  await wait(p, 'table.record-table')
  const all = (await st(p)).opps.filter(row => !row.IsClosed).length
  assert.equal(await rows(p), 1)
  if (width > 600) {
    const cell = 'table.record-table td[data-cell="0-0"]'
    await p.focus(cell)
    await p.keyboard.press('Enter')
    await wait(p, '[data-record-peek]')
    assert.match(new URL(p.url()).hash, /peek=deal/)
    await snapshot(p, 'deal-peek-' + label)
    await p.keyboard.press('Escape')
    await p.waitForSelector('[data-record-peek]', { hidden: true, timeout: 5500 })
    await p.waitForFunction(selector => document.activeElement?.matches(selector), { timeout: 5500 }, cell)
    assert.match(new URL(p.url()).hash, /q=Acme/)
  } else {
    await p.click('table.record-table td.record-table-primary a')
    await wait(p, 'main [data-page-frame=header]')
    assert.match(new URL(p.url()).hash, /\/crm\/deals\//)
    await go(p, '/pipeline?layout=table&q=Acme')
    await wait(p, 'table.record-table')
  }
  await tapHash(p, '/pipeline?view=v_open')
  await wait(p, '[data-deal-board]')
  await p.waitForFunction(() => document.querySelector('[data-record-search]')?.value === '', { timeout: 6500 })
  assert.equal(await p.$$eval('[data-deal-card]', list => list.length), all)
  await tapHash(p, '/pipeline?layout=table')
  await wait(p, 'table.record-table')
  assert.equal(await rows(p), (await st(p)).opps.length)
}

async function checkContactActions(p, label) {
  const section = '[aria-labelledby="rp-roles"]'
  const remove = `${section} button[aria-label^="Remove "]`
  await wait(p, remove)
  await p.$eval(section, el => el.scrollIntoView({ block: 'center' }))
  const controls = await p.$$eval(remove, buttons => buttons.map(button => {
    const { left, right } = button.getBoundingClientRect()
    return { name: button.ariaLabel, visible: left >= 0 && right <= innerWidth }
  }))
  assert.equal(controls.length, 2)
  assert.ok(controls.every(control => control.visible), JSON.stringify(controls))
  await snapshot(p, 'deal-contact-roles-' + label)
}

async function tableChanges(p, label) {
  await go(p, '/pipeline?layout=table')
  await wait(p, 'table.record-table')
  const before = await rows(p)
  await addStageFilter(p)
  await snapshot(p, 'filter-' + label)
  await p.keyboard.press('Escape')
  await p.waitForSelector('[data-record-filter-panel]', { hidden: true, timeout: 5500 })
  assert.equal(await rows(p), before)
  await addStageFilter(p)
  await click(p, '[data-record-filter-panel]', 'Apply filters')
  const proposals = (await st(p)).opps.filter(row => row.StageName === 'Proposal').length
  await p.waitForFunction((rowSelector, count) => document.querySelectorAll(rowSelector).length === count,
    { timeout: 5500 }, rowSelector, proposals)
  const pathname = new URL(p.url()).hash
  assert.match(pathname, /conditions=/)
  await go(p, pathname.slice(1))
  await wait(p, '[data-record-conditions] [data-record-chip]')
  assert.equal(await rows(p), proposals)
  await p.locator('[data-record-conditions] [data-record-chip] button').click()
  await p.waitForFunction((rowSelector, count) => document.querySelectorAll(rowSelector).length === count,
    { timeout: 5500 }, rowSelector, before)
  await click(p, 'table.record-table thead', 'Amount')
  const amounts = await p.evaluate(rowSelector => {
    const table = document.querySelector('table.record-table')
    const amount = [...table.querySelectorAll('thead th')].findIndex(el => el.innerText.trim() === 'Amount')
    return [...table.querySelectorAll(rowSelector)].map(row => Number(row.children[amount].innerText.replace(/[^\d.]/g, '')))
  }, rowSelector)
  assert.deepEqual(amounts, [...amounts].sort((left, right) => left - right))
  const expected = (await st(p)).opps.reduce((total, row) => total + (row.Amount || 0), 0)
  const total = await p.$eval('table.record-table tfoot', el => el.innerText)
  assert.match(total, new RegExp(expected.toLocaleString('en-US')))
}

async function approvals(p, label) {
  await go(p, '/pipeline?layout=table')
  await wait(p, 'table.record-table')
  await tapHash(p, '/pipeline?layout=table&inbox=needs&scope=deal')
  await wait(p, '[data-raya-inbox] .approval-feed-row')
  await snapshot(p, 'deal-approvals-' + label)
  const prior = await st(p)
  const edit = await p.$('[data-raya-inbox] button[aria-label="Edit the suggested Next step"]')
  assert.ok(edit)
  await edit.click()
  const input = 'input[aria-label="New Next step"]'
  await wait(p, input)
  await p.$eval(input, node => node.select())
  await p.keyboard.type('Send the revised proposal after the next call')
  await p.keyboard.press('Enter')
  await p.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem('raya_state_v1'))
    return [...(saved.crm?.suggestions || []), ...(saved.reviewItems || [])].some(
      item => item.status === 'applied' && item.appliedValue === 'Send the revised proposal after the next call',
    )
  }, { timeout: 5500 })
  const decided = await st(p)
  assert.equal((decided.crm.history?.length || 0) - (prior.crm.history?.length || 0), 1)
  await go(p, '/activity?f=approved')
  await wait(p, '[data-raya-activity="decisions"]')
  assert.match(new URL(p.url()).hash, /\/inbox\/decided/)
  assert.match(await p.$eval('main', el => el.innerText), /Send the revised proposal after the next call/)
}

async function importAndUndo(p, label) {
  await go(p, '/import?object=deal')
  await wait(p, '[data-import-flow]')
  const count = (await st(p)).opps.length
  await click(p, 'main', 'Use the sample file')
  await wait(p, '.import-loaded-head')
  await click(p, 'main', 'Map columns')
  await wait(p, '.import-map-row')
  assert.match(p.url(), /step=2/)
  await click(p, 'main', 'Dry run')
  await wait(p, '.import-count')
  await snapshot(p, 'import-review-' + label)
  assert.equal((await st(p)).opps.length, count)
  const button = await p.$eval('[data-import-flow]', root => [...root.querySelectorAll('button')].find(el => /^Import \d+ rows?$/.test(el.textContent.trim()))?.textContent.trim())
  assert.ok(button)
  await click(p, 'main', button)
  await p.waitForFunction(() => /step=4.*run=/.test(location.hash), { timeout: 8000 })
  await p.waitForFunction(expected => JSON.parse(localStorage.getItem('raya_state_v1')).opps.length > expected, { timeout: 5500 }, count)
  await p.reload({ waitUntil: 'domcontentloaded' })
  await wait(p, '[data-import-flow]')
  await p.waitForFunction(() => [...document.querySelectorAll('button')].some(el => el.innerText.trim() === 'Undo import' && el.checkVisibility()), { timeout: 6500 })
  await click(p, 'main', 'Undo import')
  await p.waitForFunction(expected => JSON.parse(localStorage.getItem('raya_state_v1')).opps.length === expected, { timeout: 5500 }, count)
}

async function createAndDiscard(p, label) {
  await go(p, '/accounts')
  await wait(p, 'table.record-table')
  const count = await rows(p)
  await click(p, 'main', 'New company')
  await wait(p, '[data-new-record-sheet] form input')
  const name = '[data-new-record-sheet] form input:not([type=hidden])'
  await p.type(name, 'Raya cutover draft company')
  await snapshot(p, 'company-create-' + label)
  await p.keyboard.press('Escape')
  await wait(p, '[role=alertdialog]')
  await click(p, '[role=alertdialog]', 'Discard')
  await p.waitForSelector('[data-new-record-sheet]', { hidden: true })
  assert.equal(await rows(p), count)
  await click(p, 'main', 'New company')
  await wait(p, name)
  await p.type(name, 'Raya cutover test company')
  await click(p, '[data-new-record-sheet]', 'Create')
  await p.waitForFunction((selector, expected) => document.querySelectorAll(selector).length === expected,
    { timeout: 5500 }, rowSelector, count + 1)
}

await mkdir(dir, { recursive: true })
const browser = await launch()
let passed = 0
const failures = []
async function check(name, run) {
  try {
    await run()
    passed++
    console.log('PASS', name)
  } catch (error) {
    failures.push(name)
    console.log('FAIL', name, error.message)
  }
}
try {
  for (const width of [1440, 390]) for (const scheme of ['light', 'dark']) {
    if (process.env.RAYA_RECORD_ONLY_CASE && process.env.RAYA_RECORD_ONLY_CASE !== `${width}-${scheme}`) continue
    const context = await browser.createBrowserContext()
    try {
      const p = await page(context, width, width === 390 ? 844 : 900)
      await p.emulateMediaFeatures([
        { name: 'prefers-color-scheme', value: scheme },
        { name: 'prefers-reduced-motion', value: 'reduce' },
      ])
      const label = `${width}-${scheme}`
      for (const [name, route, heading, selector] of process.env.RAYA_RECORD_FLOWS_ONLY ? [] : cases) {
        await check(`${name} ${label}`, async () => {
          await go(p, route)
          await wait(p, selector)
          await geometry(p, scheme, heading)
          await snapshot(p, name + '-' + label)
          if (name === 'deal-detail') await checkContactActions(p, label)
        })
      }
      await check('Saved views, same-route state and record navigation ' + label, () => viewTransitions(p, width, label))
      await check('Filters, cancel, reload, removal, amounts and summary ' + label, () => tableChanges(p, label))
      await check('Scoped approval, edit and history alias ' + label, () => approvals(p, label))
      await check('Create record and guarded discard ' + label, () => createAndDiscard(p, label))
      await check('Import review, commit, reload and Undo ' + label, () => importAndUndo(p, label))
    } finally { await context.close() }
  }
} finally { await browser.close() }
console.log(`Record cutover: ${passed}/${passed + failures.length} cases passed, console errors ${errs.length}`)
if (errs.length) console.log(errs.join('\n'))
if (failures.length || errs.length) process.exitCode = 1
