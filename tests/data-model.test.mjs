// Data model (9 Nov 2026, docs/ia-data-model-2026-11-09.md). 4 steps:
//   1. a custom object holds records and opens the same grid, board and form at /crm/<id>, and a new one can go in the sidebar;
//   2. Event is a built-in object: /crm/events lists the events the Events page plans, and a field added to Event shows on both;
//   3. Attendance (person x event) is read from invites and booth leads; a lead match is never shown as a person;
//   4. Deal has Sourced by event; event Results show Sourced apart from Influenced; record pages list related records.
// Then the 5 follow-ups (9 Nov 2026, Mothi: "build all 5"):
//   5a. an event trashed in Records leaves the Events page; 5b. Attendance made by hand shows on the event's People tab;
//   5c. Raya suggests Sourced by event in Approvals; 5d. custom objects are in search, Import and Automations triggers;
//   5e. a custom object can be renamed and deleted (blocked while a field points at it).
// Run: BASE=http://localhost:5175/ node tests/data-model.test.mjs
import { launch, page, go, fresh, suite, wt, errs } from './lib.mjs'
const { ok, done } = suite('data-model')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const main = () => p.evaluate(() => document.querySelector('main')?.innerText || '')
const tabs = () => p.evaluate(() => [...document.querySelectorAll('.crm-tabs [role=tab]')].map(t => t.innerText.trim().toLowerCase()))

// 1. Custom object: Renewals (seeded) is a real list.
await go(p, '/crm/renewal', 1200)
// 1 list per object (src/ia.js): Renewals point at a company, so their list is a tab of Companies.
ok('1 /crm/renewal opens the Renewals tab of Companies', await p.evaluate(() => location.hash) === '#/accounts?tab=renewal' && (await tabs()).some(t => /^renewals/.test(t)) && await p.evaluate(() => /^Renewals/i.test(document.querySelector('.crm-tabs [aria-selected=true]')?.innerText || '')), await p.evaluate(() => location.hash))
ok('1 Renewals lists its 3 records with the company linked', /Brightline Health 2027/.test(await main()) && /3 records/.test(await main()))
{ const t = await tabs(); ok('1 Companies shows only its own tabs, Renewals among them', t.join(',').replace(/\s*\d+/g, '') === 'companies,people,leads,meetings,renewals', t.join(',')) }
await go(p, '/events', 900)
{ const t = await tabs(); ok('1 Events shows its own tabs: Events and Attendance', t.join(',') === 'events,attendance', t.join(',')) }
await go(p, '/crm/renewal/rnw_01', 1200)
ok('1 a renewal opens its record page with properties', /Contract value/.test(await main()) && /Health/.test(await main()))
// A new object from Settings, put in the sidebar.
await go(p, '/settings/data-model', 900)
await p.evaluate(() => [...document.querySelectorAll('main button')].find(b => /New object/.test(b.textContent))?.click()); await wt(400)
await p.type('[role=dialog] input', 'Partners'); await wt(150)
await p.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Create')?.click()); await wt(700)
await go(p, '/crm/partners', 900)
const side = await p.evaluate(() => [...document.querySelectorAll('aside .nav-row')].map(r => r.innerText.trim()))
ok('1 a new object shows in the sidebar after Companies, lit on its page', side.indexOf('Partners') === side.indexOf('Companies') + 1 && await p.evaluate(() => document.querySelector('aside .nav-row.on')?.innerText.trim() === 'Partners'), side.join(','))
ok('1 the new object opens an empty list with New', /New partner/.test(await main()), (await main()).slice(0, 120))

// 2. Event is in the data model.
await go(p, '/crm/events', 1200)
{ const m = await main(); ok('2 /crm/events opens the Events list with the 3 planned events', await p.evaluate(() => location.hash) === '#/events' && ['RevOps Summit Chicago', 'Pipeline Week Boston', 'SaaS Sales Week Austin'].every(x => m.includes(x))) }
ok('2 the sidebar lights Events on /crm/events', await p.evaluate(() => document.querySelector('aside .nav-row.on')?.innerText.trim() === 'Events'))
await p.evaluate(() => { const K = 'raya_crm_settings_v1', cs = JSON.parse(localStorage.getItem(K) || '{}'); cs.objects = cs.objects || {}
  cs.objects.event = [{ key: 'name', label: 'Name', type: 'text', primary: true }, { key: 'tier', label: 'Sponsor tier', type: 'select', options: ['Gold', 'Silver'], added: true }]
  localStorage.setItem(K, JSON.stringify(cs)) })
await go(p, '/events/ev-chicago', 100); await p.reload(); await wt(1500)
ok('2 a field added to Event shows on the Events page', /Sponsor tier/.test(await p.evaluate(() => document.querySelector('.events-side')?.innerText || '')))
await p.evaluate(() => document.querySelector('[aria-label="Edit Sponsor tier"]')?.click()); await wt(300)
const opts = await p.evaluate(() => [...document.querySelectorAll('[role=menuitemradio], [role=option]')].map(x => x.innerText.trim()))
ok('2 its select lists the options by name', opts.includes('Gold') && opts.includes('Silver'), opts.join(','))

// 3. Attendance.
await go(p, '/crm/attendance', 1200)
const att = await main()
ok('3 Attendance reads the Austin booth leads (Met for the meeting)', /Kai Lindqvist at SaaS Sales Week Austin/.test(att) && /Met/.test(att) && /Booth scan/.test(att))
ok('3 no raw id shows where a person would be', !/00QRAYA|003RAYA/.test(att))

// 4. Sourced by event, results, related lists.
await go(p, '/crm/deals/006RAYA00000007YDA', 1500)
ok('4 a deal shows Sourced by event', /Sourced by event\s+SaaS Sales Week Austin/.test(await p.evaluate(() => document.querySelector('.record-page-side')?.innerText || '')))
await go(p, '/events/ev-austin?tab=results', 1200)
const res = await main()
ok('4 Results show Sourced apart from Influenced', /Sourced/.test(res) && /Influenced/.test(res) && /Deals sourced by this event/.test(res) && /Quarry Labs, Starter/.test(res))
await go(p, '/crm/companies/001RAYA00000009YDA', 1500)
ok('4 a company page lists the renewals that point at it', await p.evaluate(() => [...document.querySelectorAll('.section-label-title')].some(x => /^Renewals/.test(x.innerText))))

// 5a. Trash an event from the grid's store: the Events page drops it; Restore brings it back.
const LK = 'raya.crm.local.v1'
const local = fn => p.evaluate(src => { const K = 'raya.crm.local.v1', v = JSON.parse(localStorage.getItem(K) || '{"records":{},"trash":[]}'); localStorage.setItem(K, JSON.stringify(new Function('v', src)(v) || v)) }, fn)
await local("v.trash = [...(v.trash || []), 'ev-boston']; v.trashedAt = { ...(v.trashedAt || {}), 'ev-boston': new Date().toISOString() }")
await go(p, '/events', 100); await p.reload(); await wt(1200)
ok('5a an event trashed in Records leaves the Events page', !/Pipeline Week Boston/.test(await main()) && /RevOps Summit Chicago/.test(await main()))
await local("v.trash = (v.trash || []).filter(x => x !== 'ev-boston')")
await p.reload(); await wt(1200)
ok('5a restored from the trash, it is back', /Pipeline Week Boston/.test(await main()))

// 5b. Attendance made by hand joins the event's People tab.
await local("v.records.attendance = [{ Id: 'att_hand1', name: 'Priya Shah at RevOps Summit Chicago', event: 'ev-chicago', status: 'Registered', company: 'Wrenfield Analytics' }]")
await go(p, '/events/ev-chicago?tab=people', 100); await p.reload(); await wt(1200)
{ const m = await main(); ok('5b a hand-made Attendance row shows on the People tab, marked By hand', /Priya Shah/.test(m) && /By hand/.test(m) && /Registered/.test(m), m.slice(0, 200)) }
ok('5b the People tab counts it', await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].some(t => /^People\s*\d+/i.test(t.innerText.trim()))))

// 5c. A deal at an account met at the booth, with no event set: Raya suggests the event.
await p.evaluate(() => { const K = 'raya_state_v1', s = JSON.parse(localStorage.getItem(K)); s.opps = s.opps.map(o => o.Id === '006RAYA00000007YDA' ? { ...o, SourceEventId: '' } : o)
  s.crm.suggestions = (s.crm.suggestions || []).filter(u => u.field !== 'SourceEventId'); localStorage.setItem(K, JSON.stringify(s)) })
await go(p, '/crm/deals/006RAYA00000007YDA', 100); await p.reload(); await wt(1500)
const sug = await p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).crm.suggestions.filter(u => u.field === 'SourceEventId'))
ok('5c Raya suggests Sourced by event = Austin for Quarry Labs, Starter', sug.length === 1 && sug[0].value === 'ev-austin' && sug[0].status === 'pending', JSON.stringify(sug).slice(0, 200))
ok('5c the deal page shows the suggestion with its reason', /Kai Lindqvist/.test(await main()), (await main()).slice(0, 300))
await p.reload(); await wt(1200)
ok('5c a reload does not suggest it twice', (await p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).crm.suggestions.filter(u => u.field === 'SourceEventId').length)) === 1)

// 5d. Search, Import and Automations know custom objects.
await go(p, '/home', 900)
await p.keyboard.down('Meta'); await p.keyboard.press('k'); await p.keyboard.up('Meta'); await wt(400)
await p.type('[role=combobox]', 'Brightline Health 2027'); await wt(500)
ok('5d search finds a renewal by name, under Renewals', await p.evaluate(() => /Renewals[\s\S]*Brightline Health 2027/.test(document.querySelector('[role=dialog]')?.innerText || '')))
await p.keyboard.press('Escape')
await go(p, '/import', 900)
{ const t = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(x => x.textContent.trim())); ok('5d Import offers Renewals and Partners, not Events or Attendance', t.includes('Renewals') && t.includes('Partners') && !t.includes('Events') && !t.includes('Attendance'), t.join(',')) }
await go(p, '/automations/a4', 1200)
const MI = '[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox]'
await p.click('[aria-label^="Trigger:"]'); await wt(300)
await p.evaluate(mi => [...document.querySelectorAll(mi)].find(o => /Record changes/.test(o.textContent))?.click(), MI); await wt(400)
await p.click('[aria-label^="Record:"]'); await wt(300)
{ const o = await p.evaluate(mi => [...document.querySelectorAll(mi)].map(x => x.textContent.trim()), MI); ok('5d an automation can start when a renewal or event changes', ['renewal', 'event', 'deal'].every(x => o.includes(x)), o.join(',')) }

// 5e. Rename, then delete, a custom object. Renewals is blocked while... nothing points at it, so use Partners.
await go(p, '/settings/data-model?object=partners', 900)
await p.click('[aria-label="More for Partners"]'); await wt(250)
await p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].find(b => /Edit object/.test(b.textContent))?.click()); await wt(300)
await p.evaluate(() => { const i = document.querySelector('[role=dialog] input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Resellers'); i.dispatchEvent(new Event('input', { bubbles: true })) }); await wt(150)
await p.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Save')?.click()); await wt(500)
const at2 = await p.evaluate(() => location.hash)
await go(p, '/home', 700)
const side2 = await p.evaluate(() => [...document.querySelectorAll('aside .nav-row')].map(r => r.innerText.trim()))
ok('5e a renamed object keeps its address and shows its new name', side2.includes('Resellers') && !side2.includes('Partners') && /object=partners/.test(at2), side2.join(','))
await go(p, '/settings/data-model?object=partners', 900)
await p.click('[aria-label="More for Resellers"]'); await wt(250)
await p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].find(b => /Delete object/.test(b.textContent))?.click()); await wt(300)
await p.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Delete object')?.click()); await wt(600)
// The Objects list only: the change log below it rightly says "Resellers deleted".
const dm = await p.evaluate(() => document.querySelector('main .set-card')?.innerText || ''); await go(p, '/home', 700)
ok('5e a deleted object leaves the data model and the sidebar', !/Resellers/.test(dm) && /Renewals/.test(dm) && !(await p.evaluate(() => [...document.querySelectorAll('aside .nav-row')].map(r => r.innerText.trim()))).includes('Resellers'), dm.slice(0, 200))
// Blocked: a field on Deal that points at Renewals.
await p.evaluate(() => { const K = 'raya_crm_settings_v1', cs = JSON.parse(localStorage.getItem(K) || '{}'); cs.objects = cs.objects || {}
  cs.objects.deal = [{ key: 'Name', label: 'Name', type: 'text', primary: true }, { key: 'renewalRef', label: 'Renewal', type: 'relation', target: 'renewal', added: true }]; localStorage.setItem(K, JSON.stringify(cs)) })
await go(p, '/settings/data-model?object=renewal', 100); await p.reload(); await wt(1200)
await p.click('[aria-label="More for Renewals"]'); await wt(250)
await p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].find(b => /Delete object/.test(b.textContent))?.click()); await wt(300)
ok('5e delete is blocked while a field points at the object, and names it', /in use/.test(await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')) && /Deals: Renewal/.test(await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')))
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close(); done()
