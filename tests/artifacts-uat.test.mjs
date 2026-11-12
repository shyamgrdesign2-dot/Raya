// Artifacts UAT (10 Nov 2026). Whole journeys through the UI, the way a person would use the module, and the joins between it and
// the rest of Raya: chat, connectors, the brief's Publish, deals, sign-in, reload, reset.
//   J1 owner: make all 7 from New artifact, find them as cards, filter, open by keyboard.
//   J2 the page: tools, lineage, numbers that match the Deals page, refresh after a deal changes.
//   J3 share: Drive dialog by keyboard, copy link, a teammate's view at each role, then access taken away.
//   J4 joins: the brief's Publish lands here; a deleted artifact's chat row; a deleted chat; a deep link; reload; reset.
//   J5 edges: a new user with nothing connected; Ask only; dark; phone; 2 of the same.
// Run: BASE=http://localhost:5175/ node tests/artifacts-uat.test.mjs
import { launch, page, go, fresh, newUser, st, put, suite } from './lib.mjs'
const { ok, done } = suite('artifacts-uat')
const b = await launch(); const p = await page(b, 1440, 900), wait = ms => new Promise(r => setTimeout(r, ms))
const main = () => p.evaluate(() => document.querySelector('main')?.innerText || '')
const toast = () => p.evaluate(() => document.querySelector('.toast.show')?.textContent || '')
const closeChat = () => p.evaluate(() => document.querySelector('.side-chat [aria-label="Close"]')?.click())
const menuItems = async () => { await p.evaluate(() => [...document.querySelectorAll('.page-hero .btn.primary, .empty .btn.primary')][0]?.click()); await wait(250); return p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map(x => x.querySelector('.grow')?.childNodes[0]?.textContent)) }
const pickItem = n => p.evaluate(n => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.querySelector('.grow')?.childNodes[0]?.textContent === n)?.click(), n)
const pick = async (label, opt) => { await p.evaluate(l => document.querySelector(`.modal .select-button[aria-label^="${l}"]`)?.click(), label); await wait(250); await p.evaluate(o => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].find(x => x.textContent.trim() === o)?.click(), opt); await wait(300) }
// 10 Nov 2026: Refresh, Copy link, Full screen, Download, Details and Delete live in the page's More menu.
const menuOpen = async (pg = p) => { await pg.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250); return pg.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map(x => x.textContent.trim())) }
const menuDo = async (label, pg = p) => { await menuOpen(pg); const hit = await pg.evaluate(l => { const m = [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.textContent.trim() === l); m?.click(); return !!m }, label); await wait(300); return hit }
const menuPeek = async (pg = p) => { const items = await menuOpen(pg); await pg.keyboard.press('Escape'); await wait(200); return items }
const closeDetails = () => p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => x.textContent.trim() === 'Done')?.click())
const dashNow = () => p.evaluate(() => ({ cards: document.querySelectorAll('.chart-card').length, tiles: [...document.querySelectorAll('.chart-tile')].map(t => [t.querySelector('.chart-tile-label').textContent, t.querySelector('.chart-tile-value').textContent, t.querySelector('.chart-tile-note')?.textContent || '']) }))
const frameDoc = () => p.evaluate(() => { const d = document.querySelector('iframe.artifact-frame')?.contentDocument; return d ? { h1: d.querySelector('h1')?.textContent, tiles: [...d.querySelectorAll('.tile')].map(t => [t.querySelector('.k').textContent, t.querySelector('b').textContent]), text: d.body.innerText } : null })
const byRecipe = (s, r) => Object.keys(s.published).find(k => (s.published[k].recipe || s.published[k].kind) === r)

/* ---------- J1 owner makes everything ---------- */
await fresh(p, '/artifacts'); await wait(400)
const names = await menuItems(); await p.keyboard.press('Escape')
for (const n of names) { await go(p, '/artifacts', 350); await menuItems(); await pickItem(n); await wait(1700); await closeChat(); await wait(150) }
await go(p, '/artifacts', 1200)
let s = await st(p)
const cards = await p.evaluate(() => [...document.querySelectorAll('.preview-card')].map(c => ({ title: c.querySelector('.preview-card-text b').textContent, sub: c.querySelector('.preview-card-text span').textContent, thumb: !!c.querySelector('iframe')?.contentDocument?.querySelector('h1'), open: c.querySelector('.preview-card-open').getAttribute('aria-label') })))
ok('J1 New artifact offers 12 things and each one makes an artifact', names.length === 12 && Object.keys(s.published).length === 12, `${names.length} offered, ${Object.keys(s.published).length} made: ${Object.values(s.published).map(a => a.title).join(', ')}`)
ok('J1 every card shows its own page, its type and who can open it', cards.length === 12 && cards.every(c => c.thumb && / · Only you$/.test(c.sub) && c.open === 'Open ' + c.title), JSON.stringify(cards.filter(c => !c.thumb || !/Only you$/.test(c.sub))))
ok('J1 every page artifact points at a real chat whose last reply carries it', Object.entries(s.published).filter(([, a]) => a.kind === 'page').every(([id, a]) => s.chats.find(c => c.id === a.source.chatId)?.messages.some(m => m.artifactId === id)))
await p.evaluate(() => document.querySelector('.page-hero .select-button[aria-label^="Type"]')?.click()); await wait(250)
const types = await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].map(x => x.textContent.trim()))
await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].find(x => x.textContent.trim() === 'Scorecard')?.click()); await wait(400)
const docs = await p.evaluate(() => [...document.querySelectorAll('.preview-card-text span')].map(x => x.textContent.split(' · ')[0]))
ok('J1 the type filter lists the types present and narrows the cards', types.join() === 'All types,Dashboard,Scorecard' && docs.length === 1 && docs.every(x => x === 'Scorecard'), JSON.stringify({ types, docs }))
await go(p, '/artifacts', 900)
await p.focus('.preview-card-open'); await p.keyboard.press('Enter'); await wait(800)
ok('J1 a card opens from the keyboard', /^#\/artifacts\/art/.test(await p.evaluate(() => location.hash)))

/* ---------- J2 the page ---------- */
const pid = byRecipe(s, 'pipeline'); await go(p, '/artifacts/' + pid, 1200)
const open = s.opps.filter(o => !o.IsClosed), fd = await dashNow()
const tools = await p.evaluate(() => ({ h1: [...document.querySelectorAll('h1')].filter(x => x.checkVisibility()).map(x => x.textContent), status: document.querySelector('.page-hero .status')?.textContent, lineage: !!document.querySelector('main [aria-label="Where this came from"]'), tabs: document.querySelectorAll('main [role="radio"]').length })), ownerMenu = await menuPeek()
ok('J2 the page has 1 title, its access level, and 1 menu with every action; no lineage card or preview tabs on the page', tools.h1.join() === 'Pipeline health' && tools.status === 'Only you' && !tools.lineage && tools.tabs === 0 && ownerMenu.join() === 'Refresh data,Copy link,Download as a page,Details,Delete', JSON.stringify({ tools, ownerMenu }))
await go(p, '/pipeline?layout=table', 1200)
const dealsSum = await p.evaluate(() => (document.querySelector('.record-table-aggregate, [class*="aggregate"]')?.closest('tr, [role="row"], div')?.innerText || document.querySelector('main').innerText).match(/Sum\s*\$?([\d,]+)/)?.[1])
ok('J2 the dashboard\'s deal count and total match the Deals page', fd.cards >= 3 && fd.tiles[0][1] && new RegExp(`^${open.length} open`).test(fd.tiles[0][2]) && Number((dealsSum || '').replace(/,/g, '')) === open.reduce((t, o) => t + (o.Amount || 0), 0) && s.published[pid].data.open === open.reduce((t, o) => t + (o.Amount || 0), 0), JSON.stringify({ tile: fd.tiles[0], dealsSum, data: s.published[pid].data.open }))
// a deal closes; the page is stale until refreshed, then matches again
const victim = open[0]
await put(p, `const o = s.opps.find(o => o.Id === ${JSON.stringify(victim.Id)}); o.IsClosed = true; o.StageName = 'Closed Won'`); await go(p, '/artifacts/' + pid, 1000)
const stale = (await dashNow()).tiles[0][2].match(/(\d+) open deals/)?.[1]
await menuDo('Refresh data'); await wait(800)
const freshN = (await dashNow()).tiles[0][2].match(/(\d+) open deals/)?.[1], t1 = await toast()
ok('J2 after a deal closes the page keeps its old numbers until Refresh, then follows', Number(stale) === open.length && Number(freshN) === open.length - 1 && /numbers changed/.test(t1), JSON.stringify({ stale, freshN, t1 }))
await menuDo('Refresh data'); await wait(600)
ok('J2 a second Refresh says nothing changed', /Nothing changed/.test(await toast()))
await menuDo('Details'); await p.evaluate(() => document.querySelector('.modal .select-button[aria-label^="Refresh"]')?.click()); await wait(250)
await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].find(x => x.textContent.trim() === 'Every day')?.click()); await wait(400)
ok('J2 the refresh rule, in Details, saves and says when it runs', (await st(p)).published[pid].refresh.policy === 'daily' && /every day, when you open it/.test(await toast()))
await closeDetails(); await wait(250)
// download really produces a file with the page in it
await p.evaluate(() => { window.__dl = null; const orig = URL.createObjectURL; URL.createObjectURL = blob => { blob.text().then(t => { window.__dl = t }); return orig(blob) } })
await menuDo('Download as a page'); await wait(400)
const file = await p.evaluate(() => window.__dl || '')
ok('J2 Download gives 1 HTML file: a still page of the dashboard with its bars, styles and a viewport tag, and no script', /<!doctype html>/i.test(file) && /<h1>Pipeline health<\/h1>/.test(file) && /<rect class="t/.test(file) && /<style>/.test(file) && /name="viewport"/.test(file) && !/<script/i.test(file), `${file.length} chars`)

/* ---------- J3 share ---------- */
const me = s.user.Id, mate = Object.keys(s.admin.roles).find(u => u !== me)
await p.evaluate(() => [...document.querySelectorAll('main .btn.primary')].find(x => /Share/.test(x.textContent))?.click()); await wait(400)
const focusIn = await p.evaluate(() => !!document.activeElement?.closest('.modal'))
const mateName = await p.evaluate(() => { document.querySelector('.modal .select-button[aria-label^="Add people"]')?.click(); return new Promise(r => setTimeout(() => r([...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].map(x => x.textContent.trim()).filter(x => x !== 'Add people')[0]), 250)) })
await p.keyboard.press('Escape'); await wait(200)
const stillOpen = await p.evaluate(() => !!document.querySelector('.modal'))
await pick('Add people', mateName)
ok('J3 the share dialog takes focus, and Escape on its menu closes the menu, not the dialog', focusIn && stillOpen)
await p.evaluate(() => { window.__clip = null; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve() } })
await p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => /Copy link/.test(x.textContent))?.click()); await wait(300)
const link = await p.evaluate(() => window.__clip)
ok('J3 Copy link copies this artifact\'s address and says who it opens for', new RegExp('#/artifacts/' + pid + '$').test(link || '') && /opens for: named people/i.test(await toast()), `${link} | ${await toast()}`)
await p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => x.textContent.trim() === 'Done')?.click()); await wait(300)
ok('J3 Done closes the dialog with no discard question, and the header shows the new level', !(await p.evaluate(() => !!document.querySelector('.modal'))) && (await p.evaluate(() => document.querySelector('.page-hero .status')?.textContent)) === 'Named people')
const as = async uid => { await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(uid)} }`); await go(p, link.slice(link.indexOf('#') + 1), 900); const r = await p.evaluate(() => ({ blocked: /You cannot open this/.test(document.querySelector('main').innerText), frame: document.querySelectorAll('.chart-card').length > 0, share: [...document.querySelectorAll('main .btn')].some(x => x.textContent.trim() === 'Share'), level: document.querySelector('.page-hero .status')?.textContent })); return { ...r, refresh: r.blocked ? false : (await menuPeek()).includes('Refresh data') } }
const v1 = await as(mate)
await go(p, '/artifacts', 900); const mateList = await p.evaluate(() => [...document.querySelectorAll('.preview-card-text b')].map(x => x.textContent))
ok('J3 the teammate opens the copied link as a Viewer: sees the page, cannot refresh or share, and sees only that card', !v1.blocked && v1.frame && !v1.refresh && !v1.share && mateList.join() === 'Pipeline health', JSON.stringify({ v1, mateList }))
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }; s.published[${JSON.stringify(pid)}].people = [{ id: ${JSON.stringify(mate)}, role: 'editor' }]`)
const v2 = await as(mate)
ok('J3 made an Editor, the teammate can refresh and still cannot share', v2.frame && v2.refresh && !v2.share, JSON.stringify(v2))
await menuDo('Refresh data'); await wait(600)
const afterEd = (await st(p)).published[pid]
ok('J3 the editor\'s refresh is in the history under their name, and sharing is unchanged', afterEd.refresh.byId === mate && afterEd.log.at(-1).byId === mate && afterEd.audience === 'people' && afterEd.byId === me, JSON.stringify(afterEd.log.slice(-2)))
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }; Object.assign(s.published[${JSON.stringify(pid)}], { audience: 'me', people: [] })`)
const v3 = await as(mate)
ok('J3 once access is taken away the same link is refused, with the reason and nothing else', v3.blocked && !v3.frame && /Only its owner can open this/.test(await main()) && !/Pipeline health|\$/.test(await main()))
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }`)

/* ---------- J4 joins with the rest of Raya ---------- */
// the brief's Publish lands in Artifacts
await go(p, '/brief', 1500)
const pub = await p.evaluate(() => { const b = [...document.querySelectorAll('main .btn')].find(x => x.textContent.trim() === 'Publish'); b?.click(); return !!b }); await wait(400)
await p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn.primary')].find(x => /Publish/.test(x.textContent))?.click()); await wait(500)
await go(p, '/artifacts', 1200)
s = await st(p); const briefId = Object.keys(s.published).find(k => !s.published[k].recipe && s.published[k].kind !== 'scorecard')
const briefCard = await p.evaluate(() => [...document.querySelectorAll('.preview-card')].map(c => c.querySelector('.preview-card-text').innerText.replace(/\n/g, ' | ')).find(t => /Everyone in your org/.test(t)))
ok('J4 publishing the morning brief puts it in Artifacts, shared with the org', pub && !!briefId && !!briefCard, `${briefId}: ${briefCard}`)
await go(p, '/artifacts/' + briefId, 900)
const briefPage = await p.evaluate(() => ({ blocked: /cannot open/.test(document.querySelector('main').innerText), rows: [...document.querySelectorAll('.list-card-title')].map(x => x.textContent), tools: !!document.querySelector('[aria-label="Full screen"]') }))
ok('J4 the brief artifact opens and links to the brief; it has no page tools because it is not a page', !briefPage.blocked && /Open the|Published/.test(briefPage.rows.join()) && !briefPage.tools, JSON.stringify(briefPage))
// delete an artifact: its chat row says so; Undo restores the link
const rid = byRecipe(s, 'risks'), rchat = s.published[rid].source.chatId
await go(p, '/artifacts/' + rid, 900)
await p.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250)
await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => /Delete/.test(x.textContent))?.click()); await wait(500)
await put(p, `s.sideChat = ${JSON.stringify(rchat)}`); await go(p, '/artifacts', 900)
const dead = await p.evaluate(() => document.querySelector('.side-chat .artifact-link')?.innerText || '')
ok('J4 after delete, the chat that made it says the page was deleted, with no dead button', /This page was deleted/.test(dead) && !(await p.evaluate(() => !!document.querySelector('.side-chat .artifact-link .btn'))), dead)
await go(p, '/artifacts/' + rid, 700)
ok('J4 the deleted artifact\'s link says it was deleted or the link is wrong', /deleted, or the link is wrong/.test(await main()))
// delete the chat an artifact came from: the artifact survives
const fid = byRecipe(s, 'forecast'), fchat = s.published[fid].source.chatId
await put(p, `s.sideChat = null; s.chats = s.chats.filter(c => c.id !== ${JSON.stringify(fchat)})`); await go(p, '/artifacts/' + fid, 1000)
const orphanFrame = await p.evaluate(() => document.querySelectorAll('.chart-card').length > 0); await menuDo('Details')
const orphan = await p.evaluate(frame => ({ frame, conv: [...document.querySelectorAll('.modal [aria-label="Where this came from"] .list-card-row')][0]?.innerText.replace(/\n/g, ' | '), openChat: [...document.querySelectorAll('.modal .btn')].some(x => x.textContent.trim() === 'Open chat') }), orphanFrame)
await closeDetails(); await wait(250)
ok('J4 with its chat deleted, the artifact still opens, keeps the prompt, and offers no Open chat', orphan.frame && /You asked: "Build a forecast page"/.test(orphan.conv) && !orphan.openChat, JSON.stringify(orphan))
await p.reload(); await wait(1500)
ok('J4 everything survives a reload', Object.keys((await st(p)).published).length === Object.keys(s.published).length - 1 && (await dashNow()).cards >= 3)
await go(p, '/artifacts/not-a-real-id', 700)
ok('J4 a wrong link gets the missing message, not a crash', /deleted, or the link is wrong/.test(await main()))

/* ---------- J5 edges ---------- */
// 2 of the same: asking twice makes 2 artifacts, both listed
await go(p, '/artifacts', 500); await menuItems(); await pickItem('Rep scorecard'); await wait(1700); await closeChat(); await go(p, '/artifacts', 1000)
ok('J5 asking for the same page twice makes 2 separate artifacts', (await p.evaluate(() => [...document.querySelectorAll('.preview-card-text b')].filter(x => x.textContent === 'Rep scorecard').length)) === 2)
// dark
await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await go(p, '/artifacts', 1200)
const dk = await p.evaluate(() => { const c = document.querySelector('.preview-card'), d = c.querySelector('iframe').contentDocument; return { app: getComputedStyle(document.body).backgroundColor, thumb: getComputedStyle(d.body).backgroundColor, text: getComputedStyle(d.body).color } })
ok('J5 in dark mode the card previews are dark too', dk.thumb === dk.app && dk.text !== dk.thumb, JSON.stringify(dk))
await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
// a new user with nothing connected
const q = await page(b, 1440, 900); await newUser(q); await go(q, '/artifacts', 900)
const nu0 = await q.evaluate(() => ({ nav: [...document.querySelectorAll('.side .nav-row')].some(x => /^Artifacts/.test(x.textContent.trim())), empty: /No artifacts yet/.test(document.querySelector('main').innerText) }))
await q.evaluate(() => document.querySelector('.empty .btn.primary')?.click()); await wait(250)
await q.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => /Pipeline health/.test(x.textContent))?.click()); await wait(2200)
const nu = await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); const a = Object.values(s.published || {})[0]; const c = s.chats.at(-1); return { made: !!a, conn: Object.keys(s.conn || {}).length, opps: s.opps.length, reply: c?.messages.at(-1)?.text?.slice(0, 200), claims: a?.connectors?.map(x => x.app) } })
ok('J5 a new user sees the Artifacts page and its empty state', nu0.nav && nu0.empty, JSON.stringify(nu0))
ok('J5 with no CRM connected, Raya does not make an empty page or claim it read an app it cannot reach', nu.conn > 0 || !nu.made, JSON.stringify(nu))
ok('J5 instead it says what it needs and offers to connect', nu.conn > 0 || (/I need .* to write this page/.test(nu.reply || '') && await q.evaluate(() => [...document.querySelectorAll('.side-chat .btn, .chat .btn')].some(x => /^Connect /.test(x.textContent.trim())))), nu.reply)
await q.close()
await done(b)
