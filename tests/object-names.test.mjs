// Object names (9 Nov 2026, Mothi: "can you keep object name consistent across entire app"). 1 object, 1 name: the data model
// labels in src/crm.js OBJECTS (Companies, People, Deals, Leads, Events, Attendance, Meetings). On every route this reads each short
// label (nav, headings, tabs, buttons, chips, column headers, placeholders, aria-labels) and fails on a synonym:
//   Account(s) for a company, Opportunit(y|ies) for a deal, Contact(s) for a person, and Pipeline as the name of the Deals page.
// Exceptions are named below, each with its reason. Labels over 6 words are sentences and are read by the prose check instead.
// Run: BASE=http://localhost:5175/ node tests/object-names.test.mjs
import { launch, page, go, fresh, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('object-names')

const SYN = /\b(accounts?|opportunit(?:y|ies)|contacts?)\b/i
const KEEP = [
  [/^\/settings/, /^account$|delete account|your account/i],        // Settings > Account is your login, not a company
  [/^\/settings\/connectors|^\/connectors/, /.*/],                 // a connector lists the other app's own objects (Salesforce Accounts, Google Contacts)
  [/./, /account (executive|manager)/i],                           // job titles
  [/./, /^(salesforce|hubspot|zoho|highlevel)\b/i],                 // the other CRM's object names on the mapping screen
  [/./, /contact (role|info|us)|to contact|ready to contact|no contact in/i], // contact as a verb or a role, not the object
  [/^\/settings\/platform/, /^(account|contact|opportunity)$/i],    // CRM sync: the CRM's own name in its column
]
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const bad = [], pipelineTitles = [], seen = new Set()
const extra = ['/accounts', '/accounts?tab=people', '/accounts?tab=meetings', '/pipeline', '/contacts', '/opportunities', '/customers', '/crm/companies', '/crm/people', '/crm/deals', '/settings/access', '/settings/platform', '/import', '/journeys', '/outbound']
for (const r of [...new Set([...ROUTES, ...extra])].filter(r => !/signin|welcome|demo|invite/.test(r))) {
  try { await go(p, r, 500) } catch { continue }
  const labels = await p.evaluate(() => [...document.querySelectorAll('nav a, nav button, .nav-row, h1, h2, h3, [role=tab], th, [role=columnheader], button, label, .section-label-title, .chip, [placeholder], [aria-label]')]
    .filter(e => e.checkVisibility()).map(e => (e.getAttribute('placeholder') || e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim())
    .filter(x => x && x.split(' ').length <= 6))
  for (const x of labels) {
    if (!SYN.test(x) || KEEP.some(([rr, lr]) => rr.test(r) && lr.test(x))) continue
    const k = r + ' "' + x + '"'; if (!seen.has(k)) { seen.add(k); bad.push(k) }
  }
  const h1 = await p.evaluate(() => [...document.querySelectorAll('h1')].map(h => h.textContent.trim()))
  if (h1.some(h => /^(pipeline|opportunities|accounts|contacts)$/i.test(h))) pipelineTitles.push(`${r}: ${h1.join(', ')}`)
}
const side = await p.evaluate(() => [...document.querySelectorAll('aside .nav-row')].map(r => r.textContent.trim()))
await go(p, '/home', 600)
const nav = await p.evaluate(() => [...document.querySelectorAll('aside .nav-row')].map(r => r.textContent.trim()))
await b.close()
ok('no short label calls an object by a synonym', !bad.length, bad.slice(0, 15).join(' | '))
ok('no page title is Pipeline, Opportunities, Accounts or Contacts', !pipelineTitles.length, pipelineTitles.slice(0, 8).join(' | '))
ok('the sidebar names Deals and Companies', nav.includes('Deals') && nav.includes('Companies') && !nav.some(x => /^(pipeline|accounts)$/i.test(x)), nav.join(',') || side.join(','))
done()
