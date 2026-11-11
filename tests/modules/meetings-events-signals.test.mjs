// Meetings, Events and Signals module suite (8 Nov 2026). Repeat and new user at 1440, 1280 and 390.
// Layout: every route, chat closed and open: 0 errors, 1 h1, no sideways scroll on the page or <main>; with the chat open the panel sits
// right of main (>= 900px) or overlays inside the viewport (< 900px), nothing in main pokes past its right edge, the h1 keeps 1 line,
// and no text is squeezed into a sliver. Flows: New event modal, Import booth leads, Signals ask and draft, Meetings bad id and Record.
// Run: BASE=http://localhost:5175/ node tests/modules/meetings-events-signals.test.mjs
import fs from 'fs'
import { launch, page, go, wt, newUser, fresh, suite, st, put, errs, ART } from '../lib.mjs'
const { ok, done } = suite('meetings-events-signals')
const ROUTES = ['/meetings', '/meetings/m1', '/meetings/m3', '/meetings/m4', '/accounts?tab=meetings', '/events', '/events/ev-chicago', '/events/ev-chicago?tab=invites',
  '/events/ev-chicago?tab=draft', '/events/ev-chicago?tab=booth', '/events/ev-austin', '/events/ev-austin?tab=followups', '/events/ev-austin?tab=results', '/signals', '/meetings/nope', '/events/nope']
const WIDTHS = [[1440, 900], [1280, 800], [390, 844]]
const bad = { err: [], h1: [], scroll: [], chat: [], poke: [], wrap: [], squeeze: [] }

// Geometry of the current page. Visible right edge of an element = its right clipped by every overflow ancestor inside main.
const geo = p => p.evaluate(() => {
  const main = document.querySelector('main'), mr = main.getBoundingClientRect(), chat = document.querySelector('aside.side-chat')
  const h1s = [...document.querySelectorAll('h1')].filter(h => h.checkVisibility())
  const lines = el => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size }
  const poke = [], squeeze = []
  for (const el of main.querySelectorAll('*')) {
    if (!el.checkVisibility() || el.closest('.menu, .overlay')) continue
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue
    let right = r.right
    for (let a = el.parentElement; a && a !== main; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflowX !== 'visible' || s.overflow !== 'visible') right = Math.min(right, a.getBoundingClientRect().right) }
    if (right > mr.right + 1) poke.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${el.innerText?.trim().slice(0, 30)}" +${Math.round(right - mr.right)}`)
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ')
    if (own.length >= 12 && r.width < 64 && lines(el) >= 3) squeeze.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} "${own.slice(0, 30)}" w${Math.round(r.width)}`)
  }
  const cr = chat?.getBoundingClientRect()
  return { h1: h1s.length, h1lines: h1s[0] ? lines(h1s[0]) : 0, h1text: h1s[0]?.innerText.slice(0, 40), docOver: document.documentElement.scrollWidth - innerWidth, mainOver: main.scrollWidth - main.clientWidth,
    chat: cr ? { left: cr.left, right: cr.right, w: cr.width } : null, mainRight: mr.right, vw: innerWidth, poke: poke.slice(0, 3), squeeze: squeeze.slice(0, 3) }
})

const b = await launch()
for (const [w, h] of WIDTHS) {
  const p = await page(b, w, h)
  for (const kind of ['repeat', 'new']) {
    if (kind === 'repeat') await fresh(p); else await newUser(p)
    for (const chatOpen of [false, true]) {
      await put(p, `s.sideChat = ${chatOpen ? "'new'" : 'null'}`)
      for (const r of ROUTES) {
        const e0 = errs.length
        await go(p, r, 500)
        const g = await geo(p), where = `${w} ${kind} ${chatOpen ? 'chat' : 'nochat'} ${r}`
        if (errs.length > e0) bad.err.push(`${where}: ${errs.slice(e0).join(' | ').slice(0, 160)}`)
        if (g.h1 !== 1) bad.h1.push(`${where}: ${g.h1} h1`)
        if (g.docOver > 1 || g.mainOver > 1) bad.scroll.push(`${where}: page +${g.docOver} main +${g.mainOver}`)
        if (g.poke.length) bad.poke.push(`${where}: ${g.poke.join('; ')}`)
        if (g.squeeze.length) bad.squeeze.push(`${where}: ${g.squeeze.join('; ')}`)
        if (chatOpen) {
          if (!g.chat) bad.chat.push(`${where}: no side chat`)
          else if (w >= 900 && g.chat.left < g.mainRight - 1) bad.chat.push(`${where}: chat left ${g.chat.left} < main right ${g.mainRight}`)
          else if (w < 900 && (g.chat.left < -1 || g.chat.right > g.vw + 1)) bad.chat.push(`${where}: overlay out of view ${g.chat.left}..${g.chat.right}`)
          if (w >= 900 && g.h1 && g.h1lines > 1) bad.wrap.push(`${where}: h1 "${g.h1text}" on ${g.h1lines} lines`)
        }
      }
    }
    await put(p, 's.sideChat = null')
  }
  await p.close()
}
ok('every route: 0 console or page errors', !bad.err.length, bad.err.slice(0, 8).join('\n'))
ok('every route: exactly 1 visible h1', !bad.h1.length, [...new Set(bad.h1.map(x => x.replace(/^\d+ \w+ \w+ /, '')))].slice(0, 8).join('\n'))
ok('every route: no sideways scroll on page or main', !bad.scroll.length, bad.scroll.slice(0, 8).join('\n'))
ok('chat open: panel right of main (>= 900) or overlay in view (< 900)', !bad.chat.length, bad.chat.slice(0, 8).join('\n'))
ok('nothing in main past its right edge', !bad.poke.length, bad.poke.slice(0, 8).join('\n'))
ok('chat open: h1 on 1 line at 1440 and 1280', !bad.wrap.length, bad.wrap.slice(0, 8).join('\n'))
ok('no squeezed text', !bad.squeeze.length, bad.squeeze.slice(0, 8).join('\n'))

// ---------- Flows ----------
const handle = (p, sel, re) => p.evaluateHandle((sel, re) => [...document.querySelectorAll(sel)].find(x => x.checkVisibility() && new RegExp(re).test(x.textContent.trim())) || null, sel, re).then(h => h.asElement())
const click = async (p, sel, re, ms = 250) => { const el = await handle(p, sel, re); if (!el) return false; await el.click(); await wt(ms); return true }
const setVal = (p, sel, v) => p.evaluate((sel, v) => { const el = document.querySelector(sel); const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, sel, v)
const field = lab => `.modal label.events-field:has(> span) input`
const inputOf = (p, lab) => p.evaluateHandle(l => [...document.querySelectorAll('.modal label.events-field')].find(x => x.querySelector('span')?.textContent === l)?.querySelector('input') || null, lab).then(h => h.asElement())
const setField = async (p, lab, v) => { const el = await inputOf(p, lab); await p.evaluate((el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }, el, v); await wt(60) }
const addDisabled = p => p.evaluate(() => [...document.querySelectorAll('.modal .modal-foot button')].find(b => /Add event|Save/.test(b.textContent))?.disabled)
const modalOpen = p => p.evaluate(() => !!document.querySelector('.modal'))
const menuOpen = p => p.evaluate(() => !!document.querySelector('.menu'))
const shot = (p, n) => p.screenshot({ path: ART + 'mes-' + n + '.png' })
const ymd = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10)
// A reload that loses the frame swap once (puppeteer, see lib.mjs) is retried, not counted as an app failure.
const reload = async (p, ms = 600) => { try { await p.reload({ waitUntil: 'networkidle0' }) } catch (e) { if (!/detached|timeout/i.test(String(e))) throw e; console.log('SLOW reload, retrying once'); await p.reload({ waitUntil: 'networkidle0' }) } await wt(ms) }
const TOAST = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.innerText).join(' | '))

for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(b, w, h)
  for (const kind of ['repeat', 'new']) {
    const W = `${w} ${kind}`
    if (kind === 'repeat') await fresh(p, '/events'); else { await newUser(p); await go(p, '/events') }

    // New event: required fields, Region Select, Escape order, focus return.
    await click(p, 'main button', '^New event$')
    ok(`${W} New event opens a modal`, await modalOpen(p))
    const req = []
    req.push(await addDisabled(p))
    await setField(p, 'Name', 'Test Expo'); req.push(await addDisabled(p))
    await setField(p, 'City', 'Chicago, Illinois'); req.push(await addDisabled(p))
    await setField(p, 'First day', ymd(30)); req.push(await addDisabled(p))
    await setField(p, 'Name', '   '); req.push(await addDisabled(p))
    ok(`${W} Add event stays disabled until name, city and date are set (whitespace name blocks)`, String(req) === 'true,true,true,false,true', String(req))
    const reg = await p.evaluate(() => ({ native: document.querySelectorAll('.modal select').length, trig: document.querySelector('.modal .select-button')?.innerText.trim() }))
    ok(`${W} Region is the app Select (no native select), city fills it`, reg.native === 0 && reg.trig === 'Midwest', JSON.stringify(reg))
    await setField(p, 'City', 'Nowhere Town')
    // Clearing the city keeps the earlier region; the placeholder only shows on a new form. Check it on a fresh modal below.
    const trig = await p.$('.modal .select-button'); await trig.click(); await wt(250)
    const items = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].map(x => x.innerText.trim()))
    ok(`${W} Region menu opens with regions, placeholder not a row`, items.length >= 3 && !items.some(x => /Pick a region/.test(x)), items.join('|'))
    await p.keyboard.press('Escape'); await wt(200)
    const esc1 = { menu: await menuOpen(p), modal: await modalOpen(p), focus: await p.evaluate(() => document.activeElement?.classList.contains('select-button')) }
    ok(`${W} Escape closes the Region menu only, focus back on its trigger`, !esc1.menu && esc1.modal && esc1.focus, JSON.stringify(esc1))
    await p.keyboard.press('Escape'); await wt(250)
    const esc2 = { modal: await modalOpen(p), focus: await p.evaluate(() => document.activeElement?.textContent.trim()) }
    ok(`${W} second Escape closes the modal, focus back on New event`, !esc2.modal && esc2.focus === 'New event', JSON.stringify(esc2))

    // Placeholder on a fresh form, then pick a region.
    await click(p, 'main button', '^New event$')
    const ph = await p.evaluate(() => { const v = document.querySelector('.modal .select-button .select-value'); return { t: v?.innerText, ph: v?.classList.contains('is-placeholder') } })
    ok(`${W} Region shows the placeholder "Pick a region"`, ph.t === 'Pick a region' && ph.ph, JSON.stringify(ph))
    await (await p.$('.modal .select-button')).click(); await wt(250)
    await click(p, '.menu .menu-item', '^South$', 250)
    const picked = await p.evaluate(() => document.querySelector('.modal .select-button .select-value')?.innerText)
    ok(`${W} picking a region shows it on the trigger`, picked === 'South', picked)

    // 300 char name, Days 0 and negative (there is no end date: Days stands for it).
    const long = ('Long event name ' + 'x'.repeat(300)).slice(0, 300)
    await setField(p, 'Name', long); await setField(p, 'City', 'Austin, Texas'); await setField(p, 'First day', ymd(20)); await setField(p, 'Days', '-3')
    const mg = await p.evaluate(() => { const m = document.querySelector('.modal'), b = document.querySelector('.modal-body'); const r = m.getBoundingClientRect(); return { over: b.scrollWidth - b.clientWidth, inView: r.left >= 0 && r.right <= innerWidth + 1, v: document.querySelector('.modal input').value.length } })
    ok(`${W} 300 char name fits the modal`, mg.over <= 1 && mg.inView && mg.v === 300, JSON.stringify(mg))
    await shot(p, `modal-long-${w}-${kind}`)
    await click(p, '.modal .modal-foot button', '^Add event$', 900)
    const made = await p.evaluate(() => ({ hash: location.hash, h1: document.querySelector('h1')?.innerText.length, over: document.documentElement.scrollWidth - innerWidth, mover: document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth }))
    const s1 = await st(p), ev = (s1.events || []).find(e => e.name === long)
    ok(`${W} create opens the new event, page does not scroll sideways`, ev && made.hash.includes(ev.id) && made.over <= 1 && made.mover <= 1, JSON.stringify(made))
    ok(`${W} Days -3 saves as 1 day`, ev?.days === 1, String(ev?.days))
    await shot(p, `event-long-${w}-${kind}`)
    await reload(p, 600)
    const after = await p.evaluate(() => ({ hash: location.hash, h1: document.querySelector('h1')?.innerText }))
    ok(`${W} reload keeps the new event`, after.h1 === long && after.hash.includes(ev?.id), JSON.stringify(after).slice(0, 120))
    await go(p, '/events', 500)
    const listed = await p.evaluate(n => [...document.querySelectorAll('main .events-name')].some(x => x.innerText === n), long)
    ok(`${W} new event shows in the list`, listed)

    // Event tabs: URL, reload, back and forward.
    await go(p, '/events/ev-chicago', 500)
    const tabOn = () => p.evaluate(() => document.querySelector('.page-tabs [aria-selected="true"]')?.textContent.replace(/\d+/g, '').trim())
    await click(p, '.page-tabs [role=tab]', '^Who to invite', 400)
    const t1 = { hash: await p.evaluate(() => location.hash), on: await tabOn() }
    await reload(p, 500)
    const t2 = { hash: await p.evaluate(() => location.hash), on: await tabOn() }
    await click(p, '.page-tabs [role=tab]', '^Booth leads', 400)
    await p.goBack(); await wt(500)
    const t3 = { hash: await p.evaluate(() => location.hash), on: await tabOn() }
    await p.goForward(); await wt(500)
    const t4 = { hash: await p.evaluate(() => location.hash), on: await tabOn() }
    ok(`${W} event tab in URL survives reload, back and forward`, /tab=invites/.test(t1.hash) && t1.on === 'Who to invite' && t2.on === 'Who to invite' && /tab=invites/.test(t3.hash) && t3.on === 'Who to invite' && /tab=booth/.test(t4.hash) && t4.on === 'Booth leads', JSON.stringify([t1, t2, t3, t4]))
    await go(p, '/events/ev-chicago?tab=draft', 500)
    ok(`${W} unknown tab (?tab=draft) falls back to a sane tab`, await p.evaluate(() => !!document.querySelector('.events-overview, .events-main > *') && document.querySelectorAll('h1').length === 1))

    // Import booth leads on ev-chicago (no seeded leads): empty file, header only, wrong columns, mapping, preview, cancel, add, dupes.
    await go(p, '/events/ev-chicago?tab=booth', 500)
    const leads0 = ((await st(p)).boothLeads || {})['ev-chicago']?.length || 0, maps0 = JSON.stringify((await st(p)).scannerMaps || {})
    const openImport = () => click(p, 'main .crm-bar button', 'Import booth leads', 400)
    const upload = async (name, text) => { const f = ART + name; fs.writeFileSync(f, text); const inp = await p.$('.modal input[type=file]'); await inp.uploadFile(f); await wt(400) }
    const step = () => p.evaluate(() => document.querySelector('.events-import-steps li.now')?.innerText.trim())
    await openImport()
    await upload('mes-empty.csv', '')
    const e1 = { step: await step(), toast: await TOAST(p) }
    await upload('mes-head.csv', 'Name,Email\n')
    const e2 = { step: await step(), toast: await TOAST(p) }
    ok(`${W} empty and header-only files are refused, import stays on Source`, e1.step === '1. Source' && e2.step === '1. Source' && /no rows/.test(e1.toast + e2.toast), JSON.stringify([e1, e2]))
    await upload('mes-wrong.csv', 'Foo,Bar,Baz\nAda Park,ada@nowhere-raya.test,Hello\nLin Wu,lin@nowhere-raya.test,Hi\n')
    const m1 = await p.evaluate(() => ({ step: document.querySelector('.events-import-steps li.now')?.innerText.trim(), dis: [...document.querySelectorAll('.modal-foot button')].find(b => /Match to the CRM/.test(b.textContent))?.disabled, rows: document.querySelectorAll('.events-map tbody tr').length }))
    ok(`${W} wrong columns: mapping step, Match blocked until Name and Email are mapped`, m1.step === '2. Columns' && m1.dis === true && m1.rows === 3, JSON.stringify(m1))
    const mapTo = async (col, label) => { await (await p.$(`.modal .select-button[aria-label^="Field for ${col}:"]`)).click(); await wt(250); await click(p, '.menu .menu-item', '^' + label + '$', 200) }
    await mapTo('Foo', 'Name'); await mapTo('Bar', 'Email')
    // Escape with a field menu open closes the menu, not the import.
    await (await p.$('.modal .select-button[aria-label^="Field for Baz:"]')).click(); await wt(250)
    await p.keyboard.press('Escape'); await wt(200)
    ok(`${W} Escape on a field menu keeps the import open`, !(await menuOpen(p)) && await modalOpen(p))
    await click(p, '.modal-foot button', 'Match to the CRM', 300)
    const pv = await p.evaluate(() => ({ step: document.querySelector('.events-import-steps li.now')?.innerText.trim(), n: document.querySelectorAll('.events-match-list li').length, add: [...document.querySelectorAll('.modal-foot button')].map(b => b.innerText.trim()).join('|') }))
    ok(`${W} preview lists both mapped rows`, pv.step === '3. Match' && pv.n === 2 && /Add 2 leads/.test(pv.add), JSON.stringify(pv))
    // 10 Nov 2026: a modal with input asks before Escape discards it (Apple HIG modality). Escape, then Discard.
    await p.keyboard.press('Escape'); await wt(300)
    await p.evaluate(() => [...document.querySelectorAll('.modal-discard .btn')].find(b => b.textContent.trim() === 'Discard')?.click()); await wt(300)
    const s2 = await st(p)
    ok(`${W} cancel at preview leaves no leads and no saved columns`, !(await modalOpen(p)) && (((s2.boothLeads || {})['ev-chicago']?.length || 0) === leads0) && JSON.stringify(s2.scannerMaps || {}) === maps0, JSON.stringify({ leads: (s2.boothLeads || {})['ev-chicago']?.length, maps: s2.scannerMaps }))
    // Sample export, all the way.
    await openImport(); await click(p, '.modal .link-button', '^Use a sample', 400); await click(p, '.modal-foot button', 'Match to the CRM', 300)
    const addLab = await p.evaluate(() => [...document.querySelectorAll('.modal-foot button')].find(b => /^Add \d+/.test(b.innerText.trim()))?.innerText.trim())
    const nAdd = Number(addLab?.match(/\d+/)?.[0] || 0)
    await click(p, '.modal-foot button', '^Add \\d+', 600)
    await reload(p, 600)
    const s3 = await st(p), rows3 = await p.evaluate(() => document.querySelectorAll('main .events-table tbody tr').length)
    ok(`${W} sample import adds ${nAdd} leads, kept after reload`, nAdd > 0 && (s3.boothLeads?.['ev-chicago']?.length || 0) === leads0 + nAdd && rows3 === leads0 + nAdd, JSON.stringify({ nAdd, st: s3.boothLeads?.['ev-chicago']?.length, rows3 }))
    await openImport()
    const savedLine = await p.evaluate(() => /saved from last time/.test(document.querySelector('.modal').innerText))
    await click(p, '.modal .link-button', '^Use a sample', 400); await click(p, '.modal-foot button', 'Match to the CRM', 300)
    const dup = await p.evaluate(() => ({ skip: document.querySelectorAll('.events-match-list li.dupe').length, all: document.querySelectorAll('.events-match-list li').length, dis: [...document.querySelectorAll('.modal-foot button')].find(b => /^Add/.test(b.innerText.trim()))?.disabled }))
    ok(`${W} re-importing the same file skips every duplicate (columns remembered)`, savedLine && dup.skip === dup.all && dup.all > 0 && dup.dis === true, JSON.stringify({ savedLine, ...dup }))
    await p.keyboard.press('Escape'); await wt(250)

    // Signals: ask opens the right-side chat with the prompt; Draft email marks the row and survives reload.
    await go(p, '/signals', 500)
    const counts0 = await p.evaluate(() => [...document.querySelectorAll('main .section-label-count')].map(x => x.innerText).join(','))
    const askBtn = await p.$('main .signals-row button[aria-label^="Ask about"]')
    const askLab = await p.evaluate(b => b.getAttribute('aria-label'), askBtn)
    await askBtn.click(); await wt(900)
    const sc = await p.evaluate(() => { const c = document.querySelector('aside.side-chat'), m = document.querySelector('main'); return c ? { text: c.innerText, left: c.getBoundingClientRect().left, right: c.getBoundingClientRect().right, mr: m.getBoundingClientRect().right, vw: innerWidth } : null })
    const sigText = askLab.split(': ').slice(1).join(': ')
    ok(`${W} Ask about this opens the chat on the right with the prompt`, sc && sc.text.includes(sigText.slice(0, 30)) && (w >= 900 ? sc.left >= sc.mr - 1 : sc.right <= sc.vw + 1 && sc.left >= -1), sc ? JSON.stringify({ ...sc, text: sc.text.slice(0, 80) }) : 'no chat')
    await shot(p, `signals-chat-${w}-${kind}`)
    const g2 = await geo(p)
    ok(`${W} Signals with the chat open: no sideways scroll, nothing past main`, g2.docOver <= 1 && g2.mainOver <= 1 && !g2.poke.length, JSON.stringify({ d: g2.docOver, m: g2.mainOver, poke: g2.poke }))
    await put(p, 's.sideChat = null'); await go(p, '/signals', 500)
    const drafts0 = ((await st(p)).drafts || []).filter(d => d.origin === 'revive').length
    const row = await p.evaluate(() => { const r = [...document.querySelectorAll('main .signals-row')].find(x => [...x.querySelectorAll('button')].some(b => /Draft email/.test(b.textContent) && !b.disabled)); if (!r) return null; r.setAttribute('data-t', '1'); return r.querySelector('.signals-text').innerText })
    await (await handle(p, 'main .signals-row[data-t] button', 'Draft email')).click(); await wt(400)
    const chip1 = await p.evaluate(t => [...document.querySelectorAll('main .signals-row')].find(x => x.querySelector('.signals-text').innerText === t)?.querySelector('.chip')?.innerText, row)
    await reload(p, 600)
    const chip2 = await p.evaluate(t => [...document.querySelectorAll('main .signals-row')].find(x => x.querySelector('.signals-text').innerText === t)?.querySelector('.chip')?.innerText, row)
    const drafts1 = ((await st(p)).drafts || []).filter(d => d.origin === 'revive').length
    const counts1 = await p.evaluate(() => [...document.querySelectorAll('main .section-label-count')].map(x => x.innerText).join(','))
    ok(`${W} Draft email makes 1 pending draft, row shows Email waiting after reload`, chip1 === 'Email waiting' && chip2 === 'Email waiting' && drafts1 === drafts0 + 1, JSON.stringify({ chip1, chip2, drafts0, drafts1 }))
    ok(`${W} signal counts stay put after drafting`, counts0 === counts1, counts0 + ' vs ' + counts1)

    // Meetings: bad id, Record toggle.
    await go(p, '/meetings/nope', 500)
    const nope = await p.evaluate(() => ({ text: document.querySelector('main').innerText.slice(0, 80), back: [...document.querySelectorAll('main button')].some(b => /Back to Meetings/.test(b.textContent)) }))
    ok(`${W} /meetings/nope shows a not-found line with a way back`, /not here/.test(nope.text) && nope.back, JSON.stringify(nope))
    await go(p, '/meetings/m4', 500)
    const recOf = () => p.evaluate(() => document.querySelector('.meeting-prep-toggle [role=switch], .meeting-prep-toggle button, .meeting-prep-toggle input')?.getAttribute('aria-checked') ?? String(document.querySelector('.meeting-prep-toggle input')?.checked))
    const r0 = await recOf()
    await (await p.$('.meeting-prep-toggle [role=switch], .meeting-prep-toggle button, .meeting-prep-toggle input')).click(); await wt(300)
    const r1 = await recOf()
    await click(p, 'main .crm-breadcrumb button', '^Meetings$', 500)
    const listRec = await p.evaluate(() => [...document.querySelectorAll('.meeting-list-row, .meeting-list-next')].find(x => /Limon budget call/.test(x.innerText))?.innerText.includes('Not recording'))
    await click(p, 'main button', 'Limon budget call', 500)
    const r2 = await recOf()
    ok(`${W} Record toggle flips and holds across in-app navigation`, r0 !== r1 && r2 === r1 && listRec, JSON.stringify({ r0, r1, r2, listRec }))
    await reload(p, 600)
    const r3 = await recOf()
    ok(`${W} Record toggle survives a reload`, r3 === r1, JSON.stringify({ r1, r3 }))
  }
  await p.close()
}
await done(b)
