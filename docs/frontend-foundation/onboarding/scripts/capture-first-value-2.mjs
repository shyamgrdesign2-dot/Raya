// Second pass for audit/10: the Welcome chat (opened directly, since Start free lands on Home), the consent sheet from Getting started,
// hiring from the Library, the first meeting, the first-value chip and the first approval. Own throwaway Chrome profile.
// Run: BASE=http://localhost:5175/ node docs/frontend-foundation/onboarding/scripts/capture-first-value.mjs
import fs from 'fs'
const PPTR = process.env.PUPPETEER_CORE || '/Users/shyamsundar/.npm/_npx/0b092faa32adbaea/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js'
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const { default: puppeteer } = await import(PPTR)
const BASE = process.env.BASE || 'http://localhost:5175/'
const OUT = new URL('../shots/', import.meta.url).pathname
const wt = ms => new Promise(r => setTimeout(r, ms))
const log = []
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-first-run', '--disable-features=RenderDocument,BackForwardCache'] })
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 }); await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
p.on('pageerror', e => log.push('ERR ' + e))
const go = async (route, ms = 900) => { await p.goto(BASE + '?z=' + Math.random() + '#' + route, { waitUntil: 'networkidle0' }).catch(() => {}); await wt(ms) }
const shot = async name => { await p.screenshot({ path: OUT + name + '.png' }); log.push('shot ' + name + ' ' + (await p.evaluate(() => location.hash))) }
const click = async (re, sel = 'button, a, [role=radio], [role=button], li') => { const ok = await p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].find(x => new RegExp(re).test(x.textContent.trim()) && x.offsetParent !== null); if (!el) return false; el.click(); return true }, sel, re); log.push(`click /${re}/ ${ok}`); await wt(700); return ok }
const buttons = async () => p.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.offsetParent).map(x => x.textContent.trim()).filter(Boolean).slice(0, 60).join(' | '))
const body = async (sel = 'main') => p.evaluate(s => (document.querySelector(s) || document.body).innerText.slice(0, 1500), sel)
const newUser = async () => { await go('/home', 200); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('raya_no_starters', '1') }); await go('/signin', 900)
  await click('^Continue with Google$'); await wt(900); await click('^Skip for now$'); await wt(500); await click('^Skip for now\\. Raya asks'); await wt(500) }

// B2. Consent sheet: Connect on the Google Workspace row
await newUser(); await go('/home', 900); await click('Getting started'); await click('^Connect email$'); await wt(500)
await p.evaluate(() => { const row = [...document.querySelectorAll('[role=dialog] *')].find(x => x.children.length && /^Google Workspace/.test(x.innerText) && x.querySelector('button')); row?.querySelector('button')?.click() }); await wt(600)
await shot('23-consent-1440'); log.push('SHEET CONSENT ' + (await body('[role=dialog]')))
await click('^Allow access$'); await wt(2400); await shot('24-connect-result-1440'); log.push('SHEET RESULT ' + (await body('[role=dialog]'))); log.push('RESULT BTNS ' + (await buttons()))
await p.keyboard.press('Escape'); await wt(800); await shot('25-home-after-connect-1440'); log.push('HOME AFTER CONNECT ' + (await body()))
await click('Getting started'); await wt(300); await shot('25b-pill-after-connect-1440'); log.push('PILL AFTER ' + (await body('#getting-started-panel')))

// C2. First value by typing in the composer
await newUser(); await go('/home', 800)
await p.focus('textarea'); await p.keyboard.type('Research Acme Corp and draft a first email'); await p.keyboard.press('Enter'); await wt(6000)
await shot('27-research-result-1440'); log.push('RESULT BTNS ' + (await buttons())); log.push('RESULT BODY ' + (await body()))
await click('^Save draft$'); await wt(1500); await shot('28-first-win-1440'); log.push('FIRST WIN ' + (await body()))
await click('^Send'); await wt(1000); await shot('29-send-asks-email-1440'); log.push('SEND ' + (await body('[role=dialog]')) + ' || ' + (await buttons()))

// D2. Hire from the teammate page
await newUser(); await go('/team/isha', 900); await click("^See Renewals Manager's jobs$"); await wt(900); await shot('30-library-detail-1440'); log.push('DETAIL ' + (await buttons())); log.push('DETAIL BODY ' + (await body()))
const hired = await click('^Add( to .*)?$'); await wt(2000); await shot('31-first-meeting-1440'); log.push('MEET ' + hired + ' ' + (await body()))
log.push('MEET BUTTONS ' + (await buttons()))
await b.close()
fs.writeFileSync(OUT + 'capture-log-3.txt', log.join('\n'))
console.log(log.join('\n'))
