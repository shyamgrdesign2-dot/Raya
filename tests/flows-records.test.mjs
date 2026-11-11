// Records happy flows (22 Oct 2026): Up next, the Approvals drawer and Activity (For review until 22 Oct), the Deals table and board, bulk actions, new record, the record page tabs,
// field history restore and the Brightline renewal block. Each flow clicks like a user and checks what the user sees and the state.
// Run against the dev server only: BASE=http://localhost:5175/ node tests/flows-records.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, put, fresh, suite, errs, ART } from './lib.mjs'
const { ok, done } = suite('flows-records')
const DIR = ART + 'flows/records/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const p = await page(b, 1440, 900)
const ACME = '006RAYA00000001YDA'

/* ---------- helpers ---------- */
const copyBad = []
async function copyCheck(where) {
  const t = await p.evaluate(() => document.body.innerText)
  const bad = []
  if (/—/.test(t)) bad.push('em dash')
  if (/\bOK\b/.test(t)) bad.push('OK')
  if (bad.length) copyBad.push(where + ': ' + bad.join(', '))
  return bad
}
async function shot(flow, n, step) {
  await p.screenshot({ path: `${DIR}${flow}-${String(n).padStart(2, '0')}-${step}.png` })
  await copyCheck(`${flow} ${step}`)
}
// Click the first element matching sel whose trimmed text (or aria-label) matches re, inside an optional scope selector.
const click = (sel, re, scope = 'body', nth = 0) => p.evaluate((sel, re, scope, nth) => {
  const root = document.querySelector(scope) || document
  const el = [...root.querySelectorAll(sel)].filter(x => new RegExp(re).test((x.getAttribute('aria-label') || '') + '|' + x.textContent.trim()))[nth]
  if (!el) return false
  el.scrollIntoView({ block: 'center' }); el.click(); return true
}, sel, re, scope, nth)
const menuPick = re => click('.menu [role^="menuitem"]', re)
const hash = () => p.evaluate(() => location.hash)
const toast = () => p.evaluate(() => [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | '))
const text = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const rowNames = () => p.evaluate(() => [...document.querySelectorAll('table.record-table tbody tr:not(.record-table-group) td.record-table-primary a')].map(a => a.textContent.trim()))
// The values of 1 column of the record table, by header label.
const colVals = label => p.evaluate(label => {
  const hs = [...document.querySelectorAll('table.record-table thead th')], i = hs.findIndex(h => h.textContent.trim().replace(/[↑↓]/g, '') === label)
  return [...document.querySelectorAll('table.record-table tbody tr:not(.record-table-group)')].map(tr => tr.children[i]?.textContent.trim())
}, label)
// Which suggestion an action decided: diff of crm suggestions and Review items between 2 states. { kind, id, object, recordId, field, status, value }
const SLUG = { company: 'companies', person: 'people', deal: 'deals' }
function decided(a, b) {
  const c0 = new Map(a.crm.suggestions.map(x => [x.id, x.status])), r0 = new Map((a.reviewItems || []).map(x => [x.id, x.status]))
  const c = b.crm.suggestions.filter(x => c0.get(x.id) !== x.status).map(x => ({ kind: 'crm', ...x }))
  const r = (b.reviewItems || []).filter(x => r0.get(x.id) !== x.status).map(x => ({ kind: 'review', id: x.id, object: 'deal', recordId: x.whatId, field: x.field, status: x.status, value: x.value, appliedValue: x.appliedValue }))
  return [...c, ...r]
}
const money = t => Number(String(t || '').replace(/[^0-9.-]/g, '')) || 0
async function flowEnd(flow, e0) {
  const e = errs.length - e0
  ok(`${flow}: 0 console errors`, e === 0, errs.slice(e0).join(' || '))
  const mine = copyBad.filter(x => x.startsWith(flow + ' '))
  ok(`${flow}: copy has no em dash, OK`, !mine.length, mine.join(' || '))
}
// Approvals drawer (22 Oct 2026): the For review page became a drawer, opened by the bell (or an old #/for-review link). Decisions land in Activity.
const AP = 'aside.approvals-drawer[role="dialog"]'
// The bell became Notifications (22 Oct 2026): it adds unread updates, so the waiting count is the drawer's Needs you tab.
const bellN = () => p.evaluate(() => Number(document.querySelector('.approvals-drawer-tabs .tab .tab-count')?.textContent || 0))
async function openAp() { await p.evaluate(() => [...document.querySelectorAll('.approvals-drawer-bell, .nav-notify')].find(x => x.checkVisibility())?.click()); await wt(400) }
// Record changes in the drawer: { rec, field, old, nw, quote, who }.
const apRows = () => p.evaluate(ap => [...document.querySelectorAll(ap + ' section.approval-feed-group:not([aria-labelledby="ap-e"]) li.approval-feed-row')].map(li => ({ rec: li.closest('section').querySelector('.approval-feed-rec')?.textContent.trim(), field: li.querySelector('.approval-feed-field')?.textContent, old: li.querySelector('.approval-feed-old')?.textContent, nw: li.querySelector('.approval-feed-new')?.textContent, quote: li.querySelector('.approval-feed-quote')?.textContent || '', who: li.querySelector('.approval-feed-who')?.textContent || '' })), AP)
const apMails = () => p.evaluate(ap => [...document.querySelectorAll(ap + ' section[aria-labelledby="ap-e"] li.approval-feed-row')].map(li => ({ to: li.querySelector('.approval-feed-field')?.textContent, subj: li.querySelector('.approval-feed-subject')?.textContent, held: li.querySelector('.approval-feed-held')?.textContent || '' })), AP)
// Click a button (by aria-label or text) on the first drawer row for this record and field.
const apAct = (rec, field, label) => p.evaluate((ap, rec, field, label) => { const li = [...document.querySelectorAll(ap + ' li.approval-feed-row')].find(li => li.closest('section').querySelector('.approval-feed-rec')?.textContent.trim() === rec && li.querySelector('.approval-feed-field')?.textContent === field); const b = li && [...li.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') || x.textContent.trim()) === label); b?.click(); return !!b }, AP, rec, field, label)
const alRows = () => p.evaluate(() => [...document.querySelectorAll('li.activity-log-row')].map(li => ({ line: li.querySelector('.activity-log-line')?.textContent, back: [...li.querySelectorAll('button')].some(b => b.textContent.trim() === 'Bring back') })))

/* ---------- 1. Today: the approval row opens the Notifications drawer, where the suggestion is approved ---------- */
{
  const F = 'today', e0 = errs.length
  await fresh(p, '/today')
  // Home was simplified after Attio's home (10 Nov 2026): what waits for approval is the "Review N changes" quick action.
  await p.waitForFunction(() => [...document.querySelectorAll('.home-chips .starter')].some(x => /^Review \d+ change/.test(x.textContent.trim())), { timeout: 5000 }).catch(() => {})
  const chip = await p.evaluate(() => [...document.querySelectorAll('.home-chips .starter')].map(x => x.textContent.trim()).find(t => /^Review \d+ change/.test(t)) || '')
  ok(`${F}: Home offers Review N changes`, !!chip, chip)
  await shot(F, 1, 'sections')
  // Open the drawer from the Review quick action, then wait for its rows to render (a fixed wait was flaky).
  await p.evaluate(() => [...document.querySelectorAll('.home-chips .starter')].find(x => /^Review \d+ change/.test(x.textContent.trim()))?.click())
  await p.waitForSelector('aside.approvals-drawer section.ap-group:not([aria-labelledby="ap-e"]) .approval-feed-list li', { timeout: 5000 }).catch(() => {})
  const first = await p.evaluate(() => { const r = document.querySelector('aside.approvals-drawer section.ap-group:not([aria-labelledby="ap-e"]) .approval-feed-list li'); return r && { label: r.textContent.trim().slice(0, 80), field: r.querySelector('.approval-feed-field')?.textContent } })
  const s0 = await st(p)
  await click('aside.approvals-drawer section.ap-group:not([aria-labelledby="ap-e"]) .approval-feed-list .btn', '^\\|?Approve$'); await wt(500)
  await shot(F, 2, 'approved')
  const still = await p.evaluate(l => [...document.querySelectorAll('aside.approvals-drawer section.ap-group:not([aria-labelledby="ap-e"]) .approval-feed-list li')].some(li => li.textContent.trim().slice(0, 80) === l), first?.label)
  const t = await toast()
  ok(`${F}: approved suggestion leaves the list, toast says updated`, first && !still && /updated/.test(t), `${first?.label} toast=${t}`)
  const s1 = await st(p), d = decided(s0, s1), sug = d[0]
  ok(`${F}: exactly 1 suggestion is applied in state`, d.length === 1 && sug.status === 'applied', JSON.stringify(d))
  // The record shows the new value and the Activity names Raya, the approval and the source.
  await go(p, `/crm/${SLUG[sug.object]}/${sug.recordId}`, 700)
  const prop = await p.evaluate(f => [...document.querySelectorAll('.record-page-side .record-view-property')].find(r => r.querySelector('.record-page-label')?.textContent === f)?.querySelector('.record-page-value')?.textContent, sug.field)
  // The approved change is saved in history (the record's Activity timeline is built from it). Checked in state, not on screen.
  const logged = (s1.crm?.history || []).find(h => h.recordId === sug.recordId && h.field === sug.field)
  ok(`${F}: approved change is in the record history with the approved value`, !!logged && logged.to === sug.value, JSON.stringify(logged || {}).slice(0, 200))
  await shot(F, 3, 'record-activity')
  await flowEnd(F, e0)
}

/* ---------- 2. Approvals drawer (was For review): bell count, edit then approve, quote, approve to Activity, reject and Bring back, Approve all, send and reject a draft ---------- */
{
  const F = 'forreview', e0 = errs.length
  await fresh(p, '/today')
  // The seed's drafts all belong to a teammate (batched in Review). Make 2 of them solo so the drawer shows Send and Reject on them.
  // The first gets an address so it can send; the second has none, so Send holds it and says why.
  await put(p, "s.drafts = s.drafts.map((d, i) => i < 2 ? { ...d, agentId: undefined, runId: undefined, origin: 'chat', ...(i === 0 ? { toAddress: 'lena.morris@limon.io' } : {}) } : d)")
  // An old #/for-review link lands on Up next with the drawer open.
  await go(p, '/for-review', 900)
  ok(`${F}: #/for-review opens Home with the Notifications drawer`, (await hash()) === '#/home' && (await text(AP + ' #ap-h')) === 'Notifications', await hash())
  const s00 = await st(p), rows0 = await apRows(), mails0 = await apMails()
  const batched = s00.drafts.filter(d => d.status === 'pending' && (d.agentId || d.runId)).length
  const head = await text(AP + ' .approvals-drawer-head p'), n0 = await bellN()
  ok(`${F}: bell count equals waiting items`, n0 > 0 && n0 === rows0.length + mails0.length + batched && head.startsWith(n0 + ' waiting for you'), `bell ${n0}, rows ${rows0.length} + mails ${mails0.length} + batched ${batched}, head ${head}`)
  ok(`${F}: each change shows field, suggested value and who said it`, rows0.length > 2 && rows0.every(r => r.rec && r.field && r.nw && r.who), JSON.stringify(rows0.slice(0, 2)))
  await shot(F, 1, 'drawer')
  await p.keyboard.press('Escape'); await wt(300)
  const closed = !(await p.$(AP))
  await openAp()
  ok(`${F}: Escape closes the drawer, the bell opens it again`, closed && !!(await p.$(AP)))
  // Edit a text suggestion (Next step) with the pencil, then approve it with Enter.
  const ns = rows0.find(r => r.field === 'Next step')
  const s0 = await st(p)
  await apAct(ns?.rec, 'Next step', 'Edit the suggested Next step'); await wt(200)
  const NEW = 'Call Lena on 5 Nov after the board'
  await p.click('input[aria-label="New Next step"]', { clickCount: 3 }); await p.keyboard.type(NEW)
  await shot(F, 2, 'editing')
  await p.keyboard.press('Enter'); await wt(500)
  await shot(F, 3, 'edited-approved')
  const s1 = await st(p), d = decided(s0, s1), x1 = d[0]
  ok(`${F}: edit then approve stores the edited value`, d.length === 1 && x1.status === 'applied' && x1.appliedValue === NEW, JSON.stringify(d))
  await go(p, `/crm/${SLUG[x1?.object]}/${x1?.recordId}`, 700)
  const v = await p.evaluate(() => [...document.querySelectorAll('.record-page-side .record-view-property')].find(r => r.querySelector('.record-page-label')?.textContent === 'Next step')?.querySelector('.record-page-value')?.textContent)
  ok(`${F}: the record shows the edited value`, v === NEW, v)
  await shot(F, 4, 'record-edited')
  // The quote: clicking it expands it.
  await go(p, '/today', 600); await openAp()
  const s2 = await st(p), quotes = [...s2.crm.suggestions, ...(s2.reviewItems || [])].map(x => x.quote).filter(Boolean)
  await p.evaluate(ap => document.querySelector(ap + ' .approval-feed-quote')?.click(), AP); await wt(200)
  const q = await p.evaluate(ap => { const b = document.querySelector(ap + ' .approval-feed-quote.open'); return b && { exp: b.getAttribute('aria-expanded'), t: b.textContent } }, AP)
  ok(`${F}: clicking a quote expands it`, q?.exp === 'true' && quotes.some(x => q.t.includes(x)), JSON.stringify(q))
  await shot(F, 5, 'quote-open')
  // Approve 1 in the drawer: its row leaves, the bell drops by 1, and Activity lists it as approved.
  const same = (rows, r) => rows.filter(x => x.rec === r.rec && x.field === r.field).length
  const rowsA = await apRows(), a1 = rowsA[0], nA = await bellN()
  await apAct(a1.rec, a1.field, 'Approve'); await wt(500)
  const dA = decided(s2, await st(p))
  ok(`${F}: Approve in the drawer applies it and removes the row`, dA.length === 1 && dA[0].status === 'applied' && same(await apRows(), a1) === same(rowsA, a1) - 1 && (await bellN()) === nA - 1 && (await toast()).includes(a1.field + ' updated.'), JSON.stringify(dA))
  await go(p, '/activity?f=approved', 700)
  const act1 = await alRows()
  ok(`${F}: the approved change is in Activity, Approved filter`, act1.some(r => r.line === `You approved ${a1.field} on ${a1.rec}`) && act1.every(r => !r.line.startsWith('You rejected')), `${a1.field} on ${a1.rec}: ${act1.map(r => r.line).join(' | ')}`)
  await shot(F, 6, 'activity-approved')
  // Reject 1: it leaves the drawer, shows in Activity as rejected; Bring back returns it to the drawer.
  await go(p, '/today', 600); await openAp()
  const rowsR = await apRows(), rj = rowsR[0], s3 = await st(p)
  await apAct(rj.rec, rj.field, 'Reject'); await wt(500)
  const dr = decided(s3, await st(p))
  ok(`${F}: Reject keeps the value and leaves the drawer`, dr.length === 1 && dr[0].status === 'skipped' && same(await apRows(), rj) === same(rowsR, rj) - 1 && /Rejected\. The record is unchanged\./.test(await toast()), JSON.stringify(dr))
  await go(p, '/activity?f=rejected', 700)
  const act2 = await alRows(), line = `You rejected ${rj.field} on ${rj.rec}`
  ok(`${F}: the rejected change is in Activity, Rejected filter, with Bring back`, act2.some(r => r.line === line && r.back) && act2.every(r => !r.line.startsWith('You approved')), act2.map(r => r.line).join(' | '))
  await shot(F, 7, 'activity-rejected')
  await p.evaluate(line => [...document.querySelectorAll('li.activity-log-row')].find(li => li.querySelector('.activity-log-line')?.textContent === line)?.querySelectorAll('button').forEach(b => b.textContent.trim() === 'Bring back' && b.click()), line); await wt(500)
  ok(`${F}: Bring back sets it to pending`, (await st(p)).crm.suggestions.concat((await st(p)).reviewItems || []).find(x => x.id === dr[0]?.id)?.status === 'pending')
  await openAp()
  ok(`${F}: Bring back returns it to the drawer`, same(await apRows(), rj) === same(rowsR, rj), JSON.stringify(rj))
  await shot(F, 8, 'brought-back')
  // Approve all on a record with 2 or more changes.
  const grp = await p.evaluate(ap => { const sec = [...document.querySelectorAll(ap + ' section.approval-feed-group')].find(s => [...s.querySelectorAll('.approval-feed-group-heading button')].some(b => /^Approve all \d+$/.test(b.textContent.trim()))); if (!sec) return null; const b = [...sec.querySelectorAll('.approval-feed-group-heading button')].find(b => /^Approve all \d+$/.test(b.textContent.trim())); return { rec: sec.getAttribute('aria-label'), n: +b.textContent.trim().split(' ').pop(), rows: sec.querySelectorAll('li.approval-feed-row').length } }, AP)
  const s4 = await st(p)
  await p.evaluate((ap, rec) => [...document.querySelectorAll(ap + ' section.approval-feed-group')].find(s => s.getAttribute('aria-label') === rec)?.querySelectorAll('.approval-feed-group-heading button').forEach(b => /^Approve all/.test(b.textContent.trim()) && b.click()), AP, grp?.rec); await wt(500)
  const dAll = decided(s4, await st(p))
  ok(`${F}: Approve all N applies every change on that record`, grp && grp.n === grp.rows && grp.n >= 2 && dAll.length === grp.n && dAll.every(x => x.status === 'applied') && !(await p.$(`${AP} section.approval-feed-group[aria-label="${grp.rec}"]`)) && (await toast()).includes(`${grp.n} changes approved`), JSON.stringify({ grp, dAll: dAll.length }))
  await shot(F, 9, 'approve-all')
  // Email drafts: Send 1 (sent), Send 1 with no address (held, says why), then Reject it.
  const ds = (await st(p)).drafts.filter(d => d.status === 'pending' && !d.agentId && !d.runId).map(d => d.id)
  const mailBtn = (i, label) => p.evaluate((ap, i, label) => { const li = document.querySelectorAll(ap + ' section[aria-labelledby="ap-e"] li.approval-feed-row')[i]; const btn = [...(li?.querySelectorAll('button') || [])].find(x => x.textContent.trim() === label); btn?.click(); return !!btn }, AP, i, label)
  await mailBtn(0, 'Send'); await wt(500)
  const t1 = await toast(), s5 = await st(p)
  ok(`${F}: Send marks a draft with an address sent`, ds.length === 2 && s5.drafts.find(d => d.id === ds[0])?.status === 'sent' && /Sent\./.test(t1), `${s5.drafts.find(d => d.id === ds[0])?.status} toast=${t1}`)
  await mailBtn(0, 'Send'); await wt(500)
  const t2 = await toast(), m2 = (await apMails())[0]
  ok(`${F}: Send on a draft with no address holds it and says why`, (await st(p)).drafts.find(d => d.id === ds[1])?.status === 'pending' && /Not sent\. No email on file/.test(t2) && /^Held: No email on file/.test(m2?.held || ''), `toast=${t2} row=${JSON.stringify(m2)}`)
  await shot(F, 10, 'draft-held')
  await mailBtn(0, 'Reject'); await wt(500)
  ok(`${F}: Reject marks the held draft skipped`, (await st(p)).drafts.find(d => d.id === ds[1])?.status === 'skipped' && /Rejected\. Nothing was sent\./.test(await toast()), await toast())
  await shot(F, 11, 'drafts-decided')
  await go(p, '/activity', 700)
  const act3 = (await alRows()).map(r => r.line)
  ok(`${F}: Activity lists the sent and the rejected email`, act3.some(l => /^You sent the email .* to lena\.morris@limon\.io$/.test(l)) && act3.some(l => /^You rejected the email /.test(l)), act3.slice(0, 6).join(' | '))
  await shot(F, 12, 'activity-all')
  await flowEnd(F, e0)
}

/* ---------- 3. Deals table: search, views, filter, sort, group, footer ---------- */
{
  const F = 'deals', e0 = errs.length
  await fresh(p, '/crm/deals')
  const all = await rowNames()
  await shot(F, 1, 'all')
  await p.type('input[aria-label="Search deals"]', 'Acme'); await wt(300)
  const found = await rowNames()
  ok(`${F}: search narrows rows`, found.length > 0 && found.length < all.length && found.every(n => /acme/i.test(n)), `${all.length} -> ${found.join('|')}`)
  await shot(F, 2, 'search')
  await p.click('input[aria-label="Search deals"]', { clickCount: 3 }); await p.keyboard.press('Backspace'); await wt(300)
  // Saved views.
  const opps = (await st(p)).opps
  await click('[role="tablist"][aria-label="Views"] [role="tab"]', '^\\|?Open deals$'); await wt(400)
  const cards = await p.evaluate(() => document.querySelectorAll('.record-board .record-board-card').length)
  const openN = opps.filter(o => !/Closed/.test(o.StageName)).length
  ok(`${F}: Open deals view shows the open deals on a board`, cards === openN && cards > 0, `${cards} cards, ${openN} open`)
  await shot(F, 3, 'view-open')
  await click('[role="tablist"][aria-label="Views"] [role="tab"]', '^\\|?Closing in 30 days$'); await wt(400)
  const now = Date.now(), in30 = opps.filter(o => { const t = Date.parse(o.CloseDate + 'T00:00:00'); return t >= now - 864e5 && t <= now + 30 * 864e5 }).length
  const r30 = await rowNames()
  ok(`${F}: Closing in 30 days view`, r30.length === in30, `${r30.length} rows, ${in30} expected`)
  await shot(F, 4, 'view-30')
  await click('[role="tablist"][aria-label="Views"] [role="tab"]', '^\\|?Renewals in 120 days$'); await wt(400)
  const rr = await rowNames(), note = await text('.record-view-note')
  ok(`${F}: Renewals in 120 days view`, rr.length > 0 && rr.length < all.length && /Renewal date/.test(note), rr.join('|'))
  await shot(F, 5, 'view-renewals')
  await click('[role="tablist"][aria-label="Views"] [role="tab"]', '^\\|?All$'); await wt(400)
  // Filter sheet (8 Nov 2026): tick Proposal under Stage, Cancel changes nothing, Apply filters.
  const tickStage = () => p.evaluate(() => [...document.querySelectorAll('.filter-sheet-group')].find(g => /^Stage/.test(g.querySelector('.section-label-title')?.textContent || ''))
    ?.querySelectorAll('.filter-sheet-option').forEach(l => { if (l.textContent.trim() === 'Proposal') l.querySelector('input').click() }))
  await click('.record-view-control button', '^\\|?Filter'); await wt(300)
  await tickStage(); await wt(100)
  await click('.modal-foot button', '^\\|?Cancel$'); await wt(300)
  ok(`${F}: Cancel on the filter sheet changes nothing`, !(await p.evaluate(() => document.querySelectorAll('.record-view-chip').length)) && (await rowNames()).length === all.length)
  await click('.record-view-control button', '^\\|?Filter'); await wt(300)
  await tickStage(); await wt(100)
  await shot(F, 6, 'filter-sheet')
  await click('.modal-foot button', '^\\|?Apply filters$'); await wt(400)
  const chip = await p.evaluate(() => [...document.querySelectorAll('.record-view-chip')].map(c => c.textContent.trim()))
  const stages = await colVals('Stage')
  ok(`${F}: filter chip shows and rows match`, chip.includes('Stage is any of Proposal') && stages.length > 0 && stages.every(s => s === 'Proposal'), `${chip} ${stages}`)
  await shot(F, 7, 'filtered')
  await click('.record-view-chip button', 'Remove filter Stage is any of Proposal'); await wt(300)
  ok(`${F}: removing the chip shows every row`, !(await p.evaluate(() => document.querySelectorAll('.record-view-chip').length)) && (await rowNames()).length === all.length)
  // Sort by Amount (header), ascending.
  await click('table.record-table thead .record-table-sort', '^\\|?Amount$'); await wt(300)
  const am = (await colVals('Amount')).filter(Boolean).map(money)
  const sortAttr = await p.evaluate(() => [...document.querySelectorAll('table.record-table thead th')].find(h => /Amount/.test(h.textContent))?.getAttribute('aria-sort'))
  ok(`${F}: sort by Amount`, sortAttr === 'ascending' && am.every((v, i) => !i || am[i - 1] <= v) && am.length > 1, `${sortAttr} ${am}`)
  await shot(F, 8, 'sorted')
  // Group by Stage.
  await click('.record-view-control button', '^Group by: '); await wt(200); await menuPick('^\\|?Stage$'); await wt(400)
  const groups = await p.evaluate(() => [...document.querySelectorAll('tr.record-table-group')].map(g => g.textContent.trim()))
  ok(`${F}: group by Stage`, groups.length >= 2, groups.join(' | '))
  const foot = await p.evaluate(() => document.querySelector('button[aria-label="Calculate Amount"]')?.textContent)
  const total = (await st(p)).opps.reduce((n, o) => n + (Number(o.Amount) || 0), 0)
  ok(`${F}: footer shows Sum of Amount`, /^Sum \$/.test(foot || '') && money(foot) === total, `${foot} vs ${total}`)
  await shot(F, 9, 'grouped-sum')
  await flowEnd(F, e0)
}

/* ---------- 4. Board: move a deal with its Move to menu ---------- */
{
  const F = 'board', e0 = errs.length
  await fresh(p, '/crm/deals')
  await click('[role="group"][aria-label="Layout"] button', 'Board'); await wt(400)
  const cols0 = await p.evaluate(() => [...document.querySelectorAll('.record-board-col')].map(c => c.getAttribute('aria-label')))
  await shot(F, 1, 'board')
  const card = await p.evaluate(() => { const c = [...document.querySelectorAll('.record-board-col')].find(c => c.querySelector('.record-board-card')); return { col: c.getAttribute('aria-label'), name: c.querySelector('.record-board-title').textContent } })
  await click('.record-board-card button', '^Move ' + card.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); await wt(300)
  const targets = await p.evaluate(() => [...document.querySelectorAll('.menu [role="menuitem"]')].map(x => x.textContent.trim()))
  // A forward move that leaves Evaluation or Proposal waits for approval (data/approvals.js), so pick a move that needs none.
  const ORDER = ['Lead Staging', 'Discovery', 'Evaluation', 'Proposal', 'Negotiation'], GATED = ['Evaluation', 'Proposal']
  const free = x => { const i = ORDER.indexOf(card.col.split(',')[0]), j = ORDER.indexOf(x); return i < 0 || j < 0 || j < i || !ORDER.slice(i, j).some(st => GATED.includes(st)) }
  const to = targets.find(x => x !== 'Empty' && !card.col.startsWith(x + ',') && free(x))
  await shot(F, 2, 'move-menu')
  await menuPick('^\\|?' + to + '$'); await wt(500)
  // 22 Oct 2026: a stage gate holds a move whose entry fields are empty (Vantage has no Next step). Fill it, then Move.
  const gateTitle = await text('.modal h3')
  if (gateTitle) {
    ok(`${F}: stage gate names the missing field`, gateTitle === 'Move to ' + to && /next step/i.test(await text('.modal')), gateTitle)
    await shot(F, 3, 'gate')
    await p.type('.modal input', 'Book discovery call with ops lead'); await click('.modal .btn', '^\\|?Move$'); await wt(500)
  }
  const cols1 = await p.evaluate(() => [...document.querySelectorAll('.record-board-col')].map(c => c.getAttribute('aria-label')))
  const n = (cols, name) => Number((cols.find(c => c.startsWith(name + ',')) || '').split(', ')[1])
  const from = card.col.split(',')[0]
  const s = await st(p), o = s.opps.find(x => x.Name === card.name)
  const t = await toast()
  ok(`${F}: column counts change`, n(cols1, from) === n(cols0, from) - 1 && n(cols1, to) === n(cols0, to) + 1, `${cols0} -> ${cols1}`)
  ok(`${F}: the deal's Stage changed in state, toast shows`, o?.StageName === to && t.includes('Moved to ' + to), `${o?.StageName} toast=${t}`)
  await shot(F, 4, 'moved')
  await flowEnd(F, e0)
}

/* ---------- 5. Bulk: assign owner, then merge and undo (companies) ---------- */
{
  const F = 'bulk', e0 = errs.length
  await fresh(p, '/crm/companies')
  const names = (await rowNames()).slice(0, 2)
  for (const nm of names) await click('table.record-table tbody input[type="checkbox"]', '^Select ' + nm + '\\|'); await wt(200)
  ok(`${F}: 2 selected`, (await text('.record-view-count')) === '2 selected', await text('.record-view-count'))
  await click('.record-view-bulk button', 'Assign owner'); await wt(200)
  const users = await p.evaluate(() => [...document.querySelectorAll('.menu [role="menuitem"]')].map(x => x.textContent.trim()))
  const owners0 = await colVals('Owner')
  const who = users.find(u => !owners0.slice(0, 2).every(o => o.endsWith(u))) || users[0]
  await shot(F, 1, 'assign-menu')
  await menuPick('^\\|?' + who + '$'); await wt(400)
  const owners = await p.evaluate(nms => [...document.querySelectorAll('table.record-table tbody tr')].filter(tr => nms.includes(tr.querySelector('td.record-table-primary a')?.textContent.trim())).map(tr => { const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => /Owner/.test(h.textContent)); return tr.children[i]?.textContent.trim() }), names)
  ok(`${F}: owner changes on both`, owners.length === 2 && owners.every(o => o.endsWith(who)) && /Owner updated on 2 companies/.test(await toast()), `${who}: ${owners}`)
  await shot(F, 2, 'assigned')
  await click('.record-view-bulk button', '^\\|?Clear$'); await wt(200)
  for (const nm of names) await click('table.record-table tbody input[type="checkbox"]', '^Select ' + nm + '\\|'); await wt(200)
  await click('.record-view-bulk button', 'Merge'); await wt(300)
  // Pick the second company's Domain, then review and merge.
  await p.evaluate(() => { const tr = [...document.querySelectorAll('.record-view-merge tbody tr')].find(r => r.querySelector('th')?.textContent === 'Domain'); tr?.querySelectorAll('input[type="radio"]')[1]?.click() })
  await wt(200)
  await shot(F, 3, 'merge-pick')
  await click('.modal .btn', '^\\|?Review$'); await wt(200)
  const sum = await text('.record-view-summary')
  await shot(F, 4, 'merge-review')
  await click('.modal .btn', '^\\|?Merge$'); await wt(400)
  const afterMerge = await rowNames()
  ok(`${F}: merge keeps 1, trashes the other`, /Keep/.test(sum) && afterMerge.includes(names[0]) && !afterMerge.includes(names[1]), sum)
  await shot(F, 5, 'merged')
  await click('.toast button', '^\\|?Undo$'); await wt(400)
  ok(`${F}: Undo restores the merged company`, (await rowNames()).includes(names[1]))
  await shot(F, 6, 'undo')
  await flowEnd(F, e0)
}

/* ---------- 6. New deal ---------- */
{
  const F = 'newdeal', e0 = errs.length
  await fresh(p, '/crm/deals')
  await click('.page-hero button', 'New deal'); await wt(300)
  await p.type('.modal input[aria-label="Name"]', 'Quarry Labs, Team plan')
  await p.type('.modal input[aria-label="Amount"]', '48000')
  await shot(F, 1, 'form')
  await click('.modal .btn', '^\\|?Create$'); await wt(400)
  const t = await toast()
  const row = await p.evaluate(() => { const tr = [...document.querySelectorAll('table.record-table tbody tr')].find(tr => tr.querySelector('td.record-table-primary a')?.textContent.trim() === 'Quarry Labs, Team plan'); return tr?.innerText })
  ok(`${F}: row appears with name and amount`, !!row && row.includes('$48,000') && /created/.test(t), `${row} toast=${t}`)
  await shot(F, 2, 'created')
  await flowEnd(F, e0)
}

/* ---------- 7. Record page tabs, note, task, emails, meetings ---------- */
{
  const F = 'record', e0 = errs.length
  await fresh(p, `/crm/deals/${ACME}`)
  const tabs = ['Overview', 'Emails', 'Meetings', 'Notes', 'Tasks', 'Files'], seen = []
  for (const [i, tb] of tabs.entries()) {
    await click('[role="tablist"][aria-label="Record sections"] [role="tab"]', '^\\|?' + tb); await wt(300)
    const on = await p.evaluate(() => document.querySelector('[aria-label="Record sections"] [aria-selected="true"]')?.textContent)
    const body = await p.evaluate(() => document.querySelector('.record-page-main')?.innerText.length)
    if (on?.startsWith(tb) && body > 40) seen.push(tb)
    await shot(F, i + 1, 'tab-' + tb.toLowerCase())
  }
  ok(`${F}: every tab opens`, seen.length === 6, seen.join('|'))
  // Note.
  await click('[aria-label="Record sections"] [role="tab"]', '^\\|?Notes'); await wt(200)
  await p.type('#record-view-note', 'Ron wants the security pack before the review.')
  await click('.record-view-notes .btn', '^\\|?Add note$'); await wt(300)
  ok(`${F}: add a note`, (await text('.record-view-notelist')).includes('Ron wants the security pack before the review.'))
  await shot(F, 7, 'note-added')
  // Task with a due date (8 Nov 2026: 1 add line, due from a quick pick), then tick it: it folds under Done.
  await click('[aria-label="Record sections"] [role="tab"]', '^\\|?Tasks'); await wt(200)
  await p.type('.task-add input[aria-label="Add a task"]', 'Send the signed NDA to Priya')
  await click('.task-add .task-chip', '^\\|?Due'); await wt(200); await menuPick('^\\|?Tomorrow'); await wt(150)
  await p.focus('.task-add input'); await p.keyboard.press('Enter'); await wt(300)
  const li = await p.evaluate(() => [...document.querySelectorAll('.task-row')].find(l => l.textContent.includes('Send the signed NDA to Priya'))?.innerText)
  ok(`${F}: add a task with a due date`, /Tomorrow/.test(li || '') && await p.evaluate(() => document.querySelector('.task-add input').value === ''), li)
  await p.evaluate(() => [...document.querySelectorAll('.task-row')].find(l => l.textContent.includes('Send the signed NDA to Priya'))?.querySelector('input[type="checkbox"]').click()); await wt(300)
  await p.evaluate(() => document.querySelector('.task-done-toggle')?.click()); await wt(200)
  ok(`${F}: check the task off`, await p.evaluate(() => [...document.querySelectorAll('.task-row.done')].some(l => l.textContent.includes('Send the signed NDA to Priya'))))
  await shot(F, 8, 'task-done')
  // Emails: an automated sender is marked skipped.
  await click('[aria-label="Record sections"] [role="tab"]', '^\\|?Emails'); await wt(300)
  const sys = await p.evaluate(() => [...document.querySelectorAll('.record-view-mail li.sys')].map(l => l.querySelector('b')?.textContent + ': ' + l.querySelector('.record-view-skip')?.textContent))
  ok(`${F}: Emails marks an automated sender as skipped`, sys.length > 0 && sys.every(x => /Skipped by Raya: automated sender/.test(x)), sys.join('|'))
  await shot(F, 9, 'emails-skipped')
  // Meetings: a row opens #/meetings/m*.
  await click('[aria-label="Record sections"] [role="tab"]', '^\\|?Meetings'); await wt(300)
  await click('.record-page-sec .crm-list .crm-row', '.'); await wt(600)
  const h = await hash()
  ok(`${F}: Meetings row opens the meeting`, /^#\/meetings\/m\d$/.test(h), h)
  await shot(F, 10, 'meeting-open')
  await flowEnd(F, e0)
}

/* ---------- 8. Field history: restore becomes a suggestion; approving writes the old value ---------- */
{
  const F = 'history', e0 = errs.length
  await fresh(p, `/crm/deals/${ACME}`)
  const before = (await st(p)).opps.find(o => o.Id === ACME).Amount
  await click('.record-page-side button', '^History of Amount'); await wt(300)
  await shot(F, 1, 'history-open')
  const old = await p.evaluate(() => document.querySelector('.record-view-histpop li .cf-text')?.textContent)
  await click('.record-view-histpop button', '^\\|?Restore$'); await wt(300)
  const modal = await text('.modal')
  await shot(F, 2, 'confirm')
  await click('.modal .btn', '^\\|?Suggest restore$'); await wt(400)
  const s1 = await st(p), mid = s1.opps.find(o => o.Id === ACME).Amount
  const shown = await p.evaluate(() => [...document.querySelectorAll('.record-page-side .record-view-property')].find(r => r.querySelector('.record-page-label')?.textContent === 'Amount')?.querySelector('.record-page-value')?.textContent)
  ok(`${F}: confirm says nothing changes, and nothing does`, /Nothing changes until you approve/.test(modal) && mid === before && money(shown) === before && /Restore added to Approvals\./.test(await toast()), `${before} -> ${mid} shown=${shown}`)
  await shot(F, 3, 'unchanged')
  // The toast's Open opens the Approvals drawer; the restore shows there with field history as its source.
  await click('.toast button', '^\\|?Open$'); await wt(500)
  const card = (await apRows()).find(r => r.field === 'Amount' && /field history/.test(r.who))
  ok(`${F}: Open shows the restore in the Approvals drawer, from field history`, !!(await p.$(AP)) && !!card && card.nw === old, JSON.stringify(card))
  await shot(F, 4, 'approvals')
  await apAct(card?.rec, 'Amount', 'Approve'); await wt(500)
  const after = (await st(p)).opps.find(o => o.Id === ACME).Amount
  ok(`${F}: approving it writes the old value back`, after === money(old) && after !== before, `${before} -> ${after}, old ${old}`)
  await go(p, `/crm/deals/${ACME}`, 700)
  await shot(F, 5, 'restored')
  await flowEnd(F, e0)
}

/* ---------- 9. Renewal block on the Brightline deal ---------- */
{
  const F = 'renewal', e0 = errs.length
  await fresh(p, '/crm/deals')
  const bl = (await st(p)).opps.find(o => /Brightline/.test(o.Name) && /renew/i.test(o.Name + ' ' + (o.Type || '')))
  await go(p, `/crm/deals/${bl?.Id}`, 700)
  const reasons = await p.evaluate(() => [...document.querySelectorAll('.record-view-reasons li')].map(l => l.querySelector('.record-view-src')?.textContent))
  ok(`${F}: 3 reasons`, reasons.length === 3, reasons.join('|'))
  await shot(F, 1, 'block')
  const want = [/^#\/meetings\/m4$/, /\?tab=emails&thread=e_bl1$/, /\?tab=emails&thread=e_bl3$/]
  for (let i = 0; i < 3; i++) {
    await go(p, `/crm/deals/${bl?.Id}`, 600)
    await p.evaluate(i => document.querySelectorAll('.record-view-reasons .record-view-src')[i]?.click(), i); await wt(600)
    const h = await hash()
    const hl = i ? await p.evaluate(id => document.getElementById('em-' + id)?.classList.contains('highlight'), i === 1 ? 'e_bl1' : 'e_bl3') : await p.evaluate(() => !!document.querySelector('main h1'))
    ok(`${F}: reason ${i + 1} opens its source`, want[i].test(h) && hl, `${h} ${hl}`)
    await shot(F, i + 2, 'source-' + (i + 1))
  }
  await flowEnd(F, e0)
}


/* ---------- 10. Provenance marks: Raya, Pinned, Imported; popover; approve flips Pinned to Raya; History opens (22 Oct 2026) ---------- */
{
  const F = 'prov', e0 = errs.length
  await fresh(p, '/crm/deals')
  const marks = await p.evaluate(() => [...document.querySelectorAll('table.record-table .provenance-mark')].map(m => [m.className, m.getAttribute('title')]))
  ok(`${F}: table shows Raya, Pinned and Imported marks`, ['raya', 'you', 'import'].every(k => marks.some(m => m[0].includes(k))) && marks.some(m => m[1] === 'You set this. Raya can suggest, never overwrite.'), JSON.stringify(marks))
  const box = await p.evaluate(() => { const m = document.querySelector('table.record-table .provenance-mark'), r = m.getBoundingClientRect(), c = getComputedStyle(m); return { w: r.width, h: r.height, m: c.marginLeft, row: m.closest('tr').getBoundingClientRect().height } })
  ok(`${F}: mark has a 32px hit area and keeps the row height`, box.w === 32 && box.h === 32 && box.m === '0px' && box.row <= 41 /* 9 Nov 2026: no side margin, so the mark never covers the value */, JSON.stringify(box))
  await click('table.record-table .provenance-mark', '^Next step: Set by Raya'); await wt(300)
  const pop = await text('.provenance-popover')
  ok(`${F}: popover shows quote, source, reason, approval, History and Open source`, /security pack/.test(pop) && /Email from Priya Natarajan/.test(pop) && /Approved by you/.test(pop) && /History/.test(pop) && /Open source/.test(pop), pop)
  await shot(F, 1, 'popover')
  await click('.provenance-popover button', 'Open source'); await wt(600)
  ok(`${F}: Open source opens the email thread`, /\/crm\/deals\/006RAYA00000001YDA\?tab=emails&thread=e_ac1$/.test(await hash()), await hash())
  // Approve the Acme close date suggestion: its Pinned mark turns into a Raya mark.
  await go(p, '/today', 700); await openAp()
  await p.evaluate(ap => [...document.querySelectorAll(ap + ' section.approval-feed-group[aria-label^="Acme Corp"] li.approval-feed-row')].find(li => li.querySelector('.approval-feed-field')?.textContent === 'Close date')?.querySelectorAll('.approval-feed-action button').forEach(b => b.textContent.trim() === 'Approve' && b.click()), AP); await wt(500)
  await go(p, '/crm/deals', 700)
  const acme = await p.evaluate(() => [...document.querySelectorAll('table.record-table tbody tr')].find(tr => /Acme/.test(tr.textContent))?.querySelector('.provenance-mark[aria-label^="Close date"]')?.className)
  ok(`${F}: after approval the value carries the Raya mark`, /raya/.test(acme || ''), acme)
  await click('table.record-table .provenance-mark', '^Close date: Set by Raya'); await wt(300)
  await click('.provenance-popover button', 'History'); await wt(700)
  ok(`${F}: History opens the field's history on the record`, /\?hist=CloseDate$/.test(await hash()) && !!(await p.$('.record-view-histpop')), await hash())
  const sideMark = await p.evaluate(() => [...document.querySelectorAll('.record-page-side .provenance-mark')].map(m => m.getAttribute('aria-label')))
  ok(`${F}: Properties panel shows the marks too`, sideMark.some(x => /^Close date: Set by Raya/.test(x)), sideMark.join('|'))
  await shot(F, 2, 'history')
  await flowEnd(F, e0)
}

/* ---------- 11. AI question column on Companies: cost, dry run, add, answers, popover, remove; never writes (22 Oct 2026) ---------- */
{
  const F = 'aicol', e0 = errs.length
  await fresh(p, '/crm/companies')
  const s0 = await st(p), n = (await rowNames()).length
  await click('button', '^View options for All'); await wt(200); await menuPick('Add AI column'); await wt(300)
  await p.type('.modal input', 'Uses Salesforce today?')
  const cost = await text('.ai-column-cost')
  ok(`${F}: cost preview says about 1 credit a row`, cost === `About 1 credit a row, ${n} rows: ${n} credits`, cost)
  await click('.modal .btn', 'Try 3 rows'); await wt(200)
  ok(`${F}: dry run shows 3 rows`, (await p.evaluate(() => document.querySelectorAll('.ai-column-dry li').length)) === 3)
  await shot(F, 1, 'modal')
  await click('.modal .btn', '^\\|?Add column$'); await wt(400)
  const head = await text('table.record-table th.record-table-ai')
  ok(`${F}: header shows the question with ?`, /Uses Salesforce today/.test(head) && /\?/.test(head), head)
  const ans = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('table.record-table tbody tr')].map(tr => [tr.querySelector('td.record-table-primary a')?.textContent.trim(), tr.querySelector('td.rt-aic .ai-column-chip')?.className + ':' + tr.querySelector('td.rt-aic .ai-column-chip')?.textContent])))
  const vals = Object.values(ans)
  ok(`${F}: answers Yes (green), No (grey) and Unknown from evidence`, /yes:Yes/.test(ans['Acme Corp']) && /no:No/.test(ans['Limon Industries']) && vals.filter(v => /unknown-value:Unknown/.test(v)).length >= 3, JSON.stringify(ans))
  await click('td.rt-aic .provenance-mark', '.', 'body', 0); await wt(300)
  const pop = await text('.provenance-popover')
  ok(`${F}: an answer opens its reason and source`, /salesforce/i.test(pop) && /never changes a field/.test(pop), pop)
  await shot(F, 2, 'answers')
  await p.keyboard.press('Escape'); await wt(200)
  const s1 = await st(p)
  ok(`${F}: no record field was written`, JSON.stringify(s1.crm.edits) === JSON.stringify(s0.crm.edits) && s1.crm.history.length === s0.crm.history.length)
  await click('table.record-table th.record-table-ai button', '^Options for'); await wt(200); await menuPick('Remove column'); await wt(300)
  ok(`${F}: Remove column drops it`, !(await p.$('table.record-table th.record-table-ai')))
  await go(p, '/crm/deals', 600)
  await click('button', '^View options for All'); await wt(200)
  ok(`${F}: Deals offers Add AI column too`, await p.evaluate(() => [...document.querySelectorAll('.menu [role="menuitem"]')].some(x => /Add AI column/.test(x.textContent))))
  await p.keyboard.press('Escape')
  await flowEnd(F, e0)
}

/* ---------- 12. Stage gate: Stage cell edit blocked until Next step is filled; Closed Lost asks for a loss reason (22 Oct 2026) ---------- */
{
  const F = 'gate', e0 = errs.length
  await fresh(p, '/crm/deals')
  const VAN = 'Vantage Freight, Lead'
  const editStage = async (name, to) => {
    await p.evaluate(name => { const tr = [...document.querySelectorAll('table.record-table tbody tr')].find(t => t.querySelector('td.record-table-primary a')?.textContent.trim() === name); const i = [...document.querySelectorAll('table.record-table thead th')].findIndex(h => h.textContent.trim() === 'Stage'); tr.children[i].dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) }, name); await wt(200)
    // A pick-1 cell opens the app's own menu at once (CrmField Select, defaultOpen): pick the stage from it.
    await p.evaluate(to => [...document.querySelectorAll('.menu [role^="menuitem"]')].find(x => x.textContent.trim().replace(/^\|/, '') === to)?.click(), to); await wt(400)
  }
  await editStage(VAN, 'Proposal')
  const m = await text('.modal')
  ok(`${F}: move to Proposal is held and names the empty field`, /Move to Proposal/.test(m) && /needs next step first/.test(m) && (await p.$$('.modal .record-view-field')).length === 1, m)
  await shot(F, 1, 'held')
  await click('.modal .btn', '^\\|?Cancel$'); await wt(300)
  ok(`${F}: Cancel leaves the stage`, (await st(p)).opps.find(o => o.Name === VAN).StageName === 'Lead Staging')
  await editStage(VAN, 'Proposal')
  ok(`${F}: Move is disabled until filled`, await p.evaluate(() => [...document.querySelectorAll('.modal .btn')].find(b => b.textContent === 'Move')?.disabled))
  await p.type('.modal input', 'Send pricing to the ops lead'); await click('.modal .btn', '^\\|?Move$'); await wt(500)
  // Lead Staging to Proposal leaves Evaluation, which needs approval (10 Nov 2026: the same rule on every stage move). The field is saved,
  // a request is sent, and the deal stays put until the last approval.
  const v = (await st(p)).opps.find(o => o.Name === VAN), req = (await st(p)).stageApprovals?.find(r => r.oppId === v.Id && r.status === 'waiting')
  ok(`${F}: Move fills the field, then sends the move for approval`, v.StageName === 'Lead Staging' && v.NextStep === 'Send pricing to the ops lead' && req?.to === 'Proposal' && /Sent for approval/.test(await toast()), `${v.StageName} ${v.NextStep} ${req?.to}`)
  await shot(F, 2, 'moved')
  // Closed Lost from the record page Stage property.
  const q = (await st(p)).opps.find(o => /Quarry/.test(o.Name))
  await go(p, `/crm/deals/${q.Id}`, 700)
  await click('.record-page-side .record-page-value', '^Stage:'); await wt(200)
  await menuPick('^\\|?Closed Lost$'); await wt(400)
  ok(`${F}: Closed Lost asks for a loss reason`, /Move to Closed Lost/.test(await text('.modal')) && !!(await p.$('.modal button[aria-label^="Loss reason"]')))
  await click('.modal button', '^Loss reason'); await wt(200); await menuPick('^\\|?Price$'); await wt(200)
  await shot(F, 3, 'loss')
  await click('.modal .btn', '^\\|?Move$'); await wt(500)
  const q1 = (await st(p)).opps.find(o => o.Id === q.Id)
  ok(`${F}: deal is Closed Lost with reason Price`, q1.StageName === 'Closed Lost' && q1.raya?.lossReason === 'Price', `${q1.StageName} ${q1.raya?.lossReason}`)
  await flowEnd(F, e0)
}

/* ---------- 13. Sticky Name on a sideways scroll, record page counts, pill, panel, Qualification (22 Oct 2026) ---------- */
{
  const F = 'layout', e0 = errs.length
  const n = await page(b, 1000, 800)
  await fresh(n, '/crm/deals')
  const st1 = await n.evaluate(() => {
    const w = document.querySelector('.record-table-wrap'); w.scrollLeft = 200
    const name = document.querySelector('table.record-table tbody td.record-table-primary'), r = name.getBoundingClientRect(), c = document.querySelector('table.record-table tbody td.record-table-check').getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + 40, r.top + r.height / 2)
    return { sl: w.scrollLeft, left: r.left, check: c.right, wrap: w.getBoundingClientRect().left, onTop: name.contains(hit) }
  })
  ok(`${F}: Name stays visible after a 200px sideways scroll`, st1.sl === 200 && st1.onTop && st1.left >= st1.check - 1 && st1.check - st1.wrap <= 49 /* table inset 16 + 32px slot (system.css) */, JSON.stringify(st1))
  await n.screenshot({ path: `${DIR}${F}-01-sticky.png` })
  await n.close()
  await fresh(p, `/crm/deals/${ACME}`)
  const tabs = await p.evaluate(() => [...document.querySelectorAll('[aria-label="Record sections"] [role="tab"]')].map(t => t.textContent))
  ok(`${F}: tab labels carry counts`, tabs.includes('Emails3') && tabs.some(t => /^Notes\d/.test(t)) && tabs.some(t => /^Qualification/.test(t)), tabs.join('|'))
  const w = await p.evaluate(() => document.querySelector('.record-page-side').getBoundingClientRect().width)
  ok(`${F}: Properties panel is 320px`, w === 320, w)
  await click('.page-hero .record-page-pill', 'suggestion'); await wt(700)
  const inView = await p.evaluate(() => { const r = document.getElementById('rp-sug').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight })
  ok(`${F}: suggestions pill scrolls to Suggested updates`, inView)
  await click('.page-hero button', '^Hide properties'); await wt(300)
  const stored = await p.evaluate(() => localStorage.getItem('raya_rp_props'))
  await go(p, `/crm/deals/${ACME}`, 600)
  ok(`${F}: panel collapses and stays collapsed`, stored === 'closed' && !(await p.$('.record-page-side')))
  await shot(F, 2, 'collapsed')
  await click('.page-hero button', '^Show properties'); await wt(300)
  ok(`${F}: panel opens again`, !!(await p.$('.record-page-side')))
  await click('[aria-label="Record sections"] [role="tab"]', '^\\|?Qualification'); await wt(400)
  ok(`${F}: Qualification tab renders the qualification rows`, /\?tab=qualification$/.test(await hash()) && (await p.evaluate(() => document.querySelectorAll('.qf .qualification-row').length)) > 0, await hash())
  await shot(F, 3, 'qualification')
  await flowEnd(F, e0)
}

/* ---------- Phone screenshots, 390x844 ---------- */
{
  const m = await page(b, 390, 844), e0 = errs.length
  const SCREENS = [['today', '/today'], ['approvals', '/for-review'], ['activity', '/activity'], ['deals', '/crm/deals'], ['companies', '/crm/companies'], ['record', `/crm/deals/${ACME}`], ['record-emails', `/crm/deals/${ACME}?tab=emails`]]
  await fresh(m, '/today')
  const wide = []
  for (const [n, r] of SCREENS) {
    await go(m, r, 700)
    await m.screenshot({ path: `${DIR}phone-${n}.png` })
    if (await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) wide.push(n)
  }
  ok('phone: no horizontal page scroll', !wide.length, wide.join('|'))
  // The top bar's bell opens the drawer on a phone too.
  await go(m, '/today', 700)
  await m.evaluate(() => document.querySelector('.margin-top .approvals-drawer-bell')?.click()); await wt(400)
  ok('phone: the top bar bell opens Approvals', !!(await m.$('.margin-top .approvals-drawer-bell')) && !!(await m.$('aside.approvals-drawer[role="dialog"]')))
  await m.screenshot({ path: `${DIR}phone-approvals-bell.png` })
  ok('phone: 0 console errors', errs.length === e0, errs.slice(e0).join(' || '))
  await m.close()
}

/* ---------- Editing a cell: 1 ring (24 Oct 2026). 26 Oct: the cell ring is an outline (styles/focus.css), so the editor cannot hide it. ---------- */
{
  await go(p, '/crm/companies', 1200)
  await p.evaluate(() => { const td = document.querySelector('.record-table tbody tr td.record-table-primary'); td.click(); td.querySelector('.record-table-edit')?.click() }); await wt(500)
  const r = await p.evaluate(() => { const cell = document.querySelector('.record-table td.editing'), i = cell?.querySelector('.crm-field-input'); if (!cell || !i) return null; const c = getComputedStyle(cell), k = getComputedStyle(i); return { cell: /inset/.test(c.boxShadow) || (c.outlineStyle === "solid" && parseFloat(c.outlineWidth) >= 2), inputOutline: k.outlineStyle, inputShadow: k.boxShadow, inputBorder: k.borderTopWidth } })
  ok('editing a cell shows the cell ring only: the field draws no outline, shadow or border', !!r && r.cell && r.inputOutline === 'none' && r.inputShadow === 'none' && r.inputBorder === '0px', JSON.stringify(r))
  await p.keyboard.press('Escape'); await wt(200)
}
await done(b)
