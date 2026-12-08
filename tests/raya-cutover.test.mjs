import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { ALL_FLAGS, ART, BASE, K, ROUTES, launch, page } from './lib.mjs'

const require = createRequire(import.meta.url)
const axes = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const axeCode = await fs.readFile(require.resolve('axe-core/axe.min.js'), 'utf8')
const out = process.env.RAYA_QA_SHOTS || join(ART, 'cutover')
const inventory = process.argv.includes('--inventory')
const inSession = process.argv.includes('--in-session')
const contrastOnly = process.argv.includes('--contrast')
const routePattern = process.env.RAYA_QA_ROUTE_PATTERN ? new RegExp(process.env.RAYA_QA_ROUTE_PATTERN) : null
const widths = (process.env.RAYA_QA_WIDTHS || '1440,390').split(',').map(Number)
const themes = (process.env.RAYA_QA_THEMES || 'light,dark').split(',')
const results = []
const browser = await launch()
let sequence = 0

function address(path, flags = ALL_FLAGS) {
  const url = new URL(BASE)
  url.searchParams.set('ui', flags)
  url.searchParams.set('cutover-case', String(++sequence))
  url.hash = path
  return url.href
}

function visualCases(fixture) {
  return [
    ['home', '/home'], ['inbox', '/inbox'], ['inbox-decided', '/inbox/decided'], ['deals-table', '/pipeline?layout=table'],
    ['deals-board', '/pipeline?layout=board'], ['deal-detail', '/crm/deals/006RAYA00000001YDA'],
    ['companies', '/accounts?layout=table'], ['company-detail', '/crm/companies/001RAYA00000001YDA'],
    ['people', '/accounts?tab=people&layout=table'], ['leads', '/accounts?tab=leads&layout=table'],
    ['renewals', '/accounts?tab=renewal&layout=table'], ['renewal-detail', '/crm/renewal/rnw_01'],
    ['events', '/events'], ['event-detail', '/events/ev-chicago'], ['event-attendance', '/events?tab=attendance'],
    ['tasks', '/tasks?view=overdue'], ['meetings', '/meetings'], ['meeting-detail', '/meetings/m1'],
    ['agents', '/agents'], ['character-studio', '/agents?tab=characters'], ['agent-jobs', '/agents/jobs'], ['agent-activity', '/agents/activity'],
    ['agent-library', '/agents/marketplace'], ['job-settings', '/agents/a/' + fixture.job + '/settings'],
    ['automations', '/automations'], ['automation-templates', '/automations/templates'], ['automation-signals', '/automations/signals'],
    ['automation-new', '/automations/new'], ['automation-editor', '/automations/a1'],
    ['threads', '/threads'], ['thread-loops', '/threads/loops'], ['thread-archived', '/threads/archived'],
    ['chat', '/chat'], ['chat-detail', '/chat/cutover-qa-conversation'], ['agent-conversation', '/team/' + fixture.teammate],
    ['connectors', '/connectors'], ['knowledge', '/knowledge'], ['artifacts', '/artifacts'],
    ['settings', '/settings'], ['settings-profile', '/settings/profile'], ['settings-notifications', '/settings/notifications'],
    ['settings-data-model', '/settings/data-model'], ['settings-credits', '/settings/billing'],
    ['setup', '/get-started'], ['build', '/build'], ['import', '/import?object=deal'],
    ['journey', '/journeys/' + fixture.journey], ['journey-run', '/journeys/r/' + fixture.run],
  ].filter(([, route]) => !route.endsWith('/undefined'))
}

const current = p => p.evaluate(() => ({
  route: location.hash.slice(1),
  title: document.title,
  flags: new URLSearchParams(location.search).get('ui')?.split(',') ?? [],
}))

const opened = p => p.waitForFunction(() => {
  const scope = document.querySelector('#main, main, [role="main"], [data-raya-ds], .raya-entry')
  if (!scope || scope.querySelector(':scope > .page-skeleton:only-child')) return false
  return scope.textContent.trim().length >= 8 && !/^(Page loading|Loading [.…]*)$/i.test(scope.textContent.trim())
}, { timeout: 6500 })

async function navigate(p, path, flags) {
  await p.goto(address(path, flags), { waitUntil: 'domcontentloaded', timeout: 18000 })
  await opened(p)
  await p.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}

async function seed(p) {
  await navigate(p, '/home')
  await p.waitForFunction(key => localStorage.getItem(key), {}, K)
  const fixture = await p.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key))
    const job = state.agents.find(item => item.templateId === 'forecast')
    const journey = state.journeys[0]
    const run = state.journeyRuns.find(item => item.journeyId === journey.id)
    const at = new Date().toISOString()
    state.chats = [{ id: 'cutover-qa-conversation', ownerId: state.user.Id,
      title: 'Review the Acme renewal', createdAt: at, messages: [
        { id: 'cutover-question', role: 'user', text: 'What is the next step for Acme?', createdAt: at },
        { id: 'cutover-answer', role: 'assistant', text: 'Send the security pack before the next review.', createdAt: at },
      ] }, ...state.chats.filter(chat => chat.id !== 'cutover-qa-conversation')]
    localStorage.setItem(key, JSON.stringify(state))
    return { job: job.id, teammate: job.teammateId, journey: journey.id, run: run?.id }
  }, K)
  await navigate(p, '/home')
  return fixture
}

async function checkLayout(p) {
  return p.evaluate(() => {
    const main = document.querySelector('#main, main, [role="main"], [data-raya-ds], .raya-entry')
    const visible = element => element.checkVisibility({ visibilityProperty: true })
    const headings = [...main.querySelectorAll('h1')].filter(visible).map(node => node.textContent.trim())
    const inlineOverflow = [...main.querySelectorAll('button,[role="tab"],[role="menuitem"]')]
      .filter(element => {
        if (!visible(element) || element.closest('[data-records-board], .record-board, table, [role="tablist"], [data-workspace-tabs], .react-flow, .ac-suggest')) return false
        const rect = element.getBoundingClientRect()
        if (rect.width <= 6 || (rect.right <= innerWidth + 2 && rect.left >= -2)) return false
        for (let container = element.parentElement; container && container !== main; container = container.parentElement) {
          if (!['auto', 'scroll'].includes(getComputedStyle(container).overflowX) || container.scrollWidth <= container.clientWidth) continue
          const clip = container.getBoundingClientRect()
          if (clip.left >= -2 && clip.right <= innerWidth + 2) return false
        }
        return true
      })
      .slice(0, 7).map(element => element.getAttribute('aria-label') || element.textContent.trim())
    const active = [...document.querySelectorAll('[data-raya-sidebar] [aria-current="page"]')].filter(visible).length
    return { headings, inlineOverflow, active, pageOverflow: document.documentElement.scrollWidth - innerWidth, persistenceWarning: !!document.querySelector('[data-shell-offline]') }
  })
}

async function audit(p) {
  await p.evaluate(axeCode)
  return p.evaluate(async config => {
    const result = await window.axe.run(document, { runOnly: config, resultTypes: ['violations'] })
    return result.violations.map(item => ({
      id: item.id,
      impact: item.impact,
      count: item.nodes.length,
      nodes: item.nodes.slice(0, 4).map(node => ({ target: node.target.join(' '), html: node.html.slice(0, 260), note: node.failureSummary?.split('\n').slice(1, 3).join(' ') })),
    }))
  }, contrastOnly ? { type: 'rule', values: ['color-contrast'] } : { type: 'tag', values: axes })
}

await fs.mkdir(out, { recursive: true })
try {
  for (const theme of themes) for (const width of widths) {
    const p = await page(browser, width, width < 768 ? 844 : 900)
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }])
    await p.evaluateOnNewDocument(key => {
      if (!sessionStorage.getItem(key)) {
        localStorage.clear()
        sessionStorage.setItem(key, '1')
      }
    }, 'raya-cutover-qa')
    const errors = []
    p.on('pageerror', error => errors.push(error.message))
    const fixture = await seed(p)
    const cases = visualCases(fixture)
    if (inventory) {
      const captured = new Set(cases.map(([, route]) => route))
      for (const route of ROUTES) if (!captured.has(route)) cases.push(['', route])
    }
    for (const [id, route] of cases.filter(([, path]) => !routePattern || routePattern.test(path))) {
      const issues = []
      const errorStart = errors.length
      let layout = null, a11y = [], reached = null
      try {
        if (inSession) {
          await p.evaluate(path => { location.hash = path }, route)
          await p.waitForNetworkIdle({ idleTime: 80, timeout: 4000 })
          await opened(p)
          await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        } else {
          await navigate(p, route)
        }
        if (id === 'character-studio') await p.waitForSelector('[data-character-studio]', { visible: true, timeout: 6500 })
        reached = await current(p)
        layout = await checkLayout(p)
        assert.deepEqual(reached.flags, ALL_FLAGS.split(','))
        if (layout.pageOverflow > 1) issues.push('Document overflows by ' + layout.pageOverflow + 'px')
        if (layout.inlineOverflow.length) issues.push('Controls overflow: ' + layout.inlineOverflow.join(', '))
        if (layout.headings.length !== 1) issues.push('Heading count: ' + layout.headings.length)
        if (layout.active > 1) issues.push('Multiple active destinations')
        if (layout.persistenceWarning) issues.push('Unexpected workspace persistence warning')
        if (!reached.title.endsWith('Raya')) issues.push('Missing page title')
        if (process.argv.includes('--audit')) a11y = await audit(p)
        if (id) await p.screenshot({ path: join(out, `${id}-${width}-${theme}.png`) })
      } catch (error) {
        issues.push(error.message)
        reached ||= await current(p).catch(() => null)
      }
      issues.push(...errors.slice(errorStart))
      const report = { id, route, width, theme, issues, layout, a11y, reached }
      results.push(report)
      await fs.appendFile(join(out, 'cases.jsonl'), JSON.stringify(report) + '\n')
      if (issues.length || a11y.length) console.log('CHECK', width, theme, route, issues.join(' | '), a11y.map(item => item.id + ':' + item.count).join(' '))
    }
    await p.close()
  }
} finally {
  await browser.close()
  await fs.writeFile(join(out, 'results.json'), JSON.stringify(results, null, 2) + '\n')
}
const total = results.length, layoutPassed = results.filter(result => !result.issues.length).length
console.log(`Layout and route checks ${layoutPassed}/${total}. Accessibility findings on ${results.filter(result => result.a11y.length).length} cases.`)
if (layoutPassed !== total || results.some(result => result.a11y.length)) process.exitCode = 1
