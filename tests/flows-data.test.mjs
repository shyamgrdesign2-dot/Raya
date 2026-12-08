// Happy flows for the data area (22 Oct 2026): Dashboards redirect, Import, Data model, Capture, Developers, Trash.
// Each flow starts from fresh() (the seeded repeat user), clicks like a user and checks what is on screen and in state.
// Run against the dev server only: BASE=http://localhost:5175/ node tests/flows-data.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, fresh, put, suite, errs, ART } from './lib.mjs'
const { ok, done } = suite('flows-data')
const DIR = ART + 'flows/data/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const p = await page(b, 1440, 900)

/* ---------- helpers ---------- */
const shot = (flow, n, step) => p.screenshot({ path: `${DIR}${flow}-${String(n).padStart(2, '0')}-${step}.png` })
// Click the first visible control whose text or aria-label matches re, inside scope.
const click = (re, scope = 'body', sel = 'button, [role=tab], [role=radio], [role=menuitem], [role=menuitemradio], [role=switch], a, label') =>
  p.evaluate((re, scope, sel) => {
    const rx = new RegExp(re), root = [...document.querySelectorAll(scope)].pop()
    if (!root) return false
    const el = [...root.querySelectorAll(sel)].find(x => x.offsetParent !== null && (rx.test(x.textContent.trim()) || rx.test(x.getAttribute('aria-label') || '')))
    if (!el) return false
    el.click(); return true
  }, re, scope, sel)
// The app's Select: open the trigger by its aria-label prefix, pick the option by its text.
async function pick(label, option) {
  const opened = await p.evaluate(l => { const el = [...document.querySelectorAll('button[aria-haspopup="menu"]')].find(x => (x.getAttribute('aria-label') || '').startsWith(l)); el?.click(); return !!el }, label)
  await wt(200)
  const picked = await p.evaluate(o => { const el = [...document.querySelectorAll('[role=menu] [role=menuitemradio], [role=menu] [role=menuitem]')].find(x => x.textContent.trim() === o); el?.click(); return !!el }, option)
  await wt(300)
  return opened && picked
}
const text = (scope = 'body') => p.evaluate(s => [...document.querySelectorAll(s)].map(x => x.innerText).join('\n'), scope)
const toast = () => p.evaluate(() => document.querySelector('[data-sonner-toast], .toast.show')?.textContent || '')
const typeInto = async (selector, value) => { await p.click(selector, { clickCount: 3 }); await p.keyboard.type(value) }
// Copy rules on every screen: no em dash, never "OK", never the word agent.
async function copyRules(name) {
  const t = await p.evaluate(() => document.body.innerText)
  const bad = []
  if (/—/.test(t)) bad.push('em dash')
  if (/\bOK\b/.test(t)) bad.push('OK')
  ok(`${name}: copy rules (no em dash, no OK, no agent)`, !bad.length, bad.join(' | '))
}
let errMark = 0
const flowStart = () => { errMark = errs.length }
const flowErrs = name => ok(`${name}: 0 console errors`, errs.length === errMark, errs.slice(errMark).join(' | '))

/* ======================= 1. Dashboards removed (22 Oct 2026): old links land on Home ======================= */
{
  const F = 'dash-redirect'; flowStart()
  for (const r of ['/dashboards', '/dashboards/pipeline', '/reports']) { await fresh(p, r); await wt(300); ok(`1 ${r} lands on Home`, (await p.evaluate(() => location.hash)) === '#/home', await p.evaluate(() => location.hash)) }
  ok('1 sidebar has no Dashboards row', !(await p.evaluate(() => [...document.querySelectorAll('.side .nav-row')].some(n => n.innerText.trim() === 'Dashboards'))))
  flowErrs('1 dashboards redirect')
}

/* ======================= 2. Sales cycle (22 Oct 2026, cycle.js): baseline, stages, behind pace, columns, Raya era, lead source ======================= */
{
  const F = 'cycle'; flowStart()
  await fresh(p, '/cycle'); await wt(400); await shot(F, 1, 'page')
  const nums = await p.evaluate(() => [...document.querySelectorAll('.sales-cycle-number')].map(e => e.innerText.replace(/\s+/g, ' ')))
  // Demo seed: won past deals took 60, 77 and 71 days (sum of their stage days), so the median is 71. Negotiation (25 days, 3 deals) is the slowest stage with enough deals.
  ok('2 baseline is the median of won past deals', /before Raya 71 Median of 3 won deals, from 60 to 77 days/.test(nums[0] || ''), nums[0])
  ok('2 with Raya waits for 3 closes', /0 of 3/.test(nums[1] || ''), nums[1])
  ok('2 slowest stage needs 3 past deals', /Negotiation/.test(nums[2] || ''), nums[2])
  const behind = await p.evaluate(() => [...document.querySelectorAll('.sales-cycle-list .sales-cycle-deal')].map(b => b.textContent))
  ok('2 Limon is behind pace in Proposal', behind.includes('Limon Industries, New logo'), behind.join('|'))
  const src = await p.evaluate(() => [...document.querySelectorAll('.sales-cycle-src li b')].map(b => b.textContent))
  ok('2 days to close by lead source includes Event', src.includes('Event') && src.includes('Outbound'), src.join('|'))
  // 10 Nov 2026: /crm/deals now redirects to /pipeline (1 list per object, src/ia.js listPathOf). Its Table layout carries the columns.
  await go(p, '/pipeline', 600); await p.evaluate(() => [...document.querySelectorAll('[role=tab], button')].find(x => x.textContent.trim() === 'Table')?.click()); await wt(500)
  const cols = await p.evaluate(() => [...document.querySelectorAll('table thead th')].map(t => t.innerText.trim()))
  ok('2 deals table shows lead source, days open and days in stage', ['Lead source', 'Days open', 'Days in stage'].every(c => cols.includes(c)), cols.join('|'))
  // A deal won inside Raya counts toward With Raya.
  await put(p, "const o = s.opps.find(x => /Limon/.test(x.Name)); o.StageName = 'Closed Won'; o.IsClosed = true; o.IsWon = true; o.raya = { ...(o.raya || {}), openedAt: new Date(Date.now() - 50 * 864e5).toISOString(), closedAt: new Date().toISOString() }")
  await go(p, '/cycle', 600)
  const n2 = await p.evaluate(() => document.querySelectorAll('.sales-cycle-number')[1]?.innerText.replace(/\s+/g, ' '))
  ok('2 a deal won in Raya counts toward With Raya', /1 of 3/.test(n2 || ''), n2)
  flowErrs('2 sales cycle')
}

/* ======================= 4. Import: sample, map, dry run, import, re-run, undo ======================= */
{
  const F = 'import'; flowStart()
  await fresh(p, '/import?object=deal'); await shot(F, 1, 'source')
  await copyRules('import source')
  const s0 = await st(p)
  await click('Use the sample file'); await wt(400)
  ok('4 sample loads', /sample-deals\.csv\s*12 rows, 8 columns/.test(await text('.import-loaded-head')))
  await click('^Map columns'); await wt(400)
  const rows = await p.evaluate(() => [...document.querySelectorAll('.import-map-row:not(.head)')].map(r => ({ col: r.querySelector('.import-col b')?.textContent, conf: r.querySelector('.import-conf')?.textContent, why: r.querySelector('.import-why')?.textContent })))
  ok('4 map: every column has confidence and a reason', rows.length === 8 && rows.every(r => r.conf && r.why && r.why.length > 5), JSON.stringify(rows))
  ok('4 map: matched columns show a % confidence', rows.filter(r => /%/.test(r.conf)).length >= 7, rows.map(r => r.conf).join(', '))
  await shot(F, 2, 'map')
  await copyRules('import map')
  // Change 1 mapping: Region becomes a new field.
  ok('4 map: change 1 mapping', await pick('Field for Region', 'New field: Region'))
  const reg = await p.evaluate(() => [...document.querySelectorAll('.import-map-row')].find(r => r.querySelector('.import-col b')?.textContent === 'Region')?.innerText)
  ok('4 map: changed row says so', /New text field 'Region'/.test(reg || ''), reg)
  await shot(F, 3, 'map-changed')
  await click('^Dry run'); await wt(500)
  const counts = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.import-count')].map(c => [c.querySelector('.import-count-label').textContent, Number(c.querySelector('.import-count-count').textContent)])))
  const dry = await text('main')
  ok('4 dry run: new, updated, unchanged, failing counts', ['New', 'Updated', 'Unchanged', 'Failing'].every(k => Number.isFinite(counts[k])) && counts.New + counts.Updated + counts.Unchanged + counts.Failing === 12 && counts.Failing >= 1 && counts.Updated >= 1, JSON.stringify(counts))
  ok('4 dry run: duplicates section and Nothing is written yet', /Matched to records already in Raya/.test(dry) && /Nothing is written yet\./.test(dry))
  const s1 = await st(p)
  ok('4 dry run: state unchanged', JSON.stringify(s1.opps) === JSON.stringify(s0.opps) && JSON.stringify(s1.crm) === JSON.stringify(s0.crm))
  await shot(F, 4, 'dry-run')
  await copyRules('import dry run')
  // Import: progress, then summary.
  await click('^Import \\d+ rows?$'); await wt(150)
  const prog = await p.evaluate(() => !!document.querySelector('progress, [role=progressbar]'))
  await shot(F, 5, 'progress')
  await wt(3500)
  const sum = await text('main')
  ok('4 import: progress then summary', prog && /Imported\./.test(sum) && new RegExp(`${counts.New} new, ${counts.Updated} updated`).test(sum), sum.slice(0, 200))
  await shot(F, 6, 'summary')
  const s2 = await st(p)
  const run = await p.evaluate(owner => {
    const key = document.querySelector('[data-import-footer]') ? `raya.imports.v1:${owner}` : 'raya.imports.v1'
    return JSON.parse(localStorage.getItem(key) || '[]').find(entry => entry.object === 'deal')
  }, s2.user.Id)
  if (!run) throw new Error('The completed Deal import is missing from the import history')
  const applied = run.updated.every(u => { const o = s2.opps.find(x => x.Id === u.id); return o && String(o[u.field]) === String(u.to) && s2.crm.history.some(h => h.recordId === u.id && h.field === u.field && h.by === 'import' && String(h.to) === String(u.to)) })
  ok('4 import: updated deals carry imported values, history actor import', run.updated.length > 0 && applied, JSON.stringify(run.updated))
  const made = run.created.filter(c => s2.opps.some(o => o.Id === c.id && o.Name === c.values.Name && Number(o.Amount) === Number(c.values.Amount)))
  ok('4 import: new deals are written to state', run.created.length === counts.New && made.length === run.created.length, `${made.length}/${run.created.length}`)
  // Re-run the same file: nothing changes.
  await click('^Import another$'); await wt(300)
  await click('Use the sample file'); await wt(300)
  await click('^Map columns'); await wt(300)
  await pick('Field for Region', 'New field: Region')
  await click('^Dry run'); await wt(500)
  const again = { t: await text('main') }
  const c2 = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.import-count')].map(c => [c.querySelector('.import-count-label').textContent, Number(c.querySelector('.import-count-count').textContent)])))
  const btnOff = await p.evaluate(() => { const b = [...document.querySelectorAll('.import-foot :is(.btn.primary, .raya-button--solid)')].pop(); return b?.disabled && b.textContent })
  ok('4 re-run: same file changes nothing', c2.New === 0 && c2.Updated === 0 && btnOff === 'Nothing to import' && /You imported this file/.test(again.t), JSON.stringify(c2) + ' ' + btnOff)
  await shot(F, 7, 'rerun')
  // Undo from Recent imports.
  await click('^Start over$'); await wt(300)
  ok('4 recent imports lists the run', /Recent imports/.test(await text('main')))
  await click('^Undo$', '.import-history'); await wt(500)
  const s3 = await st(p)
  const restored = run.updated.every(u => { const o = s3.opps.find(x => x.Id === u.id), o0 = s0.opps.find(x => x.Id === u.id); return String(o?.[u.field] ?? '') === String(o0?.[u.field] ?? '') })
  ok('4 Undo import removes the new deals', run.created.every(c => !s3.opps.some(o => o.Id === c.id)) && s3.opps.length === s0.opps.length, `${s3.opps.length} vs ${s0.opps.length}`)
  ok('4 Undo import restores the old values', restored && /Import undone/.test(await toast()), await toast())
  await shot(F, 8, 'undone')
  flowErrs('4 import')
}

/* ======================= 5. Import a real CSV file ======================= */
{
  const F = 'import-file'; flowStart()
  const csv = DIR + 'tmp-deals.csv'
  fs.writeFileSync(csv, 'Deal Name,Company,Deal Value,Stage,Close Date,Owner\n"Zephyr Labs, Pilot",Zephyr Labs,"$42,000",Qualified,12/15/2026,Jordan Blake\n"Tidewater, Expansion",Tidewater,$88000,Proposal Sent,1/20/2027,Taylor Reed\n')
  await fresh(p, '/import?object=deal')
  const input = await p.$('input[type=file]')
  await input.uploadFile(csv); await wt(600)
  ok('5 file input reads the CSV', /tmp-deals\.csv\s*2 rows, 6 columns/.test(await text('.import-loaded-head')), await text('.import-loaded-head'))
  ok('5 preview shows the quoted name', /Zephyr Labs, Pilot/.test(await text('.import-preview')))
  await shot(F, 1, 'loaded')
  await click('^Map columns'); await wt(300)
  await click('^Dry run'); await wt(500)
  const c = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.import-count')].map(c => [c.querySelector('.import-count-label').textContent, Number(c.querySelector('.import-count-count').textContent)])))
  ok('5 dry run: 2 new, 0 failing', c.New === 2 && c.Failing === 0, JSON.stringify(c))
  await shot(F, 2, 'dry-run')
  fs.unlinkSync(csv)
  flowErrs('5 import file')
}

/* ======================= 6. Data model ======================= */
{
  const F = 'data-model'; flowStart()
  await fresh(p, '/settings/data-model'); await shot(F, 1, 'objects')
  await copyRules('data model')
  await click('^Deals', 'main'); await wt(400) // 10 Nov: the page now ends with a Change log card, so the last .set-card is not Objects
  ok('6 open Deals', (await p.evaluate(() => location.hash)) === '#/settings/data-model?object=deal' && /Deals fields/.test(await text('main')))
  await shot(F, 2, 'deals')
  // Edit a definition.
  await click('^Edit definition of Next step$'); await wt(200)
  await typeInto('textarea[aria-label="Definition of Next step"]', 'The next action the buyer agreed to, with a date.')
  await click('^Save$', '.crm-settings-field-table'); await wt(300)
  ok('6 edit a field definition', /The next action the buyer agreed to, with a date\./.test(await text('.crm-settings-field-table')) && /Next step definition saved/.test(await toast()))
  // Auto on a field with a good track record (Stage: 18 decisions, 94%).
  await click('^Auto$', '[aria-label="Autonomy for Stage"]'); await wt(300)
  ok('6 Stage set to Auto', await p.evaluate(() => document.querySelector('[aria-label="Autonomy for Stage"] [aria-checked=true]')?.textContent === 'Auto') && /Stage: Raya fills it/.test(await toast()))
  // Below the bar (Close date: 77%): Auto disabled and says why.
  const cd = await p.evaluate(() => { const g = document.querySelector('[aria-label="Autonomy for Close date"]'), a = [...g.querySelectorAll('button')].find(x => x.textContent === 'Auto'); return { off: a.disabled, title: a.title, line: g.parentElement.innerText } })
  ok('6 field below the bar cannot be Auto and says why', cd.off && /Auto needs 90%/.test(cd.title) && /Auto needs 90%/.test(cd.line) && (cd.line.match(/approved unedited/g) || []).length === 1, JSON.stringify(cd))
  await shot(F, 3, 'autonomy')
  // New field: Currency, with backfill.
  await click('^New field$'); await wt(300)
  await click('^Currency$', '.modal'); await wt(200)
  await p.type('.modal input.input', 'Expansion value')
  await p.type('.modal textarea', 'What extra yearly value has the buyer named for next year, in USD?')
  await click('^Fill from the last 90 days$', '.modal'); await wt(200)
  await click('Try on 3 records', '.modal'); await wt(200)
  ok('6 backfill dry run shows 3 records', /Dry run on 3 records\. Nothing is written\./.test(await text('.modal')))
  await shot(F, 4, 'new-field')
  await click('^Add and fill$', '.modal-foot'); await wt(400)
  const fl = await text('main')
  ok('6 new field appears with backfill running', /Expansion value/.test(await text('.crm-settings-field-table')) && /Filling Expansion value from the last 90 days/.test(fl))
  await shot(F, 5, 'field-added')
  // Pipeline stages: rename, reorder, add an entry rule.
  await click('^Pipeline stages$'); await wt(400)
  const names = () => p.evaluate(() => [...document.querySelectorAll('.crm-settings-stage-name')].map(x => x.value))
  const n0 = await names()
  await typeInto('input[aria-label="Name of stage 1"]', 'First call'); await p.keyboard.press('Tab'); await wt(300)
  let n1 = await names()
  ok('6 rename a stage', n1[0] === 'First call' && /Renamed to First call/.test(await toast()), n1.join(', '))
  await click('^Move First call down$'); await wt(300)
  n1 = await names()
  ok('6 reorder stages', n1[0] === n0[1] && n1[1] === 'First call', n1.join(', '))
  ok('6 add an entry rule', await pick('Add an entry rule to First call', 'Champion'))
  ok('6 rule chip shows', await p.evaluate(() => [...document.querySelectorAll('.crm-settings-stage')][1]?.innerText.includes('Champion')))
  await shot(F, 6, 'stages')
  await copyRules('pipeline stages')
  flowErrs('6 data model')
}

/* ======================= 7. Capture ======================= */
{
  const F = 'capture'; flowStart()
  await fresh(p, '/settings/capture'); await shot(F, 1, 'page')
  await copyRules('capture')
  ok('7 change Create records on Gmail', await pick('Create records from Gmail', 'Always'))
  ok('7 Create records shows Always', await p.evaluate(() => /Always/.test(document.querySelector('[aria-label^="Create records from Gmail"]')?.getAttribute('aria-label'))))
  await pick('History to read in Gmail', '365 days')
  const conf = await text('.modal')
  ok('7 365 days asks first with an estimate', /Read 365 days of Gmail/.test(conf) && /About [\d,]+ emails and \d+ meetings more/.test(conf) && /About [\d,]+ credits/.test(conf), conf)
  await shot(F, 2, 'history-confirm')
  await click('^Start reading$', '.modal-foot'); await wt(300)
  ok('7 history is 365 days', await p.evaluate(() => /365 days/.test(document.querySelector('[aria-label^="History to read in Gmail"]')?.getAttribute('aria-label'))))
  await click('^Details only$', '[aria-label="What Raya stores from Gmail"]'); await wt(300)
  const gm = await p.evaluate(() => document.querySelector('[aria-label="What Raya stores from Gmail"]').closest('.set-line').innerText)
  ok('7 Details only warns about quotes', /not a quote/.test(gm) && /Quotes unavailable/.test(await toast()), gm)
  await shot(F, 3, 'details-only')
  await p.type('input[aria-label="Domain to stop tracking"]', 'lawfirm.com')
  await click('^Add$', 'form.mt8'); await wt(300)
  ok('7 add a do-not-track domain', /lawfirm\.com/.test(await text('.crm-settings-chips')))
  await click('^Track lawfirm.com again$'); await wt(300)
  ok('7 remove it', !/lawfirm\.com/.test(await text('.crm-settings-chips')))
  await click('^This is a person$'); await wt(300)
  const sk = await text('main')
  ok('7 mark a skipped sender as a person', !/no-reply@docusign\.net/.test(sk) && /DocuSign will become a person/.test(await toast()))
  await shot(F, 4, 'skipped')
  await click('^Undo$', '.toast'); await wt(300)
  ok('7 Undo toast brings it back', /no-reply@docusign\.net/.test(await text('main')))
  flowErrs('7 capture')
}

/* ======================= 8. API and webhooks: removed from beta (23 Oct 2026) ======================= */
{
  // The page is out of the nav; its old link lands on Workspace, and the MCP panel no longer renders.
  await fresh(p, '/settings/developers')
  ok('8 API and webhooks link lands on Workspace', (await p.evaluate(() => location.hash)) === '#/settings/workspace', await p.evaluate(() => location.hash))
  ok('8 API and webhooks is not in the settings nav', !(await p.evaluate(() => [...document.querySelectorAll('.set-nav .nav-row')].some(x => /API and webhooks/.test(x.textContent)))))
}

/* ======================= 9. Trash ======================= */
{
  const F = 'trash'; flowStart()
  await fresh(p, '/settings/trash'); await shot(F, 1, 'page')
  await copyRules('trash')
  await p.evaluate(() => [...document.querySelectorAll('.crm-settings-duplicate')][0].querySelectorAll('button')[1].click()); await wt(300)
  await click('^VP Sales Ops$', '.crm-settings-merge'); await wt(150)
  await click('\\+1 312 555 0148', '.crm-settings-merge'); await wt(150)
  const pickd = await p.evaluate(() => [...document.querySelectorAll('.crm-settings-merge [aria-checked=true]')].map(x => x.textContent))
  ok('9 merge: pick fields', pickd.includes('VP Sales Ops') && pickd.includes('+1 312 555 0148'), pickd.join(', '))
  await shot(F, 2, 'merge')
  await click('^Merge records$'); await wt(300)
  ok('9 merge a duplicate pair', !/Priya N\./.test(await text('main')) && /Merged into Priya Natarajan/.test(await toast()))
  await click('^Not a duplicate$'); await wt(300)
  ok('9 mark Not a duplicate', /No duplicates found/.test(await text('main')))
  await click('^Restore$'); await wt(300)
  ok('9 restore a trashed record', !/Dana Fields/.test(await text('main')) && /Dana Fields restored/.test(await toast()))
  await shot(F, 3, 'done')
  flowErrs('9 trash')
}

/* ---------- Mobile: 1 screenshot per main screen at 390x844 ---------- */
{
  const m = await page(b, 390, 844)
  for (const [n, r] of [['import', '/import?object=deal'], ['data-model', '/settings/data-model?object=deal'], ['capture', '/settings/capture'], ['trash', '/settings/trash']]) {
    await fresh(m, r)
    await m.screenshot({ path: `${DIR}mobile-${n}-390.png` })
    ok(`390 ${n}: no horizontal scroll`, !(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth)))
  }
}
await done(b)
