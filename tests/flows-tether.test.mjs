// Rox Tether rules in Raya (23 Oct 2026): preconditions on agent writes, authority follows the channel, MCP handles and links.
import { launch, page, go, st, put, clickText, fresh, wt, suite } from './lib.mjs'
const { ok, done } = suite('flows-tether')
const b = await launch(), p = await page(b, 1440)
const text = () => p.evaluate(() => document.body.innerText)

// 1. A person edits a field after Raya read it: the suggestion stays, marked, with Keep mine as the default.
await fresh(p, '/home')
await put(p, `const x = s.crm.suggestions.find(u => u.id === 'sug_04'); s.crm.history.unshift({ id: 'chg_t1', object: 'deal', recordId: x.recordId, field: 'Amount', from: null, to: 650000, by: 'you', at: new Date().toISOString() })`)
await go(p, '/for-review', 1200)
let t = await text()
ok('conflict line shows on the suggestion', /after Raya read it/.test(t), t.slice(0, 300))
ok('Keep mine and Approve over my edit offered', /Keep mine/.test(t) && /Approve over my edit/.test(t))
await clickText(p, 'button', '^Keep mine$'); await wt(500)
let s = await st(p)
ok('Keep mine skips the suggestion, your value stays', s.crm.suggestions.find(u => u.id === 'sug_04').status === 'skipped')

// 2. Approve over my edit writes Raya's value.
await fresh(p, '/home')
await put(p, `const x = s.crm.suggestions.find(u => u.id === 'sug_04'); s.crm.history.unshift({ id: 'chg_t2', object: 'deal', recordId: x.recordId, field: 'Amount', from: null, to: 650000, by: 'you', at: new Date().toISOString() })`)
await go(p, '/for-review', 1200)
await clickText(p, 'button', '^Approve over my edit$'); await wt(500)
s = await st(p)
ok('Approve over my edit applies the suggestion', s.crm.suggestions.find(u => u.id === 'sug_04').status === 'applied')

// 3. MCP approvals: removed from beta (19 Oct 2026), so the test that covered them is gone with the panel.

await done(b)
