// Artifacts from a conversation (10 Nov 2026, src/artifacts.js). The whole chain, in the browser:
//   conversation: an ask in chat that matches a recipe gets an artifact back, private; Ask only never makes one;
//   connectors:   the apps it read are on the artifact; a missing connector blocks refresh and names the app;
//   artifact:     an interactive dashboard on its page; a still page of it, in a sandboxed frame with no scripts, on its card;
//   refresh:      the recipe runs again and the numbers move with the data; a due daily one refreshes when its owner opens it;
//   sharing:      a shared one opens for a teammate, by role; a newer format is refused.
// Run: BASE=http://localhost:5175/ node tests/artifact-pages.test.mjs
import { launch, page, go, fresh, st, put, suite } from './lib.mjs'
const { ok, done } = suite('artifact-pages')
const b = await launch(); const p = await page(b, 1440, 900), wait = ms => new Promise(r => setTimeout(r, ms))
await fresh(p, '/artifacts'); await wait(400)
const newArtifact = async name => { await p.evaluate(() => [...document.querySelectorAll('.page-hero .btn.primary, .empty .btn.primary')][0]?.click()); await wait(250); await p.evaluate(n => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.querySelector('.grow')?.childNodes[0]?.textContent === n)?.click(), name) }
const menuOpen = async (pg = p) => { await pg.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250); return pg.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map(x => x.textContent.trim())) }
const menuDo = async label => { await menuOpen(); const hit = await p.evaluate(l => { const m = [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.textContent.trim() === l); m?.click(); return !!m }, label); await wait(300); return hit }
const menuPeek = async () => { const items = await menuOpen(); await p.keyboard.press('Escape'); await wait(200); return items }
const closeDetails = () => p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => x.textContent.trim() === 'Done')?.click())
const dash = (pg = p) => pg.evaluate(() => ({ tiles: Object.fromEntries([...document.querySelectorAll('.chart-tile')].map(t => [t.querySelector('.chart-tile-label').textContent, t.querySelector('.chart-tile-value').textContent])), cards: document.querySelectorAll('.chart-card').length, frame: !!document.querySelector('main iframe'), lineage: !!document.querySelector('main [aria-label="Where this came from"]'), switches: [...document.querySelectorAll('main [role="radio"]')].map(x => x.textContent.trim()), text: document.querySelector('main').innerText, injected: document.querySelectorAll('main img[src="x"], main script').length, sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }))
const thumb = (pg = p) => pg.evaluate(() => { const f = document.querySelector('.preview-card iframe'), d = f?.contentDocument; if (!d) return null; const cs = e => { const el = d.querySelector(e); if (!el) return null; const c = getComputedStyle(el); return Math.round(parseFloat(c.fontSize)) + '/' + Math.round(parseFloat(c.lineHeight)) + '/' + c.fontWeight }
  return { sandbox: f.getAttribute('sandbox'), scripts: d.querySelectorAll('script').length, handlers: [...d.querySelectorAll('*')].filter(e => [...e.attributes].some(a => /^on/i.test(a.name))).length, imgs: d.querySelectorAll('img').length, h1: d.querySelector('h1')?.textContent, font: getComputedStyle(d.body).fontFamily, bg: getComputedStyle(d.body).backgroundColor, rects: d.querySelectorAll('.bar rect').length, scale: { h1: cs('h1'), h2: cs('h2'), tile: cs('.tile b'), k: cs('.tile .k'), bn: cs('.bn') } } })

// Conversation: the ask goes to chat; the reply carries the artifact.
await newArtifact('Account brief'); await wait(2500)
let s = await st(p); const id = Object.keys(s.published || {})[0], a = s.published[id], chat = s.chats.find(c => c.id === a?.source?.chatId)
ok('an ask in chat makes an artifact, private, linked to that chat and prompt', !!a && a.kind === 'page' && a.recipe === 'account' && a.audience === 'me' && !!chat && /account brief for Acme/i.test(a.source.prompt) && chat.messages.at(-1).artifactId === id, JSON.stringify({ kind: a?.kind, src: a?.source }))
ok('the reply shows it by name with Open', /Account brief: Acme Corp/.test(await p.evaluate(() => document.querySelector('.artifact-link')?.innerText || '')))
ok('it records the connectors it read and a format version', a.v === 3 && a.connectors.map(c => c.need).join() === 'crm,calendar' && a.connectors.every(c => !!c.app), JSON.stringify(a.connectors))
await p.evaluate(() => document.querySelector('.artifact-link .btn')?.click()); await wait(1400)
const d0 = await dash()
ok('its page is an interactive dashboard: tiles and chart cards, drawn in the app, not a frame', d0.cards >= 3 && Object.keys(d0.tiles).length >= 3 && !d0.frame, JSON.stringify({ cards: d0.cards, tiles: d0.tiles, frame: d0.frame }))
ok('the page shows the dashboard only: no lineage card and no view switches', !d0.lineage && d0.switches.length === 0, JSON.stringify({ lineage: d0.lineage, switches: d0.switches }))
await menuDo('Details')
const lineage = await p.evaluate(() => [...document.querySelectorAll('.modal [aria-label="Where this came from"] .list-card-row')].map(r => r.querySelector('.list-card-title').textContent))
ok('Details, from the menu, shows Conversation, Read from, Data, Sharing, Record, History', lineage.join() === 'Conversation,Read from,Data,Sharing,Record,History', lineage.join())
await closeDetails(); await wait(250)

// The card preview: a still page in a sandboxed frame.
await go(p, '/artifacts', 1500); const t0 = await thumb()
ok('the card shows a still page in a sandboxed frame with no scripts and no event handlers', !!t0 && t0.sandbox === 'allow-same-origin' && t0.scripts === 0 && t0.handlers === 0 && t0.h1 === 'Account brief: Acme Corp' && t0.rects >= 1, JSON.stringify(t0))
ok('text in the frame is in the app typeface and on the type scale: 20/28, 16/24 and 12/16', /Plus Jakarta Sans/.test(t0.font) && t0.scale.h1 === '20/28/600' && t0.scale.h2 === '16/24/600' && t0.scale.tile === '20/28/600' && t0.scale.k === '12/16/400' && t0.scale.bn === '12/16/400', JSON.stringify(t0.scale))

// Text a person typed cannot become markup, in the dashboard or in the frame.
await put(p, `const o = s.opps.find(o => o.AccountId === ${JSON.stringify(a.args.accountId)} && !o.IsClosed); o.Name = '<img src=x onerror=alert(1)><script>1</script>' + o.Name; o.Amount = (o.Amount || 0) + 100000`)
await go(p, '/artifacts/' + id, 900); await menuDo('Refresh data'); await wait(600)
s = await st(p); const a2 = s.published[id], d2 = await dash()
ok('Refresh runs the recipe again and the numbers follow the data', a2.refresh.runs === 2 && a2.data.open === a.data.open + 100000 && d2.tiles['Open pipeline'] !== d0.tiles['Open pipeline'], JSON.stringify({ runs: a2.refresh.runs, was: d0.tiles['Open pipeline'], now: d2.tiles['Open pipeline'] }))
await go(p, '/artifacts', 1500); const t2 = await thumb()
ok('a deal name with markup is shown as text: no script, image or handler in the dashboard or the frame', d2.injected === 0 && /<img src=x/.test(d2.text) && t2.scripts === 0 && t2.handlers === 0 && t2.imgs === 0, JSON.stringify({ injected: d2.injected, t2: { s: t2.scripts, h: t2.handlers, i: t2.imgs } }))
ok('the history names who refreshed', a2.log.map(x => x.what).join('|') === 'made|refreshed, data changed' && a2.refresh.byId === s.user.Id, JSON.stringify(a2.log))

// A daily one that is due refreshes when its owner opens it.
await put(p, `const x = s.published[${JSON.stringify(id)}]; x.refresh = { ...x.refresh, policy: 'daily', lastAt: new Date(Date.now() - 2 * 864e5).toISOString() }`)
await go(p, '/artifacts/' + id, 900); s = await st(p)
ok('a daily artifact that is due refreshes on open', s.published[id].refresh.runs === 3 && Date.now() - Date.parse(s.published[id].refresh.lastAt) < 60000, JSON.stringify(s.published[id].refresh))

// Connectors: with the CRM gone, refresh is refused and says which app.
const conn = JSON.stringify(s.conn)
await put(p, `for (const k of Object.keys(s.conn)) if (${JSON.stringify(a.connectors[0].app)} === k) delete s.conn[k]`); await go(p, '/artifacts/' + id, 700)
await menuDo('Refresh data'); await wait(300)
const toast = await p.evaluate(() => document.querySelector('.toast.show')?.textContent || ''), runs = (await st(p)).published[id].refresh.runs
ok('a missing connector blocks refresh, names the app, and keeps the last dashboard', new RegExp('Connect ' + a.connectors[0].app).test(toast) && runs === 3 && (await dash()).cards >= 3, toast)
await put(p, `s.conn = ${conn}`)

// Sharing: a teammate opens an org artifact, by role. A newer format is refused.
const me = s.user.Id, mate = Object.keys(s.admin.roles).find(u => u !== me)
await put(p, `s.published[${JSON.stringify(id)}].audience = 'org'; s.user = { ...s.user, Id: ${JSON.stringify(mate)} }`); await go(p, '/artifacts/' + id, 900)
const mateDash = await dash(), mateShare = await p.evaluate(() => [...document.querySelectorAll('main .btn')].some(x => x.textContent.trim() === 'Share')), mateMenu = await menuPeek()
ok('a teammate who is a Viewer gets the dashboard; their menu has no Refresh, Download or Delete, and there is no Share', mateDash.cards >= 3 && !mateShare && mateMenu.join() === 'Copy link,Details', JSON.stringify({ cards: mateDash.cards, mateShare, mateMenu }))
await put(p, `s.published[${JSON.stringify(id)}].orgRole = 'editor'`); await go(p, '/artifacts/' + id, 900)
const edMenu = await menuPeek(), edShare = await p.evaluate(() => [...document.querySelectorAll('main .btn')].some(x => x.textContent.trim() === 'Share'))
ok('an Editor can refresh and download, and still cannot re-share or delete', edMenu.join() === 'Refresh data,Copy link,Download as a page,Details' && !edShare, JSON.stringify({ edMenu, edShare }))
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }; s.published[${JSON.stringify(id)}].v = 99`); await go(p, '/artifacts/' + id, 700)
ok('an artifact saved in a newer format is refused with a reason', /newer version of Raya/.test(await p.evaluate(() => document.querySelector('main')?.innerText || '')) && (await dash()).cards === 0)
await put(p, `s.published[${JSON.stringify(id)}].v = 2`)

// Dark: the dashboard and the card's frame follow the app.
await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await go(p, '/artifacts', 1500)
const dk = await thumb(), appBg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor)
ok('in dark mode the card\'s frame takes the app\'s colours', dk.bg === appBg && dk.bg !== t0.bg, JSON.stringify({ frame: dk.bg, app: appBg }))
await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])

// Phone: no sideways scroll; cards stack; the list is cards with 1 button each.
const q = await page(b, 390, 844); await go(q, '/artifacts/' + id, 1500)
const ph = await dash(q), cols = await q.evaluate(() => getComputedStyle(document.querySelector('.chart-grid')).gridTemplateColumns.split(' ').length)
await go(q, '/artifacts', 1200)
const cards = await q.evaluate(() => ({ n: document.querySelectorAll('.preview-card').length, sideways: document.scrollingElement.scrollWidth > innerWidth + 1, thumb: !!document.querySelector('.preview-card iframe[sandbox]'), label: document.querySelector('.preview-card-open')?.getAttribute('aria-label') }))
ok('on a phone the dashboard has no sideways scroll and its charts stack in 1 column', !ph.sideways && ph.cards >= 3 && cols === 1, JSON.stringify({ sideways: ph.sideways, cards: ph.cards, cols }))
ok('the list is cards that show each artifact, 1 button per card', cards.n === 1 && !cards.sideways && cards.thumb && /^Open Account brief/.test(cards.label), JSON.stringify(cards))
await q.close()

// Ask only never makes an artifact.
await fresh(p, '/home'); await wait(400)
const n0 = Object.keys((await st(p)).published || {}).length
await p.evaluate(() => document.querySelector('.composer .mode-pill')?.click()); await wait(250)
await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role^="menuitem"]')].find(x => /^Ask/.test(x.textContent.trim()))?.click()); await wait(250)
await p.type('.composer textarea', 'Show me pipeline health'); await p.keyboard.press('Enter'); await wait(2500)
ok('Ask only makes no artifact', Object.keys((await st(p)).published || {}).length === n0)
await done(b)
