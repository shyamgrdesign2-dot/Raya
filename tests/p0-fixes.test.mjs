// The 6 P0 fixes from the UX research (10 Nov 2026, docs/ux-research-2026-11-10/findings.md; Mothi: "Fix P0s first").
//   1. Every new deal goes to the deal list: New deal, Convert, and old deals kept in the browser store move over once.
//   2. Approve passes the stage gate: a Raya suggestion to Closed Lost asks for a reason before it moves.
//   3. An attendance status changed in the grid reaches the event's People tab and Results.
//   4. A trashed attendance row leaves Results.
//   5. A deleted event stays deleted, and #/crm/events/<id> opens the event's page.
//   6. A new booth lead becomes a Lead with source Event; Convert carries the event to the deal.
// Run: BASE=http://localhost:5175/ node tests/p0-fixes.test.mjs
import { launch, page, go, fresh, suite, wt, errs } from './lib.mjs'
const { ok, done } = suite('p0-fixes')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')))
const L = () => p.evaluate(() => JSON.parse(localStorage.getItem('raya.crm.local.v1') || '{"records":{}}'))
const setS = fn => p.evaluate(src => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); localStorage.setItem('raya_state_v1', JSON.stringify(new Function('s', src)(s) || s)) }, fn)
const setL = fn => p.evaluate(src => { const K = 'raya.crm.local.v1', v = JSON.parse(localStorage.getItem(K) || '{"records":{},"trash":[]}'); localStorage.setItem(K, JSON.stringify(new Function('v', src)(v) || v)) }, fn)
const click = (sel, re) => p.evaluate((s, r) => { const x = [...document.querySelectorAll(s)].find(x => x.checkVisibility() && new RegExp(r).test((x.getAttribute('aria-label') || x.textContent || '').trim())); x?.click(); return !!x }, sel, re.source)
const MI = '[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox]'
const main = () => p.evaluate(() => document.querySelector('main')?.innerText || '')

// 1a. New deal from the Deals list lands in the deal list, so search finds it.
await go(p, '/pipeline', 1200)
await click('main button', /^New deal$/); await wt(300)
await p.type('[role=dialog] input', 'Zephyr Labs, Pilot'); await click('[role=dialog] button', /^Create$/); await wt(500)
const made = (await S()).opps.find(o => o.Name === 'Zephyr Labs, Pilot')
ok('1 a deal made with New deal is in the deal list', !!made && !((await L()).records.deal || []).some(r => r.Name === 'Zephyr Labs, Pilot'))
await go(p, '/home', 800); await p.keyboard.down('Meta'); await p.keyboard.press('k'); await p.keyboard.up('Meta'); await wt(300)
await p.type('[role=combobox]', 'Zephyr Labs'); await wt(400)
ok('1 search finds the new deal', /Zephyr Labs, Pilot/.test(await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')))
await p.keyboard.press('Escape')
// 1b. A deal left in the browser store by the old New deal moves to the deal list on load, id kept.
await setL("v.records.deal = [{ Id: 'deal_old1', Name: 'Old Store Deal', StageName: 'Discovery', IsClosed: false, raya: {} }]")
await go(p, '/home', 100); await p.reload(); await wt(1500)
ok('1 an old stored deal moves to the deal list once, same id', (await S()).opps.some(o => o.Id === 'deal_old1') && !((await L()).records.deal || []).length)
// 1c. Convert a lead: the deal is in the deal list, with the person as a contact role.
await go(p, '/accounts?tab=leads', 1000)
await p.evaluate(() => { const c = document.querySelector('.record-table tbody td.record-table-primary'); (c?.querySelector('a, button') || c)?.click() }); await wt(1000)
await click('main button', /^Convert to deal$/); await wt(300); await click('[role=dialog] button', /^Convert$/); await wt(800)
const conv = (await S()).opps.find(o => o.raya?.fromLead)
ok('1 Convert puts the deal in the deal list with its contact role', !!conv && (conv.contactRoles || []).length === 1 && /#\/crm\/deals\//.test(await p.evaluate(() => location.hash)), JSON.stringify(conv || {}).slice(0, 120))

// 2. A Raya suggestion to move a deal to Closed Lost: Approve opens the gate; Move with a reason moves it.
await setS("s.crm.suggestions = [{ id: 'sug_gate1', object: 'deal', recordId: '006RAYA00000002YDA', field: 'StageName', value: 'Closed Lost', quote: 'We went with another vendor.', source: { kind: 'email', from: 'Buyer', at: new Date().toISOString() }, why: 'They said no', status: 'pending', at: new Date().toISOString() }, ...s.crm.suggestions]")
await go(p, '/crm/deals/006RAYA00000002YDA', 100); await p.reload(); await wt(1500)
await p.evaluate(() => [...document.querySelectorAll('.suggestion-card, [class*=suggestion]')].find(c => /Closed Lost/.test(c.innerText))?.querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Approve') b.click() })); await wt(500)
const dlg = await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')
ok('2 Approve on a move to Closed Lost opens the gate, nothing written yet', /Move to Closed Lost/.test(dlg) && (await S()).opps.find(o => o.Id === '006RAYA00000002YDA').StageName !== 'Closed Lost', dlg.slice(0, 80))
await p.click('[aria-label^="Loss reason"]'); await wt(200); await click(MI, /^Competitor$/); await wt(200)
await click('[role=dialog] button', /^Move$/); await wt(600)
const lost = (await S()).opps.find(o => o.Id === '006RAYA00000002YDA'), sg = (await S()).crm.suggestions.find(x => x.id === 'sug_gate1')
ok('2 Move saves the reason, moves the deal and applies the suggestion', lost.StageName === 'Closed Lost' && lost.raya?.lossReason === 'Competitor' && sg.status === 'applied', `${lost.StageName} ${lost.raya?.lossReason} ${sg.status}`)

// 3 and 4. Attendance changes in the grid reach the event.
await go(p, '/events/ev-austin?tab=results', 1200)
const tile = async l => p.evaluate(x => [...document.querySelectorAll('.events-tile')].find(t => t.innerText.includes(x))?.querySelector('b')?.innerText, l)
const funnel = async l => p.evaluate(x => [...document.querySelectorAll('.events-funnel-row')].find(t => t.innerText.startsWith(x))?.querySelector('b')?.innerText, l)
const m0 = Number(await tile('Meetings booked')), l0 = Number(await funnel('Booth leads'))
await setS("s.crm.edits = s.crm.edits || {}; s.crm.edits.attendance = { ...(s.crm.edits.attendance || {}), 'att_ev-austin_1': { status: 'Met' } }")
await setL("v.trash = [...(v.trash || []), 'att_ev-austin_2']")
await p.reload(); await wt(1500)
ok('3 status Met set in the grid counts as a meeting in Results', Number(await tile('Meetings booked')) === m0 + 1, `${m0} → ${await tile('Meetings booked')}`)
ok('4 a trashed attendance row leaves Results', Number(await funnel('Booth leads')) === l0 - 1, `${l0} → ${await funnel('Booth leads')}`)
await go(p, '/events/ev-austin?tab=people', 1000)
ok('3 the People tab shows the grid\'s status', /Dana Whitfield[\s\S]{0,120}Met/.test(await main()) && !/Rachel Ortiz/.test(await main()))

// 5. Delete an event made in the grid: it stays deleted after a reload. The generic event page sends you to the real one.
await setL("v.records.event = [{ Id: 'ev_local1', name: 'Local Roadshow', date: '2026-12-20', city: 'Denver, Colorado', days: 1, cost: 0 }]")
await go(p, '/events/ev_local1', 100); await p.reload(); await wt(1500)
await p.click('[aria-label="Event options"]'); await wt(250); await click(MI, /^Delete event$/); await wt(600)
await p.reload(); await wt(1500)
ok('5 a deleted grid-made event stays deleted after a reload', !/Local Roadshow/.test(await main()) && await p.evaluate(() => location.hash) === '#/events')
await go(p, '/crm/events/ev-chicago', 1200)
ok('5 #/crm/events/<id> opens the event\'s own page', await p.evaluate(() => location.hash) === '#/events/ev-chicago' && /RevOps Summit Chicago/.test(await main()))

// 6. Import booth leads at Chicago from the sample export: the new ones become Leads, source Event, linked to the event.
await go(p, '/events/ev-chicago?tab=booth', 1200)
await click('main button', /^Import booth leads$/); await wt(300)
await click('[role=dialog] button', /^Use a sample/); await wt(300)
await click('[role=dialog] button', /^Match to the CRM$/); await wt(300)
await click('[role=dialog] button', /^Add \d+ leads?$/); await wt(700)
const leads = ((await L()).records.lead || []).filter(r => r.SourceEventId === 'ev-chicago')
ok('6 new booth leads become Leads with source Event and the event linked', leads.length > 0 && leads.every(r => r.LeadSource === 'Event' && r.Status === 'New'), leads.map(r => r.Name).join(', '))
const booth = (await S()).boothLeads?.['ev-chicago'] || []
ok('6 each of those booth leads links to its Lead', leads.every(r => booth.some(x => x.leadId === r.Id)))
await go(p, '/crm/leads/' + leads[0]?.Id, 1200)
ok('6 the Lead says where it came from', /booth scan at RevOps Summit Chicago/.test(await main()) && /Sourced by event\s*RevOps Summit Chicago/.test(await p.evaluate(() => document.querySelector('.record-page-side')?.innerText || '')))
await click('main button', /^Convert to deal$/); await wt(300); await click('[role=dialog] button', /^Convert$/); await wt(800)
const d6 = (await S()).opps.find(o => o.raya?.fromLead === leads[0]?.Id)
ok('6 Convert carries the event to the deal (Sourced by event)', d6?.SourceEventId === 'ev-chicago', d6?.SourceEventId)
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close(); done()
