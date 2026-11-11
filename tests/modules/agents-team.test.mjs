// Agents and teammates module (8 Nov 2026): every route at 1440, 1280 and 390, as a repeat user (seeded) and a new user, with the
// Ask Raya panel closed and open (right of main; an overlay under 900px). Then reliability: hire twice, required fields, long names,
// cancel mid-wizard, save and reload, pause and resume, delete with confirm, team thread input, bad ids, back and forward.
// Run: BASE=http://localhost:5175/ node tests/modules/agents-team.test.mjs
import { launch, page, go, wt, st, put, fresh, newUser, suite, errs, ART } from '../lib.mjs'
const { ok, done } = suite('agents-team')
const b = await launch()
const JOB = 'agt_0000000000RAYASEED00000007' // Weekly Forecast (seed)
const SEQ = 'seq_0000000000RAYASEED00000001'
const ROUTES = ['/agents', '/agents/explore', '/agents/explore?a=renewals', '/agents/explore?a=outbound', '/agents/explore?a=crm-hygiene',
  '/agents/jobs', '/agents/runs', '/agents/skills', '/agents/new/outbound', '/agents/new/outbound?kind=inbound',
  '/agents/a/' + JOB, '/agents/a/' + JOB + '/settings', '/skills/deal-review', '/skills/new', '/automations/new', '/automations/a1', '/journeys', '/plays/new',
  '/team/new', '/team/vad', '/team/arjun', '/team/isha', '/team/sachin', '/team-thread/new',
  '/sequences', '/sequences/' + SEQ, ...['tuning', 'people', 'settings', 'trigger'].map(t => '/sequences/' + SEQ + '?tab=' + t)]
const BAD = ['/agents/a/nope', '/agents/a/nope/settings', '/skills/nope', '/automations/nope', '/team/nope', '/team-thread/nope']

// Layout of the current screen: 1 h1, no sideways scroll, and with the panel open: panel right of main, nothing in main past its edge,
// h1 on 1 line, no squeezed text, tab bars readable.
const layout = p => p.evaluate(() => {
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' }
  const main = document.querySelector('main'), mr = main.getBoundingClientRect(), de = document.documentElement
  const panel = document.querySelector('.side-chat'), pr = panel?.getBoundingClientRect()
  // 1 h1 in the document (a visually hidden one counts); a shown one must be readable, not squeezed to nothing.
  const h1s = [...document.querySelectorAll('h1')].filter(h => getComputedStyle(h).display !== 'none' && !h.closest('[hidden]'))
  const h1 = h1s[0], h1Sr = !!h1?.closest('.sr-only'), h1W = h1 ? Math.round(h1.getBoundingClientRect().width) : 0, lh = h1 ? parseFloat(getComputedStyle(h1).lineHeight) || 1.2 * parseFloat(getComputedStyle(h1).fontSize) : 0
  const h1Lines = h1 && !h1Sr ? Math.round(h1.getBoundingClientRect().height / lh) : 0
  // The right edge an element can show at: its own, cut by any clipping ancestor up to main.
  const shownRight = el => { let r = el.getBoundingClientRect().right; for (let a = el.parentElement; a && a !== main.parentElement; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') r = Math.min(r, a.getBoundingClientRect().right) } return r }
  const past = [], squeezed = []
  for (const el of main.querySelectorAll('*')) {
    if (!vis(el) || el.closest('.sr-only, .explore-scrim, [role=dialog], .menu')) continue
    if (shownRight(el) > mr.right + 1) past.push((el.className?.baseVal ?? el.className) + ':' + Math.round(shownRight(el) - mr.right))
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ')
    if (own.length >= 8) { const r = el.getBoundingClientRect(), l = parseFloat(getComputedStyle(el).lineHeight) || 20; if (r.width < 56 && r.height > 2.5 * l) squeezed.push(el.tagName + '.' + el.className + ' "' + own.slice(0, 20) + '" ' + Math.round(r.width) + 'px') }
  }
  const tabs = [...main.querySelectorAll('[role=tablist]')].filter(vis).map(t => {
    const ox = getComputedStyle(t).overflowX, items = [...t.querySelectorAll('[role=tab]')].filter(vis)
    const rows = new Set(items.map(i => Math.round(i.getBoundingClientRect().top))).size
    const cut = items.filter(i => i.scrollWidth > i.clientWidth + 1).map(i => i.textContent)
    const hidden = t.scrollWidth > t.clientWidth + 1 && !/auto|scroll/.test(ox)
    return { bad: rows > 1 || cut.length > 0 || hidden, info: `rows ${rows} cut ${cut.join('|')} hidden ${hidden}` }
  }).filter(t => t.bad)
  return {
    hash: location.hash, h1: h1s.length, h1Sr, h1W, h1Text: h1?.textContent.slice(0, 40), h1Lines,
    pageScroll: de.scrollWidth > de.clientWidth + 1, mainScroll: main.scrollWidth > main.clientWidth + 1,
    panel: !!panel, panelRight: panel ? (innerWidth > 900 ? pr.left >= mr.right - 1 && Math.round(pr.right) <= innerWidth : pr.left <= 1 && pr.right >= innerWidth - 1) : null,
    panelScroll: panel ? panel.scrollWidth > panel.clientWidth + 1 : false,
    past: past.slice(0, 4), squeezed: squeezed.slice(0, 3), tabs: tabs.map(t => t.info), crash: /went wrong/i.test(document.body.innerText),
  }
})

async function sweep(w, user) {
  const ctx = await b.createBrowserContext()
  const p = await page(ctx, w, w < 500 ? 844 : 900)
  const fails = [], mine = []
  p.on('console', m => { if (m.type() === 'error') mine.push(m.text()) }); p.on('pageerror', e => mine.push(String(e)))
  if (user === 'new') await newUser(p); else await fresh(p, '/agents')
  for (const open of [false, true]) {
    await put(p, `s.sideChat = ${open ? "'new'" : 'null'}`)
    for (const r of ROUTES) {
      const e0 = mine.length
      await go(p, r, 500)
      const L = await layout(p)
      const bad = []
      if (mine.length > e0) bad.push('console ' + mine.slice(e0).join(' / ').slice(0, 200))
      if (L.crash) bad.push('error boundary')
      if (L.h1 !== 1) bad.push('h1 count ' + L.h1)
      else if (!L.h1Sr && L.h1W < 24) bad.push(`h1 squeezed to ${L.h1W}px "${L.h1Text}"`)
      if (L.tabs.length && !(open && w < 900)) bad.push('tabs ' + L.tabs.join(';'))
      if (L.pageScroll) bad.push('page scrolls sideways')
      if (L.mainScroll && !(open && w < 900)) bad.push('main scrolls sideways')
      if (open) {
        if (!L.panel) bad.push('panel missing')
        else if (!L.panelRight) bad.push('panel not right of main')
        if (L.panelScroll) bad.push('panel scrolls sideways')
        if (w >= 900) {
          if (L.past.length) bad.push('past main edge ' + L.past.join(','))
          if (L.h1Lines > 1) bad.push(`h1 wraps (${L.h1Lines} lines) "${L.h1Text}"`)
          if (L.squeezed.length) bad.push('squeezed ' + L.squeezed.join(','))
        }
      } else if (L.past.length) bad.push('past main edge ' + L.past.join(','))
      if (bad.length) { fails.push(`${r} -> ${L.hash}: ${bad.join('; ')}`); await p.screenshot({ path: ART + `agents-team-${w}-${user}-${open ? 'chat' : 'nochat'}-${r.replace(/[^a-z0-9]+/gi, '_')}.png` }) }
    }
  }
  // Bad ids: a sane state, 1 h1, no crash, no console error.
  for (const r of BAD) {
    const e0 = mine.length
    await go(p, r, 500)
    const L = await layout(p)
    const txt = await p.evaluate(() => document.querySelector('main')?.innerText || '')
    if (mine.length > e0 || L.crash || L.h1 !== 1 || !txt.trim()) fails.push(`bad id ${r} -> ${L.hash}: h1 ${L.h1} "${L.h1Text}" crash ${L.crash} console ${mine.slice(e0).join(' / ').slice(0, 160)}`)
  }
  await ctx.close()
  return fails
}

const WIDTHS = [1440, 1280, 390]
const results = process.env.ONLY === 'rel' ? [] : await Promise.all(WIDTHS.flatMap(w => ['repeat', 'new'].map(async u => [w, u, await sweep(w, u)])))
for (const [w, u, f] of results) ok(`sweep ${w} ${u}: ${ROUTES.length} routes x panel closed/open + ${BAD.length} bad ids`, !f.length, '\n    ' + f.join('\n    '))

// ---------- Reliability (1440, repeat user unless named) ----------
const R = await b.createBrowserContext()
const p = await page(R, 1440, 900)
const hash = () => p.evaluate(() => location.hash)
const text = (sel = 'main') => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
// Click the first enabled control in scope whose text matches.
const click = (re, scope = 'main') => p.evaluate((re, scope) => { const el = [...document.querySelectorAll(`${scope} :is(button, a, [role=menuitem], [role=tab], [role=radio], summary)`)].find(x => new RegExp(re).test(x.textContent.trim()) && !x.disabled); if (!el) return false; el.click(); return true }, re.source, scope)
const disabled = (re, scope = 'main') => p.evaluate((re, scope) => { const el = [...document.querySelectorAll(scope + ' button')].find(x => new RegExp(re).test(x.textContent.trim())); return el ? el.disabled : 'missing' }, re.source, scope)
// Type into a field by selector, replacing its value (React sees each key).
const typeIn = async (sel, v) => { await p.click(sel); await p.$eval(sel, e => e.select()); await p.keyboard.press('Backspace'); await p.evaluate((sel, v) => { const el = document.querySelector(sel); const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set; set.call(el, v.slice(0, -1)); el.dispatchEvent(new Event('input', { bubbles: true })) }, sel, v); await p.type(sel, v.slice(-1)) }
const dialog = () => p.waitForSelector('[role=dialog], [role=alertdialog]', { timeout: 2500 }).then(() => true).catch(() => false)
const noDialog = () => p.waitForFunction(() => !document.querySelector('[role=dialog], [role=alertdialog]'), { timeout: 2500 }).then(() => true).catch(() => false)
// Open a ⋯ menu by its aria-label and pick an item.
const menu = async (label, re) => { await p.waitForSelector(`[aria-label="${label}"]`, { timeout: 3000 }); await p.click(`[aria-label="${label}"]`); await p.waitForSelector('[role=menuitem]', { timeout: 2000 }); return click(re, 'body') }
const noSideways = () => p.evaluate(() => { const m = document.querySelector('main'), d = document.documentElement; return d.scrollWidth <= d.clientWidth + 1 && m.scrollWidth <= m.clientWidth + 1 })
const skills = () => p.evaluate(() => JSON.parse(localStorage.getItem('raya.skills.v1') || '{"custom":[]}').custom)
const LONG = 'L'.repeat(60) + ' ' + 'Long name '.repeat(44)  // 500 chars, a 60-char word first
const HTML = '<img src=x onerror="window.__xss=1"><b>bold</b> & <script>window.__xss=2</script>'

// 1. Hire a teammate twice: the second ask does not make a duplicate job or teammate.
await fresh(p, '/agents/explore?a=crm-hygiene')
const tpl = async () => (await st(p)).agents.filter(a => a.templateId === 'crm-hygiene').length
const h0 = await tpl()
await p.evaluate(() => document.querySelector('.explore-panel-foot .btn.primary')?.click()); await wt(1500)
const h1 = await tpl()
ok('hire 1: Add from Explore creates 1 job', h1 === h0 + 1, `${h0} -> ${h1}`)
await go(p, '/agents/explore?a=crm-hygiene', 900)
const again = await p.evaluate(() => document.querySelector('.explore-panel-foot .btn.primary')?.textContent || 'none')
await p.evaluate(() => document.querySelector('.explore-panel-foot .btn.primary')?.click()); await wt(1500)
const h2 = await tpl()
ok('hire 2: opening the same template again does not add a duplicate job', h2 === h1, `${h1} -> ${h2}, button read "${again}"`)
await go(p, '/agents', 800)
const mates = await p.evaluate(() => [...document.querySelectorAll('.mate-card h3')].map(x => x.textContent))
ok('hire 2: Team tab lists each teammate once', mates.length === new Set(mates).size, mates.join('|'))

// 2. Empty required fields are blocked. The old step builder link (10 Nov 2026, IA step 2) opens New automation, where Draft it waits for words.
await fresh(p, '/agents/new/custom')
const a0 = (await st(p)).agents.length
ok('empty: the old builder link opens New automation and adds nothing', (await hash()).startsWith('#/automations/new') && (await disabled(/^Draft it$/)) === true && (await st(p)).agents.length === a0, await hash())
await typeIn('#automation-desc', '   ')
ok('empty: spaces only is blocked too', (await disabled(/^Draft it$/)) === true && (await st(p)).agents.length === a0)
await go(p, '/skills/new', 700)
ok('empty: Draft skill is disabled with no words', (await disabled(/^Draft skill$/)) === true)
await click(/^Write it yourself$/); await wt(400)
ok('empty: Save skill is disabled with no name or description', (await disabled(/^Save skill$/)) === true && /Add a name/.test(await text()))
await go(p, '/automations/new', 700)
ok('empty: Draft it is disabled with no words', (await disabled(/^Draft it$/)) === true)
await go(p, '/team-thread/new', 700)
const th0 = (await st(p)).threads?.length || 0
await p.focus('.team-thread-own textarea'); await p.keyboard.press('Enter'); await wt(500)
ok('empty: team thread goal with no words starts nothing', ((await st(p)).threads?.length || 0) === th0 && (await hash()) === '#/team-thread/new')
await go(p, '/plays/new', 700)
ok('empty: shared play Next step is disabled with no name', (await hash()) !== '#/plays/new' || (await disabled(/^Next step$/)) === true, await hash())

// 3. 500-char names and cancel mid-wizard.
await go(p, '/skills/new', 700)
await click(/^Write it yourself$/); await wt(300)
await typeIn('#sk-n', 'Cancelled skill'); await wt(100)
await click(/^Cancel$/); await wt(500)
ok('cancel: Cancel on a new skill saves nothing', !(await skills()).some(x => x.name === 'Cancelled skill') && (await hash()) !== '#/skills/new', await hash())
await go(p, '/skills/new', 700)
await click(/^Write it yourself$/); await wt(300)
await typeIn('#sk-n', LONG); await typeIn('#sk-w', 'Lists every seat count the customer mentioned. Use it before a renewal call.')
await typeIn('#skill-steps input', 'Read the last 90 days of email.'); await wt(200)
ok('long: Save skill is enabled with a 500-char name', (await disabled(/^Save skill$/)) === false)
await click(/^Save skill$/); await wt(800)
const sk = (await skills()).find(x => x.name === LONG.trim())
ok('long: the skill saves with its full name and opens', !!sk && (await hash()) === '#/skills/' + sk?.id, await hash())
ok('long: the skill page does not scroll sideways', await noSideways())
await p.reload({ waitUntil: 'networkidle0' }); await wt(700)
ok('reload: the saved skill is still there', (await p.evaluate(() => document.querySelector('h1')?.textContent)) === LONG.trim())
// Delete asks first (a custom skill).
await menu('More', /^Delete skill$/)
const dlg = await dialog()
ok('delete: Delete skill asks before it deletes', dlg && (await skills()).some(x => x.id === sk?.id), `dialog ${dlg}, still saved ${(await skills()).some(x => x.id === sk?.id)}, now at ${await hash()}`)

// The old builder link with a 500-char description: the words reach New automation, nothing is half-made.
await fresh(p, '/agents/new/custom?p=' + encodeURIComponent(LONG))
const c0 = (await st(p)).agents.length
ok('cancel: a 500-char description reaches New automation without sideways scroll', (await noSideways()) && (await p.$eval('#automation-desc', e => e.value.length).catch(() => 0)) >= 400 && (await st(p)).agents.length === c0)
await go(p, '/agents/jobs', 700)
ok('cancel: leaving New automation mid-way leaves no job', (await st(p)).agents.length === c0)

// Automations: describe, draft, then leave without opening; then open one, reload.
await go(p, '/automations/new', 700)
await typeIn('#automation-desc', 'When a deal moves to Proposal, draft a recap for the champion')
await click(/^Draft it$/); await wt(1900)
const plan = await p.evaluate(() => document.querySelector('#automation-plan-heading')?.textContent)
await go(p, '/agents/jobs', 800)
ok('cancel: a drafted automation not opened is not added', !!plan && !(await text()).includes(plan), plan)
await go(p, '/automations/new', 700)
await typeIn('#automation-desc', 'When a deal moves to Proposal, draft a recap for the champion')
await click(/^Draft it$/); await wt(1900); await click(/^Open in editor$/); await wt(800)
const autoUrl = await hash()
ok('save: Open in editor makes the automation and opens it', /^#\/automations\/a/.test(autoUrl) && !/not found/i.test(await text()), autoUrl)
// Rename: empty is blocked, 500 chars truncates on 1 line.
await menu('Automation actions', /^Rename$/)
await dialog()
await typeIn('[role=dialog] input', ' '); await wt(100)
ok('empty: rename to blank is blocked', (await disabled(/^Save$/, '[role=dialog]')) === true)
await typeIn('[role=dialog] input', LONG); await click(/^Save$/, '[role=dialog]'); await noDialog()
const ah = await p.evaluate(() => { const h = document.querySelector('h1'); const r = h.getBoundingClientRect(); return { t: h.textContent, h: Math.round(r.height), w: Math.round(r.width) } })
ok('long: a 500-char automation name shows on 1 line with no sideways scroll', ah.t === LONG.trim() && ah.h <= 32 && ah.w > 40 && (await noSideways()), JSON.stringify(ah))
await p.reload({ waitUntil: 'networkidle0' }); await wt(800)
ok('reload: the new automation is still there after a reload', !/not found/i.test(await text()), (await p.evaluate(() => document.querySelector('h1')?.textContent || '')).slice(0, 40))
// Delete asks first: Back keeps it, Delete removes it (seed automation a1).
await go(p, '/automations/a1', 800)
await menu('Automation actions', /^Delete automation$/)
ok('delete: Delete automation asks first', await dialog())
await click(/^Back$/, '[role=dialog]'); await noDialog()
ok('delete: Back keeps it', (await hash()) === '#/automations/a1' && !/not found/i.test(await text()))
await menu('Automation actions', /^Delete automation$/); await dialog()
await click(/^Delete$/, '[role=dialog]'); await noDialog(); await wt(500)
// Automations live in memory (data/automations.js), so check the list in the same page load.
// 10 Nov 2026: Delete lands on Automations. Read its rows only: the Templates below keep a card of the same name.
const gone = await hash(), listed = await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card .action-card-title')].some(x => x.textContent === 'Follow-up draft after external meetings'))
ok('delete: confirming removes it from the automations list', gone === '#/automations' && !listed, `${gone} listed ${listed}`)

// 4. Pause and resume persist across a reload (job and the Pause all kill switch).
await fresh(p, '/agents/a/' + JOB + '/settings')
const jobSt = async () => (await st(p)).agents.find(a => a.id === JOB)?.status
const s0 = await jobSt()
const hdr = re => p.evaluate(re => { const el = [...document.querySelectorAll('.page-hero button, header button, .page-head button')].find(x => new RegExp(re).test(x.textContent.trim())); el?.click(); return !!el }, re.source)
if (s0 !== 'running') { await hdr(/^Resume$/); await wt(400) }
await hdr(/^Pause$/); await wt(400)
await p.reload({ waitUntil: 'networkidle0' }); await wt(800)
ok('pause: a paused job is still paused after reload, header offers Resume', (await jobSt()) === 'paused' && await p.evaluate(() => [...document.querySelectorAll('button')].some(x => x.textContent.trim() === 'Resume')))
await hdr(/^Resume$/); await wt(400)
await p.reload({ waitUntil: 'networkidle0' }); await wt(800)
ok('pause: resumed job is still running after reload', (await jobSt()) === 'running')
await go(p, '/automations', 800) // 10 Nov 2026: the kill switch lives on Automations
const pa = await menu('More automation actions', /^Pause all automations/); await dialog()
await click(/^Pause all$/, '[role=dialog]'); await noDialog()
const banner = async () => /All automations are paused/.test(await text())
const on1 = await banner()
await p.reload({ waitUntil: 'networkidle0' }); await wt(900)
ok('kill switch: Pause all automations shows the banner', pa && on1)
ok('kill switch: Pause all automations is still on after a reload', await banner())

// 5. Teammate remove asks first; Cancel keeps the jobs. Renewals Manager gets a Library job first: the seed gave her 1 only through the
//    Upsell report, an automation since 10 Nov 2026 (IA step 2).
await fresh(p, '/home')
await put(p, `s.agents.push({ id: 'agt_test_renewals', kind: 'custom', name: 'Renewals Manager', templateId: 'renewals', teammateId: 'isha', status: 'running', ownerId: s.agents[0].ownerId, visibility: 'private', schedule: 'Every Monday at 8:00', prompt: 'Prep every renewal', counts: { runs: 0 }, needs: [], thread: [] })`)
await go(p, '/team/isha', 900)
const isha = async () => (await st(p)).agents.filter(a => (a.teammateId || '') === 'isha' || a.templateId === 'renewals').length
const i0 = await isha()
const rm = await menu('Renewals Manager: more actions', /^Remove agent/)
const rmDlg = await dialog()
await click(/^Cancel$|^Back$|^Keep/, '[role=dialog]'); await noDialog()
ok('delete: Remove agent asks first and Cancel keeps the jobs', !!rm && rmDlg && (await isha()) === i0 && i0 > 0, `menu ${rm} dialog ${rmDlg} jobs ${i0} -> ${await isha()}`)
await menu('Renewals Manager: more actions', /^Remove agent/); await dialog()
await click(/^Remove/, '[role=dialog]'); await noDialog(); await wt(400)
ok('delete: confirming Remove agent removes the jobs and leaves the page', (await isha()) === 0 && (await hash()) === '#/agents', await hash())

// 6. Team thread: long and HTML goals render as text; the thread page holds.
await go(p, '/team-thread/new', 700)
await p.focus('.team-thread-own textarea'); await p.keyboard.type(HTML); await p.keyboard.press('Enter'); await wt(1200)
const th = await p.evaluate(() => ({ hash: location.hash, img: !!document.querySelector('main img[src="x"]'), b: [...document.querySelectorAll('main b')].some(x => x.textContent === 'bold'), xss: window.__xss || null, txt: document.querySelector('main').innerText.includes('<b>bold</b>') }))
ok('html: an HTML goal opens a thread and shows the tags as text', /^#\/team-thread\/\w/.test(th.hash) && !th.img && !th.b && !th.xss && th.txt, JSON.stringify(th))
await go(p, '/team-thread/new', 700)
await p.focus('.team-thread-own textarea')
await p.keyboard.type(LONG.repeat(4).slice(0, 2000)); await p.keyboard.press('Enter'); await wt(1200)
ok('long: a 2000-char goal opens a thread with no sideways scroll and 1 h1', /^#\/team-thread\/\w/.test(await hash()) && (await noSideways()) && (await p.evaluate(() => document.querySelectorAll('h1').length)) === 1)
await go(p, '/team-thread', 700)
ok('long: the old threads list opens Threads, with no sideways scroll', (await hash()) === '#/chats' && await noSideways())
// 9 Nov 2026: 1 Conversations list. Team conversations sit in it with chats; there is no separate Team threads section.
const conv = await p.evaluate(() => ({ h: [...document.querySelectorAll('aside .recent-chats-fold')].map(x => x.textContent.trim()), team: document.querySelectorAll('aside .recent-chats-team').length, old: [...document.querySelectorAll('aside')].some(a => /Team threads/.test(a.innerText)), page: document.querySelectorAll('main .chat-list-team').length }))
ok('1 Threads list in the sidebar holds team conversations too', conv.h.join() === 'Threads' && conv.team > 0 && !conv.old && conv.page > 0, JSON.stringify(conv))
// Teammate chat (a hired teammate): HTML as text.
await go(p, '/team/arjun', 800)
const comp = await p.evaluate(() => { const t = [...document.querySelectorAll('main textarea')].pop(); t?.focus(); return !!t })
await p.keyboard.type(HTML); await p.keyboard.press('Enter'); await wt(2500)
const tc = await p.evaluate(() => ({ img: !!document.querySelector('main img[src="x"]'), xss: window.__xss || null, txt: document.querySelector('main').innerText.includes('<b>bold</b>') }))
ok('html: teammate chat shows an HTML message as text', comp && !tc.img && !tc.xss && tc.txt, JSON.stringify(tc))

// 7. Back and forward across the Agents tabs.
await go(p, '/agents', 700)
for (const t of ['Library', 'Jobs', 'Activity']) { await click(new RegExp('^' + t), '[role=tablist]'); await wt(400) }
const fwd = await hash()
const sel = () => p.evaluate(() => document.querySelector('main [role=tablist] [aria-selected="true"]')?.textContent)
await p.goBack(); await wt(400); const b1 = [await hash(), await sel()]
await p.goBack(); await wt(400); const b2 = [await hash(), await sel()]
await p.goForward(); await wt(400); const f1 = [await hash(), await sel()]
ok('history: tabs push history; back and forward land on the right tab', fwd === '#/agents/runs' && b1[0] === '#/agents/jobs' && /^Jobs/.test(b1[1]) && /^#\/agents\/(marketplace|explore)/.test(b2[0]) && /^Library/.test(b2[1]) && f1[0] === '#/agents/jobs', JSON.stringify({ fwd, b1, b2, f1 }))
ok('reliability: no console or page errors', errs.length === 0, errs.slice(0, 3).join(' / '))
await R.close()

await done(b)
