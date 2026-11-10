// Home, chats and the Ask Raya side chat (8 Nov 2026: the panel moved to the right of the page).
// Run: BASE=http://localhost:5175/ node tests/modules/home-chat.test.mjs   (ONLY=load,panel,phone,controls,rel to run some sections)
// Sweep already covers banned words on every route and sideways scroll at 390; flows covers 1 Home ask. This suite covers:
// 1. load: the module routes at 1440, 1280 and 390, repeat and new user: 0 errors, 1 h1, no sideways scroll on the page or main.
// 2. panel: the panel open on EVERY route at 1280 and 1440: it sits right of main, nothing in main sticks out, h1 on 1 line,
//    no text squeezed to 1 word a line, the Ask pill hidden, at most 1 h1.
// 3. phone: under 900px the panel covers the shell, Escape closes it and focus goes back.
// 4. controls: the panel stays open across navigation, New chat, Open full page, Close, the record chip.
// 5. rel: empty, 2,000 char, emoji and <script> asks, double Enter, sending while pending, reload, back and forward, a missing chat,
//    deleting a chat open in the panel.
import { launch, page, go, wt, st, put, fresh, newUser, suite, ROUTES, ART, errs } from '../lib.mjs'
const { ok, done } = suite('home-chat')
const ONLY = (process.env.ONLY || 'load,panel,phone,controls,rel').split(',')
const MODULE = ['/home', '/chat', '/chats', '/brief']
const b = await launch()

// Wait for a condition in the page, not a fixed time. A timeout returns false, so the check fails with its own message.
const until = (p, fn, arg, ms = 6000) => p.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false)
// Set a React-controlled textarea's value (typing 2,000 characters key by key is slow and proves nothing more).
const fill = (p, sel, text) => p.evaluate((sel, text) => {
  const el = document.querySelector(sel); el.focus()
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, text)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}, sel, text)
const chats = async p => (await st(p)).chats
const hash = p => p.evaluate(() => location.hash)
const hashGo = async (p, r) => { await p.evaluate(r => { location.hash = '#' + r }, r); await wt(350) }
const openPanel = async (p, v = 'new') => { await put(p, `s.sideChat = ${JSON.stringify(v)}`) }
const panelOpen = p => p.evaluate(() => !!document.querySelector('aside.side-chat'))

// Page health: h1 count, sideways scroll on the page and on main.
const health = p => p.evaluate(() => {
  const vis = e => e.checkVisibility() && e.getBoundingClientRect().width > 0
  const m = document.querySelector('main.main')
  return { h1: [...document.querySelectorAll('h1')].filter(vis).length, page: document.documentElement.scrollWidth > innerWidth + 1,
    main: m ? m.scrollWidth > m.clientWidth + 1 : null, root: (document.getElementById('root')?.textContent || '').trim().length > 0 }
})

// Geometry with the panel open. Returns a list of problems, empty when fine.
const geometry = p => p.evaluate(() => {
  const out = [], m = document.querySelector('main.main'), sc = document.querySelector('aside.side-chat')
  if (!m || !sc) return ['main or panel missing']
  const mr = m.getBoundingClientRect(), sr = sc.getBoundingClientRect()
  if (sr.left < mr.right - 1) out.push(`panel left ${sr.left} < main right ${mr.right}`)
  if (sr.right > innerWidth + 1) out.push(`panel right ${sr.right} past the window ${innerWidth}`)
  if (sr.width < 399) out.push(`panel width ${sr.width}`)
  if (m.scrollWidth > m.clientWidth + 1) out.push(`main scrolls sideways ${m.scrollWidth} > ${m.clientWidth}`)
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page scrolls sideways ${document.documentElement.scrollWidth}`)
  const pill = document.querySelector('.ask-pill'); if (pill && pill.checkVisibility()) out.push('Ask pill visible')
  const h1s = [...document.querySelectorAll('h1')].filter(e => e.checkVisibility())
  if (h1s.length > 1) out.push(`${h1s.length} h1`)
  // Lines from text nodes only (element boxes in a flex h1 sit at other tops), tops closer than half a line are 1 line.
  const lineCount = (nodes, el) => { const lh = parseFloat(getComputedStyle(el).fontSize) * 0.6, tops = []
    for (const n of nodes) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 1 && !tops.some(t => Math.abs(t - q.top) < lh)) tops.push(q.top) }
    return tops.length }
  const texts = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) if (w.currentNode.textContent.trim()) out.push(w.currentNode); return out }
  const lines = el => lineCount(texts(el), el)
  for (const h of h1s) if (lines(h) > 1) out.push(`h1 wraps (${lines(h)} lines): "${h.textContent.trim().slice(0, 50)}" width ${Math.round(h.getBoundingClientRect().width)}`)
  // Stick-outs: a visible element right of main, with no clipping or scrolling ancestor between it and main. Fixed layers (menus, toasts) skip.
  const clipped = el => { for (let a = el.parentElement; a && a !== m; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== 'visible' || cs.position === 'fixed') return true } return false }
  const sticks = []
  for (const el of m.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(); if (!r.width || r.right <= mr.right + 1) continue
    if (getComputedStyle(el).position === 'fixed' || !el.checkVisibility() || clipped(el)) continue
    sticks.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} right ${Math.round(r.right)}`)
  }
  if (sticks.length) out.push(`${sticks.length} stick out past main ${Math.round(mr.right)}: ${sticks.slice(0, 3).join('; ')}`)
  // Squeezed text: an element's own text of 3+ words laid out on as many lines as it has words.
  const sq = []
  for (const el of m.querySelectorAll('*')) {
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim()
    const words = own.split(/\s+/).filter(w => w.length > 1)
    if (words.length < 3 || !el.checkVisibility()) continue
    const n = lineCount([...el.childNodes].filter(x => x.nodeType === 3 && x.textContent.trim()), el)
    if (n >= words.length) sq.push(`"${own.slice(0, 40)}" ${n} lines, ${Math.round(el.getBoundingClientRect().width)}px wide`)
  }
  if (sq.length) out.push(`squeezed text: ${sq.slice(0, 3).join('; ')}`)
  return out
})

// 1. load
if (ONLY.includes('load')) for (const w of [1440, 1280, 390]) {
  const p = await page(b, w, w < 500 ? 844 : 900)
  for (const kind of ['repeat', 'new']) {
    if (kind === 'repeat') await fresh(p); else await newUser(p)
    // A chat of each user's own, so /chat/<id> is a real chat.
    await go(p, '/home', 500); await fill(p, '.home-hero textarea', 'Which deals are at risk?'); await p.keyboard.press('Enter')
    await until(p, () => /^#\/chat\/cht_/.test(location.hash))
    const id = (await hash(p)).slice('#/chat/'.length)
    for (const r of [...MODULE, '/chat/' + id]) {
      const e0 = errs.length
      await go(p, r, 500)
      const h = await health(p)
      ok(`load ${w} ${kind} ${r.replace(id, '<id>')}: 0 errors, 1 h1, no sideways scroll`, errs.length === e0 && h.h1 === 1 && !h.page && !h.main && h.root, JSON.stringify(h) + ' ' + errs.slice(e0).join(' | '))
    }
  }
  await p.close()
}

// 2. panel on every route at 1280 and 1440 (repeat user both widths, new user at 1280). In-app navigation, so the panel stays open
// the way a user moves; a full load on every 10th route checks the panel also comes back open from storage.
if (ONLY.includes('panel')) for (const [w, kind] of [[1440, 'repeat'], [1280, 'repeat'], [1280, 'new']]) {
  const p = await page(b, w, 900)
  if (kind === 'repeat') await fresh(p); else await newUser(p)
  await openPanel(p); await go(p, '/home', 600)
  const bad = [], closed = []
  for (const [i, r] of ROUTES.entries()) {
    if (i % 10 === 0) await go(p, r, 500); else await hashGo(p, r)
    if (!await panelOpen(p)) { closed.push(r); await openPanel(p); await go(p, r, 500) }
    const g = await geometry(p)
    if (g.length) { bad.push(`${r}: ${g.join(' | ')}`); if (bad.length <= 6) await p.screenshot({ path: ART + `home-chat-panel-${w}-${kind}-${r.replace(/[^\w]+/g, '_')}.png` }) }
  }
  ok(`panel ${w} ${kind}: stays open on ${ROUTES.length} routes`, closed.length === 0, closed.join(', '))
  ok(`panel ${w} ${kind}: right of main, nothing sticks out, h1 on 1 line, no squeezed text, pill hidden (${ROUTES.length} routes)`, bad.length === 0, `${bad.length} routes:\n  ` + bad.slice(0, 12).join('\n  '))
  await p.close()
}

// 3. phone: under 900px the panel covers the shell; Escape closes it; focus goes back.
if (ONLY.includes('phone')) for (const w of [390, 899]) {
  const p = await page(b, w, 844)
  // 9 Nov 2026: Today merged into Home, whose ask box opens a full chat page. The panel opens from a page with the Ask bar (Pipeline).
  await fresh(p, '/pipeline')
  const sel = '.ask-pill input, .ask-pill textarea'
  const pill = await p.$('.ask-pill')
  const has = !!pill && await pill.evaluate(el => el.getBoundingClientRect().width > 0)
  if (has) { await p.click('.ask-pill'); await wt(150) } if (!(await panelOpen(p))) { await openPanel(p); await go(p, '/pipeline', 500) } // the Ask bar hides on phones: open through state
  const opened = await until(p, () => !!document.querySelector('aside.side-chat'))
  const cover = await p.evaluate(() => { const s = document.querySelector('.shell').getBoundingClientRect(), c = document.querySelector('aside.side-chat')?.getBoundingClientRect(); return c && Math.abs(c.left - s.left) <= 1 && Math.abs(c.right - s.right) <= 1 && Math.abs(c.top - s.top) <= 1 && Math.abs(c.bottom - s.bottom) <= 1 ? 'ok' : JSON.stringify({ s, c }) })
  ok(`phone ${w}: the ask opens the panel over the whole shell`, opened && cover === 'ok', `askBar=${has} opened=${opened} ${cover}`)
  const top = await p.evaluate(() => { const c = document.querySelector('aside.side-chat').getBoundingClientRect(); const e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !!e?.closest('aside.side-chat') })
  ok(`phone ${w}: the panel is on top (the middle of the shell hits the panel)`, top)
  const inPanel = await p.evaluate(() => !!document.activeElement?.closest('aside.side-chat'))
  await p.keyboard.press('Escape'); await wt(300)
  const after = await p.evaluate(s => ({ open: !!document.querySelector('aside.side-chat'), focus: document.activeElement === document.querySelector(s) ? 'composer' : document.activeElement?.id === 'main' ? 'main' : document.activeElement?.tagName + '.' + document.activeElement?.className }), sel)
  ok(`phone ${w}: Escape closes, focus back on the ask or main`, inPanel && !after.open && ['composer', 'main'].includes(after.focus), `focusInPanelBefore=${inPanel} ${JSON.stringify(after)}`)
  ok(`phone ${w}: state.sideChat cleared`, (await st(p)).sideChat === null)
  await p.close()
}

// 4. controls at 1280: Ask pill, New chat, Open full page, Close, staying open across navigation, the record chip.
if (ONLY.includes('controls')) {
  const p = await page(b, 1280, 900)
  await fresh(p, '/accounts')
  // The Ask pill: focus its input, type, Enter. The panel opens with the ask and a reply lands.
  await p.focus('.ask-pill input'); await p.keyboard.type('Which accounts need attention?'); await p.keyboard.press('Enter')
  const opened = await until(p, () => !!document.querySelector('aside.side-chat .side-chat-thread .answer:not(.agent-state-pending)'), null, 8000)
  const s1 = await st(p)
  ok('controls: the Ask pill opens the panel with the ask and a reply', opened && typeof s1.sideChat === 'string' && s1.sideChat.startsWith('cht_'), s1.sideChat)
  await p.keyboard.press('Escape'); await wt(300)
  ok('controls: Escape after the pill puts focus on main (the pill unmounts while open)', await p.evaluate(() => !document.querySelector('aside.side-chat') && (document.activeElement?.id === 'main' || !!document.activeElement?.closest('.ask-pill'))), await p.evaluate(() => document.activeElement?.tagName + '#' + document.activeElement?.id))
  // Stays open across in-app navigation (sidebar link click, hash change, Back).
  await openPanel(p, s1.sideChat); await go(p, '/accounts', 500)
  const nav = await p.evaluate(() => { const a = [...document.querySelectorAll('.side a, .side button')].find(x => /^Deals$/.test(x.textContent.trim())); a?.click(); return a?.textContent.trim() })
  await wt(400)
  const o1 = await panelOpen(p); await hashGo(p, '/crm/deals'); const o2 = await panelOpen(p); await p.goBack(); await wt(400); const o3 = await panelOpen(p)
  ok('controls: panel stays open across a sidebar click, a hash change and Back', !!nav && o1 && o2 && o3, `${nav} ${o1} ${o2} ${o3}`)
  // The record chip on record pages, and none on lists.
  for (const [r, want] of [['/accounts/001RAYA00000001YDA', true], ['/crm/deals/006RAYA00000001YDA', true], ['/meetings/m1', true], ['/crm/deals', false], ['/home', false]]) {
    await hashGo(p, r); await wt(200)
    const chip = await p.evaluate(() => document.querySelector('aside.side-chat .side-chat-context')?.textContent.trim() || '')
    ok(`controls: record chip ${want ? 'shows' : 'hidden'} on ${r}`, want ? chip.length > 0 : chip === '', chip)
  }
  // The chip goes with the ask.
  await hashGo(p, '/accounts/001RAYA00000001YDA')
  const label = await p.evaluate(() => document.querySelector('aside.side-chat .side-chat-context')?.textContent.trim())
  await fill(p, 'aside.side-chat textarea', 'Summarise this'); await p.keyboard.press('Enter')
  await until(p, () => !document.querySelector('aside.side-chat .agent-state-pending'), null, 8000)
  const last = (await chats(p)).find(c => c.id === s1.sideChat).messages.filter(m => m.role === 'user').pop()
  ok('controls: the record chip is sent with the ask', last?.context?.label === label, JSON.stringify(last?.context))
  // New chat: empty panel, the chat stays in state.
  await p.click('aside.side-chat button[aria-label="New chat"]'); await wt(300)
  const nc = await p.evaluate(() => ({ h2: document.querySelector('aside.side-chat h2')?.textContent, empty: !!document.querySelector('aside.side-chat .side-chat-empty'), full: !!document.querySelector('aside.side-chat button[aria-label="Open full page"]'), focus: !!document.activeElement?.closest('aside.side-chat textarea') }))
  ok('controls: New chat empties the panel and focuses its composer', nc.h2 === 'New chat' && nc.empty && !nc.full && nc.focus && (await st(p)).sideChat === 'new', JSON.stringify(nc))
  // A suggested ask in the empty panel starts a chat in the panel.
  await p.evaluate(() => document.querySelector('aside.side-chat .side-chat-ask')?.click())
  const started = await until(p, () => !!document.querySelector('aside.side-chat .side-chat-thread .bubble'))
  const s2 = await st(p)
  ok('controls: a suggested ask starts a new chat in the panel', started && s2.sideChat?.startsWith('cht_') && s2.sideChat !== s1.sideChat, s2.sideChat)
  // Open full page: the panel closes and #/chat/<id> shows the same chat.
  await until(p, () => !!document.querySelector('aside.side-chat button[aria-label="Open full page"]'))
  await p.click('aside.side-chat button[aria-label="Open full page"]'); await wt(500)
  const fp = await p.evaluate(() => ({ hash: location.hash, open: !!document.querySelector('aside.side-chat'), h1: document.querySelector('main h1')?.textContent }))
  ok('controls: Open full page closes the panel and opens #/chat/<id>', fp.hash === '#/chat/' + s2.sideChat && !fp.open && fp.h1 === s2.chats.find(c => c.id === s2.sideChat).title, JSON.stringify(fp))
  // Close.
  await openPanel(p); await go(p, '/crm/deals', 500)
  await p.click('aside.side-chat button[aria-label="Close chat"]'); await wt(300)
  ok('controls: Close closes the panel and the Ask pill comes back', !(await panelOpen(p)) && await p.evaluate(() => !!document.querySelector('.ask-pill')?.checkVisibility()) && (await st(p)).sideChat === null)
  await p.close()
}

// 5. reliability, repeat and new user, at 1440 and 390 (Home and the full-page chat), plus the panel at 1280.
if (ONLY.includes('rel')) for (const [w, kind] of [[1440, 'repeat'], [1440, 'new'], [390, 'repeat'], [390, 'new']]) {
  const p = await page(b, w, w < 500 ? 844 : 900), T = `${w} ${kind}`
  if (kind === 'repeat') await fresh(p); else await newUser(p)
  await go(p, '/home', 500)
  const n0 = (await chats(p)).length
  // Empty and whitespace asks: nothing is sent, the route stays Home.
  await p.focus('.home-hero textarea'); await p.keyboard.press('Enter'); await fill(p, '.home-hero textarea', '   \n  '); await p.keyboard.press('Enter'); await wt(400)
  ok(`rel ${T}: empty and blank asks send nothing`, (await chats(p)).length === n0 && (await hash(p)) === '#/home')
  // Double Enter on Home sends once.
  await fill(p, '.home-hero textarea', 'Which deals are at risk?')
  await p.keyboard.press('Enter'); await p.keyboard.press('Enter')
  await until(p, () => /^#\/chat\/cht_/.test(location.hash))
  // Sending while a reply is pending, right as the chat opens: the textarea stays typeable (type-ahead), Send is disabled and
  // submit() refuses (ui.jsx Composer). Checked first, before any wait, so the 1.1 s reply cannot land in between.
  await p.waitForSelector('main .chat textarea', { timeout: 8000 }).catch(() => {})
  const pend = await p.evaluate(() => !!document.querySelector('main .agent-state-pending'))
  await fill(p, 'main .chat textarea', 'typed ahead'); await p.keyboard.press('Enter')
  const sendWhile = await p.evaluate(() => ({ pending: !!document.querySelector('main .agent-state-pending'), send: document.querySelector('main .chat button[aria-label="Send"]')?.disabled }))
  const replied = await until(p, () => !document.querySelector('main .agent-state-pending') && document.querySelectorAll('main .thread-col .answer').length > 0, null, 8000)
  const c1 = await chats(p)
  ok(`rel ${T}: double Enter on Home sends 1 chat with 1 ask`, c1.length === n0 + 1 && c1[0].messages.filter(m => m.role === 'user').length === 1, `${n0} -> ${c1.length}`)
  const idA = (await hash(p)).slice('#/chat/'.length)
  const u1 = c1.find(c => c.id === idA).messages.filter(m => m.role === 'user').length
  const kept = await p.evaluate(() => document.querySelector('main .chat textarea')?.value)
  ok(`rel ${T}: Enter while a reply is pending sends nothing, Send is disabled, the typed text is kept`, pend && (!sendWhile.pending || sendWhile.send === true) && replied && u1 === 1 && kept === 'typed ahead', `pending=${pend} after=${JSON.stringify(sendWhile)} replied=${replied} userLines=${u1} kept=${kept}`)
  await fill(p, 'main .chat textarea', '')
  // Double Enter in the chat's follow-up composer sends once.
  await fill(p, 'main .chat textarea', 'And which of them close this month?'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await wt(300)
  await until(p, () => !document.querySelector('main .agent-state-pending'), null, 8000)
  ok(`rel ${T}: double Enter on a follow-up sends 1 line`, (await chats(p)).find(c => c.id === idA).messages.filter(m => m.role === 'user').length === 2)
  // Two clicks on Send in the same tick send once (the Composer's sending guard).
  await fill(p, 'main .chat textarea', 'One more question')
  const clicked = await p.evaluate(() => { const b = document.querySelector('main .chat button[aria-label="Send"]'); if (!b) return false; b.click(); b.click(); return true })
  await wt(300); await until(p, () => !document.querySelector('main .agent-state-pending'), null, 8000)
  if (clicked) ok(`rel ${T}: 2 Send clicks in 1 tick send 1 line`, (await chats(p)).find(c => c.id === idA).messages.filter(m => m.role === 'user').length === 3)
  // Emoji and HTML text: rendered as text, nothing runs, no element injected.
  const EVIL = '🚀 Héllo 👋🏽 <script>window.__xss=1</script> <img src=x onerror="window.__xss=2"> <b>bold</b> & done'
  await go(p, '/home', 500); await fill(p, '.home-hero textarea', EVIL); await p.keyboard.press('Enter')
  await until(p, () => /^#\/chat\/cht_/.test(location.hash) && !!document.querySelector('main .thread-col .bubble')); await wt(1500)
  const x = await p.evaluate(() => { const bub = [...document.querySelectorAll('main .thread-col .bubble')].pop(); return { xss: window.__xss, text: bub?.textContent, inj: !!document.querySelector('main .thread-col script, main .thread-col img[src="x"], main .thread-col .bubble b'), h1: document.querySelector('main h1')?.textContent } })
  ok(`rel ${T}: emoji and <script> text render as text, nothing runs`, x.xss === undefined && x.text === EVIL && !x.inj, JSON.stringify(x))
  ok(`rel ${T}: the chat title keeps the emoji as text`, (x.h1 || '').startsWith('🚀 Héllo'), x.h1)
  const idB = (await hash(p)).slice('#/chat/'.length)
  // A 2,000 character ask, with words and as 1 unbroken token: sent whole, wraps, no sideways scroll.
  for (const [lab, text] of [['words', ('Please review the renewal risk on every account ').repeat(42).slice(0, 2000)], ['1 token', 'a'.repeat(2000)]]) {
    await go(p, '/home', 500); await fill(p, '.home-hero textarea', text); await p.keyboard.press('Enter')
    await until(p, () => /^#\/chat\/cht_/.test(location.hash) && !!document.querySelector('main .thread-col .bubble')); await wt(300)
    const g = await p.evaluate(() => { const m = document.querySelector('main.main'), bub = document.querySelector('main .thread-col .bubble'), h1 = document.querySelector('main h1'); return { len: bub.textContent.length, bubRight: Math.round(bub.getBoundingClientRect().right), h1Right: Math.round(h1.getBoundingClientRect().right), mainRight: Math.round(m.getBoundingClientRect().right), page: document.documentElement.scrollWidth > innerWidth + 1, main: m.scrollWidth > m.clientWidth + 1 } })
    const t = (await chats(p))[0].title
    ok(`rel ${T}: 2,000 char ask (${lab}) sent whole, wraps inside main, no sideways scroll`, g.len === 2000 && g.bubRight <= g.mainRight + 1 && g.h1Right <= g.mainRight + 1 && !g.page && !g.main, JSON.stringify(g))
    ok(`rel ${T}: 2,000 char ask (${lab}) titles the chat with at most 5 words`, t.split(/\s+/).length <= 5 && (lab === 'words' || t.length === 2000), `${t.length} chars`)
  }
  // Reload keeps the chat (raya_state_v1): same messages on /chat/<idA>.
  await go(p, '/chat/' + idA, 500)
  const before = await p.evaluate(() => document.querySelectorAll('main .thread-col .bubble, main .thread-col .answer').length)
  await p.reload({ waitUntil: 'networkidle0' }); await wt(600)
  const afterR = await p.evaluate(() => document.querySelectorAll('main .thread-col .bubble, main .thread-col .answer').length)
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).chats.some(c => c.id === location.hash.slice(7)))
  ok(`rel ${T}: reload keeps the chat`, before > 0 && afterR === before && stored, `${before} -> ${afterR}`)
  // Back and forward between 2 chats.
  await hashGo(p, '/chat/' + idB); await wt(200)
  const titleOf = async () => p.evaluate(() => document.querySelector('main h1')?.textContent)
  const tA = (await chats(p)).find(c => c.id === idA).title, tB = (await chats(p)).find(c => c.id === idB).title
  await p.goBack(); await wt(500); const back = [await hash(p), await titleOf()]
  await p.goForward(); await wt(500); const fwd = [await hash(p), await titleOf()]
  ok(`rel ${T}: Back and Forward between 2 chats show the right chat`, back[0] === '#/chat/' + idA && back[1] === tA && fwd[0] === '#/chat/' + idB && fwd[1] === tB, JSON.stringify({ back, fwd, tA, tB }))
  // A chat id that does not exist: the new-chat hero, 1 h1, a composer, no errors.
  const e0 = errs.length
  await go(p, '/chat/does-not-exist', 500)
  const miss = await p.evaluate(() => ({ h1: document.querySelectorAll('h1').length, composer: !!document.querySelector('main textarea'), text: document.querySelector('main')?.innerText.slice(0, 80) }))
  ok(`rel ${T}: /chat/does-not-exist shows a new chat, no crash`, errs.length === e0 && miss.h1 === 1 && miss.composer, JSON.stringify(miss))
  // An ask from the missing-chat page starts a real chat (a new id, not 'does-not-exist').
  await fill(p, 'main textarea', 'Prep me for my next meeting'); await p.keyboard.press('Enter')
  await until(p, () => /^#\/chat\/cht_/.test(location.hash))
  ok(`rel ${T}: an ask on a missing chat starts a new chat`, /^#\/chat\/cht_/.test(await hash(p)) && !(await chats(p)).some(c => c.id === 'does-not-exist'), await hash(p))
  await p.close()
}

// 5b. Deleting a chat that is open in the panel closes the panel; Undo brings the chat back. Also the panel's own reliability.
if (ONLY.includes('rel')) for (const kind of ['repeat', 'new']) {
  const p = await page(b, 1280, 900)
  if (kind === 'repeat') await fresh(p); else await newUser(p)
  await openPanel(p); await go(p, '/chats', 600)
  const n0 = (await chats(p)).length
  await p.focus('aside.side-chat textarea'); await p.keyboard.press('Enter'); await wt(300)
  ok(`panel rel ${kind}: an empty ask in the panel sends nothing`, (await chats(p)).length === n0 && (await st(p)).sideChat === 'new')
  await fill(p, 'aside.side-chat textarea', 'Delete me later 🗑️ <i>x</i>'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter')
  await until(p, () => !!document.querySelector('aside.side-chat .side-chat-thread .bubble'))
  const s = await st(p), id = s.sideChat, c = s.chats.find(x => x.id === id)
  ok(`panel rel ${kind}: double Enter in the panel sends 1 chat with 1 line`, s.chats.length === n0 + 1 && c?.messages.filter(m => m.role === 'user').length === 1, `${n0} -> ${s.chats.length}`)
  ok(`panel rel ${kind}: HTML in a panel ask renders as text`, await p.evaluate(() => !document.querySelector('aside.side-chat .bubble i') && /<i>x<\/i>/.test(document.querySelector('aside.side-chat .bubble')?.textContent || '')))
  const dis = await p.evaluate(() => !!document.querySelector('aside.side-chat .agent-state-pending') && document.querySelector('aside.side-chat button[aria-label="Send"]')?.disabled)
  await until(p, () => !document.querySelector('aside.side-chat .agent-state-pending'), null, 8000)
  ok(`panel rel ${kind}: the panel's Send is disabled while the reply is pending`, dis === true)
  // The chat appears in All chats while open in the panel; its row menu deletes it.
  await wt(300)
  const row = await p.evaluate(t => !![...document.querySelectorAll('.chat-list-title')].find(x => x.textContent.includes(t)), c.title)
  const menu = await p.evaluate(t => { const b = document.querySelector(`button[aria-label="${CSS.escape ? t.replace(/"/g, '\\"') : t}: chat options"]`); b?.click(); return !!b }, c.title)
  await wt(250)
  const del = await p.evaluate(() => { const m = [...document.querySelectorAll('[role="menuitem"]')].find(x => x.textContent.trim().startsWith('Delete')); m?.click(); return !!m })
  await wt(400)
  const after = await st(p)
  ok(`panel rel ${kind}: deleting the chat open in the panel closes the panel`, row && menu && del && !after.chats.some(x => x.id === id) && after.sideChat === null && !(await panelOpen(p)), `row=${row} menu=${menu} del=${del} sideChat=${after.sideChat}`)
  const undo = await p.evaluate(() => { const b = document.querySelector('.toast .toast-button'); b?.click(); return b?.textContent })
  await wt(300)
  ok(`panel rel ${kind}: Undo brings the deleted chat back`, undo === 'Undo' && (await chats(p)).some(x => x.id === id), undo)
  // Reload with the panel open on a chat keeps the panel and the chat.
  await openPanel(p, id); await p.reload({ waitUntil: 'networkidle0' }); await wt(600)
  ok(`panel rel ${kind}: reload keeps the panel open on the chat`, await p.evaluate(t => document.querySelector('aside.side-chat h2')?.textContent === t && !!document.querySelector('aside.side-chat .bubble'), c.title))
  // The panel open on a chat id that does not exist closes itself, no crash.
  const e0 = errs.length
  await openPanel(p, 'cht_does_not_exist'); await go(p, '/chats', 600)
  ok(`panel rel ${kind}: a missing chat id in the panel closes it, no errors`, !(await panelOpen(p)) && (await st(p)).sideChat === null && errs.length === e0)
  await p.close()
}

await done(b)
