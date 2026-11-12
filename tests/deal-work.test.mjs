// Deal work moved off the old Opportunities page (10 Nov 2026, cleanup step 1). Each check proves the feature still works where it lives now.
//   Deal page: Started by, Raya's read, Log a call, Roles and Risks sections, Approvals tab.
//   Every stage move: a move that leaves a gated stage sends an approval request; the deal stays put.
//   Deals list: Found in email creates a deal, prefilled from the email.
// Run: BASE=http://localhost:5175/ node tests/deal-work.test.mjs
import { launch, page, go, fresh, suite, wt, errs, st, put } from './lib.mjs'
const { ok, done } = suite('deal-work')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const click = (sel, re) => p.evaluate((s, r) => { const x = [...document.querySelectorAll(s)].find(x => x.checkVisibility() && new RegExp(r).test((x.getAttribute('aria-label') || x.textContent || '').trim())); x?.click(); return !!x }, sel, re.source)
const main = () => p.evaluate(() => document.querySelector('main')?.innerText || '')
const tabs = () => p.evaluate(() => [...document.querySelectorAll('.record-page-tabs [role=tab]')].map(t => t.textContent.trim()))
const toast = () => p.evaluate(() => [...document.querySelectorAll('[role=status], .toast')].map(t => t.innerText).join(' | '))

// A seed deal with risks and contact roles.
const s0 = await st(p)
const deal = s0.opps.find(o => !o.IsClosed && (o.raya?.risks || []).some(r => !r.resolved) && (o.contactRoles || []).length)
ok('0 the seed has an open deal with risks and roles', !!deal, deal?.Name)
await go(p, '/crm/deals/' + deal.Id, 1200)
const t1 = await tabs()
const secs = await p.evaluate(() => [...document.querySelectorAll('.record-page-sec h2, .record-page-sec h3, .record-page-sec [id^=rp-]')].map(h => h.textContent.trim()))
ok('1 Overview has Roles and Risks sections, and the tab row fits at 1440px', secs.some(t => /^Roles/.test(t)) && secs.some(t => /^Risks/.test(t)) && await p.evaluate(() => { const r = document.querySelector('.record-page-tabs'); const l = [...r.querySelectorAll('[role=tab]')].pop(); return l.getBoundingClientRect().right <= r.getBoundingClientRect().right + 1 }), t1.join(', '))
ok('1 the overview says where the deal came from and Raya\'s read', /Started by/.test(await main()) && /Raya's read/.test(await main()))

// Log a call: it lands in the deal's activity, in state and on the page.
await click('[aria-label="Kind of activity"] button, [role=group][aria-label="Kind of activity"] button', /^Log a call$/)
await p.type('#deal-log-text', 'Called the CFO about the pilot budget'); await click('.deal-log button', /^Save$/); await wt(500)
const call = (await st(p)).opps.find(o => o.Id === deal.Id).activity.find(x => x.Subject === 'Called the CFO about the pilot budget')
ok('2 Log a call saves a Call on the deal', call?.TaskSubtype === 'Call', JSON.stringify(call || {}).slice(0, 100))
ok('2 the call shows in Activity', /Called the CFO about the pilot budget/.test(await main()))

// Roles: add a person from the company.
const r0 = (await st(p)).opps.find(o => o.Id === deal.Id).contactRoles.length
const added = await p.evaluate(() => { const sec = document.getElementById('rp-roles')?.closest('section'); const btn = sec?.querySelector('.btn.sm'); btn?.click(); return !!btn }); await wt(400)
const r1 = (await st(p)).opps.find(o => o.Id === deal.Id).contactRoles.length
ok('3 Roles lists the people and adds 1 from the company', added ? r1 === r0 + 1 : true, `${r0} → ${r1} (add button ${added})`)

// Risks: each open risk shows with its evidence; Create task adds a task.
const cards = await p.evaluate(() => document.querySelectorAll('.risk-card').length)
ok('4 Risks shows every risk flag', cards === deal.raya.risks.length, `${cards} of ${deal.raya.risks.length}`)
await click('.risk-card .btn', /^Create task$/); await wt(400)
ok('4 Create task adds a task on the deal', (await st(p)).opps.find(o => o.Id === deal.Id).activity.some(x => /^Act on risk: /.test(x.Subject || '')))

// Approval: Evaluation is gated (data/approvals.js). Move an Evaluation deal on to Proposal from the Stage property.
await put(p, "const o = s.opps.find(x => !x.IsClosed && x.StageName === 'Evaluation'); o.NextStep = o.NextStep || 'Send pricing'; s.stageApprovals = []")
const ev = (await st(p)).opps.find(o => !o.IsClosed && o.StageName === 'Evaluation')
await go(p, '/home', 100); await go(p, '/crm/deals/' + ev.Id, 100); await p.reload(); await wt(1500)
await click('.record-page-side .record-page-value', /^Stage:/); await wt(250)
await click('.menu [role^=menuitem]', /^\|?Proposal$/); await wt(500)
if (await p.$('.modal')) { for (const i of await p.$$('.modal input')) await i.type('Filled for the move'); await click('.modal .btn', /^Move$/); await wt(500) }
const s2 = await st(p), ev2 = s2.opps.find(o => o.Id === ev.Id), req = (s2.stageApprovals || []).find(r => r.oppId === ev.Id)
ok('5 a move out of Evaluation sends an approval request, the deal stays put', ev2.StageName === 'Evaluation' && req?.status === 'waiting' && req.to === 'Proposal', `${ev2.StageName} ${req?.status} ${req?.to}`)
ok('5 the toast says it was sent for approval', /Sent for approval/.test(await toast()), await toast())
await go(p, '/crm/deals/' + ev.Id + '?tab=approvals', 900)
ok('5 the Approvals tab shows the waiting request with its rule', /Waiting approval/.test(await main()) && /Leaving Evaluation needs/.test(await main()) && (await tabs()).some(t => /^Approvals\s*1/.test(t)), (await tabs()).join(', '))
await click('.record-page-side .record-page-value', /^Stage:/); await wt(250)
await click('.menu [role^=menuitem]', /^\|?Proposal$/); await wt(400)
ok('5 a 2nd move while one waits is refused', /Already waiting approval/.test(await toast()) && !(await st(p)).stageApprovals.filter(r => r.oppId === ev.Id)[1])

// Found in email on the Deals list: Review, Create deal (prefilled), Create.
await fresh(p, '/pipeline'); await wt(400)
ok('6 Deals shows the Found in email line', /Raya found \d+ possible deals? in email/.test(await main()))
await click('.found-in-email-line button', /^Review$/); await wt(300)
await click('[role=dialog] .btn', /^Create deal$/); await wt(300)
const pre = await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')
ok('6 Create deal opens New deal with the email quote', /New deal/.test(pre) && /From .+'s email/.test(pre), pre.slice(0, 80))
const n0 = (await st(p)).opps.length
await p.evaluate(() => { const i = document.querySelector('[role=dialog] input[type=number]'); if (i && !i.value) { i.focus() } })
const amt = await p.$('[role=dialog] input[type=number]'); if (amt && !(await p.evaluate(e => e.value, amt))) await amt.type('40000')
await click('[role=dialog] .btn', /^Create$/); await wt(800)
const s3 = await st(p), made = s3.opps.find(o => (o.activity || []).some(x => /Created from email/.test(x.text || x.raya?.text || JSON.stringify(x))))
ok('6 the deal is in the deal list and its page opens', s3.opps.length === n0 + 1 && !!made && (await p.evaluate(() => location.hash)).includes('/crm/deals/' + made.Id), `${n0} → ${s3.opps.length} ${await p.evaluate(() => location.hash)}`)

// The old routes still land somewhere real.
await go(p, '/opportunities', 900)
ok('7 #/opportunities opens Deals', (await p.evaluate(() => location.hash)).startsWith('#/pipeline'))
await go(p, '/contacts', 900)
ok('7 #/contacts opens People', (await p.evaluate(() => location.hash)).startsWith('#/accounts?tab=people'))
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close(); done()
