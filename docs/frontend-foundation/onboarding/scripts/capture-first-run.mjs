// Captures every first-run touchpoint for audit/10-onboarding-first-run.md. Planning only: reads the running dev server, writes PNGs.
// Run: BASE=http://localhost:5175/ node docs/frontend-foundation/onboarding/scripts/capture-first-run.mjs
// Uses its own throwaway Chrome profile (never the shared browser). Phone shots use setViewport (see PLAN.md capture caveat).
import fs from 'fs'
const PPTR = process.env.PUPPETEER_CORE || '/Users/shyamsundar/.npm/_npx/0b092faa32adbaea/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js'
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const { default: puppeteer } = await import(PPTR)
const BASE = process.env.BASE || 'http://localhost:5175/'
const OUT = new URL('../shots/', import.meta.url).pathname
fs.mkdirSync(OUT, { recursive: true })
const wt = ms => new Promise(r => setTimeout(r, ms))
const log = []

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-first-run', '--disable-features=RenderDocument,BackForwardCache'] })
async function mk(w, h) { const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); p.on('pageerror', e => log.push('ERR ' + e)); return p }
const go = async (p, route, ms = 900) => { await p.goto(BASE + '?z=' + Math.random() + '#' + route, { waitUntil: 'networkidle0' }).catch(() => {}); await wt(ms) }
const shot = async (p, name) => { await p.screenshot({ path: OUT + name + '.png' }); log.push('shot ' + name + ' ' + (await p.evaluate(() => location.hash))) }
const click = async (p, re, sel = 'button, a, [role=radio]') => { const ok = await p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].find(x => new RegExp(re).test(x.textContent.trim()) && x.offsetParent !== null); if (!el) return false; el.click(); return true }, sel, re); log.push(`click /${re}/ ${ok}`); await wt(650); return ok }
const text = async p => p.evaluate(() => document.querySelector('main, .welcome-card, .auth, body')?.innerText.slice(0, 1200))
const fresh = async (p, route = '/signin') => { await go(p, '/home', 200); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('raya_no_starters', '1') }); await go(p, route, 900) }

for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
  const p = await mk(w, h)
  // 1. Sign up
  await fresh(p, '/signin'); await shot(p, `01-signin-start-${tag}`)
  await click(p, '^Continue with Google$'); await wt(800); await shot(p, `02-welcome-q1-${tag}`)
  if (tag === '1440') {
    // 2. Welcome chat (9 questions), the CRM path
    await click(p, '^1?Sales leader', '.welcome-option'); await wt(300)
    await click(p, 'HubSpot or Salesforce', '.welcome-option'); await wt(300)
    await p.evaluate(() => { const i = document.querySelector('.welcome-q-text input'); if (i) { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(i, 'Acme'); i.dispatchEvent(new Event('input', { bubbles: true })) } })
    await wt(200); await click(p, '^Continue$'); await wt(300)
    await click(p, '51 to 200', '.welcome-option'); await wt(300)
    await shot(p, '03-welcome-q5-industry-1440')
    await click(p, 'Software and SaaS', '.welcome-option'); await wt(300)
    await click(p, 'Outbound', '.welcome-chip'); await click(p, '^Confirm$'); await wt(300)
    await click(p, '^Skip$'); await wt(300)
    await click(p, 'Never miss a follow-up', '.welcome-chip'); await click(p, '^Confirm$'); await wt(300)
    await click(p, 'Slack', '.welcome-option'); await wt(700)
    await shot(p, '04-welcome-proposal-1440')
    log.push('PROPOSAL ' + (await text(p)))
    await click(p, '^Approve$'); await wt(2200)
    await shot(p, '05-after-welcome-crm-connect-1440')
    log.push('AFTER WELCOME ' + (await text(p)))
    await click(p, '^HubSpot'); await wt(500); await shot(p, '06-consent-sheet-1440')
    log.push('CONSENT ' + (await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText.slice(0, 900))))
    await p.keyboard.press('Escape'); await wt(400)
    await shot(p, '07-get-started-after-welcome-1440')
  }

  // 3. Skip path: Start free, skip Welcome, land on the Build chat that is Home
  await fresh(p, '/signin'); await click(p, '^Continue with Google$'); await wt(800)
  await click(p, '^Skip setup$'); await wt(900); await shot(p, `08-home-build-${tag}`)
  log.push('HOME BUILD ' + (await text(p)))
  await click(p, '^Skip for now$'); await wt(700); await shot(p, `09-home-connect-first-${tag}`)
  log.push('CONNECT FIRST ' + (await text(p)))
  await click(p, '^Skip for now\\. Raya asks'); await wt(600); await shot(p, `10-home-first-run-${tag}`)
  log.push('HOME FIRST RUN ' + (await text(p)))
  await click(p, 'Getting started'); await wt(400); await shot(p, `11-getting-started-open-${tag}`)
  log.push('PILL ' + (await p.evaluate(() => document.querySelector('#getting-started-panel')?.innerText)))

  if (tag === '1440') {
    // 4. Pages a new user hits, empty
    for (const r of ['/get-started', '/agents', '/agents/explore', '/review', '/brief', '/pipeline', '/accounts', '/connectors', '/chats', '/settings/team']) {
      await go(p, r, 1100); await shot(p, '12-empty-' + r.slice(1).replace(/\//g, '_') + '-1440'); log.push('PAGE ' + r + ' ' + (await text(p))?.slice(0, 500))
    }
    // 5. First chip on Home: research a company (first value on public data)
    await go(p, '/home', 900); await shot(p, '13-home-again-1440')
    // 6. Hire: Explore, first Add
    await go(p, '/agents/explore', 1100); const added = await click(p, '^Add$'); await wt(1600); await shot(p, '14-hire-first-meeting-1440'); log.push('HIRE ' + added + ' ' + (await text(p))?.slice(0, 900))
    // 7. Invite acceptance (signed in, then signed out) and a dead code
    await go(p, '/invite/RAYADEMO', 900); await shot(p, '15-invite-landing-signed-in-1440')
    await go(p, '/invite/NOPE1234', 900); await shot(p, '16-invite-dead-1440')
    await fresh(p, '/invite/RAYADEMO'); await shot(p, '17-invite-landing-signed-out-1440')
    await click(p, '^Accept invite$'); await wt(700); await shot(p, '18-invite-join-signin-1440')
    await click(p, '^Continue with Google$'); await wt(1200); await shot(p, '19-invited-member-home-1440'); log.push('INVITED HOME ' + (await text(p))?.slice(0, 700))
    // 8. Start as new user from the user menu (prototype path): lands on Home, not Welcome
    await fresh(p, '/signin'); await click(p, '^Start as new user$'); await wt(1200); await shot(p, '20-menu-new-user-home-1440'); log.push('MENU NEW ' + (await p.evaluate(() => location.hash)))
  }
  await p.close()
}
await b.close()
fs.writeFileSync(OUT + 'capture-log.txt', log.join('\n'))
console.log(log.join('\n'))
