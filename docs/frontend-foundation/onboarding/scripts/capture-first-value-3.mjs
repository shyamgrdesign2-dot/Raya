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

// F. Approve and send without email, then with email: the first approval and the invite nudge
await newUser(); await go('/home', 800)
await p.focus('textarea'); await p.keyboard.type('Research Acme Corp and draft a first email'); await p.keyboard.press('Enter'); await wt(6000)
await click('^Approve and send$'); await wt(900); await shot('33-approve-needs-email-1440'); log.push('APPROVE NO EMAIL ' + (await body('[role=dialog]')) + ' || ' + (await buttons()))
await p.evaluate(() => { const row = [...document.querySelectorAll('[role=dialog] *')].find(x => x.children.length && /^Google Workspace/.test(x.innerText) && x.querySelector('button')); row?.querySelector('button')?.click() }); await wt(600)
await click('^Allow access$'); await wt(2600); log.push('AFTER ALLOW ' + (await body('[role=dialog]')) + ' || ' + (await buttons()))
await shot('34-after-allow-1440')
await click('^(Send it|Send now|Send|Approve and send|Done)$'); await wt(1500); await shot('35-after-send-1440'); log.push('AFTER SEND ' + (await buttons()))
await click('^(Send|Confirm|Send email)$'); await wt(3500); await shot('36-first-approval-toast-1440'); log.push('FIRST APPROVAL ' + (await p.evaluate(() => document.body.innerText.slice(-600))))
await go('/home', 1200); await shot('37-home-after-first-approval-1440'); log.push('HOME AFTER APPROVAL ' + (await body()))
const st = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); return s.analytics.map(e => e.name + (e.ttfs_ms ? ':' + e.ttfs_ms : '')).join(', ') }); log.push('EVENTS ' + st)

// G. Hire through the job side panel
await newUser(); await go('/agents/explore?a=renewals', 1200); await shot('30-library-detail-1440'); log.push('DETAIL ' + (await buttons()))
const hired = await click('^Add( to .*)?$'); await wt(2200); await shot('31-first-meeting-1440'); log.push('MEET ' + hired + ' ' + (await body()))
log.push('MEET BUTTONS ' + (await buttons()))
await b.close()
fs.writeFileSync(OUT + 'capture-log-4.txt', log.join('\n'))
console.log(log.join('\n'))
