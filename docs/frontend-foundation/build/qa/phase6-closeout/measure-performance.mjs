import assert from 'node:assert/strict'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { ALL_FLAGS, ART, BASE, K, launch, page } from '../../../../../tests/lib.mjs'

const dist = process.env.PERF_DIST || 'dist'
const baseline = process.env.PERF_BASELINE === '1'
const out = process.env.PERF_OUT || join(ART, 'phase6-performance.json')
const record = '006RAYA00000001YDA'
const original = 'Negotiation'
const stage = 'Discovery'
const cellText = 'Phase 6 measurement callback'
const suggestion = 'phase6-perf-approval'
const suggestionText = 'Phase 6 approved follow-up'
const samples = Number(process.env.PERF_SAMPLES || 5)
const res = { cpuRate: 4, width: 1440, height: 900, samples, bundles: [], home: { modern: [], legacy: [] }, operations: {}, errors: [] }
let navigation = 0
const address = (route, modern) => {
  const url = new URL(BASE)
  url.searchParams.set('ui', modern ? ALL_FLAGS : '')
  url.searchParams.set('perf', String(++navigation))
  url.hash = route
  return url.href
}

const html = await readFile(join(dist, 'index.html'), 'utf8')
const entry = html.match(/<script type="module"[^>]+src="[^"]*\/([^/"]+\.js)"/)[1]
for (const name of (await readdir(join(dist, 'assets'))).filter(name => name.endsWith('.js'))) {
  const code = await readFile(join(dist, 'assets', name))
  res.bundles.push({ name, raw: code.length, gzip: gzipSync(code).length, entry: name === entry })
}
res.bundles.sort((a, b) => b.gzip - a.gzip)

const browser = await launch()
const wait = (p, predicate, ...args) => p.waitForFunction(predicate, { timeout: 6000 }, ...args)
const open = async (p, route, modern = true) => {
  await p.goto(address(route, modern), { waitUntil: 'networkidle0', timeout: 16000 })
  await wait(p, () => document.querySelector('main h1')?.textContent.trim())
}
const prep = async p => {
  await p.evaluateOnNewDocument(() => {
    if (!sessionStorage.getItem('phase6-perf-ready')) {
      localStorage.clear()
      sessionStorage.setItem('phase6-perf-ready', '1')
    }
    window.qaEvents = []
    window.qaLcp = 0
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (e.interactionId) window.qaEvents.push({
        id: e.interactionId, name: e.name, start: e.startTime, duration: e.duration,
        inputDelay: e.processingStart - e.startTime, processing: e.processingEnd - e.processingStart,
      })
    }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
    new PerformanceObserver(list => { window.qaLcp = list.getEntries().at(-1)?.startTime || 0 }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  const cdp = await p.createCDPSession()
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: res.cpuRate })
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
}
const button = (p, selector) => p.locator(selector).setTimeout(5500).click()
const elapsed = async (p, input, confirm) => {
  const before = await p.evaluate(() => ({ now: performance.now(), n: performance.interactionCount }))
  await input()
  await confirm()
  await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const result = await p.evaluate(before => ({
    count: performance.interactionCount - before.n,
    entries: window.qaEvents.filter(event => event.start >= before.now),
    observedWithin: Math.round(performance.now() - before.now),
  }), before)
  assert(result.count > 0, 'Chrome did not record a trusted interaction')
  return { ...result, durationMs: result.entries.length ? Math.max(...result.entries.map(event => event.duration)) : '<16' }
}
const operations = {
  approve: async p => {
    await p.evaluate((key, id, suggestion, value) => {
      const state = JSON.parse(localStorage.getItem(key))
      state.crm ??= { edits: {}, history: [], suggestions: [] }
      state.crm.suggestions.push({
        id: suggestion, object: 'deal', field: 'NextStep', recordId: id,
        value, status: 'pending', at: new Date().toISOString(), source: { kind: 'email', title: 'Fixture email' },
      })
      localStorage.setItem(key, JSON.stringify(state))
    }, K, record, suggestion, suggestionText)
    await open(p, '/inbox?scope=' + encodeURIComponent('record:deal:' + record))
    return elapsed(p, () => button(p, '::-p-xpath(//article[contains(@aria-label, "Phase 6 approved follow-up")]//button[normalize-space(text()) = "Approve"])'),
      () => wait(p, (key, id, text) => JSON.parse(localStorage.getItem(key)).crm?.suggestions.some(item => item.id === id && item.status === 'applied' && item.appliedValue === text), K, suggestion, suggestionText))
  },
  stageMove: async p => {
    await open(p, '/pipeline?layout=board')
    await button(p, '[data-deal-card]:has([data-deal-card-link="' + record + '"]) button[aria-haspopup="menu"]')
    return elapsed(p, () => button(p, '::-p-xpath(//*[@role="menuitem"][normalize-space(.) = "Move to Discovery"])'),
      () => wait(p, (key, id, to) => JSON.parse(localStorage.getItem(key)).opps.find(item => item.Id === id)?.StageName === to, K, record, stage))
  },
  cellEdit: async p => {
    await open(p, '/pipeline?layout=table')
    const cell = await p.evaluate(record => {
      const table = document.querySelector('table.record-table')
      const index = [...table.querySelectorAll('thead th')].findIndex(th => th.textContent.trim() === 'Next step')
      const row = table.querySelector('a[href*="' + record + '"]').closest('tr')
      return row.children[index]?.dataset.cell
    }, record)
    assert(cell, 'Next step cell not visible')
    const selector = '[data-cell="' + cell + '"]'
    await p.focus(selector)
    await p.keyboard.press('F2')
    await p.waitForSelector(selector + ' input', { timeout: 5000 })
    await p.type(selector + ' input', cellText)
    return elapsed(p, () => p.keyboard.press('Enter'),
      () => wait(p, (key, id, text) => JSON.parse(localStorage.getItem(key)).opps.find(item => item.Id === id)?.NextStep === text, K, record, cellText))
  },
}

try {
  for (let sample = 0; sample < samples; sample++) {
    for (const mode of baseline ? ['legacy'] : sample % 2 ? ['legacy', 'modern'] : ['modern', 'legacy']) {
      const p = await page(browser, res.width, res.height)
      try {
        await prep(p)
        await open(p, '/home', mode === 'modern')
        const stats = await p.evaluate(key => {
          const style = selector => {
            const element = document.querySelector(selector)
            if (!element) return null
            const cs = getComputedStyle(element)
            return { background: cs.backgroundColor, image: cs.backgroundImage, color: cs.color, primary: cs.getPropertyValue('--primary').trim(), ai: cs.getPropertyValue('--ai-gradient-fill').trim() }
          }
          return {
            firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
            lcp: window.qaLcp,
            storage: new TextEncoder().encode(localStorage.getItem(key)).length,
            resources: [...new Set(performance.getEntriesByType('resource').map(r => new URL(r.name).pathname).filter(name => name.endsWith('.js')))],
            actualTheme: document.querySelector('[data-raya-shell]')?.getAttribute('data-theme') ?? null,
            styles: { shell: style('[data-raya-shell]'), topbar: style('[data-raya-topbar]'), sidebar: style('[data-sidebar="sidebar"]'), main: style('main'), ask: style('[data-topbar-ask]') },
          }
        }, K)
        stats.jsGzip = stats.resources.reduce((total, path) => total + (res.bundles.find(bundle => bundle.name === basename(path))?.gzip || 0), 0)
        res.home[mode].push(stats)
      } catch (e) { res.errors.push({ mode, sample, error: e.message }) }
      finally { await p.close() }
    }
    if (baseline) continue
    for (const [name, run] of Object.entries(operations)) {
      const p = await page(browser, res.width, res.height)
      try {
        await prep(p)
        await open(p, '/home')
        await p.evaluate((key, id, from) => {
          const state = JSON.parse(localStorage.getItem(key))
          const deal = state.opps.find(item => item.Id === id)
          deal.StageName = from
          deal.NextStep = 'Original follow-up'
          if (state.crm) state.crm.suggestions = state.crm.suggestions.filter(item => !item.id.startsWith('phase6-'))
          localStorage.setItem(key, JSON.stringify(state))
        }, K, record, original)
        const measurement = await run(p)
        ;(res.operations[name] ||= []).push(measurement)
        console.log(name, sample, measurement.durationMs, 'ms')
      } catch (e) { res.errors.push({ name, sample, error: e.stack }); console.log(name, sample, e.message); await p.screenshot({ path: out.replace(/\.json$/, '-' + name + '-error.png') }).catch(() => {}) }
      finally { await p.close(); await writeFile(out, JSON.stringify(res, null, 2) + '\n') }
    }
  }
  if (!baseline) {
    const p = await page(browser, res.width, res.height)
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
    await prep(p)
    await open(p, '/home')
    res.darkPalette = await p.evaluate(() => Object.fromEntries(['[data-raya-shell]', '[data-raya-topbar]', '[data-sidebar="sidebar"]', 'main', '[data-topbar-ask]'].map(selector => {
      const element = document.querySelector(selector)
      const cs = getComputedStyle(element)
      return [selector, { theme: element.closest('[data-theme]')?.getAttribute('data-theme'), background: cs.backgroundColor, image: cs.backgroundImage, color: cs.color, primary: cs.getPropertyValue('--primary').trim(), ai: cs.getPropertyValue('--ai-gradient-fill').trim() }]
    })))
  }
} finally {
  await browser.close()
  await writeFile(out, JSON.stringify(res, null, 2) + '\n')
}
if (res.errors.length) process.exitCode = 1
