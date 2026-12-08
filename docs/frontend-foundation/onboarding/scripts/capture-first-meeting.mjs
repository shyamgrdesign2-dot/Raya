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

// H. Hire with Connect and add, then the first meeting
await newUser(); await go('/agents/explore?a=renewals', 1200)
await click('^Connect and add$'); await wt(700); await shot('38-connect-and-add-1440'); log.push('C&A ' + (await body('[role=dialog]')))
await p.evaluate(() => { const row = [...document.querySelectorAll('[role=dialog] *')].find(x => x.children.length && /^HubSpot/.test(x.innerText) && x.querySelector('button')); row?.querySelector('button')?.click() }); await wt(600)
await shot('39-consent-crm-1440'); log.push('CRM CONSENT ' + (await body('[role=dialog]')))
await click('^Allow access$'); await wt(2600); log.push('CRM RESULT ' + (await body('[role=dialog]')) + ' || ' + (await buttons()))
await shot('40-crm-result-1440')
await p.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.offsetParent && x.textContent.trim() === 'Add').pop()?.click()); await wt(2500); await shot('41-first-meeting-1440'); log.push('MEET ' + (await p.evaluate(() => location.hash)) + ' ' + (await body()))
log.push('MEET BUTTONS ' + (await buttons()))
await go('/brief', 1200); await shot('42-brief-after-crm-1440'); log.push('BRIEF ' + (await body()))
await go('/review', 1200); await shot('43-review-after-crm-1440'); log.push('REVIEW ' + (await body()).slice(0, 600))
await b.close()
fs.writeFileSync(OUT + 'capture-log-5.txt', log.join('\n'))
console.log(log.join('\n'))
