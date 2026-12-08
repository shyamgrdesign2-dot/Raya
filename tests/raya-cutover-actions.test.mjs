import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { ALL_FLAGS, ART, BASE, K, launch, page, st, suite } from './lib.mjs'

const { ok, done } = suite('raya-cutover-actions')
const b = await launch()
const out = process.env.RAYA_QA_SHOTS || join(ART, 'cutover-actions')
await mkdir(out, { recursive: true })
let sequence = 0

function url(path) {
  const value = new URL(BASE)
  value.searchParams.set('ui', ALL_FLAGS)
  value.searchParams.set('cutover-actions', String(++sequence))
  value.hash = path
  return value.href
}

async function open(p, path, selector) {
  await p.goto(url(path), { waitUntil: 'domcontentloaded' })
  await p.waitForSelector(selector, { visible: true })
}

async function press(p, label, scope = 'body') {
  for (const target of await p.$$(scope + ' :is(button, a[href], [role="menuitem"], [role="tab"])')) {
    const same = await target.evaluate((element, text) => element.checkVisibility() &&
      (element.getAttribute('aria-label') || element.textContent.trim()) === text, label).catch(() => false)
    if (!same) continue
    await target.click()
    return
  }
  throw new Error('Missing visible action: ' + label)
}

async function checked(label, fn) {
  try { await fn(); ok(label, true) }
  catch (error) { ok(label, false, error.message) }
}

async function clearState(p) {
  await open(p, '/home', '[data-workspace-overview="home"]')
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
  await open(p, '/home', '[data-workspace-overview="home"]')
  await p.waitForFunction(key => localStorage.getItem(key), {}, K)
}

async function signOutFixture(p) {
  await clearState(p)
  await p.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key))
    state.session = null
    state.login = null
    localStorage.setItem(key, JSON.stringify(state))
  }, K)
}

for (const width of [1440, 390]) for (const theme of ['light','dark']) {
  const p = await page(b, width, width === 390 ? 844 : 900)
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }])
  const label = text => `${width} ${theme} ${text}`
  await checked(label('returning sign-in preserves the filtered destination and workspace'), async () => {
    await signOutFixture(p)
    await open(p, '/accounts?tab=people&layout=table', '.raya-entry-actions')
    assert.match(p.url(), /#\/signin\?next=/)
    await press(p, 'Sign in')
    await press(p, 'Continue with Slack')
    await press(p, 'Sign in to Raya')
    await p.waitForSelector('[data-record-list="person"]', { visible: true })
    assert.equal(new URL(p.url()).hash, '#/accounts?tab=people&layout=table')
    const state = await st(p)
    assert.equal(state.session.via, 'slack')
    assert.ok(state.agents.length > 0)
  })
  await checked(label('Start free rejects an external destination and shows owner onboarding once'), async () => {
    await signOutFixture(p)
    await open(p, '/signin?mode=start&next=' + encodeURIComponent('https://example.invalid/outside'), '.raya-entry-actions')
    await press(p, 'Continue with Google')
    await p.waitForSelector('.raya-setup-summary', { visible: true })
    assert.equal(new URL(p.url()).hash, '#/home')
    await p.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.stage === 'new', {}, K)
    let state = await st(p)
    assert.equal(state.stage, 'new')
    assert.equal(state.admin.roles[state.user.Id], 'admin')
    await p.reload({ waitUntil: 'domcontentloaded' })
    await p.waitForSelector('.raya-setup-summary', { visible: true })
    await p.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.analytics.some(event => event.name === 'first_run_shown'), {}, K)
    state = await st(p)
    assert.equal(state.analytics.filter(event => event.name === 'first_run_shown').length, 1)
  })
  await checked(label('signed-in invite joins as Member and keeps the named workspace'), async () => {
    await clearState(p)
    await open(p, '/invite/RAYADEMO', '.raya-entry-actions')
    await press(p, 'Join as Ben')
    await p.waitForSelector('.raya-setup-member', { visible: true })
    const state = await st(p)
    assert.equal(state.admin.roles[state.user.Id], 'member')
    assert.equal(state.invitedBy, 'Taylor Reed')
    assert.ok(state.workspace?.name && state.workspace.name === state.user.raya.org)
  })
  await checked(label('private job content stays out of the palette and scoped Inbox'), async () => {
    await clearState(p)
    await p.evaluate(key => {
      const state = JSON.parse(localStorage.getItem(key))
      const original = state.agents.find(job => job.kind === 'custom')
      const job = { ...original, id: 'cutover-private-job', ownerId: 'another-user', visibility: 'private', name: 'Classified review item' }
      state.agents.push(job)
      state.drafts.push({ id: 'cutover-private-draft', agentId: job.id, ownerId: job.ownerId,
        subject: 'Private draft for someone else', status: 'pending', origin: 'agent' })
      localStorage.setItem(key, JSON.stringify(state))
    }, K)
    await open(p, '/inbox?scope=batch:cutover-private-job', '[data-workspace-overview="inbox"]')
    const scope = await p.$eval('main', element => element.textContent)
    assert.doesNotMatch(scope, /Classified review item|Private draft for someone else/)
    await press(p, 'Search', '[data-raya-topbar]')
    const input = await p.waitForSelector('[role="dialog"] input', { visible: true })
    await input.type('Classified review item')
    await p.waitForFunction(() => document.querySelector('[role="dialog"]')?.textContent.includes('No results'))
    await p.keyboard.press('Escape')
    await p.waitForSelector('[role="dialog"]', { hidden: true })
  })
  await checked(label('Notifications opens, dismisses and restores focus'), async () => {
    await open(p, '/home', '[data-workspace-overview="home"]')
    await press(p, 'Notifications', '[data-raya-topbar]')
    await p.waitForSelector('[data-raya-inbox]', { visible: true })
    await p.screenshot({ path: join(out, `inbox-drawer-${width}-${theme}.png`) })
    await p.keyboard.press('Escape')
    await p.waitForSelector('[data-raya-inbox]', { hidden: true })
    await p.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Notifications')
  })
  await checked(label('old For review link opens the scoped Inbox over Home'), async () => {
    await open(p, '/for-review?scope=deal', '[data-raya-inbox]')
    assert.equal(new URL(p.url()).hash, '#/home?scope=deal&inbox=needs')
    await p.keyboard.press('Escape')
    await p.waitForSelector('[data-raya-inbox]', { hidden: true })
  })
  await checked(label('old automation discovery link reaches Templates with its query'), async () => {
    await open(p, '/agents/marketplace?sec=automations&group=signals', '[data-auto-sections]')
    await p.waitForFunction(() => location.hash.startsWith('#/automations/templates'))
    assert.equal(new URL(p.url()).hash, '#/automations/templates?group=signals')
  })
  if (width >= 768) await checked(label('automation canvas zoom controls stay visible and actionable'), async () => {
    await open(p, '/automations/a1', '.au-map-controls button')
    const zoom = await p.$('.react-flow__controls-zoomin')
    assert.ok(zoom)
    await zoom.evaluate(element => element.focus())
    const geometry = await zoom.evaluate(element => {
      const computed = getComputedStyle(element)
      return { width: element.getBoundingClientRect().width, color: computed.color, surface: computed.backgroundColor }
    })
    assert.ok(geometry.width >= 30)
    assert.notEqual(geometry.color, geometry.surface)
    await p.keyboard.press('Enter')
    await p.screenshot({ path: join(out, `automation-controls-${width}-${theme}.png`) })
  })
  await p.close()
}
await done(b)
