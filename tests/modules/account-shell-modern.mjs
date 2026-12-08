import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { ART, BASE, errs, launch, page, st, suite } from '../lib.mjs'

const { ok, done } = suite('flows-footer (all flags)')
const out = process.env.RAYA_ENTRY_SHOTS || join(ART, 'flows', 'account-shell')
const profile = '[data-topbar-profile]'
const settings = '[data-topbar-utility="settings"]'
const menu = '[role="menu"]'
const dealRoute = '/pipeline?layout=table'
const browser = await launch()
await mkdir(out, { recursive: true })

function address(route) {
  const url = new URL(BASE)
  url.hash = route
  return url.href
}

async function visit(p, route, ready) {
  await p.goto(address(route), { waitUntil: 'domcontentloaded' })
  if (ready) await p.waitForSelector(ready, { visible: true })
  if (ready === profile) await p.waitForSelector('main h1', { visible: true })
}

async function clickNamed(p, parent, label) {
  const handle = await p.waitForFunction((parent, label) =>
    [...document.querySelectorAll(parent)].find(element => {
      if (!element.getClientRects().length || element.disabled) return false
      const name = element.getAttribute('aria-label') || element.textContent.replace(/\s+/g, ' ').trim()
      return name === label || element.firstElementChild?.textContent.trim() === label ||
        element.querySelector('.grow')?.firstChild?.textContent.trim() === label
    }), { timeout: 7000 }, parent, label)
  try {
    await handle.asElement().click()
  } finally {
    await handle.dispose()
  }
}

async function openProfile(p) {
  await p.click(profile)
  await p.waitForSelector(menu, { visible: true })
}

async function selectProfile(p, label) {
  await openProfile(p)
  await clickNamed(p, `${menu} button`, label)
}

async function waitHash(p, hash) {
  await p.waitForFunction(hash => location.hash === '#' + hash, { timeout: 7000 }, hash)
}

async function snapshot(p, name, width, theme) {
  await p.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  await p.screenshot({ path: join(out, `${name}-${width}-${theme}.png`) })
}

try {
  for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
    const context = await browser.createBrowserContext()
    const p = await page(context, width, width === 390 ? 844 : 900)
    const prefix = `${width} ${theme}: `
    const check = (name, pass, details) => ok(prefix + name, pass, details)
    await p.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ])

    try {
      await visit(p, dealRoute, profile)
      await openProfile(p)
      const ring = await p.$eval('.mi-setup', el => el.getAttribute('aria-label'))
      const placement = await p.$eval(menu, el => {
        const r = el.getBoundingClientRect()
        return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1
      })
      check('profile menu fits at the top bar', placement)
      await snapshot(p, 'profile-menu', width, theme)
      await clickNamed(p, `${menu} button`, ring)
      await waitHash(p, '/get-started')
      await p.waitForSelector('[role="progressbar"]', { visible: true })
      const progress = await p.$eval('[role="progressbar"]', el =>
        [el.getAttribute('aria-valuenow'), el.getAttribute('aria-valuemax')])
      check('profile ring and setup checklist share a five-step count', ring === `Setup, ${progress[0]} of 5 done` && progress[1] === '5', ring)

      await visit(p, dealRoute, profile)
      await selectProfile(p, 'Settings')
      await waitHash(p, '/settings')
      await p.waitForSelector('main [data-settings-directory]', { visible: true })
      await snapshot(p, 'settings-index', width, theme)
      if (width === 390) await p.click('[aria-label="Open navigation"]')
      await clickNamed(p, 'a', 'Back to app')
      await waitHash(p, dealRoute)
      check('Settings returns to the originating Deals view and query', true)

      await p.click(settings)
      await p.waitForSelector('[data-workspace-drawer="settings"]', { visible: true })
      await snapshot(p, 'settings-drawer', width, theme)
      await p.keyboard.press('Escape')
      await p.waitForSelector('[data-workspace-drawer="settings"]', { hidden: true })
      await p.waitForFunction(selector => document.activeElement.matches(selector), { timeout: 4000 }, settings)
      check('closing the Settings drawer restores the top bar trigger', true)

      const memberTable = 'section[aria-labelledby="set-team-list"] .data-table-scroll'
      const memberAction = memberTable + ' button[aria-label^="Actions for "]'
      await visit(p, '/settings/team', memberAction)
      const pinned = await p.$eval(memberTable, el => {
        el.scrollIntoView({ block: 'center' })
        el.scrollLeft = 0
        const viewport = el.getBoundingClientRect()
        return [...el.querySelectorAll('button[aria-label^="Actions for "]')].every(button => {
          const bounds = button.getBoundingClientRect()
          return bounds.left >= viewport.left && bounds.right <= viewport.right
        })
      })
      check('member actions are visible without horizontal scrolling', pinned)
      await p.click(memberAction)
      await p.waitForSelector(menu, { visible: true })
      await snapshot(p, 'member-actions', width, theme)
      await p.keyboard.press('Escape')

      await visit(p, dealRoute, profile)
      await selectProfile(p, "What's new")
      const news = '[role="dialog"][aria-label="What\'s new"]'
      await p.waitForSelector(news, { visible: true })
      check('returning users can open dated release news', await p.$$eval(news + ' li small', rows =>
        rows.length >= 3 && rows.every(el => /^\d{1,2} [A-Z][a-z]{2} \d{4}$/.test(el.textContent))))
      await snapshot(p, 'news', width, theme)
      await p.keyboard.press('Escape')
      await p.waitForSelector(news, { hidden: true })
      await p.waitForFunction(selector => document.activeElement.matches(selector), { timeout: 4000 }, profile)
      await p.reload({ waitUntil: 'domcontentloaded' })
      await p.waitForSelector(profile)
      check('reading release news clears the avatar badge after reload', !(await p.$(profile + ' .rail-new')))

      await selectProfile(p, 'Help')
      const help = '[role="dialog"][aria-label="Help"]'
      await p.waitForSelector(help, { visible: true })
      await snapshot(p, 'help', width, theme)
      await clickNamed(p, help + ' button', 'Search')
      const search = '[data-raya-command-palette]'
      await p.waitForSelector(search, { visible: true })
      await p.keyboard.press('Escape')
      await p.waitForSelector(search, { hidden: true })
      check('Help opens the workspace search dialog', true)
      await selectProfile(p, 'Help')
      await p.waitForSelector(help)
      await clickNamed(p, help + ' button', 'Contact support')
      await p.waitForSelector('main [data-settings-route="support"]', { visible: true })
      check('Help sends the origin to Contact support',
        new URLSearchParams(new URL(p.url()).hash.split('?')[1]).get('here') === dealRoute)

      await visit(p, '/settings/profile', '#profile-name')
      const next = theme === 'light' ? 'Dark' : 'Light'
      const appearance = '[aria-label="Appearance"]'
      await clickNamed(p, appearance + ' button', next)
      await openProfile(p)
      const activeMode = await p.$eval(menu + ' [role="menuitemradio"][aria-checked="true"]', el => el.textContent.trim())
      check('Profile Appearance and the profile menu share the active choice', activeMode === next, activeMode)
      const previous = theme === 'light' ? 'Light' : 'Dark'
      await clickNamed(p, menu + ' button', previous)
      const chosen = await p.$eval(appearance + ' [aria-checked="true"]', el => el.textContent.trim())
      check('changing mode in the menu updates the mounted Profile setting', chosen === previous, chosen)

      await visit(p, dealRoute, profile)
      await selectProfile(p, 'Log out')
      await p.waitForSelector('.raya-entry', { visible: true })
      await snapshot(p, 'returning-sign-in', width, theme)
      await clickNamed(p, '.raya-entry button', 'Continue with Google')
      await waitHash(p, dealRoute)
      check('sign-in returns to the filtered origin', true)

      await selectProfile(p, 'Start as new user')
      const reset = '[role="dialog"][aria-label="Start as a new user?"]'
      await p.waitForSelector(reset, { visible: true })
      await clickNamed(p, reset + ' button', 'Start fresh')
      await waitHash(p, '/home')
      await p.waitForSelector('.raya-first-run-card', { visible: true })
      check('brand-new account does not get a release news badge', !(await p.$(profile + ' .rail-new')))
      await selectProfile(p, 'Setup, 0 of 5 done')
      await waitHash(p, '/get-started')
      await clickNamed(p, 'main button', 'Hide getting started')
      await waitHash(p, '/home')
      check('hiding the checklist hides its Home control', !(await p.$('.raya-setup-summary')))
      await openProfile(p)
      check('hidden checklist offers restoration without a second Setup item', !(await p.$('.mi-setup')))
      await clickNamed(p, menu + ' button', 'Show getting started')
      await p.waitForSelector('.raya-setup-summary', { visible: true })
      await p.waitForFunction(() => {
        const state = JSON.parse(localStorage.getItem('raya_state_v1'))
        return state?.gettingStartedHidden === false && !!state.firstRun?.checklistRestoredAt
      })
      check('restoring the checklist updates Home and saved state', !(await st(p)).gettingStartedHidden)
      await snapshot(p, 'getting-started-restored', width, theme)

      await visit(p, '/invite/RAYADEMO', '.raya-entry')
      await clickNamed(p, '.raya-entry button', 'Join as Ben')
      await waitHash(p, '/home')
      await p.waitForSelector('.raya-first-run-card', { visible: true })
      await openProfile(p)
      check('the invited member sees their own three-step setup ring',
        await p.$eval('.mi-setup', el => el.getAttribute('aria-label')) === 'Setup, 0 of 3 done')
    } catch (error) {
      check('account workflow completed', false, error.stack || String(error))
      await snapshot(p, 'account-failure', width, theme)
    } finally {
      await context.close()
    }
  }
  ok('no browser errors in account workflows', errs.length === 0, errs.join(' | '))
} finally {
  await done(browser)
}
