// 1 list per object, in its module (9 Nov 2026, Mothi: "the back option is not clear, the ia is bad", then "where all these tabs linked
// to, IA is not right, flows are incorrect I guess its creating temp screens"). The rule lives in src/ia.js. This checks:
//   1. the old generic list #/crm/<object> opens the object's tab in its module, with the search kept;
//   2. that module page lights its sidebar row, selects that tab, and shows only its own module's tabs (no row of every object);
//   3. a record page's breadcrumb starts at the module, and its list crumb goes back to that same tab.
// Run: BASE=http://localhost:5175/ node tests/ia-home.test.mjs
import { launch, page, go, fresh, suite, wt, errs } from './lib.mjs'
const { ok, done } = suite('ia-home')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
// Written out, so a change to the rule shows here as a failing line, not a silent move. [old list, lands on, sidebar row, selected tab, module tabs]
const MAP = [
  ['companies', '#/accounts', 'Companies', 'Companies', 'Companies,People,Leads,Meetings,Renewals'],
  ['people', '#/accounts?tab=people', 'Companies', 'People', 'Companies,People,Leads,Meetings,Renewals'],
  ['leads', '#/accounts?tab=leads', 'Companies', 'Leads', 'Companies,People,Leads,Meetings,Renewals'],
  ['renewal', '#/accounts?tab=renewal', 'Companies', 'Renewals', 'Companies,People,Leads,Meetings,Renewals'],
  ['deals', '#/pipeline', 'Deals', null, ''],
  ['events', '#/events', 'Events', 'Events', 'Events,Attendance'],
  ['attendance', '#/events?tab=attendance', 'Events', 'Attendance', 'Events,Attendance'],
]
// The module's tab row (.crm-tabs), each tab as [name, selected]. A module with 1 list has none.
const tabs = () => p.evaluate(() => { const l = document.querySelector('main .crm-tabs'); return l ? [...l.querySelectorAll('[role=tab]')].map(t => [t.textContent.trim().replace(/\d+$/, '').trim(), t.getAttribute('aria-selected') === 'true']) : [] })
for (const [slug, lands, row, sel, mod] of MAP) {
  await go(p, '/crm/' + slug + '?q=a', 1200)
  const hash = await p.evaluate(() => location.hash)
  ok(`${slug}: #/crm/${slug} opens ${lands}`, hash.startsWith(lands) && /[?&]q=a/.test(hash), hash)
  const lit = await p.evaluate(() => [...document.querySelectorAll('aside .nav-row.on')].map(r => r.innerText.trim()))
  ok(`${slug}: the sidebar lights ${row} only`, lit.length === 1 && lit[0] === row, lit.join(','))
  const t = await tabs()
  ok(`${slug}: ${mod ? `the module shows its own tabs (${mod}) with ${sel} selected` : 'the module has 1 list and no tab row'}`,
    mod ? t.map(x => x[0]).join(',').toLowerCase() === mod.toLowerCase() && t.find(x => x[1])?.[0].toLowerCase() === sel.toLowerCase() : !t.length, t.map(x => (x[1] ? '*' : '') + x[0]).join(','))
}
// Record pages: module first, then the list when it has its own name; the list crumb goes back to that tab.
for (const [path, crumbs, back] of [['/crm/attendance/att_ev-austin_0', 'Events,Attendance', '#/events?tab=attendance'], ['/crm/renewal/rnw_01', 'Companies,Renewals', '#/accounts?tab=renewal'],
  ['/crm/people/003RAYA00000001YDA', 'Companies,People', '#/accounts?tab=people'], ['/crm/companies/001RAYA00000001YDA', 'Companies', '#/accounts'], ['/crm/deals/006RAYA00000007YDA', 'Deals', '#/pipeline']]) {
  await go(p, path, 1200)
  const bc = await p.evaluate(() => [...document.querySelectorAll('.crm-breadcrumb button')].map(x => x.innerText.trim()))
  ok(`${path}: breadcrumb ${crumbs.replace(',', ' › ')}`, bc.join(',') === crumbs, bc.join(' › '))
  await p.evaluate(() => [...document.querySelectorAll('.crm-breadcrumb button')].pop()?.click()); await wt(800)
  ok(`${path}: its list crumb goes back to ${back}`, await p.evaluate(() => location.hash) === back, await p.evaluate(() => location.hash))
}
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close(); done()
