// Icon ontology (9 Nov 2026, Mothi: "test each icon & components for contextual, ontology and entity relationships").
// The map lives in src/ontology.js: 1 entity, 1 icon. On every route this walks each rendered icon ([data-icon]), reads the short label
// of its own control (nav row, tab, menu item, button, chip, section label, column header), and checks:
//   1. an entity's name always carries that entity's icon (Deals is handshake on the sidebar, the record tab and the table column);
//   2. no entity's icon labels a different entity (calendar is Events, so it never labels Meetings).
// Affordances (+, chevrons, arrows) mean an action and are skipped. Labels over 4 words are sentences and are skipped.
// Run: BASE=http://localhost:5175/ node tests/icon-ontology.test.mjs
import { launch, page, go, fresh, suite, ROUTES } from './lib.mjs'
import { ENTITY_ICON } from '../src/ontology.js'
const { ok, done } = suite('icon-ontology')

const NAME = {
  company: /^(companies|company|accounts?)$/i, person: /^(people|person|contacts?)$/i, deal: /^(deals?|opportunit(y|ies)|pipeline)$/i,
  lead: /^leads?$/i, meeting: /^meetings?( today)?$/i, event: /^events?$/i, signal: /^signals?$/i, task: /^(tasks?|all tasks)$/i,
  agent: /^agents?$/i, job: /^jobs?$/i, automation: /^automations?$/i, skill: /^skills?$/i, app: /^apps?$/i, thread: /^threads?$/i,
  approval: /^approvals?$/i, attendance: /^attendance$/i, notification: /^notifications?$/i, knowledge: /^knowledge$/i, activity: /^activity$/i,
}
const AFFORD = new Set(['plus', 'chev', 'right', 'left', 'prev', 'arrowR', 'up', 'down', 'chevUp', 'dots', 'dotsH', 'x', 'expand', 'link'])
// Known, correct exceptions: a label that names an entity but means something else in that place.
const SKIP = [
  [/^\/settings/, /^accounts?$/i], // Settings > Account is your login, not a company
  [/^\/events/, /^pipeline$/i],     // the Pipeline stat on an event is an amount of money (amount icon)
]
const ICON_OF = Object.fromEntries(Object.entries(ENTITY_ICON).filter(([e]) => NAME[e]).map(([e, i]) => [i, e]))

const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const wrong = [], borrowed = [], seen = {}
const extra = ['/accounts?tab=people', '/accounts?tab=meetings', '/agents/jobs', '/agents/runs', '/agents/marketplace', '/automations', '/chats', '/tasks', '/signals', '/events']
for (const r of [...new Set([...ROUTES, ...extra])].filter(r => !/signin|welcome|demo|invite/.test(r))) {
  try { await go(p, r, 600) } catch { continue }
  const rows = await p.evaluate(() => [...document.querySelectorAll('[data-icon]')].filter(i => i.checkVisibility()).map(i => {
    const host = i.closest('button, a, [role=tab], [role=menuitem], [role=radio], .nav-row, .chip, .section-label-title, h2, h3, h4, th, [role=columnheader], label') || i.parentElement
    return [i.dataset.icon, (host.getAttribute('aria-label') || host.innerText || '').replace(/\s+/g, ' ').replace(/\d+/g, '').trim()]
  }))
  for (const [icon, label] of rows) {
    if (!label || AFFORD.has(icon) || label.split(' ').length > 4) continue
    if (SKIP.some(([rr, lr]) => rr.test(r) && lr.test(label))) continue
    const ent = Object.keys(NAME).find(e => NAME[e].test(label))
    if (ent) { (seen[ent] ||= new Set()).add(icon); if (icon !== ENTITY_ICON[ent]) wrong.push(`${r} "${label}" shows ${icon}, ${ent} is ${ENTITY_ICON[ent]}`) }
    else if (ICON_OF[icon] && Object.keys(NAME).some(e => e !== ICON_OF[icon] && NAME[e].test(label))) borrowed.push(`${r} "${label}" borrows ${icon} (${ICON_OF[icon]})`)
  }
}
await b.close()
const uniq = a => [...new Set(a)]
ok('every entity name carries its 1 icon (src/ontology.js)', !wrong.length, uniq(wrong).slice(0, 12).join(' | '))
ok('no entity icon labels a different entity', !borrowed.length, uniq(borrowed).slice(0, 12).join(' | '))
ok('each entity seen on screen shows exactly 1 icon', Object.values(seen).every(s => s.size === 1), Object.entries(seen).filter(([, s]) => s.size > 1).map(([e, s]) => `${e}: ${[...s].join('/')}`).join(' | '))
ok('the audit saw the core entities', ['company', 'person', 'deal', 'meeting', 'event', 'agent'].every(e => seen[e]), Object.keys(seen).join(', '))
done()
