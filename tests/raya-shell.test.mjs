import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { BASE, launch, page as makePage } from './lib.mjs'

const browser = await launch()
const artifactDirectory = process.env.RAYA_QA_SHOTS
const checks = []
let current
const capture = async name => { if (artifactDirectory) await current.screenshot({ path: join(artifactDirectory, name + '.png') }) }
const click = async selector => { await current.waitForSelector(selector, { visible: true }); await current.click(selector) }
const route = async path => {
  const url = new URL(BASE)
  url.searchParams.set('ui', 'shell')
  url.searchParams.set('check', String(Math.random()))
  url.hash = path
  await current.goto(url, { waitUntil: 'networkidle0' })
  await current.waitForSelector('[data-raya-ds], [data-raya-shell]')
}
const at = async hash => current.waitForFunction(expected => location.hash === expected, {}, hash)
const test = async (label, run) => {
  try { await run(); checks.push([label, true]); console.log('PASS', label) }
  catch (error) { checks.push([label, false]); console.log('FAIL', label, error.message) }
}
const newPage = async (width, theme) => {
  if (current) await current.close()
  current = await makePage(browser, width, width === 390 ? 844 : 900)
  current.setDefaultTimeout(12000)
  await current.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: theme },
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ])
  await current.evaluateOnNewDocument(() => {
    window.SpeechRecognition = class {
      start() {}
      stop() { this.onend?.() }
      abort() {}
    }
  })
}
const byName = name => `button[aria-label="${name}"]`
const activeButton = async name => assert.equal(await current.evaluate(() => document.activeElement.getAttribute('aria-label')), name)
const mainRoute = '/crm/deals/006RAYA00000001YDA'
const recordCard = '[data-raya-card] [data-card-title]'

try {
  if (artifactDirectory) await mkdir(artifactDirectory, { recursive: true })
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      await newPage(width, theme)
      await test(`Card aura, action pair, undo and citation at ${width} ${theme}`, async () => {
        await route('/ds')
        await current.waitForSelector(recordCard)
        await current.$eval('[data-card-title]', heading => heading.scrollIntoView({ block: 'center' }))
        assert.equal(await current.evaluate(() => getComputedStyle(document.querySelector('[data-card-zone="header"]'), '::before').opacity), '0.06')
        await capture(`aura-review-${width}-${theme}`)
        await click('[data-card-action="primary"]')
        await current.waitForSelector('[data-header-status="success"]')
        assert.match(await current.$eval('[data-card-actions]', node => node.textContent), /Open record.*Undo\d+s/)
        await capture(`aura-applied-${width}-${theme}`)
        const undo = await current.$('[data-card-actions] button')
        await undo.click()
        await current.waitForSelector('[data-header-status="warning"]')
        await current.focus('[data-ds-context] [data-citation-marker]')
        await current.waitForSelector('[data-citation-preview]', { visible: true })
        await capture(`ds-citation-${width}-${theme}`)
      })
      await test(`Project shell, sidebar and toolbar at ${width} ${theme}`, async () => {
        await route('/home')
        const chrome = await current.evaluate(() => {
          const bar = document.querySelector('[data-raya-topbar]')
          const content = document.querySelector('[data-shell-main] > main')
          const rect = bar.getBoundingClientRect()
          const contentTop = content.getBoundingClientRect().top
          content.scrollTop = 120
          const staysAtTop = bar.getBoundingClientRect().top === 0
          content.scrollTop = 0
          return { top: rect.top, width: rect.width, height: rect.height, contentTop, staysAtTop,
            static: !bar.querySelector('[aria-current="page"], [data-sidebar-toggle]') && Boolean(bar.querySelector('[data-topbar-profile]')),
            mains: document.querySelectorAll('[data-raya-shell] main').length }
        })
        assert.equal(chrome.top, 0)
        assert.equal(chrome.width, width)
        assert.ok(chrome.contentTop >= chrome.height)
        assert.equal(chrome.staysAtTop, true)
        assert.equal(chrome.static, true)
        assert.equal(chrome.mains, 1)
        const profile = '[data-raya-topbar] [data-topbar-profile]'
        await click(profile)
        await current.waitForSelector('[role="menu"]', { visible: true })
        await current.keyboard.press('Escape')
        if (width === 390) {
          const toggle = '[data-mobile-navigation] ' + byName('Open navigation')
          await current.waitForFunction(() => matchMedia('(max-width: 767px)').matches)
          await current.waitForSelector('[data-slot="sidebar-wrapper"]', { visible: true })
          await current.$eval(toggle, button => button.click())
          await current.waitForSelector('[data-mobile="true"][role="dialog"]', { visible: true })
          await current.waitForFunction(() => document.querySelector('[data-mobile="true"][role="dialog"]')
            .getBoundingClientRect().top >= document.querySelector('[data-raya-topbar]').getBoundingClientRect().bottom - 1)
          await capture(`sidebar-open-${width}-${theme}`)
          await current.keyboard.press('Escape')
          await current.waitForSelector('[data-mobile="true"][role="dialog"]', { hidden: true })
          await current.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Open navigation')
        } else {
          assert.ok(await current.$('[data-sidebar-controls] ' + byName('Collapse sidebar')))
          await click(byName('Collapse sidebar'))
          await current.waitForSelector('[data-collapsible="icon"]')
          await current.waitForFunction(() => document.querySelector('[data-raya-sidebar]').getBoundingClientRect().width === 80)
          await current.waitForSelector('[data-raya-sidebar] [data-raya-nav-count]', { visible: true })
          await current.waitForFunction(() => {
            const label = document.querySelector('[data-raya-sidebar] [href="#/home"] [data-rail-label]')
            return label?.getBoundingClientRect().height >= parseFloat(getComputedStyle(label).lineHeight)
          })
          await current.waitForFunction(() => document.querySelector('[data-slot="sidebar-container"]').getBoundingClientRect().top
            >= document.querySelector('[data-raya-topbar]').getBoundingClientRect().bottom - 1)
          await capture(`sidebar-rail-${width}-${theme}`)
          await click(byName('Expand sidebar'))
        }
        await current.waitForSelector('[data-raya-composer-toolbar]')
        const composer = await current.$eval('[data-raya-composer-toolbar]', row => {
          const box = row.getBoundingClientRect()
          const items = [...row.querySelectorAll('button')].map(button => button.getBoundingClientRect())
          return { height: box.height, fit: items.every(item => item.right <= box.right + 1 && item.left >= box.left - 1) }
        })
        assert.deepEqual(composer, { height: 32, fit: true })
        await current.$eval('[data-raya-composer]', box => box.click())
        await activeButton('Message')
        await click(byName('Ask only'))
        assert.equal(await current.$eval('[data-raya-composer] textarea', box => box.value), '')
        assert.equal(await current.$eval('[data-composer-mode="other"]', button => button.textContent.trim()), '')
        await capture(`composer-ask-${width}-${theme}`)
        await click(byName('Dictate'))
        await current.waitForSelector('[data-raya-composer-toolbar] [role="status"]')
        assert.equal(await current.$eval('[data-raya-composer] textarea', box => box.readOnly), true)
        assert.equal(await current.$('[data-composer-output]'), null)
        await capture(`composer-recording-${width}-${theme}`)
        await current.$eval('[data-raya-composer-toolbar] button', button => button.click())
        await current.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Message')
      })
    }
  }

  await newPage(1440, 'light')
  await test('One-hop legacy links and active sidebar rows', async () => {
    for (const [from, to, active] of [
      ['/apps?cat=crm', '#/connectors?cat=crm', 'Connectors'],
      ['/preferences', '#/settings/profile', 'Settings'],
      ['/opportunities/006RAYA00000001YDA', '#' + mainRoute, 'Deals'],
      ['/accounts/001RAYA00000001YDA', '#/crm/companies/001RAYA00000001YDA', 'Companies'],
      ['/reports', '#/home', 'Home'],
    ]) {
      await route(from)
      await at(to)
      assert.match(await current.$eval(':is([data-sidebar="menu-button"], [data-topbar-utility])[aria-current="page"]', row => row.getAttribute('aria-label') || row.textContent), new RegExp(active))
    }
  })
  await test('Profile guard blocks link navigation and preserves edit on Escape', async () => {
    await route('/settings/profile')
    const input = 'section[aria-labelledby="set-profile"] input[aria-label="Name"]'
    await current.waitForSelector(input)
    await current.type(input, ' changed')
    await click('[data-sidebar="menu-button"][href="#/pipeline"]')
    await current.waitForSelector('[role="alertdialog"]', { visible: true })
    await at('#/settings/profile')
    await capture('profile-unsaved-dialog-1440-light')
    await current.keyboard.press('Escape')
    await current.waitForSelector('[role="alertdialog"]', { hidden: true })
    assert.match(await current.$eval(input, el => el.value), / changed$/)
    await click('[data-sidebar="menu-button"][href="#/pipeline"]')
    await click('[data-guard-discard]')
    await at('#/pipeline')
  })
  await test('Initialized record form protects the draft from browser Back', async () => {
    await route('/home')
    await click('[data-sidebar="menu-button"][href="#/pipeline"]')
    await at('#/pipeline')
    await current.waitForFunction(() => [...document.querySelectorAll('main button')].some(button => button.textContent.trim() === 'New deal'))
    await current.evaluate(() => [...document.querySelectorAll('main button')].find(button => button.textContent.trim() === 'New deal').click())
    const primary = '[role="dialog"][aria-label="New deal"] input:not([type]), [role="dialog"][aria-label="New deal"] input[type="text"]'
    await current.waitForSelector(primary)
    await current.type(primary, 'Pipeline QA draft')
    await current.evaluate(() => history.back())
    await current.waitForSelector('[role="alertdialog"]', { visible: true })
    await current.keyboard.press('Escape')
    await at('#/pipeline')
    assert.match(await current.$eval(primary, input => input.value), /Pipeline QA draft/)
    await capture('record-form-keep-1440-light')
    await current.evaluate(() => history.back())
    await click('[data-guard-discard]')
    await at('#/home')
  })
  await test('Inbox tabs and deep-linked record peek keep the current route context', async () => {
    await route('/inbox?tab=decided')
    await current.waitForSelector('[role="tab"][aria-selected="true"]')
    assert.match(await current.$eval('[role="tab"][aria-selected="true"]', tab => tab.textContent), /Decided/)
    await route('/pipeline?peek=deal:006RAYA00000001YDA')
    await current.waitForSelector('[data-record-peek]', { visible: true })
    assert.match(await current.$eval('[data-record-peek] [data-slot="sheet-title"]', heading => heading.textContent), /Acme/)
    await capture('record-peek-1440-light')
    await current.keyboard.press('Escape')
    await at('#/pipeline')
    await current.waitForSelector('[data-record-peek]', { hidden: true })
  })
  await test('Workspace utilities stay on the current page and settings drafts are protected', async () => {
    await route('/home')
    await click(byName('Settings'))
    const settings = '[data-workspace-drawer="settings"]'
    await current.waitForSelector(settings)
    await current.type(settings + ' input[aria-label="Search settings"]', 'Profile')
    await current.evaluate(selector => [...document.querySelectorAll(selector + ' li button')].find(button => button.textContent.trim() === 'Profile').click(), settings)
    const input = settings + ' input[aria-label="Name"]'
    await current.waitForSelector(input)
    await current.type(input, ' changed')
    await current.keyboard.press('Escape')
    await current.waitForSelector('[role="alertdialog"]', { visible: true })
    await click('[role="alertdialog"] [data-confirm-slot="secondary"]')
    assert.match(await current.$eval(input, control => control.value), / changed$/)
    await current.waitForFunction(selector => document.activeElement === document.querySelector(selector), {}, input)
    await click(settings + ' [data-slot="sheet-close"]')
    await click('[role="alertdialog"] [data-confirm-slot="primary"]')
    await current.waitForSelector(settings, { hidden: true })
    await current.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Settings')
    await at('#/home')
    await click(byName('Connectors'))
    const connectors = '[data-workspace-drawer="connectors"]'
    await current.waitForSelector(connectors + ' input[aria-label="Search tools"]', { visible: true })
    await capture('connectors-drawer-1440-light')
    await current.keyboard.press('Escape')
    await current.waitForSelector(connectors, { hidden: true })
    await current.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Connectors')
    await at('#/home')
    await click(byName('Notifications'))
    await current.waitForSelector('[data-raya-inbox]', { visible: true })
    await current.keyboard.press('Escape')
    await at('#/home')
    await current.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Notifications')
  })
  await test('Ask Raya opens the live panel from Home', async () => {
    await route('/home')
    await click(byName('Ask Raya'))
    const panel = '[data-ask-panel]'
    await current.waitForSelector(panel + ' textarea', { visible: true })
    await at('#/home')
    await capture('ask-from-home-1440-light')
    await current.keyboard.press('Escape')
    await current.waitForSelector(panel, { hidden: true })
    await current.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Ask Raya')
  })
  await test('Command palette opens and closes with focus returned', async () => {
    await route('/home')
    const open = '[data-raya-topbar] button[aria-label="Search"]'
    await click(open)
    await current.waitForSelector('[cmdk-input]', { visible: true })
    await current.type('[cmdk-input]', '/')
    await capture('palette-prefix-1440-light')
    await current.keyboard.press('Escape')
    await current.waitForSelector('[cmdk-input]', { hidden: true })
    await activeButton('Search')
  })
} finally {
  await browser.close()
}
const failures = checks.filter(([, passed]) => !passed)
console.log(`${checks.length - failures.length}/${checks.length} shell behavior cases passed`)
if (failures.length) process.exitCode = 1
