// End-to-end AI happy flow with UX checks (9 Nov 2026). 1 user journey, start to finish, at 1440, then the same screens at 390:
// 1. sign in as a new user and land on Home     2. ask Raya (stalled deals), then run it on sample deals
// 3. Raya proposes an email in chat; it waits  4. Approvals drawer: approve 1, edit 1, skip 1; then open each record
// 5. a meeting: prep from chat, the brief before, the follow-up draft after     6. run an agent job and an automation dry run
// 7. undo 1 AI change from the field's history
// Steps 3 to 7 run on the seeded demo workspace: a brand-new account has no deals, approvals, meetings or runs to act on.
// Each step checks the UX, as PASS/FAIL lines with evidence: responsiveness (first visible feedback within 300ms of the action, the
// full answer timed in ms), transparency (what and why, with a source), control (approve, edit, skip, undo), clarity (no dead ends,
// plain labels, digits), trust (the change shows on the record with who made it), robustness (0 console errors, no sideways scroll).
// A FAIL here is a product problem unless its evidence says a control was not found. Timings print as TIME lines.
// Screenshots: tests/.artifacts/e2e-happy/ (1440 wide, plus 390 copies). Findings: docs/ux-e2e-happy-flow-2026-11-09.md.
// Run: BASE=http://localhost:5175/ node tests/e2e-ai-happy.test.mjs
import fs from 'fs'
import { launch, page, go, wt, st, fresh, newUser, suite, errs, ART } from './lib.mjs'
const { ok, done } = suite('e2e-ai-happy')
const DIR = ART + 'e2e-happy/'
fs.mkdirSync(DIR, { recursive: true })
const b = await launch()
const p = await page(b, 1440, 900)
const AP = 'aside.approvals-drawer'
const JOB = 'agt_0000000000RAYASEED00000007' // Weekly Forecast, Forecast Analyst (seed)
const TIMES = []
const time = (name, ms) => { TIMES.push([name, ms]); console.log(`TIME ${name}: ${ms == null ? 'never' : Math.round(ms) + 'ms'}`) }

/* ---------- helpers ---------- */
const until = (fn, arg, ms = 8000) => p.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false)
const text = (sel = 'main') => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const hash = () => p.evaluate(() => location.hash)
const fill = (sel, v) => p.evaluate((sel, v) => { const el = document.querySelector(sel); el.focus()
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, sel, v)
// Tag the first visible control in scope whose aria-label or text matches re (and, with within, whose row contains that text).
const find = (re, scope = 'main', within = null, sel = 'button, a, [role="tab"]') => p.evaluate((src, scope, within, sel) => {
  const rx = new RegExp(src), vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  let roots = [...document.querySelectorAll(scope)]
  if (within) roots = roots.flatMap(r => [...r.querySelectorAll('li, article, section, .card, div')].filter(x => x.innerText?.includes(within))).reverse()
  for (const root of roots) {
    const els = [...root.querySelectorAll(sel)].filter(vis)
    const el = els.find(x => rx.test((x.getAttribute('aria-label') || '').trim())) || els.find(x => rx.test(x.textContent.replace(/\s+/g, ' ').trim()))
    if (el) { document.querySelectorAll('[data-e2e]').forEach(x => x.removeAttribute('data-e2e')); el.setAttribute('data-e2e', '1'); el.scrollIntoView({ block: 'center' }); return true }
  }
  return false
}, re.source, scope, within, sel)
// A drawer row's button, the row picked by its exact quote (2 rows can share words).
const rowBtn = (quote, re) => p.evaluate((quote, src, ap) => {
  const li = [...document.querySelectorAll(ap + ' li.approval-feed-row')].find(x => x.querySelector('.approval-feed-quote')?.textContent.trim() === '\u201c' + quote + '\u201d')
  const el = li && [...li.querySelectorAll('button')].find(x => new RegExp(src).test((x.getAttribute('aria-label') || '').trim() || x.textContent.trim()))
  if (!el) return false
  document.querySelectorAll('[data-e2e]').forEach(x => x.removeAttribute('data-e2e')); el.setAttribute('data-e2e', '1'); el.scrollIntoView({ block: 'center' }); return true
}, quote, re.source, AP)
const clickRow = async (quote, re) => { if (!await rowBtn(quote, re)) return false; await p.click('[data-e2e]'); return true }
const click = async (re, scope, within, sel) => { if (!await find(re, scope, within, sel)) return false; await p.click('[data-e2e]'); return true }
// Time an action in the page: t0 just before it, then rAF-poll for the first visible feedback and for the full result.
const cond = src => new Function('return (' + src + ')()')
async function timed(act, first, full, ms = 12000) {
  await p.evaluate(() => { window.__e2e = { t0: performance.now(), first: null, full: null } })
  await act()
  const watch = (fn, key) => p.waitForFunction((src, key) => { let v = false; try { v = new Function('return (' + src + ')()')() } catch {} if (v && window.__e2e[key] == null) window.__e2e[key] = performance.now() - window.__e2e.t0; return v }, { timeout: ms, polling: 'raf' }, fn.toString(), key).then(() => true, () => false)
  const [f1, f2] = await Promise.all([first ? watch(first, 'first') : true, full ? watch(full, 'full') : true])
  const r = await p.evaluate(() => window.__e2e)
  return { first: f1 ? r.first : null, full: f2 ? r.full : null }
}
const noSideScroll = () => p.evaluate(() => { const m = document.querySelector('main'); return { page: document.documentElement.scrollWidth - innerWidth, main: m ? m.scrollWidth - m.clientWidth : 0 } })
const scrollBad = []
async function shot(name) {
  const s = await noSideScroll(); if (s.page > 1 || s.main > 1) scrollBad.push(`${name} ${await hash()} page +${s.page} main +${s.main}`)
  await p.screenshot({ path: DIR + name + '.png' })
}
// Words for numbers 2 to 10 in visible text (counts must be digits).
const spelled = t => (t.match(/\b(two|three|four|five|six|seven|eight|nine|ten)\b/gi) || [])
const codeish = t => (t.match(/\b(undefined|null|NaN|\[object Object\]|lorem ipsum|TODO)\b/g) || [])
const drawerCount = () => p.evaluate(ap => +((document.querySelector(ap + ' .approvals-drawer-head p')?.textContent.match(/^(\d+) waiting/) || [])[1] ?? -1), AP)
const openDrawer = async () => { await p.click('button.nav-notify'); return until(ap => !!document.querySelector(ap), AP) }
const closeDrawer = async () => { await p.keyboard.press('Escape'); await until(ap => !document.querySelector(ap), AP) }
async function step(name, fn) {
  const e0 = errs.length
  try { await fn() } catch (e) { ok(`${name}: ran without an exception`, false, String(e).split('\n')[0]); await p.screenshot({ path: DIR + name + '-error.png' }).catch(() => {}) }
  ok(`${name}: 0 console errors in this step`, errs.length === e0, errs.slice(e0).join(' | ').slice(0, 300))
}

/* ---------- 1. New user lands on Home ---------- */
await step('1 sign-in', async () => {
  await newUser(p)
  const s = await st(p)
  const h = await p.evaluate(() => ({ hash: location.hash, h: document.querySelector('main h1, main h2')?.textContent.trim(), focus: document.activeElement?.tagName + '.' + (document.activeElement?.closest('.home-hero') ? 'hero' : ''),
    chips: [...document.querySelectorAll('main .home-hero ~ * button, main button')].filter(x => x.checkVisibility()).length, placeholder: document.querySelector('main textarea')?.placeholder }))
  await shot('step1-home-new-user')
  ok('1 new user lands on Home, signed in, plan Starter', h.hash === '#/home' && s.stage === 'new' && s.billing?.plan === 'starter', JSON.stringify({ hash: h.hash, stage: s.stage }))
  const t = await text()
  const says = (t.match(/Raya (sets up|keeps|reads|updates|finds|helps|writes|works)[^.]*\./) || [])[0]
  if (says) console.log(`NOTE 1 Home explains Raya with: "${says}"`)
  ok('1 clarity: the first screen says what Raya does', !!says, says || 'no sentence of the form "Raya <does> ..." on Home: ' + t.slice(0, 160).replace(/\n/g, ' / '))
  ok('1 clarity: the first screen says what to do first (composer focused, choices to pick)', h.focus === 'TEXTAREA.hero' && h.chips >= 3, JSON.stringify(h))
  // The sidebar's upcoming-meeting card is for the user's own calendar. A new account has connected nothing and has no bookings.
  const card = await p.evaluate(() => document.querySelector('section.upcoming-meeting')?.innerText.replace(/\n/g, ' / ') || '')
  const conns = Object.values(s.conn || {}).filter(c => c?.status === 'connected').length
  let opened = ''
  if (card) { await click(/^Meeting brief$/, 'section.upcoming-meeting'); await wt(700); opened = (await hash()) + ' h1 "' + await p.evaluate(() => document.querySelector('main h1')?.textContent.trim()) + '"'; await shot('step1-new-user-meeting-card-opens'); await go(p, '/home', 600) }
  ok('1 trust: a new account with 0 apps connected shows no meeting in the sidebar', !card, `card "${card}" with ${conns} apps connected and ${s.bookings?.length || 0} bookings; Open brief went to ${opened}`)
  ok('1 clarity: Home has no spelled-out counts or code words', !spelled(t).length && !codeish(t).length, [...spelled(t), ...codeish(t)].join(','))
})

/* ---------- 2. Ask Raya ---------- */
await step('2 ask', async () => {
  await fill('main textarea', 'Which deals are stalled?')
  const r = await timed(() => p.keyboard.press('Enter'),
    () => [...document.querySelectorAll('.agent-state-badge, .agent-state-pending, .thinking, [role="status"]')].some(e => e.checkVisibility() && e.textContent.trim()),
    () => !!document.querySelector('.agent-state-done') && [...document.querySelectorAll('main .thread button')].some(b => /sample deals/i.test(b.textContent)))
  time('2 ask: first feedback', r.first); time('2 ask: full answer', r.full)
  ok('2 responsiveness: a status shows within 300ms of Enter', r.first != null && r.first <= 300, `first ${Math.round(r.first)}ms`)
  ok('2 responsiveness: the answer arrives (within 8s)', r.full != null, `full ${Math.round(r.full)}ms`)
  const t = await text('main .thread')
  await shot('step2-ask-new-user')
  ok('2 clarity: no CRM yet, the answer says why and offers a next action (Connect CRM, Try on sample deals)', /can't see your deals|Connect your CRM/i.test(t) && /Connect CRM/.test(t) && /Try on sample deals/.test(t), t.slice(-200).replace(/\n/g, ' / '))
  // Sample deals: the run shows its steps, each risk names its source, and it is labelled as sample data.
  const r2 = await timed(() => click(/^Try on sample deals$/, 'main .thread'),
    () => /Working|Running/.test(document.querySelector('.agent-state-badge')?.textContent || '') || !!document.querySelector('main .run-answer .tool-call-steps'),
    () => /^Ran \d+ steps?/.test([...document.querySelectorAll('main .run-answer .tool-call-head')].at(-1)?.textContent.trim() || ''))
  time('2 sample run: first feedback', r2.first); time('2 sample run: full result', r2.full)
  ok('2 responsiveness: the sample run shows a status within 300ms', r2.first != null && r2.first <= 300, `first ${Math.round(r2.first)}ms`)
  await wt(400)
  const run = await p.evaluate(() => { const r = [...document.querySelectorAll('main .run-answer > .run')].at(-1); const t = r?.innerText || ''
    return { head: r?.querySelector('.tool-call-head')?.textContent.trim(), sample: /Sample deals\. Not your pipeline/.test(t), deals: (t.match(/\$\d[\d.,]*[KM]?\n/g) || []).length,
      sources: (t.match(/^(Email|Meeting|Salesforce|LinkedIn|Enrichment|\d+ emails)[^\n]*/gm) || []).length, next: [...r?.querySelectorAll('button') || []].map(b => b.textContent.trim()).filter(x => /Run this on your CRM|Save list|Track/.test(x)) } })
  await shot('step2-sample-deals-answer')
  ok('2 transparency: the run shows its steps and is labelled as sample data', /^Ran \d+ steps?/.test(run.head || '') && run.sample, JSON.stringify(run))
  ok('2 transparency: every flagged deal cites a source (email, meeting, CRM field)', run.deals > 0 && run.sources >= run.deals, `${run.deals} deals, ${run.sources} source lines`)
  ok('2 clarity: the result ends with a next action', run.next.length > 0, run.next.join(', '))
})

/* ---------- 3. Raya proposes; nothing is sent silently ---------- */
let seeded
await step('3 propose', async () => {
  await fresh(p, '/home')
  seeded = await st(p)
  const d0 = (seeded.drafts || []).length
  await fill('main textarea', 'Research Acme Corp')
  const r = await timed(() => p.keyboard.press('Enter'),
    () => [...document.querySelectorAll('.agent-state-badge, [role="status"]')].some(e => e.checkVisibility() && e.textContent.trim()),
    () => !!document.querySelector('main .draft-card .apv-go'))
  time('3 research ask: first feedback', r.first); time('3 research ask: draft ready', r.full)
  ok('3 responsiveness: a status shows within 300ms of Enter', r.first != null && r.first <= 300, `first ${Math.round(r.first)}ms`)
  ok('3 responsiveness: the proposal arrives (within 12s)', r.full != null)
  const c = await p.evaluate(() => { const card = document.querySelector('main .draft-card'), out = document.querySelector('main .run-answer .run-out')
    return { card: card?.innerText || '', why: out?.innerText || '', btns: [...card?.querySelectorAll('button') || []].map(b => b.textContent.trim()), handoff: (document.querySelector('main .thread')?.innerText.match(/[A-Z][\w ]+ sent this to [\w ]+/) || [])[0] || '' } })
  await shot('step3-proposal-waits')
  ok('3 control: the email waits for you and nothing was saved or sent', /Waits for you/.test(c.card) && (await st(p)).drafts.length === d0, `drafts ${d0} -> ${(await st(p)).drafts.length}`)
  ok('3 control: the proposal offers approve, edit and decline', ['Approve and send', 'Edit', 'Decline'].every(x => c.btns.includes(x)), c.btns.join(' | '))
  ok('3 transparency: the proposal shows why (the signal and the contact it picked)', /Signal/.test(c.why) && /Best contact/.test(c.why), c.why.slice(0, 200).replace(/\n/g, ' / '))
  if (c.handoff) console.log(`NOTE 3 the answer opens with an internal hand-off line: "${c.handoff}"`)
  // Decline, then Undo: the card asks again, nothing saved.
  await p.evaluate(() => document.querySelector('main .draft-card .apv-decline').click()); await wt(300)
  const declined = await p.evaluate(() => document.querySelector('main .draft-card')?.innerText || '')
  const undid = await click(/^Undo$/, 'main .draft-card', null, 'button, .link-button'); await wt(300)
  ok('3 control: Decline records the decision and offers Undo; Undo asks again', /Declined/.test(declined) && undid && await p.evaluate(() => !!document.querySelector('main .draft-card .apv-go')) && (await st(p)).drafts.length === d0, declined.slice(0, 120).replace(/\n/g, ' / '))
})

/* ---------- 4. Approvals: approve 1, edit 1, skip 1, then see each on its record ---------- */
const ACME = '006RAYA00000001YDA', LIMON = '006RAYA00000002YDA', NORTH = '006RAYA00000003YDA'
const EDITED = 'Send pricing and a CFO summary to Maya by Friday'
await step('4 approvals', async () => {
  await go(p, '/today', 700)
  const card = await p.evaluate(() => [...document.querySelectorAll('.home-chips .starter')].find(x => /^Review \d+ change/.test(x.textContent.trim()))?.textContent.trim() || '')
  const r = await timed(() => p.click('button.nav-notify'), () => !!document.querySelector('aside.approvals-drawer'), null)
  time('4 open approvals drawer', r.first)
  await until(ap => !!document.querySelector(ap), AP)
  ok('4 responsiveness: the Approvals drawer opens within 300ms', r.first != null && r.first <= 300, `${Math.round(r.first)}ms`)
  const n0 = await drawerCount()
  const rows = await p.evaluate(ap => [...document.querySelectorAll(ap + ' li.approval-feed-row')].map(li => ({ quote: !!li.querySelector('.approval-feed-quote, .approval-feed-why'), who: !!li.querySelector('.approval-feed-who'),
    btns: [...li.querySelectorAll('button')].map(b => (b.getAttribute('aria-label') || b.textContent).trim()) })), AP)
  ok('4 clarity: Home\'s Review quick action and the drawer agree on how many wait', n0 > 0 && card === `Review ${n0} ${n0 === 1 ? 'change' : 'changes'}`, `chip "${card}", drawer ${n0}`)
  ok('4 transparency: every waiting change shows the words it came from and who said them', rows.length > 0 && rows.every(x => x.quote && x.who), `${rows.filter(x => x.quote && x.who).length}/${rows.length}`)
  ok('4 control: every waiting change offers Approve, Edit and Reject', rows.every(x => x.btns.includes('Approve') && x.btns.includes('Reject') && x.btns.some(b => /^Edit/.test(b))), JSON.stringify(rows.find(x => !(x.btns.includes('Approve') && x.btns.includes('Reject') && x.btns.some(b => /^Edit/.test(b))))?.btns))
  ok('4 clarity: drawer text has digits for counts and no code words', !spelled(await text(AP)).length && !codeish(await text(AP)).length, [...spelled(await text(AP)), ...codeish(await text(AP))].join(','))
  await shot('step4-approvals-drawer')

  // Approve 1: Acme close date.
  const fa = await rowBtn('Procurement needs 2 more weeks after the security review.', /^Approve$/)
  const ra = await timed(() => p.click('[data-e2e]'), () => !!document.querySelector('.toast.show, .toast'), null)
  time('4 approve: first feedback', ra.first)
  await wt(300)
  const toast = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.innerText.replace(/\n/g, ' ')).join(' | '))
  ok('4 responsiveness: Approve shows feedback within 300ms', fa && ra.first != null && ra.first <= 300, `${Math.round(ra.first)}ms "${toast}"`)
  ok('4 control: the approve confirmation offers Undo', /Undo/.test(toast), `toast "${toast}"`)
  ok('4 approve: the drawer count drops by 1', await drawerCount() === n0 - 1, `${n0} -> ${await drawerCount()}`)

  // Edit 1: Northstar next step, then approve the edited value.
  const ed = await clickRow('Please send pricing for the full rollout.', /^Edit the suggested Next step/)
  await until(() => document.activeElement?.tagName === 'INPUT', null, 2000)
  await fill('input[aria-label="New Next step"]', EDITED)
  const ea = await clickRow('Please send pricing for the full rollout.', /^Approve$/); await wt(500)
  // Skip 1: Limon next step.
  const sk = await clickRow('The board meets on the 4th. I will know about budget after that.', /^Reject$/); await wt(500)
  const rejToast = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.innerText.replace(/\n/g, ' ')).join(' | '))
  const s = await st(p), opp = id => s.opps.find(o => o.Id === id)
  ok('4 edit: the edited value is what gets saved', ed && ea && opp(NORTH).NextStep === EDITED, opp(NORTH).NextStep)
  ok('4 skip: Reject leaves the record unchanged and says so', sk && opp(LIMON).NextStep === seeded.opps.find(o => o.Id === LIMON).NextStep && /unchanged/.test(rejToast), `"${rejToast}"`)
  ok('4 counts: 3 decisions drop the drawer by 3', await drawerCount() === n0 - 3, `${n0} -> ${await drawerCount()}`)
  await shot('step4-after-3-decisions')
  await closeDrawer()

  // The records.
  await go(p, '/crm/deals/' + ACME, 800)
  const a = await p.evaluate(() => ({ close: [...document.querySelectorAll('main *')].find(x => x.children.length === 0 && x.textContent.trim() === 'Close date')?.parentElement?.innerText || '', act: document.querySelector('main')?.innerText.match(/Raya changed Close date[^\n]*/)?.[0] || '' }))
  await p.evaluate(() => document.querySelector('[aria-label="History of Close date"]')?.click()); await until(() => !!document.querySelector('[role=dialog][aria-label="Close date history"]'), null, 2000)
  const hist = await text('[role=dialog][aria-label="Close date history"]')
  await shot('step4-record-approved-acme')
  await p.keyboard.press('Escape')
  ok('4 trust: the approved change shows on the record, with who made it and who approved it', /Dec 10, 2026/.test(a.close) && /approved by you/.test(a.act), JSON.stringify(a))
  ok('4 trust: the field history names the source and the quote', /approved by you/.test(hist) && /Email from Ron Blankfield/.test(hist) && /Procurement needs 2 more weeks/.test(hist), hist.replace(/\n/g, ' / ').slice(0, 200))
  await go(p, '/crm/deals/' + NORTH, 800)
  // 9 Nov 2026: an edited approval reads "You edited Raya's suggestion and set Next step to ..." (was "Raya changed Next step ...").
  const nAct = await p.evaluate(() => document.querySelector('main')?.innerText.match(/(Raya changed|You edited Raya's suggestion and set) Next step[^\n]*/)?.[0] || '')
  await shot('step4-record-edited-northstar')
  ok('4 trust: the edited change shows on the record', nAct.includes(EDITED), nAct)
  ok('4 trust: the record says you edited Raya\'s value before approving', /edited/i.test(nAct), `activity reads "${nAct}"`)
  // The rejected suggestion (sug_07) is on the Limon company, not its deal: open the record it was for.
  const rej = (await st(p)).crm?.suggestions?.find(x => /board meets on the 4th/.test(x.quote || ''))
  await go(p, '/crm/' + ({ deal: 'deals', company: 'companies', person: 'people' }[rej?.object] || 'deals') + '/' + (rej?.recordId || LIMON), 800)
  const lim = await text()
  await shot('step4-record-skipped-limon')
  ok('4 trust: the skipped change is visible where the record lives', /reject|skipp|declin/i.test(lim), `${rej?.object} ${rej?.recordId} page has no trace of the rejected suggestion; only /activity lists it`)
  await go(p, '/activity', 700)
  const act = await text()
  await shot('step4-activity-log')
  ok('4 trust: Activity lists all 3 decisions with the words behind them', (act.match(/You (approved|rejected)/g) || []).length >= 3, (act.match(/You (approved|rejected)[^\n]*/g) || []).join(' | '))
})

/* ---------- 5. A meeting: prep, the brief before, the follow-up after ---------- */
await step('5 meeting', async () => {
  await go(p, '/home', 500)
  await fill('main textarea', 'Prep me for my next meeting')
  const r = await timed(() => p.keyboard.press('Enter'),
    () => [...document.querySelectorAll('.agent-state-badge, [role="status"]')].some(e => e.checkVisibility() && e.textContent.trim()),
    () => !!document.querySelector('.agent-state-done'))
  time('5 prep ask: first feedback', r.first); time('5 prep ask: answer', r.full)
  await wt(300)
  const ans = await p.evaluate(() => { const a = [...document.querySelectorAll('main .thread .answer, main .thread [class*="answer"]')].at(-1); const t = document.querySelector('main .thread')?.innerText || ''
    const acts = [...document.querySelectorAll('main .thread button, main .thread a')].map(b => (b.textContent.trim() || '')).filter(x => x && !/^(Repeat|Switch)$/.test(x))
    return { tail: t.split('\n').filter(Boolean).slice(-3).join(' / '), acts } })
  await shot('step5-prep-ask')
  ok('5 responsiveness: a status shows within 300ms of Enter', r.first != null && r.first <= 300, `${Math.round(r.first)}ms`)
  ok('5 clarity: "Prep me for my next meeting" gives the brief or a link to it', ans.acts.some(x => /brief|Open|Prep/i.test(x)), `answer "${ans.tail}"; actions: ${ans.acts.join(', ') || 'none besides copy and feedback'}`)

  // Today's meetings and the Meetings page agree.
  await go(p, '/today', 700)
  const today = await p.evaluate(() => { /* 11 Nov 2026: Home is 1 ranked list. A meeting row's reason line starts with its type, 'Meeting'. */ return [...document.querySelectorAll('main [aria-label="Prioritized for you"] .list-card-row')].filter(r => /^Meeting/.test(r.querySelector('.list-card-sub')?.textContent.trim() || '')).map(r => r.querySelector('.list-card-title')?.textContent.trim()).filter(Boolean) })
  const side = await p.evaluate(() => document.querySelector('section.upcoming-meeting b')?.textContent.trim() || '')
  await go(p, '/meetings', 700)
  const mt = await text()
  const missing = today.filter(x => !mt.includes(x))
  await shot('step5-meetings-list')
  ok('5 clarity: the meetings on Today are the meetings on the Meetings page', today.length > 0 && !missing.length, `Today lists ${JSON.stringify(today)}; Meetings page lacks ${JSON.stringify(missing)}; sidebar card "${side}"`)

  // Brief before: Open brief on the next meeting.
  const rb = await timed(() => click(/^Open brief/, 'main'), () => /^#\/meetings\/m/.test(location.hash) && !!document.querySelector('main h1'), () => /Before you join/.test(document.querySelector('main')?.innerText || ''))
  time('5 open brief', rb.full)
  const bt = await text()
  const src = (bt.match(/(Email|Meeting) · \d+ \w+/g) || []).length
  await shot('step5-brief-before')
  ok('5 brief: opens within 300ms with what to answer, the agenda and the people', rb.first != null && rb.first <= 300 && /To answer/.test(bt) && /Agenda/.test(bt) && /People/.test(bt), `${Math.round(rb.first)}ms ${await hash()}`)
  ok('5 transparency: brief lines cite their email or meeting', src >= 3 && /Every line links to its source/.test(bt), `${src} cited lines`)
  ok('5 clarity: the brief offers next actions (Send agenda, Draft a note)', /Send agenda/.test(bt) && /Draft a note/.test(bt))

  // Follow-up after: the past meeting's draft and suggestions.
  await go(p, '/meetings/m1', 800)
  const d0 = (await st(p)).drafts.filter(d => d.status === 'pending').length
  const ft = await text()
  ok('5 follow-up: the past meeting shows the follow-up draft and says nothing sends until approved', /Follow-up email/.test(ft) && /Nothing sends until you approve/.test(ft), ft.match(/Follow-up email[^\n]*\n[^\n]*/)?.[0])
  ok('5 transparency: each suggested change from the call quotes the speaker and links the moment', (ft.match(/Meeting from /g) || []).length >= 2 && await p.evaluate(() => document.querySelectorAll('main [aria-label^="Open transcript at"]').length >= 2))
  await shot('step5-followup-after')
  const rs = await timed(() => click(/^Send to Approvals$/, 'main'), () => !!document.querySelector('.toast') || !/Send to Approvals/.test(document.querySelector('main').innerText), null)
  await wt(400)
  const s = await st(p), pend = s.drafts.filter(d => d.status === 'pending')
  ok('5 follow-up: Send to Approvals queues 1 draft, sends nothing, feedback within 300ms', pend.length === d0 + 1 && !pend.some(d => d.sentAt) && rs.first != null && rs.first <= 300, `pending ${d0} -> ${pend.length}, ${Math.round(rs.first)}ms`)
  await shot('step5-followup-queued')
})

/* ---------- 6. An agent job and an automation ---------- */
await step('6 agent', async () => {
  await go(p, '/agents/a/' + JOB + '/settings', 900)
  const before = await text()
  const runsN = +(before.match(/Runs\n(\d+)/) || [])[1] || 0
  ok('6 clarity: the job page counts agree (Runs N and the latest output)', !(runsN > 0 && /No runs yet/.test(before) ), `"Runs ${runsN}", "Last run ${(before.match(/Last run\n([^\n]+)/) || [])[1]}", latest output "${/No runs yet/.test(before) ? 'No runs yet.' : 'shown'}"`)
  await shot('step6-job-before-run')
  const runs0 = (await st(p)).runs.length
  const r = await timed(() => click(/^Run now$/, 'main'), () => /Running/.test(document.querySelector('main').innerText), () => /Open pipeline/.test(document.querySelector('main').innerText) && !/Running for/.test(document.querySelector('main').innerText), 15000)
  time('6 Run now: first feedback', r.first); time('6 Run now: output', r.full)
  ok('6 responsiveness: Run now shows Running within 300ms', r.first != null && r.first <= 300, `${Math.round(r.first)}ms`)
  ok('6 responsiveness: the run finishes with its output on the page (within 15s)', r.full != null, `${Math.round(r.full)}ms`)
  await shot('step6-job-after-run')
  await go(p, '/agents/runs', 800)
  const rl = await text()
  ok('6 the run is listed in Runs with what it did', (await st(p)).runs.length === runs0 + 1 && /Weekly Forecast/.test(rl) && /Open pipeline/.test(rl), (rl.match(/\d+ runs?/) || [])[0])
  await shot('step6-runs-list')
  // Automation dry run: each step says what it would do; nothing is written.
  await go(p, '/automations/a1', 900)
  await click(/^Test draft$/, 'main'); await wt(300)
  const credits0 = (await st(p)).billing?.credits
  const rd = await timed(() => click(/^Dry run$/, 'main'), () => /Running/.test(document.querySelector('main').innerText), () => /emails drafted/.test(document.querySelector('main').innerText))
  time('6 automation dry run: first feedback', rd.first); time('6 automation dry run: result', rd.full)
  const dt = await text()
  await shot('step6-automation-dry-run')
  ok('6 transparency: the dry run shows each step, what it would do, and that nothing is written', (dt.match(/\nDone\n/g) || []).length >= 5 && /Nothing is written, sent or called/.test(dt) && /Waits for approval/.test(dt), `${(dt.match(/\nDone\n/g) || []).length} steps done`)
  ok('6 responsiveness: the dry run shows Running within 300ms', rd.first != null && rd.first <= 300, `${Math.round(rd.first)}ms`)
  const credits1 = (await st(p)).billing?.credits
  console.log(`NOTE 6 dry run reads "${(dt.match(/(\d+)\ncredits this run/) || [])[1]} credits this run"; balance ${credits0} -> ${credits1}`)
})

/* ---------- 7. Undo 1 AI change ---------- */
await step('7 undo', async () => {
  await go(p, '/activity', 700)
  const actUndo = await p.evaluate(() => [...document.querySelectorAll('main .activity-log-row')].filter(r => /You approved/.test(r.innerText)).map(r => [...r.querySelectorAll('button')].map(b => b.textContent.trim())).flat())
  ok('7 control: an approved change can be undone from the Activity log', actUndo.some(x => /Undo|Restore|Revert/.test(x)), `buttons on approved rows: ${JSON.stringify(actUndo)}`)
  // 9 Nov 2026: Undo sits on the approved row in Activity (and on the approve toast), 1 click. Field history Restore still exists.
  let clicks = 0
  const r = await timed(async () => { await p.evaluate(() => { const row = [...document.querySelectorAll('main .activity-log-row')].find(x => /You approved/.test(x.innerText) && /Close date/.test(x.innerText)); [...(row?.querySelectorAll('button') || [])].find(b => b.textContent.trim() === 'Undo')?.click() }) },
    () => /back to what it was/.test(document.querySelector('.toast')?.innerText || ''), null); clicks++
  const toastUndo = await p.evaluate(() => document.querySelector('.toast')?.innerText || '')
  ok('7 responsiveness: Undo responds within 300ms', r.first != null && r.first <= 300, `${Math.round(r.first)}ms`)
  ok('7 transparency: the undo confirmation names the field it put back', /Close date is back to what it was/.test(toastUndo), toastUndo)
  await go(p, '/crm/deals/' + ACME, 800)
  const s = await st(p), close = s.opps.find(o => o.Id === ACME).CloseDate
  const ui = await p.evaluate(() => [...document.querySelectorAll('main *')].find(x => x.children.length === 0 && x.textContent.trim() === 'Close date')?.parentElement?.innerText || '')
  const act = (await text()).match(/[^\n]*Close date[^\n]*Nov 26, 2026[^\n]*/g) || []
  await shot('step7-after-undo')
  ok('7 undo: the AI change is gone (Close date back to Nov 26, 2026 in the data and on the page)', close === '2026-11-26' && /Nov 26, 2026/.test(ui), `${close} | ${ui.replace(/\n/g, ' ')}`)
  ok('7 trust: the record logs the undo', act.length > 0, act.join(' | ') || 'no activity line for the restore')
  console.log(`NOTE 7 undo took ${clicks} click: Undo on the approved row in Activity`)
  ok('7 control: undo takes at most 2 clicks', clicks <= 2, `${clicks} clicks`)
})

/* ---------- Robustness: the same screens at 390 ---------- */
await step('8 phone', async () => {
  const q = await page(b, 390, 844), bad = []
  const check = async (name) => { const s = await q.evaluate(() => { const m = document.querySelector('main'); return { page: document.documentElement.scrollWidth - innerWidth, main: m ? m.scrollWidth - m.clientWidth : 0 } }); if (s.page > 1 || s.main > 1) bad.push(`${name} page +${s.page} main +${s.main}`); await q.screenshot({ path: DIR + 'phone-' + name + '.png' }) }
  await newUser(q); await check('home-new-user')
  await fresh(q, '/home')
  for (const r of ['/home', '/today', '/crm/deals/' + ACME, '/meetings', '/meetings/m3', '/meetings/m1', '/agents/a/' + JOB + '/settings', '/automations/a1', '/activity']) {
    await go(q, r, 700); await check(r.replace(/[^\w]+/g, '_').replace(/^_|_$/g, ''))
  }
  await go(q, '/today', 600); await q.click('button.nav-notify').catch(() => {}); await wt(600); await check('approvals-drawer')
  await q.close()
  ok('8 robustness: no sideways scroll at 390 on any journey screen', !bad.length, bad.join(' | '))
})
ok('robustness: no sideways scroll at 1440 on any journey screen', !scrollBad.length, scrollBad.join(' | '))
ok('robustness: 0 console errors through the whole flow', errs.length === 0, errs.slice(0, 5).join(' | '))
console.log('TIMES ' + TIMES.map(([n, ms]) => `${n}=${ms == null ? 'never' : Math.round(ms)}`).join('; '))
await p.close()
await done(b)
