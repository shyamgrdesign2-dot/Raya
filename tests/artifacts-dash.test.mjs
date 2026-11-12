// Dashboard artifacts (10 Nov 2026, components/Charts.jsx, src/artifacts.js). 5 interactive dashboards, each an artifact made from
// a conversation: marketing effectiveness, inbound funnel, outbound funnel, pipeline velocity, sales team.
// Checks: every number is the state's own (nothing invented); the charts are interactive (hover readout, filter, table view,
// keyboard); they follow the chart rules (1 data hue, bars 20px, legend only for 2 series, text in text tokens); dark and phone.
// Run: BASE=http://localhost:5175/ node tests/artifacts-dash.test.mjs
import { launch, page, go, fresh, st, put, suite } from './lib.mjs'
const { ok, done } = suite('artifacts-dash')
const b = await launch(); const p = await page(b, 1440, 900), wait = ms => new Promise(r => setTimeout(r, ms))
await fresh(p, '/artifacts'); await wait(400)
const NAMES = ['Marketing effectiveness', 'Inbound funnel', 'Outbound funnel', 'Pipeline velocity', 'Sales team']
// 10 Nov 2026: Refresh, Copy link, Full screen, Download, Details and Delete live in the page's More menu.
const menuOpen = async (pg = p) => { await pg.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250); return pg.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map(x => x.textContent.trim())) }
const menuDo = async (label, pg = p) => { await menuOpen(pg); const hit = await pg.evaluate(l => { const m = [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.textContent.trim() === l); m?.click(); return !!m }, label); await wait(300); return hit }
const menuPeek = async (pg = p) => { const items = await menuOpen(pg); await pg.keyboard.press('Escape'); await wait(200); return items }
const closeDetails = () => p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => x.textContent.trim() === 'Done')?.click())
const menu = async () => { await p.evaluate(() => [...document.querySelectorAll('.page-hero .btn.primary, .empty .btn.primary')][0]?.click()); await wait(250) }
await menu()
const heads = await p.evaluate(() => [...document.querySelectorAll('[role="menu"] .menu-label')].map(x => x.textContent)); await p.keyboard.press('Escape')
for (const n of NAMES) { await go(p, '/artifacts', 350); await menu(); await p.evaluate(n => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.querySelector('.grow')?.childNodes[0]?.textContent === n)?.click(), n); await wait(1700); await p.evaluate(() => document.querySelector('.side-chat [aria-label="Close"]')?.click()) }
let s = await st(p)
const idOf = r => Object.keys(s.published).find(k => s.published[k].recipe === r)
const read = () => p.evaluate(() => ({ tiles: Object.fromEntries([...document.querySelectorAll('.chart-tile')].map(t => [t.querySelector('.chart-tile-label').textContent, t.querySelector('.chart-tile-value').textContent])), charts: [...document.querySelectorAll('.chart-card')].map(c => ({ title: c.querySelector('h3').textContent, bars: c.querySelectorAll('.recharts-bar-rectangle').length, names: [...c.querySelectorAll('.chart-tick')].map(x => x.textContent), legend: [...c.querySelectorAll('.chart-legend-item')].map(x => x.textContent), values: [...c.querySelectorAll('.chart-value')].map(x => x.textContent) })), frame: !!document.querySelector('iframe.artifact-frame'), sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }))
const money = n => { const v = Math.abs(n); return v >= 1e6 ? '$' + (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'K' : '$' + v }
const open = s.opps.filter(o => !o.IsClosed), sum = l => l.reduce((t, o) => t + (o.Amount || 0), 0)
ok('New artifact is 1 list (every artifact is a dashboard), and each ask makes one', heads.length === 0 && NAMES.every(n => Object.values(s.published).some(a => a.title === n && a.kind === 'page')), JSON.stringify({ heads, made: Object.values(s.published).map(a => a.title) }))
ok('the chat says it made an interactive dashboard', s.chats.some(c => /as an interactive dashboard/.test(c.messages.at(-1).text || '')))

// Marketing: the numbers are the deals' own.
await go(p, '/artifacts/' + idOf('marketing'), 1500); let m = await read()
const bySrc = Object.entries(open.reduce((t, o) => ({ ...t, [o.LeadSource]: (t[o.LeadSource] || 0) + (o.Amount || 0) }), {})).sort((x, y) => y[1] - x[1])
ok('marketing: a live dashboard, not a frame; open pipeline and top source match the deals', !m.frame && m.tiles['Open pipeline'] === money(sum(open)) && m.tiles['Top source by pipeline'] === bySrc[0][0], JSON.stringify(m.tiles))
ok('marketing: pipeline by source is ranked, 1 bar per source, each labelled with its amount', m.charts[0].bars === bySrc.length && m.charts[0].names.join() === bySrc.map(x => x[0]).join() && m.charts[0].values.join() === bySrc.map(x => money(x[1])).join(), JSON.stringify(m.charts[0]))
ok('marketing: the won and lost chart has its legend; the by-source chart lists every source, A to Z', m.charts.find(c => c.title === 'Closed deals by lead source').legend.join() === 'Won,Lost' && m.charts[0].legend.join() === [...bySrc.map(x => x[0])].sort().join(), JSON.stringify(m.charts.map(c => c.legend)))
// hover readout
const bar = await p.evaluate(() => { const r = document.querySelector('.chart-card .recharts-bar-rectangle').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
await p.mouse.move(bar.x, bar.y); await wait(350)
const tip = await p.evaluate(() => document.querySelector('.chart-tip')?.innerText.replace(/\n+/g, ' | ') || '')
ok('hover on a bar shows the category, the value first, and the row note', new RegExp(`^${bySrc[0][0]} \\| .*\\${money(bySrc[0][1])}.*open deal`).test(tip), tip)
await p.mouse.move(5, 5)
// No view switch: the dashboard is the view (Mothi, 10 Nov 2026: "can we remove this too").
const kinds = await p.evaluate(() => ({ switches: [...document.querySelectorAll('main [role="radio"]')].map(x => x.textContent.trim()), heat: document.querySelectorAll('.chart-heat').length, cols: [...document.querySelectorAll('.chart-card')].filter(c => /Win rate by lead source/.test(c.textContent)).length, cards: document.querySelectorAll('.chart-card').length }))
ok('no Charts or Table switch; the dashboard has 4 charts of more than 1 kind (bars, columns, a heat grid)', kinds.switches.length === 0 && kinds.cards === 4 && kinds.heat === 1 && kinds.cols === 1, JSON.stringify(kinds))

// Funnels: agent counts, straight from state.
for (const kind of ['inbound', 'outbound']) {
  const c = s.agents.filter(a => a.kind === kind).reduce((t, a) => ({ p: t.p + a.counts.prospects, r: t.r + a.counts.replies, m: t.m + a.counts.meetings, s: t.s + a.counts.sent }), { p: 0, r: 0, m: 0, s: 0 })
  await go(p, '/artifacts/' + idOf(kind), 1500); const f = await read()
  ok(`${kind} funnel: 3 steps on 1 baseline with the agents' own counts, and rates worked from them`, f.charts[0].bars === 3 && f.charts[0].values.join() === [c.p, c.r, c.m].join() && f.tiles['Reply rate'] === Math.round(c.r / c.p * 100) + '%' && f.tiles['Meeting rate'] === Math.round(c.m / c.p * 100) + '%' && c.p >= c.r && c.r >= c.m, JSON.stringify({ c, v: f.charts[0].values, t: f.tiles }))
}

// Velocity: the filter slices everything below it.
await go(p, '/artifacts/' + idOf('velocity'), 1500); const v0 = await read()
const pick = async (label, opt) => { await p.evaluate(l => document.querySelector(`.chart-filters .select-button[aria-label^="${l}"]`)?.click(), label); await wait(250); await p.evaluate(o => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].find(x => x.textContent.trim() === o)?.click(), opt); await wait(400) }
await pick('Lead source', 'Event'); const v1 = await read()
const ev = open.filter(o => o.LeadSource === 'Event')
ok('velocity: all deals first; the Lead source filter re-slices tiles and charts together', v0.tiles['Open deals'] === String(open.length) && v1.tiles['Open deals'] === String(ev.length) && v1.charts[1].bars === ev.length && v0.charts[1].bars === open.length, JSON.stringify({ all: v0.tiles, event: v1.tiles }))
const fillOf = async name => p.evaluate(n => { const card = [...document.querySelectorAll('.chart-card')][1], i = [...card.querySelectorAll('.chart-tick')].findIndex(t => t.textContent.replace(/\s+/g, ' ').includes(n.split(',')[0])); return i < 0 ? null : getComputedStyle(card.querySelectorAll('.recharts-bar-rectangle path')[i]).fill }, name)
const evName = ev[0].Name, evFiltered = await fillOf(evName)
await pick('Lead source', 'All'); const evAll = await fillOf(evName)
ok('colour follows the lead source: a deal keeps its colour when the filter changes', !!evFiltered && evFiltered === evAll, JSON.stringify({ evName, evFiltered, evAll }))
await pick('Lead source', 'Referral'); const v2 = await read()
ok('velocity: with no closed deals for a source it says so and gives no velocity', v2.tiles['Win rate'] === 'No closed deals' && v2.tiles['Velocity'] === 'Not enough closed deals', JSON.stringify(v2.tiles))
ok('the filter is the viewer\'s own: the saved artifact did not change', JSON.stringify((await st(p)).published[idOf('velocity')].data) === JSON.stringify(s.published[idOf('velocity')].data))

// Scatter: 1 dot per deal, with a readout.
await pick('Lead source', 'All')
const dotsN = await p.evaluate(() => document.querySelectorAll('.chart-card .recharts-scatter-symbol').length)
await p.evaluate(() => document.querySelector('.recharts-scatter-symbol').scrollIntoView({ block: 'center' })); await wait(300)
const dot = await p.evaluate(() => { const r = document.querySelector('.recharts-scatter-symbol').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: Math.round(r.width) } })
await p.mouse.move(dot.x, dot.y); await wait(350)
const dotTip = await p.evaluate(() => document.querySelector('.chart-tip')?.innerText.replace(/\n+/g, ' | ') || ''); await p.mouse.move(5, 5)
ok('velocity: the scatter has 1 dot per open deal, 10px wide, and a dot\'s readout names the deal with both measures', dotsN === open.length && dot.w >= 8 && /Amount/.test(dotTip) && /Days in the current stage/.test(dotTip), JSON.stringify({ dotsN, dot, dotTip }))

// Sales team: 1 rep picked out against the rest.
await go(p, '/artifacts/' + idOf('team'), 1500); const t0 = await read(), rep = t0.charts[0].names[0]
await pick('Rep', rep); const t1 = await read()
const fills = await p.evaluate(() => [...document.querySelectorAll('.chart-card')[0].querySelectorAll('.recharts-bar-rectangle path')].map(x => getComputedStyle(x).fill))
ok('team: picking a rep narrows the tiles and keeps every rep in the chart, with that rep in the data colour and the rest quiet', t1.charts[0].bars === t0.charts[0].bars && t1.tiles['Open pipeline'] !== t0.tiles['Open pipeline'] && new Set(fills).size === 2 && fills.filter(f => f === fills[0]).length === 1, JSON.stringify({ rep, fills: [...new Set(fills)], t1: t1.tiles }))

// Chart rules.
await go(p, '/artifacts/' + idOf('marketing'), 1500)
const rules = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement), probe = document.createElement('i'); document.body.appendChild(probe); const col = v => { probe.style.color = cs.getPropertyValue(v); return getComputedStyle(probe).color }
  const c1 = col('--primary-solid'), c2 = col('--border-strong'), c3 = col('--info-solid'), c4 = col('--warning-solid'), red = col('--danger-solid'), txt = col('--text-secondary'); probe.remove()
  const paths = [...document.querySelectorAll('.recharts-bar-rectangle path')], flat = [...document.querySelector('.chart-card').querySelectorAll('.recharts-bar-rectangle path')]
  return { fills: [...new Set(paths.map(x => getComputedStyle(x).fill))], c1, c2, c3, c4, red, heights: [...new Set(flat.map(x => Math.round(x.getBoundingClientRect().height)))], tick: getComputedStyle(document.querySelector('.chart-tick')).fill, txt, tickSize: getComputedStyle(document.querySelector('.chart-tick')).fontSize, focusable: !!document.querySelector('.chart-plot svg[tabindex], .chart-plot [role="application"]') } })
ok('chart rules: bars are painted only by Raya\'s green, blue, amber and quiet grey tokens, never red; bars are 20px; axis text is a text token at 12px', rules.fills.every(f => [rules.c1, rules.c2, rules.c3, rules.c4].includes(f)) && rules.fills.length >= 3 && !rules.fills.includes(rules.red) && rules.heights.every(h => h >= 18 && h <= 22) && rules.tick === rules.txt && rules.tickSize === '12px', JSON.stringify(rules))
ok('charts can be reached and read from the keyboard', rules.focusable)

// Refresh still works on a dashboard; a share makes it visible to a teammate with the charts.
await put(p, `s.opps.find(o => !o.IsClosed).Amount += 250000`); await go(p, '/artifacts/' + idOf('marketing'), 1200)
await menuDo('Refresh data'); await wait(700)
ok('Refresh re-reads the data and the dashboard follows', (await read()).tiles['Open pipeline'] === money(sum(open) + 250000))
const me = s.user.Id, mate = Object.keys(s.admin.roles).find(u => u !== me)
await put(p, `s.published[${JSON.stringify(idOf('team'))}].audience = 'org'; s.user = { ...s.user, Id: ${JSON.stringify(mate)} }`); await go(p, '/artifacts/' + idOf('team'), 1500)
const mateView = { ...(await p.evaluate(() => ({ charts: document.querySelectorAll('.chart-card').length, filter: !!document.querySelector('.chart-filters .select-button') }))), refresh: (await menuPeek()).includes('Refresh data') }
ok('a Viewer gets the interactive dashboard and its filter, and cannot refresh', mateView.charts === 4 && mateView.filter && !mateView.refresh, JSON.stringify(mateView))
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }`)

// Dark and phone.
await go(p, '/artifacts/' + idOf('velocity'), 1500)
const lightFill = await p.evaluate(() => getComputedStyle(document.querySelector('.recharts-bar-rectangle path')).fill)
await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await go(p, '/artifacts/' + idOf('velocity'), 1500)
const dk = await p.evaluate(() => ({ fill: getComputedStyle(document.querySelector('.recharts-bar-rectangle path')).fill, card: getComputedStyle(document.querySelector('.chart-card')).backgroundColor, value: getComputedStyle(document.querySelector('.chart-value')).fill }))
ok('dark mode: the bars take the dark value of the same token and the values stay readable', dk.fill !== lightFill && dk.value !== dk.card, JSON.stringify(dk))
await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
const q = await page(b, 390, 844); await go(q, '/artifacts/' + idOf('velocity'), 1800)
const ph = await q.evaluate(() => ({ sideways: document.scrollingElement.scrollWidth > innerWidth + 1, bars: document.querySelectorAll('.recharts-bar-rectangle').length, cols: getComputedStyle(document.querySelector('.chart-grid')).gridTemplateColumns.split(' ').length, clipped: [...document.querySelectorAll('.chart-plot')].some(x => x.scrollWidth > x.clientWidth + 1) }))
ok('phone: charts stack in 1 column with no sideways scroll', !ph.sideways && ph.bars > 0 && ph.cols === 1 && !ph.clipped, JSON.stringify(ph))
await q.close()
// The card preview for a dashboard is its still page.
await go(p, '/artifacts', 1500)
const thumbs = await p.evaluate(() => [...document.querySelectorAll('.preview-card')].map(c => { const d = c.querySelector('iframe')?.contentDocument; return d ? { tiles: d.querySelectorAll('.tile').length, bars: d.querySelectorAll('.bar rect').length, fill: d.querySelector('.bar rect') && getComputedStyle(d.querySelector('.bar rect')).fill, scripts: d.querySelectorAll('script').length } : null }).filter(x => x && x.bars))
ok('each dashboard\'s card shows its charts as bars, in the chart colours, with no script', thumbs.length === 5 && thumbs.every(t => t.tiles >= 3 && t.bars >= 3 && t.scripts === 0 && t.fill !== 'rgb(0, 0, 0)'), JSON.stringify(thumbs))
await done(b)
