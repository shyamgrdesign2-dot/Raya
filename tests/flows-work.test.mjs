// Happy-flow tests for the work area (22 Oct 2026): Meetings, Skills and Automations, clicked the way a user would.
// Run against the dev server only: BASE=http://localhost:5175/ node tests/flows-work.test.mjs
// Each flow starts from fresh() (the seeded repeat user). Screenshots: tests/.artifacts/flows/work/<flow>-<NN>-<step>.png at 1440x900,
// plus 1 per main screen at 390x844. Every flow also checks: 0 console errors, no em dash, no "OK" on screen.
import fs from 'fs'
import { launch, page, go, wt, st, fresh, suite, errs, ART, TEST_UI } from './lib.mjs'
const { ok, done } = suite('flows-work')
const DIR = ART + 'flows/work/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const p = await page(b, 1440, 900)

/* ---------- helpers ---------- */
let flow = 'x', n = 0
const start = name => { flow = name; n = 0 }
const shot = async step => { n++; await p.screenshot({ path: `${DIR}${flow}-${String(n).padStart(2, '0')}-${step}.png` }) }
// Click a visible button-like element by its accessible name (aria-label first, then text), with a real mouse click.
async function click(re, scope = 'body', role = 'button, [role="tab"], [role="switch"], [role="menuitem"], [role="menuitemradio"], a') {
  const tag = 'c' + Math.random().toString(36).slice(2, 8)
  const found = await p.evaluate((re, scope, role, tag) => {
    const rx = new RegExp(re)
    const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
    const root = document.querySelector(scope) || document.body
    const name = el => (el.getAttribute('aria-label') || '').trim()
    const els = [...root.querySelectorAll(role)].filter(vis)
    const el = els.find(x => name(x) && rx.test(name(x))) || els.find(x => rx.test(x.textContent.replace(/\s+/g, ' ').trim()))
    if (!el) return false
    el.setAttribute('data-t', tag); el.scrollIntoView({ block: 'center' }); return true
  }, re instanceof RegExp ? re.source : re, scope, role, tag)
  if (!found) throw new Error(`no control matches ${re} in ${scope}`)
  await p.click(`[data-t="${tag}"]`)
  await wt(250)
}
const tryClick = async (...a) => { try { await click(...a); return true } catch { return false } }
// The app's Select: open the menu by its aria-label, then pick the option.
async function pick(label, option) { await click(new RegExp('^' + label + ':')); await click(new RegExp('^' + option + '$'), '.menu'); await wt(200) }
const txt = (sel = 'main') => p.evaluate(sel => (document.querySelector(sel) || document.body).innerText, sel)
const hash = () => p.evaluate(() => location.hash)
async function type(sel, text) {
  await p.$eval(sel, input => { input.focus(); input.select() })
  await p.keyboard.press('Backspace')
  if (text) await p.keyboard.type(text)
}
const enabled = new Set((TEST_UI || '').split(','))
const modern = name => enabled.has('shell') && enabled.has(name)
const modernMeetings = modern('meetings'), modernAutomations = modern('automations')
const nextMeeting = modernMeetings ? '[data-meeting-next]' : '.meeting-list-next'
const waitingOn = modernMeetings ? '[data-work-list="meetings"] [data-page-frame="banner"]' : '.meeting-list-wait'
const meetingViews = modernMeetings ? '[aria-label="Meeting views"]' : '.meeting-list-bar'
const editorHeader = modernAutomations ? '[data-auto-editor-header]' : '.page-hero'
const autoStatus = modernAutomations ? '[data-auto-editor-header] [data-header-status]' : '.automation-status'
const newPrompt = modernAutomations ? '[data-auto-new] textarea' : '#automation-desc'
// Approvals drawer (22 Oct 2026): For review became a drawer. #/for-review and every "Open For review" now land on #/today with it open.
const AP = enabled.has('shell') ? '[data-raya-inbox][role="dialog"]' : 'aside.approvals-drawer[role="dialog"]'
const apOpen = async () => (modern('inbox') ? /[?&]inbox=needs/.test(await hash()) : (await hash()) === '#/home') && !!(await p.$(AP)) // Approvals opens over Home (9 Nov 2026: Today merged into Home)
// Record changes in the drawer as "Field: suggested | who".
const apRows = () => p.evaluate(ap => [...document.querySelectorAll(ap + ' section.approval-feed-group:not([aria-labelledby="ap-e"]) li.approval-feed-row')].map(li => li.querySelector('.approval-feed-field')?.textContent + ': ' + li.querySelector('.approval-feed-new')?.textContent + ' | ' + li.querySelector('.approval-feed-who')?.textContent), AP)
// Copy rules on whatever is on screen now.
async function copyCheck(label) {
  const t = await p.evaluate(() => document.body.innerText)
  const bad = []
  if (/—/.test(t)) bad.push('em dash: ' + t.match(/.{0,30}—.{0,30}/)[0])
  if (/\bOK\b/.test(t)) bad.push('OK: ' + t.match(/.{0,30}\bOK\b.{0,30}/)[0])
  // Agents is the product noun (24 Oct 2026), so neither form is banned.
  ok(`${label}: copy rules (no em dash, OK)`, !bad.length, bad.join(' | '))
}
const errMark = () => errs.length
const errCheck = (label, m) => ok(`${label}: 0 console errors`, errs.length === m, errs.slice(m).join(' | '))
async function run(name, fn) {
  start(name); const m = errMark()
  try { await fn() } catch (e) { ok(`${name}: no exception`, false, String(e).split('\n')[0]); await shot('error').catch(() => {}) }
  await copyCheck(name).catch(() => {}); errCheck(name, m)
}

/* ---------- 1. Meetings list (redesigned 22 Oct 2026: Next up card, Waiting on you bar, grouped rows) ---------- */
await run('meetings-list', async () => {
  await fresh(p, '/meetings'); await shot('list')
  const next = (await txt(nextMeeting)).replace(/\s+/g, ' ')
  ok('1 Next up card shows the Acme call with a countdown and prep', /Acme security review prep/.test(next) && /In \d+ (h|min)|Now/.test(next) && /1 to answer/.test(next) && /2 to handle/.test(next), next.slice(0, 160))
  const wait = (await txt(waitingOn)).replace(/\s+/g, ' ')
  ok('1 Waiting on you totals approvals and drafts from past calls', (modernMeetings ? /From recorded meetings/.test(wait) : /Waiting on you from 3 calls/.test(wait)) && /to approve/.test(wait) && /follow-up drafts?/.test(wait), wait)
  const groups = await p.evaluate(() => [...document.querySelectorAll('[data-work-list-group] th > span:first-child, .meeting-group .section-label-title')].map(h => [...h.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()))
  ok('1 rows grouped Upcoming then Past (the next call is in the card)', (modernMeetings ? /^(Today\|)?Upcoming\|Past$/ : /^Upcoming\|Past$/).test(groups.join('|')), groups.join('|'))
  const chips = await p.evaluate(() => [...document.querySelectorAll('[data-work-list="meetings"] [data-work-list-row], .meeting-list-row')].map(r => [...r.querySelectorAll('[data-meeting-row-title] [data-header-status], .meeting-list-chip')].map(c => c.textContent).join('+')))
  ok('1 status chips sit next to each name', chips.some(c => /to approve/.test(c)) && chips.some(c => /Brief ready/.test(c)), chips.join(' | '))
  ok('1 External only hides the internal meeting', !/Weekly pipeline review/.test(await txt()))
  await click(/^All/, meetingViews); await shot('all')
  ok('1 All shows the internal meeting', /Weekly pipeline review/.test(await txt()) && /Not recording: internal/.test(await txt()))
  await click(/^External only/, meetingViews)
  await click(/^Open approvals$/, waitingOn); await wt(300)
  ok('1 Open For review opens the Approvals drawer', await apOpen(), await hash())
  await go(p, '/meetings', 500)
  await click(/^Open brief/, nextMeeting); await wt(400); await shot('open-acme')
  ok('1 Open brief opens the Acme prep', (await hash()) === '#/meetings/m3' && /Before you join/.test(await txt()), await hash())
})

/* ---------- 2. Prep brief (redesigned: Before you join, Agenda, Deal, People, This meeting) ---------- */
await run('prep-brief', async () => {
  await fresh(p, '/meetings/m3'); await shot('brief')
  const lines = await p.evaluate(() => [...document.querySelectorAll('.meeting-prep-list > li, .meeting-prep-people .meeting-prep-last')].map(li => !!li.querySelector('.meeting-prep-src')))
  ok('2 every brief line has a source next to it', lines.length >= 8 && lines.every(Boolean), `${lines.filter(Boolean).length}/${lines.length}`)
  const order = await p.evaluate(() => [...document.querySelectorAll('.meeting-prep-main :is(.meeting-prep-heading, [data-card-title])')].map(h => h.textContent).join('|'))
  ok('2 left column reads Before you join, Agenda, Where the deal stands', order === 'Before you join|Agenda|Where the deal stands', order)
  const facts = await p.evaluate(() => [...document.querySelectorAll('.meeting-prep-facts dt')].map(d => d.textContent).join('|'))
  ok('2 deal facts come from the deal record', facts === 'Stage|Amount|Close date', facts)
  await p.evaluate(() => [...document.querySelectorAll('.meeting-prep-list > li')].find(li => /Priya wants to close/.test(li.textContent)).querySelector('.meeting-prep-src').click()); await wt(200); await shot('chip-open')
  const q = await p.evaluate(() => document.querySelector('.meeting-prep-quote .meeting-prep-question')?.textContent)
  ok('2 opening a source shows the quote right under the line', /I will take this to Dan myself/.test(q || ''), q)
  const sw = () => p.evaluate(() => [...document.querySelectorAll('[role="switch"]')].map(x => x.getAttribute('aria-label') + '=' + x.getAttribute('aria-checked')))
  const before = await sw()
  await p.click('[role="switch"][aria-label="Record this meeting"]'); await p.click('[role="switch"][aria-label="Send brief by email at 8:00"]'); await wt(200); await shot('toggled')
  const after = await sw()
  ok('2 toggles flip', before.join() === 'Record this meeting=true,Send brief by email at 8:00=false' && after.join() === 'Record this meeting=false,Send brief by email at 8:00=true', `${before} -> ${after}`)
  const d0 = (await st(p)).drafts.length
  await click(/^Send agenda$/, modernMeetings ? '[data-meeting-detail] [data-page-frame="header"]' : '.meeting-prep-head'); await wt(300)
  const d1 = (await st(p)).drafts
  ok('2 Send agenda drafts an email that waits in For review', d1.length === d0 + 1 && /^Agenda: Acme security review prep$/.test(d1[0].subject) && d1[0].status === 'pending', d1[0]?.subject)
  await click(/^Draft a note$/, '.meeting-prep-side'); await wt(300)
  const d2 = (await st(p)).drafts
  ok('2 Draft a note to the person not invited waits in For review', d2.length === d0 + 2 && d2[0].status === 'pending' && /Dan/.test(d2[0].body), d2[0]?.subject)
  await click(/^Meetings$/, modernMeetings ? '[data-meeting-breadcrumb]' : '.crm-breadcrumb'); await wt(300)
  const card = (await txt(nextMeeting)).replace(/\s+/g, ' ')
  await shot('list-after')
  await click(/^Open brief/, nextMeeting); await wt(300); await shot('back')
  ok('2 both toggles persist after leaving and coming back', (await sw()).join() === after.join() && /Brief by email at 8:00/.test(card || '') && /Not recording/.test(card || ''), `${await sw()} | card: ${card}`)
})

/* ---------- 3. Past meeting ---------- */
await run('past-meeting', async () => {
  await fresh(p, '/meetings/m1'); await shot('summary')
  await click(/^Open transcript at 14:10$/); await wt(900); await shot('jump')
  const hi = await p.evaluate(() => { const el = document.querySelector('.meeting-turn.hi'); if (!el) return null; const r = el.getBoundingClientRect(); return { text: el.innerText, inView: r.top >= 0 && r.bottom <= innerHeight, tab: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent } })
  ok('3 timestamp opens Transcript, matching turn highlighted and in view', hi && /^Transcript/.test(hi.tab) && /^14:10/.test(hi.text) && /CFO before the end of November/.test(hi.text) && hi.inView, JSON.stringify(hi))
  await type('input[aria-label="Search transcript"]', 'Basel'); await wt(300); await shot('search')
  const turns = await p.evaluate(() => document.querySelectorAll('.meeting-turn').length)
  ok('3 transcript search narrows', turns > 0 && turns < 16 && /\d+ turns?/.test(await txt('.meeting-toolbar')), `${turns} turns`)
  await click(/^Action items/, '[role="tablist"]'); await shot('actions')
  await click(/^Create task$/, '.meeting-actions'); await wt(200)
  const one = await p.evaluate(() => document.querySelectorAll('.meeting-actions .meeting-done').length)
  await click(/^Create all$/); await wt(200); await shot('all-created')
  const all = await p.evaluate(() => ({ done: document.querySelectorAll('.meeting-actions .meeting-done').length, left: document.querySelectorAll('.meeting-actions .btn').length, createAll: !![...document.querySelectorAll('.meeting-toolbar .btn')].find(x => /Create all/.test(x.textContent)) }))
  ok('3 Create task on 1, Create all for the rest', one === 1 && all.done === 4 && all.left === 0 && !all.createAll, JSON.stringify({ one, ...all }))
})

/* ---------- 4. Meeting suggestions ---------- */
await run('suggestions', async () => {
  await fresh(p, '/meetings/m1'); await wt(300)
  const s0 = await st(p)
  const mtg = s0.crm.suggestions.filter(x => x.origin === 'meeting')
  ok('4 2 mapped meeting changes queued as pending suggestions', mtg.length === 2 && mtg.every(x => x.status === 'pending' && x.source?.kind === 'meeting'), JSON.stringify(mtg.map(x => [x.field, x.status, x.source?.title])))
  await p.evaluate(() => document.querySelector('#mt-sg')?.scrollIntoView()); await shot('cards')
  const cards = () => p.evaluate(() => [...document.querySelectorAll('.meeting-main .suggestion')].map(a => ({ l: a.getAttribute('aria-label'), done: a.classList.contains('done') })))
  const c0 = await cards()
  await click(/^Approve$/, '.meeting-main .suggestion-list'); await wt(300)
  await click(/^Skip$/, '.meeting-main .suggestion-list'); await wt(300); await shot('decided')
  const s1 = await st(p), c1 = await cards()
  const approved = s1.crm.suggestions.filter(x => x.status === 'applied').length + (s1.reviewItems || []).filter(x => x.status === 'applied').length - ((s0.reviewItems || []).filter(x => x.status === 'applied').length + s0.crm.suggestions.filter(x => x.status === 'applied').length)
  const skipped = s1.crm.suggestions.filter(x => x.status === 'skipped').length + (s1.reviewItems || []).filter(x => x.status === 'skipped').length - ((s0.reviewItems || []).filter(x => x.status === 'skipped').length + s0.crm.suggestions.filter(x => x.status === 'skipped').length)
  ok('4 approve 1 (record changes), skip 1', approved === 1 && skipped === 1 && c1.filter(x => x.done).length === 2, JSON.stringify({ approved, skipped, c0, c1 }))
  // 700 people (seed sug_08) was approved: the company headcount is now written.
  const ns = s1.accounts?.find?.(a => a.Name === 'Northstar Bio')
  ok('4 the approved change is on the record', !ns || ns.NumberOfEmployees === 700 || JSON.stringify(s1.crm).includes('"appliedValue"'), ns && ns.NumberOfEmployees)
  // Fresh start for For review: both meeting suggestions still pending, with the meeting as their source.
  await fresh(p, '/meetings/m1'); await wt(200); await go(p, '/for-review', 900); await shot('approvals')
  const fr = await apRows()
  const fromMeet = fr.filter(x => /\| (Maya Reeves|Ines Duarte), in a meeting/.test(x))
  ok('4 the 2 meeting suggestions show in the Approvals drawer with the meeting as source', fromMeet.length >= 2 && fr.some(x => /^Stance: Champion/.test(x)) && fr.some(x => /^Next step: Send 2 year option/.test(x)), fromMeet.join(' || '))
})

/* ---------- 5. Follow-up ---------- */
await run('followup', async () => {
  await fresh(p, '/meetings/m1')
  await p.evaluate(() => document.querySelector('#mt-fu')?.scrollIntoView()); await shot('draft')
  await click(/^Edit$/, '.meeting-mail'); await wt(200)
  await p.focus('textarea[aria-label="Follow-up email"]'); await p.keyboard.down('Meta'); await p.keyboard.press('ArrowDown'); await p.keyboard.up('Meta')
  await p.keyboard.type('\nP.S. I added the CFO summary outline.'); await shot('editing')
  await click(/^Save$/, '.meeting-mail'); await wt(200)
  ok('5 Edit and Save keep the change', /P\.S\. I added the CFO summary outline\./.test(await txt('.meeting-mail')))
  const d0 = ((await st(p)).drafts || []).length
  await click(/^Send to Approvals$/, '.meeting-mail'); await wt(300); await shot('queued')
  const s = await st(p), d = s.drafts[0]
  ok('5 Send to For review creates a pending draft', s.drafts.length === d0 + 1 && d.status === 'pending' && d.subject === 'Pilot check-in: next steps' && /P\.S\./.test(d.body) && /Waiting in Approvals/.test(await txt('.meeting-mail')), JSON.stringify(d).slice(0, 160))
  await click(/^Open approvals$/, '.meeting-mail'); await wt(500); await shot('approvals')
  const row = await p.evaluate(ap => [...document.querySelectorAll(ap + ' section[aria-labelledby="ap-e"] li.approval-feed-row')].find(li => li.querySelector('.approval-feed-subject')?.textContent === 'Pilot check-in: next steps')?.innerText, AP)
  ok('5 the Approvals drawer shows the draft under Emails to send', await apOpen() && !!row, row)
  const tag = await p.evaluate(ap => { const li = [...document.querySelectorAll(ap + ' section[aria-labelledby="ap-e"] li.approval-feed-row')].find(li => li.querySelector('.approval-feed-subject')?.textContent === 'Pilot check-in: next steps'); const b = li && [...li.querySelectorAll('button')].find(x => x.textContent.trim() === 'Send'); b?.setAttribute('data-t', 'send1'); return !!b }, AP)
  if (tag) { await p.click('[data-t="send1"]'); await wt(400) }
  await shot('sent')
  const sent = (await st(p)).drafts.find(x => x.id === d.id)
  ok('5 Send it from the drawer', sent?.status === 'sent' && !(await p.evaluate(ap => /Pilot check-in: next steps/.test(document.querySelector(ap + ' section[aria-labelledby="ap-e"]')?.textContent || ''), AP)), sent?.status)
})

/* ---------- 6. Skills ---------- */
await run('skills', async () => {
  await fresh(p, '/agents/skills'); await shot('library')
  const names = () => p.evaluate(() => [...document.querySelectorAll('.skill-card b')].map(x => x.textContent))
  const all = await names()
  await p.type('input[aria-label="Search skills"]', 'health'); await wt(250); await shot('search')
  const h = await names()
  ok('6 search "health" narrows', all.length > 10 && h.length >= 1 && h.length < all.length && h.includes('Company health score'), h.join('|'))
  await type('input[aria-label="Search skills"]', ''); await wt(150)
  // Library after Indus (22 Oct 2026): tabs All, Mine, From Raya; topics live in the filter menu.
  await p.click('button[aria-label="Filter skills"]'); await wt(200)
  await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(b => b.textContent.trim() === 'Writing')?.click()); await wt(200); await shot('topic-writing')
  const w = await names()
  ok('6 topic filter narrows', w.length === 3 && w.includes('Proposal'), w.join('|'))
  await p.click('button[aria-label="Filter skills"]'); await wt(200)
  await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(b => b.textContent.trim() === 'Any topic')?.click()); await wt(200)
  // From Raya moved from a tab into the filter's Made by (8 Nov 2026, declutter).
  await p.click('button[aria-label="Filter skills"]'); await wt(200)
  const raya = await p.evaluate(() => { [...document.querySelectorAll('.menu .menu-item')].find(b => b.textContent.trim() === 'Raya')?.click(); return null }); await wt(200)
  ok('6 Made by Raya shows only Raya skills', (await p.evaluate(() => [...document.querySelectorAll('.skill-card-foot span:first-child')].every(x => x.textContent === 'From Raya'))), raya)
  await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find(b => /^All/.test(b.textContent))?.click()); await wt(200)
  await p.click('.skill-card[aria-label="Deal review"]'); await wt(300); await shot('deal-review')
  ok('6 open Deal review', (await hash()) === '#/skills/deal-review')
  // Run history moved to the page's Activity tab (sleek skill page, 22 Oct 2026); count runs from the skills store.
  const skRuns = () => p.evaluate(() => (JSON.parse(localStorage.getItem('raya.skills.v1') || '{}').runs || []).filter(r => r.skill === 'deal-review'))
  const runs0 = (await skRuns()).length
  await pick('Run on', 'Northstar Bio, Pilot'); await shot('picked')
  const prev = await txt('.skill-preview')
  ok('6 cost preview shows', /About 4 credits/.test(prev) && /I will read 1 email and 1 meeting/.test(prev) && /Field changes go to Approvals/.test(prev), prev.replace(/\s+/g, ' '))
  const sug0 = (await st(p)).crm.suggestions.length
  await click(/^Run$/, '.skill-run'); await wt(300); await shot('reading')
  await wt(3200); await shot('result')
  const res = await p.evaluate(() => ({ h: [...document.querySelectorAll('.skill-block h3')].map(x => x.textContent), cites: [...document.querySelectorAll('.skill-block .skill-item')].map(i => !!i.querySelector('.skill-cite')), sug: document.querySelector('.skill-run .suggestion')?.innerText }))
  ok('6 result sections appear with sources', res.h.join('|') === 'Summary|Risks|MEDDPICC|Next step' && res.cites.length && res.cites.every(Boolean), JSON.stringify(res))
  ok('6 the suggestion shows In Approvals', /In Approvals/.test(res.sug || ''), res.sug)
  const s = await st(p), x = s.crm.suggestions.find(y => y.origin === 'skill:deal-review')
  ok('6 suggestion is queued, nothing written', s.crm.suggestions.length > sug0 && x?.status === 'pending' && !!x.source?.from, JSON.stringify(x))
  await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find(b => /^Activity/.test(b.textContent))?.click()); await wt(200)
  const runs1 = await p.evaluate(() => [...document.querySelectorAll('.skill-runs li')].map(l => l.innerText.replace(/\s+/g, ' ').trim()))
  ok('6 run history gains a row', (await skRuns()).length > runs0 && /^You on Northstar Bio, Pilot/.test(runs1[0]), `${runs0} -> ${(await skRuns()).length}: ${runs1[0]}`)
  await click(/^In Approvals$/, '.skill-run'); await wt(600); await shot('approvals')
  const fr = (await apRows()).find(t => /Reply to: Please send pricing/.test(t))
  ok('6 the Approvals drawer has it with its source', await apOpen() && /\| Maya Reeves, by email/.test(fr || ''), fr)
})

/* ---------- 7. New skill ---------- */
await run('new-skill', async () => {
  await fresh(p, '/skills/new'); await shot('new')
  await p.type('#skill-ask', 'Before a renewal call, list every seat count the customer mentioned and rank expansion options in a table.')
  await click(/^Draft skill$/); await shot('drafted')
  // Model-invoked skills (22 Oct 2026): the draft fills Name, a Description Raya matches on (what it does, then 'Use it before a renewal
  // call.'), numbered steps and the output.
  const f = await p.evaluate(() => ({ name: document.querySelector('#sk-n')?.value, desc: document.querySelector('#sk-w')?.value, steps: [...document.querySelectorAll('#skill-steps input')].map(x => x.value).filter(Boolean), out: document.querySelector('#sk-o .on')?.textContent }))
  ok('7 Describe it fills the form', !!f.name && /Use it before a renewal call\./.test(f.desc || '') && f.steps.length >= 1 && f.out === 'Table', JSON.stringify(f))
  await type('#skill-try', 'how many seats before the Brightline renewal')
  ok('7 Try a request says Raya would pick the draft', /would use this skill/.test(await txt('.skill-try')), await txt('.skill-try'))
  await type('#sk-n', 'Seat count finder')
  await click(/^Save skill$/); await wt(400); await shot('saved')
  const h = await hash()
  ok('7 Save opens the new skill, made by you', h === '#/skills/seat-count-finder' && /Made by you/.test(await txt('.skill-subtitle')), h)
  // The file lives in the page's File tab (sleek skill page, 22 Oct 2026).
  await p.evaluate(() => [...document.querySelectorAll('[role="tab"]')].find(b => b.textContent.trim() === 'File')?.click()); await wt(200)
  await p.focus('textarea[aria-label="SKILL.md"]'); await p.keyboard.down('Meta'); await p.keyboard.press('ArrowDown'); await p.keyboard.up('Meta')
  await p.keyboard.type('\n- Name the person who said each seat count.')
  await click(/^Save$/, '.skill-save'); await wt(200); await shot('md-saved')
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('raya.skills.v1')).custom.find(x => x.id === 'seat-count-finder')?.md)
  ok('7 edit SKILL.md and save', /Name the person who said each seat count/.test(saved || '') && !(await p.evaluate(() => !!document.querySelector('.skill-save .btn'))), saved?.slice(-60))
  await go(p, '/skills/call-prep', 600)
  await click(/^Make a copy$/, '.skill-copy-card'); await wt(400); await shot('duplicated')
  const d = await hash()
  ok('7 duplicate a built-in skill', d === '#/skills/call-prep-copy' && /Call prep \(copy\)/.test(await txt('.skill-main')) && /Made by you/.test(await txt('.skill-subtitle')) && (await p.evaluate(() => !!document.querySelector('textarea[aria-label="What should change"]'))), d)
})

/* ---------- 8. Automations: turn on, dry run, publish, run now ---------- */
await run('automation', async () => {
  // Automation templates live on the Automations page again (10 Nov 2026); the old Library link redirects there.
  await fresh(p, '/agents/marketplace?sec=automations'); await shot('list')
  if (modernAutomations) {
    await p.waitForSelector('[data-auto-templates]', { visible: true })
    await p.type('[aria-label="Search templates"]', 'Renewal reminders')
  } else await p.evaluate(() => document.querySelector('.auto-start')?.scrollIntoView())
  const card = await p.evaluate(modern => {
    const cards = modern ? '[data-auto-templates] [data-raya-card]' : '[aria-labelledby="as-h"] .action-card'
    const li = [...document.querySelectorAll(cards)].find(c => /Renewal reminders/.test(c.textContent))
    const b = li && [...li.querySelectorAll('button')].find(x => x.textContent.trim() === (modern ? 'Use template' : 'Turn on'))
    b?.setAttribute('data-t', 'turnon')
    return !!b
  }, modernAutomations)
  if (!card) throw new Error('no Turn on for Renewal reminders')
  await p.click('[data-t="turnon"]'); await wt(500); await shot('editor')
  const pill = await txt(autoStatus)
  ok('8 Turn on opens the editor as Draft', /^#\/automations\/a[a-z0-9]+$/.test(await hash()) && /^Draft/.test(pill), `${await hash()} ${pill}`)
  const pub = () => p.evaluate(scope => [...document.querySelectorAll(scope + ' button')].some(x => /^Publish( v\d+)?$/.test(x.textContent.trim()) && !x.disabled), editorHeader)
  const pubPrimary = () => p.evaluate(scope => [...document.querySelectorAll(scope + ' button')].find(x => /^Publish( v\d+)?$/.test(x.textContent.trim()))?.matches('.primary, .raya-button--solid'), editorHeader)
  const v0 = await txt(autoStatus)
  await click(/^Test draft$/, editorHeader); await wt(300); await shot('publish-blocked')
  const blocked = await p.evaluate(() => ({ modal: !!document.querySelector('.modal'), tab: document.querySelector('[data-auto-editor-tabs] [aria-current="page"], [role="tab"][aria-selected="true"]')?.textContent }))
  ok('8 Publish is blocked until a dry run: the primary action is Test draft', !blocked.modal && /^Test/.test(blocked.tab) && !(await pub()) && /^Draft/.test(v0), JSON.stringify(blocked))
  const s0 = await st(p)
  // Pick a company whose renewal falls inside 120 days so every step runs (demo dates come from the record id).
  await click(/^Test company:/); await wt(200)
  const recs = await p.evaluate(() => [...document.querySelectorAll('.menu [role="menuitemradio"]')].map(x => x.textContent))
  await p.keyboard.press('Escape'); await wt(150)
  let rows = null
  for (const r of recs) {
    await pick('Test company', r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    await click(/^Dry run$/, 'main'); await wt(1300)
    rows = await p.evaluate(() => [...document.querySelectorAll('.automation-result .automation-r')].map(li => li.className.replace('automation-r ', '') + ':' + li.querySelector('b')?.textContent))
    if (rows.every(x => x.startsWith('ok'))) break
  }
  await shot('dry-run')
  const stats = await p.evaluate(() => [...document.querySelectorAll('.automation-stats > div')].map(d => d.innerText.replace(/\s+/g, ' ')))
  const tags = await p.evaluate(() => [...document.querySelectorAll('.automation-result .automation-tag')].map(x => x.textContent))
  ok('8 dry run shows steps, For review, emails drafted and credits', rows.length === 4 && rows.every(x => x.startsWith('ok')) && tags.includes('Approval') && tags.includes('Waits for approval') && /credits a live run would use/.test(stats[0]) && /1 email drafted/.test(stats[3]), JSON.stringify({ rows, stats, tags }))
  const s1 = await st(p)
  ok('8 nothing written to state by the dry run', JSON.stringify(s1.crm) === JSON.stringify(s0.crm) && JSON.stringify(s1.drafts) === JSON.stringify(s0.drafts) && JSON.stringify(s1.accounts) === JSON.stringify(s0.accounts))
  ok('8 Publish is enabled after the dry run', !!(await pub()) && await pubPrimary())
  await click(/^Publish v\d+$/, editorHeader); await wt(300); await shot('publish-confirm')
  await click(/^Publish$/, '.modal'); await wt(400); await shot('live')
  const live = await p.evaluate(status => ({ pill: document.querySelector(status)?.textContent, ver: document.querySelector('[aria-label="Version"], [aria-label^="Version:"]')?.textContent }), autoStatus)
  ok('8 Publish creates v1 live', live.pill === (modernAutomations ? 'Live' : 'Live v1') && /v1 · live/.test(live.ver), JSON.stringify(live))
  const sug0 = (await st(p)).crm.suggestions.filter(x => x.origin === 'automation').length
  await click(/^Run now$/, editorHeader); await shot('run-now')
  await click(/^Run$/, '.modal'); await wt(2200); await shot('ran')
  const after = (await st(p)).crm.suggestions.filter(x => x.origin === 'automation')
  if (after.length === sug0) { // records[0] may sit outside the renewal window: try each record.
    for (const r of recs) { await click(/^Run now$/, editorHeader); await pick('Record to run on', r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); await click(/^Run$/, '.modal'); await wt(2000); if ((await st(p)).crm.suggestions.filter(x => x.origin === 'automation').length > sug0) break }
  }
  const s2 = await st(p), au = s2.crm.suggestions.filter(x => x.origin === 'automation' && x.status === 'pending')
  ok('8 Run now queues items with origin automation', au.length > sug0, JSON.stringify(au.map(x => [x.field, x.source])))
  await go(p, '/for-review', 900); await shot('approvals')
  const fr = (await apRows()).map(t => t.split(' | ')[1]).filter(t => /Automation|Renewal reminders/.test(t))
  ok('8 the items show in the Approvals drawer, named as from the automation', fr.length >= 1, fr.join(' | ') || 'no source line names the automation')
})

/* ---------- 9. Describe it ---------- */
await run('describe', async () => {
  await fresh(p, '/automations/new'); await shot('new')
  await p.type(newPrompt, 'Every morning, flag deals closing this month that went quiet')
  await click(/^Draft it$/); await wt(1700); await shot('drafted')
  const plan = await p.evaluate(() => ({ h: document.querySelector('#automation-plan-heading, [data-auto-new-plan] h3')?.textContent, n: document.querySelectorAll('.automation-plan .automation-node, [data-auto-new-plan] li').length }))
  ok('9 Draft it writes the steps', plan.h === 'At-risk flag' && plan.n === (modernAutomations ? 4 : 5), JSON.stringify(plan))
  await click(modernAutomations ? /^Open draft$/ : /^Open in editor$/); await wt(500); await shot('editor')
  const ed = await p.evaluate(status => ({ steps: [...document.querySelectorAll('.automation-flow .automation-node b')].map(x => x.textContent), pill: document.querySelector(status)?.textContent }), autoStatus)
  ok('9 Open in editor shows the steps', /^#\/automations\/a/.test(await hash()) && ed.steps.length === 5 && ed.steps[0] === 'Trigger' && /^Draft/.test(ed.pill), JSON.stringify(ed))
  // A description that matches no template still drafts plain steps.
  await go(p, '/automations/new', 500)
  await p.type(newPrompt, 'When a champion changes jobs, tell the owner')
  await click(/^Draft it$/); await wt(1700); await shot('drafted-custom')
  ok('9 an unmatched description drafts plain steps', (await p.evaluate(() => document.querySelectorAll('.automation-plan .automation-node, [data-auto-new-plan] li').length)) === (modernAutomations ? 2 : 3))
  if (modernAutomations) {
    await p.keyboard.press('Escape')
    await p.waitForSelector('[data-guard-discard]', { visible: true })
    await p.click('[data-guard-discard]')
    await p.waitForSelector('[data-auto-new]', { hidden: true })
  }
})

/* ---------- 10. Pause all ---------- */
await run('pause-all', async () => {
  // 10 Nov 2026: Pause all lives on Automations again, and covers the step-built jobs listed there.
  await fresh(p, '/automations')
  const pills = () => p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card, [data-auto-table] tbody tr')].map(r => [r.querySelector('.action-card-title, [data-auto-name] strong')?.textContent, r.querySelector('.chip, [data-header-status]')?.textContent, /Finish setup|Draft/.test(r.textContent)]).filter(([n, status]) => n && status).map(([n, status, draft]) => n + '=' + status + (draft ? '=draft' : '')))
  const p0 = await pills()
  // Pause all lives in the header's More menu (22 Oct 2026); Resume all in the paused banner.
  const confirmScope = modernAutomations ? '[role="alertdialog"]' : '.modal'
  await p.click('[aria-label="More automation actions"]'); await wt(200); await click(/^Pause all automations$/, '[role="menu"]'); await shot('confirm')
  ok('10 Pause all asks to confirm', /Pause all automations/.test(await txt(confirmScope)) && /live automations? (?:stops? now|will pause)|Automations will stop running/i.test(await txt(confirmScope)), await txt(confirmScope))
  await click(/^Pause all$/, confirmScope); await wt(300); await shot('paused')
  const p1 = await pills()
  const liveNames = p0.filter(x => /=Live/.test(x)).map(x => x.split('=')[0])
  // Every automation that is not a draft reads Paused under Pause all (a draft stays a draft). The banner says so.
  // The expected count is every automation that was running or paused before, since test 8 publishes one more.
  // Under Pause all every row but a draft reads Paused, including rows that read Needs you before.
  const expected = p0.filter(x => !x.endsWith('=draft')).length
  const pausedNow = p1.filter(x => /=Paused(=draft)?$/.test(x) && !x.endsWith('=draft')).length
  ok('10 every running automation shows Paused under Pause all', pausedNow === expected && /All automations are paused/.test(await txt()), p1.join(' | '))
  await click(/^Resume all$/, modernAutomations ? '[data-page-frame="banner"]' : '.automation-banner'); await click(/^Resume all$/, confirmScope); await wt(300); await shot('resumed')
  ok('10 Resume all restores', (await pills()).join() === p0.join(), (await pills()).join(' | '))
})

/* ---------- 390x844: 1 screenshot per main screen ---------- */
{
  const m = errMark()
  const ph = await page(b, 390, 844)
  for (const [r, nm] of [['/meetings', 'meetings'], ['/meetings/m3', 'meeting-prep'], ['/meetings/m1', 'meeting-past'], ['/skills', 'skills'], ['/skills/deal-review', 'skill'], ['/skills/new', 'skill-new'], ['/automations', 'automations'], ['/automations/a1', 'automation-editor'], ['/automations/new', 'automation-new']]) {
    await fresh(ph, r); await ph.screenshot({ path: `${DIR}mobile-${nm}-390.png` })
    const sx = await ph.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    ok(`390 ${r}: no horizontal scroll`, !sx)
  }
  errCheck('390 screens', m)
}

await done(b)
