import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import ts from 'typescript'
import puppeteer from 'puppeteer-core'

const source = ts.transpileModule(await readFile(new URL('../src/lib/persist.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const server = createServer((request, response) => {
  if (request.url === '/persist.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript' })
    response.end(source)
    return
  }
  response.writeHead(200, { 'Content-Type': 'text/html' })
  response.end('<!doctype html><title>Raya storage checks</title>')
})

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true })
  const origin = `http://127.0.0.1:${server.address().port}`
  const [writer, reader] = await Promise.all([browser.newPage(), browser.newPage()])
  await Promise.all([writer.goto(origin), reader.goto(origin)])

  const key = 'raya-persist-check'
  await writer.evaluate(key => localStorage.setItem(key, JSON.stringify({ schemaVersion: 2, name: 'Existing' })), key)
  async function connect(page, tabId) {
    await page.evaluate(async ({ key, tabId }) => {
      const { createStorePersistence } = await import('/persist.js')
      window.issues = []
      window.external = []
      window.writer = createStorePersistence({
        key, tabId,
        onIssue: event => window.issues.push(event),
        onExternalChange: state => window.external.push(state),
      })
    }, { key, tabId })
  }
  await connect(writer, 'first')
  await connect(reader, 'second')

  await writer.evaluate(() => {
    window.writer.schedule({ schemaVersion: 2, name: 'First edit' })
    window.writer.schedule({ schemaVersion: 2, name: 'Final edit' })
  })
  assert.equal(await writer.evaluate(key => JSON.parse(localStorage.getItem(key)).name, key), 'Existing')
  await reader.waitForFunction(() => window.external.at(-1)?.name === 'Final edit')
  assert.deepEqual(await writer.evaluate(key => JSON.parse(localStorage.getItem(key)), key), {
    schemaVersion: 2, name: 'Final edit', __rayaPersistence: { rev: 1, by: 'first' },
  })

  await writer.evaluate(() => {
    window.writer.schedule({ schemaVersion: 2, name: 'Page hide' })
    dispatchEvent(new PageTransitionEvent('pagehide'))
  })
  await reader.waitForFunction(() => window.external.at(-1)?.name === 'Page hide')
  assert.equal(await writer.evaluate(key => JSON.parse(localStorage.getItem(key)).__rayaPersistence.rev, key), 2)

  await reader.evaluate(() => window.writer.schedule({ schemaVersion: 2, name: 'Unflushed second tab' }))
  assert.equal(await writer.evaluate(() => {
    window.writer.schedule({ schemaVersion: 2, name: 'First tab won' })
    return window.writer.flush()
  }), true)
  await reader.waitForFunction(() => window.issues.some(event => event.kind === 'conflict'))
  assert.equal(await reader.evaluate(() => window.writer.flush()), false)
  assert.equal(await reader.evaluate(key => JSON.parse(localStorage.getItem(key)).name, key), 'First tab won')
  assert.deepEqual(await reader.evaluate(() => window.writer.loadLatest()), { schemaVersion: 2, name: 'First tab won' })
  assert.equal(await reader.evaluate(() => {
    window.writer.schedule({ schemaVersion: 2, name: 'Second tab resolved' })
    return window.writer.flush()
  }), true)
  await writer.waitForFunction(() => window.external.at(-1)?.name === 'Second tab resolved')

  const quota = await writer.evaluate(async () => {
    const { createStorePersistence } = await import('/persist.js')
    const issues = []
    const key = 'raya-quota-check'
    const store = createStorePersistence({
      key, onIssue: issue => issues.push({ kind: issue.kind, removedRunLogs: issue.removedRunLogs, name: issue.error?.name }),
      pruneOldestLog: state => state.logs.length ? { ...state, logs: state.logs.slice(1) } : undefined,
    })
    let fits = 0
    let fails = 8_000_000
    while (fails - fits > 1024) {
      const size = Math.floor((fits + fails) / 2)
      try {
        localStorage.setItem('quota-padding', '0'.repeat(size))
        fits = size
      } catch (error) {
        if (error.name !== 'QuotaExceededError') throw error
        fails = size
      }
    }
    localStorage.setItem('quota-padding', '0'.repeat(fits - 8192))
    store.schedule({ label: 'Keep record', logs: ['x'.repeat(100_000), 'Keep newest log'] })
    const reclaimed = store.flush()
    const state = JSON.parse(localStorage.getItem(key))
    store.schedule({ label: 'x'.repeat(100_000), logs: [] })
    const unable = store.flush()
    const retained = JSON.parse(localStorage.getItem(key))
    store.dispose()
    localStorage.removeItem('quota-padding')
    return { reclaimed, unable, state, retained, issues }
  })
  assert.equal(quota.reclaimed, true)
  assert.equal(quota.unable, false)
  assert.deepEqual(quota.state.logs, ['Keep newest log'])
  assert.deepEqual(quota.retained, quota.state)
  assert.deepEqual(quota.issues, [
    { kind: 'quota', removedRunLogs: 1 },
    { kind: 'error', name: 'QuotaExceededError' },
  ])

  const recovery = await writer.evaluate(async () => {
    const { createFormRecovery, clearUserRecovery } = await import('/persist.js')
    const options = { formKey: 'edit:record', recordId: '6:7', fields: ['title', 'owners', 'password', 'authToken', 'cardNumber'] }
    const meta = { baselineAt: '2026-11-01T13:30:00Z', label: 'Edit deal', route: '/?authToken=excluded#/deals/6?token=excluded' }
    const first = createFormRecovery({ ...options, userId: 'u:1' })
    const other = createFormRecovery({ ...options, userId: 'u:2' })
    const copy = first.write({ title: 'Recovered deal', owners: ['sam'], password: 'secret', authToken: 'hidden', cardNumber: 'hidden' }, meta)
    const stale = first.read('2026-11-02T00:00:00Z').stale
    const fresh = first.read(meta.baselineAt).stale
    const otherBefore = other.read()
    other.write({ title: 'Other user' }, meta)
    const key = 'raya:recover:v1:u%3A1:edit%3Arecord:6%3A7'
    const raw = JSON.parse(localStorage.getItem(key))
    raw.at = '2000-01-01T00:00:00Z'
    localStorage.setItem(key, JSON.stringify(raw))
    const expired = first.read()
    const removed = localStorage.getItem(key)
    first.write({ title: 'Discard me' }, meta)
    clearUserRecovery('u:1')
    return { copy, stale, fresh, otherBefore, expired, removed, signedOut: first.read(), otherAfter: other.read().data.title }
  })
  assert.deepEqual(recovery.copy.data, { title: 'Recovered deal', owners: ['sam'] })
  assert.equal(recovery.copy.route, '/#/deals/6')
  assert.equal(recovery.stale, true)
  assert.equal(recovery.fresh, false)
  assert.equal(recovery.otherBefore, null)
  assert.equal(recovery.expired, null)
  assert.equal(recovery.removed, null)
  assert.equal(recovery.signedOut, null)
  assert.equal(recovery.otherAfter, 'Other user')
  console.log('Raya persistence passed debounce, lifecycle flush, real cross-tab conflict, quota recovery and private form recovery.')
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}
