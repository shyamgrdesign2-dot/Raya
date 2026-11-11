// End-to-end automations, discovery and exits (9 Nov 2026). Every job that runs on a schedule, a trigger or a repeat on the user's behalf:
// 1. the morning brief (delivery schedule, Publish, Export PDF)    2. automations a1 to a4 (builder, Test, Dry run, Run now, Pause, Runs)
// 3. agent jobs (Weekly Forecast, Deal Update, Update Org Chart, CRO Summit RSVP intake), the outbound job (NY AI Startup CTOs)
// 4. meeting prep and follow-up drafts    5. signals    6. event follow-ups    7. the morning check-in (Settings > Notifications)
// Each automation is checked for: discovery (paths from Home, click count, PASS at 2 clicks or fewer), understanding before turning on
// (quoted words), run or preview (first feedback within 300ms, result in ms), output (where it lands), exits (every link goes to a real
// route, Back returns), control (pause, schedule, past runs, nothing sent without approval), robustness (0 console errors, no sideways
// scroll at 1440 and 390). Judged against docs/ia-home-2026-11-09.md (Today merged into Home).
// Safe: only Test, Dry run, Cancel and in-app queues. Nothing is sent: the suite checks no draft has sentAt at the end.
// 1 tab only: the 390 checks resize the same tab. Runs on the seeded demo workspace (fresh() clears storage first), so 2 runs match.
// A FAIL here is a product problem unless its evidence says a control was not found. Timings print as TIME lines, paths as PATH lines.
// Screenshots: tests/.artifacts/e2e-automations/. Findings: docs/automations-discovery-2026-11-09.md.
// Run: BASE=http://localhost:5175/ node tests/e2e-automations.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, fresh, suite, errs, ART } from './lib.mjs'
const { ok, done } = suite('e2e-automations')
const DIR = ART + 'e2e-automations/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const p = await page(b, 1440, 900)
const FORECAST = 'agt_0000000000RAYASEED00000007' // Weekly Forecast, Forecast Analyst (seed)
const TIMES = []
const time = (name, ms) => { TIMES.push([name, ms]); console.log(`TIME ${name}: ${ms == null ? 'never' : Math.round(ms) + 'ms'}`) }
const PATHS = []
const path = (auto, how, clicks) => { PATHS.push([auto, how, clicks]); console.log(`PATH ${auto}: ${how} (${clicks == null ? 'none' : clicks + ' clicks'})`) }

/* ---------- helpers (same shape as e2e-ai-happy) ---------- */
const until = (fn, arg, ms = 8000) => p.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false)
const text = (sel = 'main') => p.evaluate(s => [...document.querySelectorAll(s)].map(x => x.innerText).join('\n'), sel)
const hash = () => p.evaluate(() => location.hash)
// Tag the first visible control in scope whose aria-label or text matches re.
const find = (re, scope = 'main', sel = 'button, a, [role="tab"], [role="menuitem"], [role="option"]') => p.evaluate((src, scope, sel) => {
  const rx = new RegExp(src), vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  for (const root of document.querySelectorAll(scope)) {
    const els = [...root.querySelectorAll(sel)].filter(vis)
    const el = els.find(x => rx.test((x.getAttribute('aria-label') || '').trim())) || els.find(x => rx.test(x.textContent.replace(/\s+/g, ' ').trim()))
    if (el) { document.querySelectorAll('[data-e2e]').forEach(x => x.removeAttribute('data-e2e')); el.setAttribute('data-e2e', '1'); el.scrollIntoView({ block: 'center' }); return true }
  }
  return false
}, re.source, scope, sel)
const click = async (re, scope, sel) => { if (!await find(re, scope, sel)) return false; await p.click('[data-e2e]'); return true }
// A leaf element by its exact text (table cells), clicked like a user would.
const clickLeaf = async (txt, scope = 'main') => { const f = await p.evaluate((t, s) => { const el = [...document.querySelectorAll(s + ' *')].find(x => x.children.length === 0 && x.textContent.trim() === t && x.checkVisibility()); if (!el) return false; document.querySelectorAll('[data-e2e]').forEach(x => x.removeAttribute('data-e2e')); el.setAttribute('data-e2e', '1'); el.scrollIntoView({ block: 'center' }); return true }, txt, scope); if (f) await p.click('[data-e2e]'); return f }
async function timed(act, first, full, ms = 12000) {
  await p.evaluate(() => { window.__e2e = { t0: performance.now(), first: null, full: null } })
  await act()
  const watch = (fn, key) => p.waitForFunction((src, key) => { let v = false; try { v = new Function('return (' + src + ')()')() } catch {} if (v && window.__e2e[key] == null) window.__e2e[key] = performance.now() - window.__e2e.t0; return v }, { timeout: ms, polling: 'raf' }, fn.toString(), key).then(() => true, () => false)
  const [f1, f2] = await Promise.all([first ? watch(first, 'first') : true, full ? watch(full, 'full') : true])
  const r = await p.evaluate(() => window.__e2e)
  return { first: f1 ? r.first : null, full: f2 ? r.full : null }
}
const ms = v => v == null ? 'never' : Math.round(v) + 'ms'
const noSideScroll = () => p.evaluate(() => { const m = document.querySelector('main'); return { page: document.documentElement.scrollWidth - innerWidth, main: m ? m.scrollWidth - m.clientWidth : 0 } })
const scrollBad = []
async function shot(name) {
  const s = await noSideScroll(); if (s.page > 1 || s.main > 1) scrollBad.push(`${name} ${await hash()} page +${s.page} main +${s.main}`)
  await p.screenshot({ path: DIR + name + '.png' })
}
const toasts = () => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.innerText.replace(/\n/g, ' ')).join(' | '))
const sidebar = 'aside.side'
const openNotifications = async () => { await click(/^Notifications/, sidebar); return until(() => !!document.querySelector('aside.approvals-drawer')) }
const closeDrawer = async () => { await p.keyboard.press('Escape'); await until(() => !document.querySelector('aside.approvals-drawer, [role=dialog]'), null, 2000) }
const search = async q => { await p.keyboard.down('Meta'); await p.keyboard.press('KeyK'); await p.keyboard.up('Meta'); await until(() => !!document.querySelector('[role=dialog] input'), null, 3000); await p.keyboard.type(q); await wt(700) }
const searchHits = () => p.evaluate(() => [...document.querySelectorAll('[role=dialog] [role=option], [role=dialog] button')].map(x => x.innerText.replace(/\s+/g, ' ').trim()).filter(x => x && !/^(Ask Raya:|Cancel$|Close$)/.test(x)))
// Back after an exit: where does it land?
async function exitAndBack(name, act, want, back) {
  const from = await hash(), did = await act(); await wt(900)
  const to = await hash(), body = (await text()).trim(), h1 = await p.evaluate(() => document.querySelector('main h1, main h2')?.textContent.trim() || '')
  const real = did && !!body && !/not found|does not exist|Page not found/i.test(h1)
  ok(`${name}: exit goes to a real page`, real && want.test(to), `clicked ${did}, ${from} -> ${to}, h1 "${h1}"`)
  await p.goBack(); await wt(900)
  const ret = await hash()
  ok(`${name}: Back returns to where the user was`, (back || (x => x === from))(ret), `${to} -> Back -> ${ret} (expected ${from})`)
  return { to, ret }
}
async function step(name, fn) {
  const e0 = errs.length
  try { await fn() } catch (e) { ok(`${name}: ran without an exception`, false, String(e).split('\n')[0]); await p.screenshot({ path: DIR + name.replace(/\W+/g, '-') + '-error.png' }).catch(() => {}) }
  ok(`${name}: 0 console errors in this step`, errs.length === e0, errs.slice(e0).join(' | ').slice(0, 300))
}

await fresh(p, '/home')
const seeded = await st(p)
const sentAtStart = (seeded.drafts || []).filter(d => d.sentAt).length

/* ---------- 0. Inventory: every automation the app exposes ---------- */
const INVENTORY = []
await step('0 inventory', async () => {
  await go(p, '/automations', 900)
  ok('0 #/automations opens the automations list', /^#\/automations\/?$/.test(await hash()), `#/automations redirects to ${await hash()}: the list page (with its Pause all banner and templates) is unreachable`)
  // 10 Nov 2026 (docs/ia-agents-automations-2026-11-10.md): #/automations lists the 4 automations and the 5 step-built jobs.
  const rows = await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card')].map(r => [r.querySelector('.action-card-title')?.textContent || '', (r.querySelector('.action-card-eyebrow')?.textContent || '').split(' · ')[0] + ' · ' + (r.querySelector('.action-card-body')?.textContent || ''), r.querySelector('.chip')?.textContent || '']))
  for (const r of rows) INVENTORY.push(r.filter(Boolean).join(' / '))
  console.log('INVENTORY Automations: ' + INVENTORY.join(' || '))
  ok('0 Automations lists the 4 automations and the 5 step-built jobs', rows.length >= 9, `${rows.length} rows`)
  const fc = rows.find(r => r.some(c => /^Weekly Forecast/.test(c))) || []
  const s = await st(p), fcState = s.agents?.find(a => a.id === FORECAST)?.status
  ok('0 control: a paused step-built job says Paused on Automations', fcState !== 'paused' || fc.some(c => /Paused/.test(c)), `Weekly Forecast is "${fcState}" in the data; row reads "${fc.join(' / ')}"`)
  await shot('inventory-jobs')
})

/* ---------- 1. Morning brief ---------- */
await step('1 brief', async () => {
  await go(p, '/home', 700)
  // Notifications first: once the brief is read, its notification leaves Updates.
  await openNotifications(); await wt(300); await click(/^Updates/, 'aside.approvals-drawer', '[role="tab"], button')
  await until(() => /morning brief is ready/i.test(document.querySelector('aside.approvals-drawer')?.innerText || ''), null, 4000)
  const nt = await text('aside.approvals-drawer')
  const read = /morning brief is ready/i.test(nt) && await click(/^Read$/, 'aside.approvals-drawer'); await wt(700)
  path('Morning brief', 'Notifications > Updates > "Your morning brief is ready" Read', read && await hash() === '#/brief' ? 3 : null)
  ok('1 discovery: the notification "Your morning brief is ready" opens #/brief', read && await hash() === '#/brief', `${await hash()}`)
  await p.goBack(); await wt(700)
  ok('1 exit: Back from the brief notification returns to Home', await hash() === '#/home', await hash())
  await go(p, '/home', 600)
  // Discovery: Home Priorities "Full brief" (1 click), sidebar, Notifications, Cmd+K.
  const r = await timed(() => click(/^Full brief$/), () => location.hash === '#/brief', () => /Priorities/.test(document.querySelector('main')?.innerText || ''))
  path('Morning brief', 'Home > Priorities "Full brief"', r.full != null ? 1 : null)
  ok('1 discovery: Home "Full brief" opens #/brief in 1 click', r.full != null, `${await hash()} in ${ms(r.full)}`)
  await go(p, '/home', 600)
  const side = await p.evaluate(s => [...document.querySelectorAll(s + ' button, ' + s + ' a')].filter(x => x.checkVisibility()).map(x => x.textContent.trim()), sidebar)
  // 9 Nov 2026: the sidebar card is the upcoming meeting, so its button reads "Meeting brief" and opens that meeting (named apart from the morning brief).
  const sideOpen = await click(/^Meeting brief$/, sidebar); await wt(700); const sideTo = await hash()
  ok('1 discovery: the sidebar meeting card opens that meeting\'s brief, named apart from the morning brief', sideOpen && /^#\/meetings\/[^?]+/.test(sideTo), `sidebar "Meeting brief" went to ${sideTo}`)
  await go(p, '/home', 600)
  await search('brief'); const hits = await searchHits(); const sOk = await click(/^Morning brief/, '[role=dialog]'); await wt(700)
  path('Morning brief', 'Cmd+K "brief" > Morning brief', sOk && await hash() === '#/brief' ? 2 : null)
  ok('1 discovery: search "brief" finds the morning brief', sOk && await hash() === '#/brief', hits.slice(0, 3).join(' | '))

  // Understand: what it is, when it comes, where it goes.
  await go(p, '/brief', 900)
  const bt = await text()
  const sched = await p.evaluate(() => { const b = document.querySelector('main [aria-label$="delivery settings"], main [aria-label="Delivery"]'); return b ? { label: b.getAttribute('aria-label'), text: b.textContent.trim(), title: b.title } : null })
  console.log(`NOTE 1 brief schedule control: text "${sched?.text}", tooltip "${sched?.title}"`)
  ok('1 understand: the brief page says in words when the next brief comes and where it goes', /Next brief|every (day|morning)|each morning/i.test(bt), `the only schedule hint is a button reading "${sched?.text}" with tooltip "${sched?.title}"`)
  const rd = await timed(() => p.click('main [aria-label$="delivery settings"]'), () => !!document.querySelector('[role=dialog][aria-label="Brief delivery"]'), null)
  const dt = await text('[role=dialog][aria-label="Brief delivery"]')
  await shot('brief-delivery')
  time('1 brief delivery opens', rd.first)
  ok('1 control: Brief delivery opens within 300ms with the time and channels', rd.first != null && rd.first <= 300 && /Next brief/.test(dt) && /In Raya/.test(dt) && /Slack/.test(dt) && /Email/.test(dt), `${ms(rd.first)} "${(dt.match(/Next brief[^\n]*/) || [])[0]}"`)
  ok('1 understand: delivery says it is simulated and what Slack and email get', /Simulated/.test(dt) && /Posts the brief|Not connected/.test(dt), dt.replace(/\n/g, ' / ').slice(0, 200))
  await click(/^8:30$/, '[role=dialog]'); await click(/^Save$/, '[role=dialog]'); await wt(400)
  const sv = await toasts(), bs = (await st(p)).user?.raya?.brief
  ok('1 control: changing the time to 8:30 saves and says when the next brief comes', /Next brief/.test(sv) && /8:30/.test(sv), `toast "${sv}", saved ${JSON.stringify(bs)}`)

  // Publish and Export PDF.
  const rp = await timed(() => click(/^Publish$/), () => !!document.querySelector('[role=dialog][aria-label="Publish report"]'), null)
  const pt = await text('[role=dialog]')
  time('1 Publish opens', rp.first)
  ok('1 preview: Publish opens within 300ms and names who will see it', rp.first != null && rp.first <= 300 && /Who can see it/.test(pt) && /Only you/.test(pt), `${ms(rp.first)} "${(pt.match(/They see it[^\n]*/) || [])[0]}"`)
  ok('1 understand: Publish says it is a snapshot and simulated', /does not update after you publish/.test(pt) && /Simulated/.test(pt))
  await click(/^Cancel$/, '[role=dialog]'); await wt(300)
  await p.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++ } })
  const rx = await timed(() => click(/^Export PDF$/), () => window.__printed > 0 || !!document.querySelector('.toast'), () => /Save as PDF/.test(document.querySelector('.toast')?.innerText || ''))
  time('1 Export PDF', rx.first)
  ok('1 preview: Export PDF opens the print view within 300ms and says what to do', rx.first != null && rx.first <= 300 && rx.full != null, `${ms(rx.first)} toast "${await toasts()}"`)

  // Exits from the brief.
  await go(p, '/home', 400); await go(p, '/brief', 800)
  await exitAndBack('1 brief deal link', () => click(/^Limon Industries, New logo$/), /^#\/crm\/deals\/006/)
  await exitAndBack('1 brief Ask Raya', () => click(/^Ask Raya about Limon Industries$/), /^#\/chat\//)
  await exitAndBack('1 brief Open Review', () => click(/^Open Review$/), /^#\/(review|home)/)
  await shot('brief')
})

/* ---------- 2. Automations (a1 follow-up draft, a2 at-risk, a3 hygiene, a4 trial signups) ---------- */
await step('2 automations', async () => {
  // Discovery from Home: sidebar Automations > row (10 Nov 2026: Automations is a sidebar row).
  await go(p, '/home', 600)
  let c = 0
  if (await click(/^Automations$/, sidebar)) c++; await wt(700)
  const landed = await hash()
  if (await p.evaluate(() => { const r = [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card-title')].find(x => /Follow-up draft after external meetings/.test(x.textContent || '')); r?.click(); return !!r })) c++; await wt(900)
  const at = await hash()
  path('Automation a1', `Sidebar Automations (lands ${landed}) > row`, at === '#/automations/a1' ? c : null)
  ok('2 discovery: an automation is reachable from Home in 2 clicks or fewer', at === '#/automations/a1' && c <= 2, `${c} clicks: Automations > row, ending at ${at}`)
  await go(p, '/home', 500)
  await search('automation'); const h1 = await searchHits(); await p.keyboard.press('Escape')
  await search('Follow-up draft'); const h2 = await searchHits(); await p.keyboard.press('Escape')
  await search('at-risk'); const h3 = await searchHits(); await p.keyboard.press('Escape')
  path('Automation a1', `Cmd+K "automation": ${h1.length} hits, "Follow-up draft": ${h2.length}, "at-risk": ${h3.length}`, h1.some(x => /automation/i.test(x)) ? 2 : null)
  ok('2 discovery: search "automation" finds automations', h1.some(x => /automation|Follow-up draft|At-risk/i.test(x)), `"automation" -> ${JSON.stringify(h1.slice(0, 3))}; "Follow-up draft" -> ${JSON.stringify(h2.slice(0, 3))}; "at-risk" -> ${JSON.stringify(h3.slice(0, 3))}`)
  // 10 Nov 2026: Automations is a sidebar row; its page holds the templates (was Library > Job ideas).
  await go(p, '/home', 500)
  const mk = await p.evaluate(() => { const r = [...document.querySelectorAll('aside .nav-row')].find(x => x.textContent.trim() === 'Automations'); r?.click(); return !!r }); await wt(600); const mt = await text()
  ok('2 discovery: the sidebar opens Automations with its templates', mk && (await hash()) === '#/automations' && /Follow-up|At-risk|Renewal|Closed-lost/i.test(mt), `${await hash()} ${mt.slice(0, 160).replace(/\n/g, ' / ')}`)

  // Understand before turning on: a1.
  await go(p, '/automations/a1', 900)
  const t1 = await text()
  const trig = (t1.match(/When a meeting ends[^.\n]*/) || [])[0], cost = (t1.match(/About \d+ credits a run/) || [])[0]
  console.log(`NOTE 2 a1 says: "${trig}". "${cost}". Steps: ${(t1.match(/Waits for approval/g) || []).length} "Waits for approval", ${(t1.match(/\nApproval\n/g) || []).length} "Approval"`)
  ok('2 understand: a1 says what starts it, its cost and which steps wait for approval', !!trig && !!cost && /Waits for approval/.test(t1), `"${trig}" "${cost}"`)
  // Dry run: draft view, Test tab.
  await click(/^Test draft$/, 'main'); await wt(400)
  const tt = await text()
  ok('2 understand: Test says nothing is written, sent or called', /Nothing is written, sent or called/.test(tt))
  const rd = await timed(() => click(/^Dry run$/), () => /Running/.test(document.querySelector('main').innerText), () => /emails? drafted/.test(document.querySelector('main').innerText))
  time('2 a1 dry run: first feedback', rd.first); time('2 a1 dry run: result', rd.full)
  const dr = await text()
  await shot('a1-dry-run')
  ok('2 preview: a1 Dry run shows Running within 300ms', rd.first != null && rd.first <= 300, ms(rd.first))
  ok('2 preview: a1 Dry run result arrives with credits, changes for review and drafted emails', rd.full != null && /changes for review/.test(dr) && /credits a live run would use/.test(dr), `result in ${ms(rd.full)}`)
  // Runs: past runs, 1 opened.
  await click(/^Runs/, 'main', '[role="tab"]'); await wt(500)
  const runRows = await p.evaluate(() => document.querySelectorAll('main .data-table-row:not(.data-table-head)').length)
  const rr = await timed(() => click(/^Failed, /), () => !!document.querySelector('aside.automation-drawer'), null)
  const rt = await text('aside.automation-drawer')
  await shot('a1-run-failed')
  ok('2 control: a1 lists past runs and a run opens with each step', runRows > 0 && rr.first != null && /Started/.test(rt), `${runRows} runs, drawer in ${ms(rr.first)}`)
  ok('2 output: a failed run says what failed and what Raya does next', /timed out/.test(rt) && /retries once/.test(rt), (rt.match(/The mailbox[^\n]*/) || [])[0])
  await p.keyboard.press('Escape'); await wt(300)
  // Settings words: stale "Today" after the IA change.
  await click(/^Settings$/, 'main', '[role="tab"]'); await wt(400)
  const gt = await text()
  const today = (gt.match(/[^\n]*\bToday\b[^\n]*/) || [])[0]
  ok('2 understand: a1 Settings name pages that exist (Today merged into Home)', !today, `reads "${today}"`)
  ok('2 control: a1 Settings say emails always wait for approval', /Emails always wait for your approval/.test(gt))
  // Pause and resume from the actions menu.
  await p.click('main [aria-label="Automation actions"]'); await wt(300)
  await click(/^Pause$/, '[role=menu]'); await wt(400)
  const paused = (await p.evaluate(() => JSON.parse(localStorage.getItem('raya.automations.v1'))?.autos.find(a => a.id === 'a1')?.status)), pt = await toasts()
  await p.click('main [aria-label="Automation actions"]'); await wt(300)
  await click(/^Resume$/, '[role=menu]'); await wt(400)
  const resumed = (await p.evaluate(() => JSON.parse(localStorage.getItem('raya.automations.v1'))?.autos.find(a => a.id === 'a1')?.status))
  ok('2 control: a1 pauses and resumes from its menu, and says what pausing does', paused === 'paused' && resumed === 'live' && /Nothing runs/.test(pt), `${paused} -> ${resumed}, toast "${pt}"`)
  // Run the live version once: the toast count and the Approvals queue must agree. Nothing sends.
  const s0 = await st(p), sug0 = (s0.crm?.suggestions || []).filter(x => x.status === 'pending' || !x.status).length
  await p.click('main [aria-label="Automation actions"]'); await wt(300)
  await click(/^Run live version now$/, '[role=menu]'); await wt(400)
  const mtxt = await text('[role=dialog]')
  ok('2 understand: Run now says what it will do and that changes wait in Approvals', /Changes and drafts wait in Approvals/.test(mtxt), mtxt.replace(/\n/g, ' / ').slice(0, 160))
  const rn = await timed(() => click(/^Run$/, '[role=dialog]'), () => /Running|\.\.\./.test(document.querySelector('main').innerText) || !!document.querySelector('.toast'), () => /Done\./.test(document.querySelector('.toast')?.innerText || ''), 8000)
  time('2 a1 Run now: first feedback', rn.first); time('2 a1 Run now: done', rn.full)
  await wt(300)
  const rtoast = await toasts(), s1 = await st(p), sug1 = (s1.crm?.suggestions || []).filter(x => x.status === 'pending' || !x.status).length
  const said = +((rtoast.match(/Done\. (\d+) items?/) || [])[1] || 0)
  const drafts1 = (s1.drafts || []).filter(d => d.status === 'pending').length - (s0.drafts || []).filter(d => d.status === 'pending').length
  ok('2 preview: Run now shows feedback within 300ms and finishes', rn.first != null && rn.first <= 300 && rn.full != null, `${ms(rn.first)} / ${ms(rn.full)}`)
  ok('2 output: the "N items wait in Approvals" count matches what was queued', said === (sug1 - sug0) + drafts1, `toast "${rtoast}", queued ${sug1 - sug0} suggestions and ${drafts1} drafts`)
  await go(p, '/agents/runs', 800)
  const ar = await text()
  ok('2 output: an automation run shows in Agents > Activity', /Follow-up draft after external meetings/.test(ar), `Agents > Runs reads "${(ar.match(/\d+ runs?/) || [])[0]}" and names no automation; runs live only on each automation's Runs tab`)
  // Exits.
  await go(p, '/automations/a1', 900)
  await exitAndBack('2 a1 breadcrumb "Automations"', () => click(/^Automations$/, 'main nav'), /^#\/(automations|agents\/jobs)/)
  // a2: no draft, plain Run now; a3 paused; a4 a draft only.
  await go(p, '/automations/a2', 900); const a2 = await text()
  ok('2 understand: a2 says when it runs', /Every weekday at 8:00/.test(a2), (a2.match(/Every[^\n.]*/) || [])[0])
  await go(p, '/automations/a3', 900); const a3 = await text()
  ok('2 control: a3 shows it is paused and offers Resume', /Paused/.test(a3), a3.slice(0, 160).replace(/\n/g, ' / '))
  await go(p, '/automations/a4', 900); const a4 = await text()
  ok('2 understand: a4 (draft) says it is not live and calls another tool only after publish', /Draft/.test(a4) && /HTTP request/.test(a4), a4.slice(0, 160).replace(/\n/g, ' / '))
  await shot('a4-draft')
  // Pause all is in Automations > more actions (10 Nov 2026).
  await go(p, '/automations', 800)
  await p.click('main [aria-label="More automation actions"]').catch(() => {}); await wt(300)
  const pa = await text('[role=menu]'); await p.keyboard.press('Escape')
  ok('2 control: Pause all automations is offered from Automations', /Pause all automations/.test(pa), pa.replace(/\n/g, ' / '))
})

/* ---------- 3. Agent jobs: Weekly Forecast (schedule), Deal Update (On Home), outbound job ---------- */
await step('3 agent jobs', async () => {
  await go(p, '/home', 600)
  const ht = await text()
  ok('3 discovery: a job marked "On Home" (Deal Update) shows on Home', /Deal Update/.test(ht), `Jobs table says Deal Update is "On Home"; Home names no job`)
  await search('forecast'); const hits = await searchHits()
  const sOk = await click(/^Forecast Analyst/, '[role=dialog]'); await wt(900); const sTo = await hash()
  path('Weekly Forecast', `Cmd+K "forecast" > Forecast Analyst, lands ${sTo}`, /^#\/(team|agents)/.test(sTo) ? 2 : null)
  ok('3 discovery: search "forecast" reaches the Weekly Forecast job', sOk && /^#\/(team|agents)/.test(sTo), `${hits.slice(0, 2).join(' | ')} -> ${sTo}`)
  // 10 Nov 2026: Weekly Forecast is a step-built job, so it lives on Automations; its row opens its page.
  await go(p, '/automations', 800)
  await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card')].find(x => /Weekly Forecast/.test(x.textContent))?.querySelector('.action-card-title')?.click()); await wt(1000)
  const chat = await hash(), ct = await text()
  path('Weekly Forecast', `Sidebar Automations > row lands ${chat}`, 2)
  ok('3 understand: the Automations row opens a page that names the job and its schedule', /Weekly Forecast/.test(ct) && /Monday/.test(ct), `${chat}: "${ct.slice(0, 200).replace(/\n/g, ' / ')}"`)
  await shot('forecast-thread')
  // The job page: schedule, prompt, Run now, Runs, Resume.
  await go(p, '/agents/a/' + FORECAST + '/settings', 900)
  const jt = await text()
  ok('3 understand: the job page says when it runs and what it does', /Every Monday at 9:00/.test(jt) && /Prompt/.test(jt), `"${(jt.match(/Every Monday[^\n]*/) || [])[0]}"; prompt "${(jt.match(/Every Monday at 9am[^\n]*/) || [])[0]}"`)
  ok('3 understand: a job that "sends it via Slack" says whether sending waits for approval', !/send it via Slack/.test(jt) || /approv/i.test(jt), `prompt says "send it via Slack"; the page never says if it waits for approval`)
  ok('3 control: a paused job offers Resume', /Resume/.test(jt))
  ok('3 understand: a paused job says in words that it is paused', /Paused|paused/.test(jt), `the only sign is a "Resume" button; the page never says "Paused" (data: ${(await st(p)).agents?.find(a => a.id === FORECAST)?.status})`)
  const runs0 = (await st(p)).runs.length
  const r = await timed(() => click(/^Run now$/), () => /Running/.test(document.querySelector('main').innerText), () => !/Running/.test(document.querySelector('main').innerText) && /Open pipeline|Latest output/.test(document.querySelector('main').innerText) && !/earlier runs were before/.test(document.querySelector('main').innerText), 15000)
  time('3 Weekly Forecast Run now: first feedback', r.first); time('3 Weekly Forecast Run now: output', r.full)
  await shot('forecast-after-run')
  ok('3 preview: Run now shows Running within 300ms', r.first != null && r.first <= 300, ms(r.first))
  ok('3 preview: the run finishes with its output on the page (within 15s)', r.full != null, ms(r.full))
  await click(/^Steps$/, 'main', '[role="tab"], button'); await wt(500)
  const stt = await text()
  ok('3 control: the job schedule can be edited (Steps shows the trigger)', /Monday|Schedule|Trigger|Every/.test(stt), stt.slice(0, 200).replace(/\n/g, ' / '))
  await go(p, '/agents/runs', 800)
  const rl = await text()
  ok('3 output: the run is listed in Agents > Runs', (await st(p)).runs.length === runs0 + 1 && /Weekly Forecast/.test(rl), (rl.match(/\d+ runs?/) || [])[0])
  await go(p, '/home', 500); await openNotifications(); await click(/^Updates/, 'aside.approvals-drawer'); await wt(400)
  const nt = await text('aside.approvals-drawer')
  ok('3 output: the finished run shows in Notifications > Updates', /Forecast/.test(nt), nt.split('\n').filter(Boolean).slice(2, 6).join(' / '))
  // Exits: Updates "Open" on the Deal Manager line.
  await exitAndBack('3 Notifications "Open" on a job update', () => click(/^Open$/, 'aside.approvals-drawer'), /^#\/(team|agents|chat)/, x => x === '#/home')
  // The outbound job: drafts held, nothing sends.
  await go(p, '/agents/jobs', 800); await clickLeaf('NY AI Startup CTOs'); await wt(1000)
  const ot = await text()
  await shot('outbound-job')
  ok('3 control: the outbound job shows its drafts wait and nothing sends', /wait for your approval/.test(ot) && /Nothing sends/.test(ot), (ot.match(/[^\n]*Nothing sends[^\n]*/) || [])[0])
  path('Outbound job', 'Sidebar Agents > Jobs > NY AI Startup CTOs', 3)
})

/* ---------- 4. Meeting prep and follow-up drafts ---------- */
await step('4 meetings', async () => {
  await go(p, '/home', 600)
  const r = await timed(() => click(/^Acme security review prep$/, 'main .your-day-title, main', 'button'), () => /^#\/meetings/.test(location.hash), () => /Before you join/.test(document.querySelector('main')?.innerText || ''), 4000)
  const to = await hash()
  ok('4 exit: a meeting on Home opens that meeting and its brief (IA doc: "A meeting -> /meetings/<id>, its brief")', /^#\/meetings\/[^?]+/.test(to), `the meeting title on Home goes to ${to}, the list`)
  let clicks = 1
  if (!/^#\/meetings\/[^?]+/.test(to)) { await click(/^Open brief$/); clicks++; await until(() => /Before you join/.test(document.querySelector('main')?.innerText || ''), null, 4000) }
  const pto = await hash()
  path('Meeting prep', `Home > meeting title (${to})${clicks > 1 ? ' > "Open brief"' : ''}, lands ${pto}`, /^#\/meetings\/[^?]+/.test(pto) ? clicks : null)
  time('4 Home meeting click: first route change', r.first)
  ok('4 discovery: meeting prep is 2 clicks or fewer from Home', clicks <= 2 && /^#\/meetings\/[^?]+/.test(pto), `${clicks} clicks, ${pto}`)
  const bt = await text()
  ok('4 understand: the prep says it is ready before the call and cites sources', /Before you join/.test(bt) && /Every line links to its source/.test(bt))
  await p.goBack(); await wt(700)
  ok('4 exit: Back from meeting prep returns to Home', await hash() === '#/home' || (clicks > 1 && await hash() === '#/meetings'), `Back -> ${await hash()}`)
  await go(p, '/meetings', 800)
  await click(/^Open approvals$/); await wt(800)
  const oa = await p.evaluate(() => ({ h: location.hash, drawer: !!document.querySelector('aside.approvals-drawer'), t: (document.querySelector('aside.approvals-drawer') || document.querySelector('main'))?.innerText || '' }))
  ok('4 output: Meetings "Open approvals" shows the 3 follow-up drafts it promises', /follow-up|Follow-up/.test(oa.t), `opens ${oa.drawer ? 'the Approvals drawer' : oa.h}; it names no follow-up draft`)
  if (oa.drawer) await closeDrawer()
  await go(p, '/home', 600)
  // Follow-up drafts live on past meetings. From Home: meeting > breadcrumb Meetings > past meeting.
  let c = 0
  if (await click(/^Acme security review prep$/)) c++; await wt(800)
  if (await click(/^Meetings$/, 'main nav, main .crm-breadcrumb, main')) c++; await wt(800)
  const list = await hash()
  if (await click(/Northstar pilot check-in/)) c++; await wt(900)
  path('Meeting follow-up draft', `Home > meeting > "Meetings" (${list}) > past meeting`, /^#\/meetings\/m/.test(await hash()) ? c : null)
  const meetingsInNav = await p.evaluate(s => [...document.querySelectorAll(s + ' button')].some(x => x.textContent.trim() === 'Meetings'), sidebar)
  ok('4 discovery: follow-up drafts are reachable from Home in 2 clicks or fewer', c <= 2 && /^#\/meetings\/m/.test(await hash()), `${c} clicks, ending ${await hash()}; Meetings is ${meetingsInNav ? '' : 'not '}in the sidebar`)
  await go(p, '/home', 500); await openNotifications()
  const ap = await text('aside.approvals-drawer')
  ok('4 discovery: Approvals on Home lists the meeting follow-up drafts', /Follow-up|follow-up/.test(ap), `Meetings page says "3 follow-up drafts" wait; the drawer names none: ${ap.split('\n').filter(Boolean).slice(0, 4).join(' / ')}`)
  await closeDrawer()
  await go(p, '/meetings/m1', 900)
  const ft = await text()
  ok('4 understand: the follow-up says nothing sends until approved', /Nothing sends until you approve/.test(ft))
  const d0 = (await st(p)).drafts.filter(d => d.status === 'pending').length
  const rs = await timed(() => click(/^Send to Approvals$/), () => !!document.querySelector('.toast') || !/Send to Approvals/.test(document.querySelector('main').innerText), null)
  await wt(400)
  const s = await st(p), pend = s.drafts.filter(d => d.status === 'pending')
  time('4 Send to Approvals', rs.first)
  ok('4 output: Send to Approvals queues 1 draft and sends nothing, feedback within 300ms', pend.length === d0 + 1 && !pend.some(d => d.sentAt) && rs.first != null && rs.first <= 300, `pending ${d0} -> ${pend.length}, ${ms(rs.first)}, toast "${await toasts()}"`)
  await shot('meeting-followup-queued')
  await exitAndBack('4 follow-up "Northstar Bio" link', () => click(/^Northstar Bio$/), /^#\/crm\/companies\//)
})

/* ---------- 5. Signals ---------- */
await step('5 signals', async () => {
  await go(p, '/home', 600)
  // 10 Nov 2026: Signals is a tab of Automations, not a sidebar row.
  await click(/^Automations$/, sidebar); await wt(500)
  const r = await timed(() => click(/^Signals$/, 'main', '[role="tab"]'), () => location.hash === '#/signals', null)
  await until(() => /Job changes/.test(document.querySelector('main')?.innerText || ''), null, 6000); await wt(300)
  path('Signals', 'Sidebar Automations > Signals tab', r.first != null ? 2 : null)
  ok('5 discovery: Signals is 2 clicks from Home, under Automations', r.first != null, ms(r.first))
  const t = await text()
  ok('5 understand: Signals says what it watches and that it is sample data', /Job changes, hiring and funding/.test(t) && /Sample data/.test(t), (t.match(/Job changes[^\n]*/) || [])[0])
  ok('5 understand: Signals says how often it checks and whether it acts alone', /every|daily|hour|each (day|morning)|approv/i.test(t), 'no schedule and no approval words on the page')
  const d0 = (await st(p)).drafts.length, c0 = (await st(p)).chats?.length || 0
  const rd = await timed(() => click(/^Draft email$/), () => !!document.querySelector('.toast, [role=dialog], .draft-card') || location.hash !== '#/signals', null)
  await wt(1200)
  const to = await hash(), s = await st(p)
  time('5 signal Draft email', rd.first)
  ok('5 preview: Draft email responds within 300ms', rd.first != null && rd.first <= 300, `${ms(rd.first)} -> ${to}`)
  ok('5 output: the draft lands somewhere findable and waits for approval', to !== '#/signals' || s.drafts.length > d0, `${to}, drafts ${d0} -> ${s.drafts.length}, chats ${c0} -> ${s.chats?.length || 0}`)
  await shot('signals-draft')
  await go(p, '/signals', 800)
  await exitAndBack('5 signal company link', () => click(/^Acme Corp$/), /^#\/(crm|accounts)\//)
})

/* ---------- 6. Event follow-ups ---------- */
await step('6 events', async () => {
  await go(p, '/home', 600)
  let c = 0
  if (await click(/^Events$/, sidebar)) c++; await wt(800)
  if (await click(/^2 calls due$/)) c++; else if (await clickLeaf('SaaS Sales Week Austin')) c++
  await wt(900)
  const to = await hash()
  if (!/tab=followups/.test(to)) { if (await click(/^Follow-ups/, 'main', '[role="tab"]')) c++; await wt(600) }
  path('Event follow-ups', `Sidebar Events > "2 calls due" (${to})`, /ev-austin/.test(await hash()) ? c : null)
  ok('6 discovery: event follow-ups are 2 clicks from Home', c <= 2 && /ev-austin/.test(await hash()), `${c} clicks, ${await hash()}`)
  const t = await text()
  ok('6 understand: follow-ups say when calls fall due', /A call is due 2 days after a follow-up with no reply/.test(t))
  const btn = await p.evaluate(() => [...document.querySelectorAll('main button')].map(b => b.textContent.replace(/\s/g, '·')).find(x => /^Draft.*follow-ups$/.test(x)))
  ok('6 clarity: the "Draft follow-ups" button names its count', !/Draft··follow-ups/.test(btn || ''), `button reads "${btn?.replace(/·/g, ' ')}"`)
  const d0 = (await st(p)).drafts.filter(d => d.status === 'pending').length
  const rd = await timed(() => click(/^Draft\s+\d*\s*follow-ups$/), () => !!document.querySelector('.toast, [role=dialog]') || /Drafting|Running|waiting/.test(document.querySelector('main').innerText), null)
  await wt(1500)
  const s = await st(p), d1 = s.drafts.filter(d => d.status === 'pending').length, tt = await toasts()
  time('6 event Draft follow-ups', rd.first)
  ok('6 preview: Draft follow-ups responds within 300ms', rd.first != null && rd.first <= 300, ms(rd.first))
  ok('6 output: the follow-ups wait for approval and nothing sends', d1 >= d0 && !s.drafts.some(d => d.sentAt && !seeded.drafts.find(x => x.id === d.id)?.sentAt), `pending ${d0} -> ${d1}, toast "${tt}", ${await hash()}`)
  await shot('event-followups')
  await exitAndBack('6 event Back button', () => click(/^Back$/), /^#\/events/, x => /ev-austin/.test(x))
})

/* ---------- 7. Morning check-in (Settings > Notifications) ---------- */
await step('7 check-in', async () => {
  await go(p, '/home', 600)
  let c = 0
  if (await p.evaluate(s => { const b = [...document.querySelectorAll(s + ' button')].find(x => /^B?Ben$/.test(x.textContent.trim()) || x.getAttribute('aria-label') === 'Account menu'); b?.setAttribute('data-e2e', '1'); return !!b }, sidebar)) { await p.click('[data-e2e]'); c++ }
  await wt(400)
  if (await click(/^Settings$/, '[role=menu], body', '[role="menuitem"], button')) c++; await wt(800)
  if (await click(/^Account$/, 'aside.side', 'button, a')) c++; await wt(700)
  if (await click(/^Notifications$/, 'main', '[role="tab"], button, a')) c++; await wt(700)
  const to = await hash()
  path('Morning check-in', `Profile menu > Settings > Notifications (${to})`, /notifications/.test(to) ? c : null)
  ok('7 discovery: the morning check-in is 2 clicks from Home', /notifications/.test(to) && c <= 2, `${c} clicks to ${to}`)
  await go(p, '/settings/notifications', 800)
  const t = await text()
  const line = (t.match(/Morning check-in\n[^\n]*/) || [])[0]
  ok('7 understand: the check-in says what it sends, where and when', /Your day in 1 message on Slack/.test(t) && /Next: /.test(t), line?.replace(/\n/g, ' : '))
  ok('7 clarity: the check-in and the morning brief say how they differ', /brief/i.test(line || ''), `"${line?.replace(/\n/g, ' : ')}" vs the brief's own delivery (In Raya, Slack, Email); 2 morning jobs, no link between them`)
  await shot('settings-checkin')
})

/* ---------- 8. Nothing sent; robustness at 390 in the same tab ---------- */
await step('8 safety and phone', async () => {
  const s = await st(p)
  ok('8 safety: no draft was sent during the whole suite', (s.drafts || []).filter(d => d.sentAt).length === sentAtStart, `${sentAtStart} -> ${(s.drafts || []).filter(d => d.sentAt).length}`)
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  const bad = []
  for (const r of ['/home', '/brief', '/agents/jobs', '/automations/a1', '/automations/a2', '/agents/runs', '/agents/a/' + FORECAST + '/settings', '/meetings', '/meetings/m1', '/signals', '/events/ev-austin?tab=followups', '/settings/notifications']) {
    await go(p, r, 700)
    const sc = await noSideScroll(); if (sc.page > 1 || sc.main > 1) bad.push(`${r} page +${sc.page} main +${sc.main}`)
    await p.screenshot({ path: DIR + 'phone' + r.replace(/[^\w]+/g, '_') + '.png' })
  }
  await go(p, '/automations/a1', 800); await click(/^Runs/, 'main', '[role="tab"]'); await wt(500)
  const sc = await noSideScroll(); if (sc.page > 1 || sc.main > 1) bad.push(`/automations/a1 Runs tab page +${sc.page} main +${sc.main}`)
  await p.screenshot({ path: DIR + 'phone-a1-runs.png' })
  ok('8 robustness: no sideways scroll at 390 on any automation screen', !bad.length, bad.join(' | '))
  await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
})
ok('robustness: no sideways scroll at 1440 on any automation screen', !scrollBad.length, scrollBad.join(' | '))
ok('robustness: 0 console errors through the whole suite', errs.length === 0, errs.slice(0, 5).join(' | '))
console.log('PATHS ' + PATHS.map(([a, h, c]) => `${a}: ${h} = ${c == null ? 'none' : c}`).join('; '))
console.log('TIMES ' + TIMES.map(([n, v]) => `${n}=${v == null ? 'never' : Math.round(v)}`).join('; '))
await p.close()
await done(b)
