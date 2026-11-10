// Model map audit (9 Nov 2026, Mothi: "test all new components are rightly mapped to respective modules with right point of discovery
// and IA, from data model pov, ontologies & entities mapped rightly", then "think of crud for these").
// For each entity in crm.js OBJECTS and each new feature (tags, notes, record messages), this checks 4 things:
//   1. Model: it is in the data model, its icon is its entity icon (src/ontology.js), every relation points at a real object,
//      and the record it points at lists it back (related list).
//   2. Discovery: where a person finds it. Sidebar row lit on its page, Records tab, search group named after it, Settings.
//   3. Modules: Import and Automations know it (Event and Attendance are kept out of Import on purpose).
//   4. CRUD: create, read (list and record page), update in place, delete to the trash, and restore from Settings > Trash.
// A FAIL is a gap in the product, named with where it is. It prints a matrix at the end.
// Run: BASE=http://localhost:5175/ node tests/model-map.test.mjs
import { launch, page, go, fresh, suite, wt, errs } from './lib.mjs'
const { ok, done } = suite('model-map')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const T = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const has = (sel, re) => p.evaluate((s, r) => [...document.querySelectorAll(s)].some(x => x.checkVisibility() && new RegExp(r, 'i').test((x.getAttribute('aria-label') || x.textContent || '').trim())), sel, re.source)
const click = (sel, re) => p.evaluate((s, r) => { const x = [...document.querySelectorAll(s)].find(x => x.checkVisibility() && new RegExp(r, 'i').test((x.getAttribute('aria-label') || x.textContent || '').trim())); x?.click(); return !!x }, sel, re.source)
const MI = '[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox]'
const M = {} // matrix: entity -> column -> ✓ / ✗ / –
const mark = (e, col, v) => { (M[e] ||= {})[col] = v === null ? '–' : v ? '✓' : '✗'; return v }

// The model, read from the running app (same modules the pages use).
await go(p, '/home', 800)
const model = await p.evaluate(async () => {
  const crm = await import('/src/crm.js'), ont = await import('/src/ontology.js')
  return { objects: Object.values(crm.OBJECTS).map(o => ({ id: o.id, label: o.label, one: o.one, icon: o.icon, custom: !!o.custom, slug: crm.SLUG_OF[o.id],
    rels: (o.fields || []).filter(f => f.type === 'relation').map(f => ({ key: f.key, target: f.target })), keys: (o.fields || []).map(f => f.key.toLowerCase()) })),
    entity: ont.ENTITY_ICON,
    // Custom objects come from Settings (data/crmSettings.js), which may load as a second copy of crm.js here: read them from there.
    customs: (await import('/src/data/crmSettings.js')).getCs().customs.map(o => ({ id: o.id, label: o.label, one: o.one || o.label, icon: o.icon, custom: true, slug: o.id,
      rels: (o.fields || []).filter(f => f.type === 'relation').map(f => ({ key: f.key, target: f.target || 'company' })), keys: (o.fields || []).map(f => f.key.toLowerCase()) })) }
})
const objs = [...model.objects.filter(o => !o.custom), ...model.customs]
const ids = objs.map(o => o.id)

// 1. Model
for (const o of objs) {
  const want = model.entity[o.id]
  ok(`model ${o.id}: icon is its entity icon`, mark(o.id, 'icon', o.custom ? !Object.values(model.entity).includes(o.icon) : o.icon === want), `${o.icon} vs ${want || 'not an entity icon'}`)
  const bad = o.rels.filter(r => !ids.includes(r.target))
  ok(`model ${o.id}: every relation points at a real object`, mark(o.id, 'relations', !bad.length), bad.map(r => r.key + '→' + r.target).join(', '))
}

// 2-4. Per object: discovery, modules, CRUD.
const SEARCH_SKIP = { attendance: 'a join row (person at event), found from the event and the person', lead: null }
for (const o of objs) {
  const isEvent = o.id === 'event'
  await go(p, '/crm/' + o.slug, 1200)
  // Discovery
  const lit = await T('aside .nav-row.on')
  ok(`find ${o.id}: a sidebar row is lit on its list`, mark(o.id, 'sidebar', !!lit.trim()), lit || 'none lit')
  ok(`find ${o.id}: a Records tab named ${o.label}`, mark(o.id, 'tab', await has('.crm-tabs [role=tab]', new RegExp('^' + o.label + '$'))))
  // Read: list
  const rows = await p.evaluate(() => document.querySelectorAll('.record-table tbody tr').length)
  ok(`read ${o.id}: list shows records`, mark(o.id, 'list', rows > 0), rows + ' rows')
  // Create
  const createAt = isEvent ? (await go(p, '/events', 900), await has('main button', /^New event$/)) : await has('main button', new RegExp('^New ' + o.one + '$'))
  ok(`create ${o.id}: a New ${o.one.toLowerCase()} button`, mark(o.id, 'create', createAt))
  // Read: record page
  await go(p, '/crm/' + o.slug, 1000)
  const name = await p.evaluate(() => document.querySelector('.record-table tbody td.record-table-primary')?.innerText.trim() || '')
  await p.evaluate(() => { const c = document.querySelector('.record-table tbody td.record-table-primary'); (c?.querySelector('a, button') || c)?.click() }); await wt(1200)
  const h1 = await T('h1')
  ok(`read ${o.id}: its record page opens with its name`, mark(o.id, 'page', !!name && h1.includes(name.split('\n')[0])), `${name} → ${h1}`)
  const at = await p.evaluate(() => location.hash)
  // Update in place
  const upd = isEvent ? await click('main button', /^Edit$/) && await p.evaluate(() => !!document.querySelector('[role=dialog] input'))
    : (await p.evaluate(() => document.querySelector('.record-page-side .record-page-value')?.click()), await wt(300), await p.evaluate(() => !!document.querySelector('.record-page-side input, .record-page-side textarea, [role=menu]')))
  ok(`update ${o.id}: a field edits on its page`, mark(o.id, 'update', upd))
  await p.keyboard.press('Escape'); await wt(200)
  // Delete, then restore from Settings > Trash (the toast's Undo goes away, so Trash is the lasting way back).
  await p.evaluate(() => { const K = 'raya.crm.local.v1', v = JSON.parse(localStorage.getItem(K) || '{"records":{},"trash":[]}'); localStorage.setItem(K + '.bak', JSON.stringify(v)) })
  const del = isEvent ? (await p.click('[aria-label="Event options"]').catch(() => {}), await wt(250), await has(MI, /^Delete event$/))
    : (await p.click(`[aria-label="${o.one} actions"]`).catch(() => {}), await wt(250), await has(MI, /^Move to trash$/))
  ok(`delete ${o.id}: its page can delete it`, mark(o.id, 'delete', del))
  await p.keyboard.press('Escape'); await wt(150)
  // Restore: trash the first record through the shared store, then look for it in Settings > Trash.
  const rid = await p.evaluate(h => decodeURIComponent(h.split('/').pop().split('?')[0]), at)
  await p.evaluate(id => { const K = 'raya.crm.local.v1', v = JSON.parse(localStorage.getItem(K) || '{"records":{},"trash":[]}'); v.trash = [...(v.trash || []), id]; v.trashedAt = { ...(v.trashedAt || {}), [id]: new Date().toISOString() }; localStorage.setItem(K, JSON.stringify(v)) }, rid)
  await go(p, '/settings/trash', 100); await p.reload(); await wt(1300)
  const inTrash = (await T('main')).includes(name.split('\n')[0])
  ok(`delete ${o.id}: a trashed record is listed in Settings > Trash to restore`, mark(o.id, 'restore', inTrash), `${name} (${rid})`)
  await p.evaluate(() => { const K = 'raya.crm.local.v1'; localStorage.setItem(K, localStorage.getItem(K + '.bak')) }); await p.reload(); await wt(800)
  // Search: the record's name finds it under a group named after its object.
  if (o.id in SEARCH_SKIP && SEARCH_SKIP[o.id]) mark(o.id, 'search', null)
  else {
    await go(p, '/home', 700)
    await p.keyboard.down('Meta'); await p.keyboard.press('k'); await p.keyboard.up('Meta'); await wt(350)
    await p.type('[role=combobox]', name.split('\n')[0]); await wt(500)
    const groups = await p.evaluate(n => [...document.querySelectorAll('[role=dialog] [role=group], [role=dialog] [role=presentation], [role=dialog] .command-palette-group')].filter(g => g.innerText.includes(n)).map(g => g.querySelector('[role=presentation], .command-palette-group-title, h3, h4')?.innerText.trim() || g.getAttribute('aria-label') || ''), name.split('\n')[0])
    const groupText = await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')
    const under = groups.length ? groups : [groupText.split('\n').find(l => l.trim() && l === l.toUpperCase()) || '']
    ok(`find ${o.id}: search finds "${name.split('\n')[0]}" under ${o.label}`, mark(o.id, 'search', under.some(g => new RegExp('^' + o.label + '$', 'i').test(g.trim())) || new RegExp(`${o.label}\\n[\\s\\S]{0,200}${name.split('\n')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(groupText)), under.join(', ') + ' | ' + groupText.slice(0, 120).replace(/\n/g, ' / '))
    await p.keyboard.press('Escape')
  }
  // Modules
  await go(p, '/import', 700)
  const imp = await has('[role=tab]', new RegExp('^' + o.label + '$'))
  const impWanted = !['event', 'attendance'].includes(o.id)
  ok(`module ${o.id}: Import ${impWanted ? 'takes' : 'leaves out'} it`, mark(o.id, 'import', imp === impWanted ? (impWanted ? true : null) : false) !== false)
  if (!impWanted) M[o.id].import = '–'
  await go(p, '/settings/data-model', 700)
  ok(`find ${o.id}: Settings > Data model lists it`, mark(o.id, 'settings', (await T('main')).includes(o.label)))
}
// Automations: 1 trigger list holds every object.
await go(p, '/automations/a4', 1200)
await p.click('[aria-label^="Trigger:"]'); await wt(250); await click(MI, /Record changes/); await wt(300)
await p.click('[aria-label^="Record:"]'); await wt(250)
const trig = await p.evaluate(mi => [...document.querySelectorAll(mi)].map(x => x.textContent.trim().toLowerCase()), MI)
await p.keyboard.press('Escape')
for (const o of objs) ok(`module ${o.id}: an automation can start on it`, mark(o.id, 'automation', trig.includes(o.one.toLowerCase())), trig.join(','))

// Related lists: the record a relation points at lists the records pointing at it.
await go(p, '/crm/companies/001RAYA00000009YDA', 1300)
ok('relation renewal.company: the company lists its Renewals', mark('renewal', 'related', await has('.section-label-title', /^Renewals/)))
await p.evaluate(() => { const K = 'raya.crm.local.v1', v = JSON.parse(localStorage.getItem(K) || '{"records":{},"trash":[]}'); v.records.attendance = [{ Id: 'att_map1', name: 'Ines Duarte at RevOps Summit Chicago', person: '003RAYA00000007YDA', event: 'ev-chicago', status: 'Registered' }]; localStorage.setItem(K, JSON.stringify(v)) })
await go(p, '/crm/people/003RAYA00000007YDA', 100); await p.reload(); await wt(1300)
ok('relation attendance.person: the person lists their Attendance', mark('attendance', 'related', await has('.section-label-title', /^Attendance/)))
await go(p, '/events/ev-chicago?tab=people', 1000)
ok('relation attendance.event: the event People tab lists it', /Ines Duarte/.test(await T('main')))
await go(p, '/events/ev-austin?tab=results', 1000)
ok('relation deal.SourceEventId: the event lists its sourced deals', mark('deal', 'related', /Deals sourced by this event[\s\S]*Quarry Labs, Starter/.test(await T('main'))))

// Features built on records: tags, notes, messages.
const F = (e, c, v) => mark(e, c, v)
const co = objs.find(o => o.id === 'company'), pe = objs.find(o => o.id === 'person')
ok('tags: a field in the data model on Company and Person (grid, filter, import, automations see it)', F('tags', 'model', co.keys.includes('tags') && pe.keys.includes('tags')), 'kept per record id in the Records store only')
await go(p, '/crm/people/003RAYA00000007YDA', 1200)
await click('.rp-side-card button', /^Add tag$/); await wt(200); await p.type('[aria-label="New tag"]', 'Map test'); await p.keyboard.press('Enter'); await wt(300)
ok('tags: create and read on the record page', F('tags', 'create', /Map test/.test(await T('.rp-tags'))) && F('tags', 'page', true))
ok('tags: rename a tag', F('tags', 'update', await has('.rp-tags button', /rename|edit tag/)))
await click('.rp-tags button', /^Remove tag Map test$/); await wt(250)
ok('tags: delete a tag', F('tags', 'delete', !/Map test/.test(await T('.rp-tags'))))
await go(p, '/crm/people', 1000)
ok('tags: a Tags column on the People list', F('tags', 'list', await has('.record-table th, [role=columnheader]', /^Tags$/)))
ok('notes: an object or relation in the data model (1 note on a company, person and deal)', F('notes', 'model', ids.includes('note')), 'kept per record id in the Records store; seed notes are hard-coded per company')
await go(p, '/crm/people/003RAYA00000007YDA', 1200)
await p.type('#rp-note', 'Map test note'); await click('.rp-note-actions button', /^Add note$/); await wt(300)
ok('notes: create from the record page, read in Activity and the Notes tab', F('notes', 'create', /Map test note/.test(await T('.timeline'))) && F('notes', 'page', true))
await go(p, '/crm/people/003RAYA00000007YDA?tab=notes', 1000)
ok('notes: edit a note', F('notes', 'update', await has('.record-view-notelist button', /^Edit/)))
ok('notes: delete a note', F('notes', 'delete', await has('.record-view-notelist button', /^Delete|Remove/)))
ok('notes: a list of all notes to search or filter', F('notes', 'list', false), 'no notes list anywhere')
// Messages: a draft from the record page waits in Approvals, can be edited there and skipped.
await go(p, '/crm/people/003RAYA00000007YDA', 1200)
await click('.record-hero-actions button', /Send a message/); await wt(300)
await p.type('[role=dialog] input', 'Map test subject'); await click('[role=dialog] button', /^Save draft$/); await wt(500)
await p.evaluate(() => window.dispatchEvent(new Event('raya:approvals'))); await wt(700)
const appr = await p.evaluate(() => [...document.querySelectorAll('.approvals-drawer, [role=dialog]')].map(d => d.innerText).join('\n'))
ok('messages: the draft is listed in Approvals', F('message', 'list', /Map test subject/.test(appr)) && F('message', 'create', true), appr.slice(0, 160).replace(/\n/g, ' / '))
ok('messages: the draft can be edited in Approvals', F('message', 'update', /Map test subject[\s\S]{0,600}(Edit)/.test(appr)))
ok('messages: the draft can be skipped in Approvals', F('message', 'delete', /Map test subject[\s\S]{0,600}(Skip|Discard|Decline|Reject)/.test(appr)))
ok('messages: the person page shows the draft it made', F('message', 'page', false), 'the Emails tab lists inbox mail only')

// 5. Trace (Kognitos "Traceable": every action points to who did it, when, and from what). Each write below must leave a line
// on the record's Activity, with the actor, that a person can read later. A missing line is a write nobody can audit.
const act = () => T('.timeline')
await go(p, '/crm/people/003RAYA00000007YDA', 1200)
await p.click('[aria-label="Edit name"]'); await wt(200)
await p.evaluate(() => { const i = document.querySelector('.record-hero-rename'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Ines Duarte Map'); i.dispatchEvent(new Event('input', { bubbles: true })) })
await p.keyboard.press('Enter'); await wt(500)
ok('trace person: a rename is logged with who and the old name', F('person', 'trace', /You changed Name from\s*Ines Duarte\s*to Ines Duarte Map/.test(await act())), (await act()).slice(0, 160))
await click('.rp-side-card button', /^Add tag$/); await wt(200); await p.type('[aria-label="New tag"]', 'Trace tag'); await p.keyboard.press('Enter'); await wt(300)
ok('trace tags: adding a tag is logged', F('tags', 'trace', /Trace tag/.test(await act())))
ok('trace notes: a note is logged with its author', F('notes', 'trace', /You added a note: Map test note/.test(await act())))
ok('trace message: a draft made here is logged on the person', F('message', 'trace', /Map test subject/.test(await act())))
await go(p, '/crm/renewal/rnw_01', 1200)
await p.evaluate(() => [...document.querySelectorAll('.record-page-side .record-page-property')].find(r => /^Health$/.test(r.querySelector('.record-page-label')?.innerText.trim() || ''))?.querySelector('.record-page-value')?.click()); await wt(300)
const inp = await p.$('.record-page-side input'); if (inp) { await inp.type(' traced'); await p.keyboard.press('Enter'); await wt(400) }
else { await p.evaluate(mi => [...document.querySelectorAll(mi + ', [role=option]')].find(x => /^(Amber|Red|Yellow|At risk|Watch)$/.test(x.textContent.trim()))?.click(), MI); await wt(400) }
ok('trace renewal (custom object): a field edit is logged', F('renewal', 'trace', /You changed/.test(await act())), (await act()).slice(0, 120) || 'no Activity')
// A record made in Raya (Records store, patchTraced): its edit is logged too.
await p.evaluate(() => { const K = 'raya.crm.local.v1', v = JSON.parse(localStorage.getItem(K) || '{"records":{},"trash":[]}'); v.records.renewal = [{ Id: 'rnw_local1', name: 'Quarry Labs 2027', health: 'Green' }]; localStorage.setItem(K, JSON.stringify(v)) })
await go(p, '/crm/renewal/rnw_local1', 100); await p.reload(); await wt(1300)
await p.evaluate(() => [...document.querySelectorAll('.record-page-side .record-page-property')].find(r => /^Health$/.test(r.querySelector('.record-page-label')?.innerText.trim() || ''))?.querySelector('.record-page-value')?.click()); await wt(300)
await p.evaluate(mi => [...document.querySelectorAll(mi + ', [role=option]')].find(x => /^(Amber|Red)$/.test(x.textContent.trim()))?.click(), MI); await wt(400)
ok('trace renewal made in Raya: a field edit is logged', F('renewal', 'trace local', /You changed Health from\s*\S+\s*to (Amber|Red)/.test(await act())), (await act()).slice(0, 140) || 'no Activity')
await go(p, '/events/ev-chicago', 1200)
await click('main button', /^Edit$/); await wt(300)
await p.evaluate(() => { const i = document.querySelectorAll('[role=dialog] input')[0]; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, i.value + ' traced'); i.dispatchEvent(new Event('input', { bubbles: true })) })
await click('[role=dialog] button', /^Save$/); await wt(400)
ok('trace event: an edit to the event is logged where the event lives', F('event', 'trace', /You changed|edited/.test(await T('main'))), 'the Events page has no history')
// A record you trash (not the seeded sample rows, which already say "Deleted by Taylor Reed").
await go(p, '/crm/companies/001RAYA00000009YDA', 1000)
await p.click('[aria-label="Company actions"]'); await wt(250); await click(MI, /^Move to trash$/); await wt(500)
await go(p, '/settings/trash', 1000)
const tr = await T('main'), row = (tr.match(/Brightline Health\n[^\n]*/) || [''])[0]
ok('trace delete: Trash says who deleted your record, not only when', F('company', 'trace delete', /Deleted by You|by You/i.test(row)), row.replace(/\n/g, ' / ') || 'not listed')
await go(p, '/settings/data-model?object=renewal', 900)
await p.click('[aria-label="More for Renewals"]'); await wt(250); await click(MI, /^Edit object$/); await wt(300)
await p.evaluate(() => { const i = document.querySelector('[role=dialog] input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Contract renewals'); i.dispatchEvent(new Event('input', { bubbles: true })) })
await click('[role=dialog] button', /^Save$/); await wt(500)
const clog = await T('.crm-settings-log')
ok('trace data model: renaming an object leaves a line with who and what', F('renewal', 'schema log', /You Renewals renamed to Contract renewals/.test(clog)), clog.slice(0, 160))

ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close()

// Matrix
const COLS = ['trace', 'trace local', 'trace delete', 'schema log', 'icon', 'relations', 'related', 'sidebar', 'tab', 'search', 'settings', 'import', 'automation', 'model', 'create', 'list', 'page', 'update', 'delete', 'restore']
const used = COLS.filter(c => Object.values(M).some(r => c in r))
console.log('\n' + ['entity', ...used].join(' | ') + '\n' + Object.entries(M).map(([e, r]) => [e, ...used.map(c => r[c] || ' ')].join(' | ')).join('\n'))
done()
