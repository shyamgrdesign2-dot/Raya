// Core flows at 1440 and 375: sign-in (Google, Slack and Telegram link flows), safeNext, the landing prompt prefill, Ask Raya,
// hire, approve, team thread hand-off, admin rules and pause, plans, Vault, connectors and settings.
import { launch, page, go, wt, st, put, clickText, fresh, newUser, suite, ART, TEST_UI } from './lib.mjs'
const { ok, done } = suite('flows')
const b = await launch()
const activeFlags = new Set(TEST_UI?.split(','))
const modernAuth = activeFlags.has('shell') && activeFlags.has('auth')
const authAction = (p, label) => modernAuth ? p.evaluate(label => {
  const button = [...document.querySelectorAll('.raya-entry button')].find(element =>
    element.checkVisibility() && element.textContent.trim() === label)
  button?.click()
  return !!button
}, label) : clickText(p, '.auth-button', '^' + label + '$')

for (const w of [1440, 375]) {
  const p = await page(b, w, w < 500 ? 812 : 900)
  // 1. Start free with each method; next= deep links land there; an outside next lands on Home.
  const NEXTS = [null, '/agents/explore?a=renewals', 'https://evil.example/x']
  for (const m of ['Google', 'Slack', 'Telegram']) for (const nx of NEXTS) {
    if (w === 375 && nx === 'https://evil.example/x') continue
    const query = new URLSearchParams()
    if (modernAuth) query.set('mode', 'start')
    if (nx) query.set('next', nx)
    await fresh(p, '/signin' + (query.size ? '?' + query : ''))
    const tab = await p.evaluate(modern => document.querySelector(modern ? '.raya-entry-tabs [aria-selected="true"]' : '.auth-tabs [aria-selected="true"]')?.textContent, modernAuth)
    await authAction(p, 'Continue with ' + m); await wt(500)
    if (m !== 'Google') await authAction(p, 'Create my account')
    await wt(1200)
    const s = await st(p), hash = await p.evaluate(() => location.hash)
    const want = nx && nx.startsWith('/') ? '#' + nx : '#/home'
    let extra = true
    if (nx === '/agents/explore?a=renewals') extra = await p.evaluate(() => {
      const sheet = document.querySelector('[data-agents-template-sheet]')
      if (sheet) return [...sheet.querySelectorAll('h2, h3')].some(title => title.textContent.trim() === 'Renewals Manager')
        && [...sheet.querySelectorAll('[data-agents-template-footer] button')].some(button => /^(Add|Connect and add|Hire|Use)/.test(button.textContent.trim()))
      return document.querySelector('.explore-panel h3')?.textContent === 'Renewals Manager'
        && /^(Add|Connect and add)/.test(document.querySelector('.explore-panel-foot .btn.primary')?.textContent || '')
    })
    ok(`${w} start free ${m} next=${nx || 'none'}`, tab === 'Start free' && hash === want && s.stage === 'new' && s.session?.via === m.toLowerCase() && s.billing.plan === 'starter' && s.billing.credits === 100 && s.admin.roles[s.user.Id] === 'admin' && extra, `hash=${hash}`)
  }
  // 2. Signed out deep link keeps the route; returning sign-in keeps the data.
  await fresh(p, '/home'); const before = await st(p)
  await put(p, 's.session = null')
  await go(p, '/agents/explore?a=crm-hygiene', 1000)
  const h1 = await p.evaluate(() => location.hash)
  await clickText(p, modernAuth ? '.raya-entry [role="tab"]' : '.seg button', '^Sign in$'); await wt(200)
  await authAction(p, 'Continue with Slack'); await wt(400); await authAction(p, 'Sign in to Raya'); await wt(1200)
  const after = await st(p), h2 = await p.evaluate(() => location.hash)
  ok(`${w} signed-out deep link, sign-in keeps data`, h1.startsWith('#/signin?next=') && h2 === '#/agents/explore?a=crm-hygiene' && after.agents.length === before.agents.length && after.agents.length > 0, `${h1} -> ${h2}`)
  // 3. Invite joins as Member.
  await go(p, '/invite/RAYADEMO', 900)
  await authAction(p, modernAuth ? 'Use another account' : 'Accept invite'); await wt(800)
  await authAction(p, 'Continue with Telegram'); await wt(400); await authAction(p, 'Sign in to Raya'); await wt(1200)
  const iv = await st(p)
  ok(`${w} invite joins as Member`, iv.admin.roles[iv.user.Id] === 'member' && iv.invitedBy === 'Taylor Reed', JSON.stringify(iv.admin.roles))
  // 4. Landing prompt: the hash carries it, the app strips it, Home is prefilled once and nothing is sent.
  const PROMPT = 'Follow up with Maya: send rollout pricing & book 30 min #next'
  await go(p, '/home', 100); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
  await go(p, '/signin?next=/home&prompt=' + encodeURIComponent(PROMPT), 900)
  const stripped = !/prompt/.test(await p.evaluate(() => location.href))
  await authAction(p, 'Continue with Google'); await wt(1500)
  const app = await p.evaluate(() => ({ hash: location.hash, val: document.querySelector('.home-hero textarea')?.value, chats: JSON.parse(localStorage.getItem('raya_state_v1')).chats.length }))
  ok(`${w} landing prompt prefills Home once, unsent`, stripped && app.hash === '#/home' && app.val === PROMPT && app.chats === 0, JSON.stringify(app))
  await p.reload({ waitUntil: 'networkidle0' }); await wt(700)
  // 11 Nov 2026: after the reload a new workspace's Home is the onboarding chat, so the box is that chat's. The rule is the same: the
  // landing prompt is not filled in a second time, in whatever box Home shows.
  ok(`${w} prefill is once: reload starts empty`, await p.evaluate(() => { const boxes = [...document.querySelectorAll('main textarea')]; return boxes.length > 0 && boxes.every(t => t.value === '') }))
  // 5. New user: Getting started order and Home chips.
  await newUser(p)
  if (w === 1440) await p.screenshot({ path: ART + `after-home-new-${w}.png` })
  // What do you use today? (21 Oct 2026, Raya is the CRM): a new workspace picks its starting state first. A simple CRM (S2) then shows
  // the Google and CRM rows (components/Sync.jsx); Skip shows the rest of Home. No CRM yet (S1) is covered by the setup check below.
  const paths = await p.evaluate(() => [...document.querySelectorAll('.setup-path b')].map(x => x.textContent))
  ok(`${w} new user: what do you use today`, paths.join('|') === 'No CRM yet|A simple CRM|Salesforce or HubSpot Pro', paths.join('|'))
  await p.evaluate(() => document.querySelectorAll('.setup-path button')[1]?.click()); await wt(300)
  const cf = await p.evaluate(() => [...document.querySelectorAll('.connection-list-row b')].map(x => x.textContent))
  ok(`${w} new user: connect first`, cf.join('|') === 'Google: Gmail and Calendar|Your CRM', cf.join('|'))
  await p.evaluate(() => [...document.querySelectorAll('.connection-list .link-button')].find(b => /Skip/.test(b.textContent))?.click()); await wt(300)
  await p.evaluate(() => document.querySelector('.getting-started-pill')?.click()); await wt(300)
  const gs = await p.evaluate(() => [...document.querySelectorAll('.getting-started-item b')].map(x => x.textContent))
  ok(`${w} getting started order`, gs.join('|') === 'Connect email and calendar|Add your first job|Meet your agent|Approve your first piece of work|Come back to your morning brief', gs.join('|'))
  // Clean Home (22 Oct 2026, after Indus Cowork): 3 suggestion cards under the composer, nothing stacked below.
  const hxRows = await p.evaluate(() => [...document.querySelectorAll('.home-card b')].map(x => x.textContent.trim()))
  const stacked = await p.evaluate(() => !!document.querySelector('.hs-sec'))
  ok(`${w} Home suggestion cards`, hxRows.length === 3 && !stacked, hxRows.join('|'))
  // 6. Ask Raya: the composer sends, a chat opens, a reply lands.
  await fresh(p, '/home')
  await p.focus('.home-hero textarea'); await p.keyboard.type('Which deals are at risk of slipping?'); await p.keyboard.press('Enter'); await wt(2500)
  const chat = await p.evaluate(() => ({ hash: location.hash, answers: document.querySelectorAll('.thread-col .answer').length }))
  ok(`${w} Ask Raya opens a chat with a reply`, /^#\/chat\/cht_/.test(chat.hash) && chat.answers > 0, JSON.stringify(chat))
  // 7. Hire: Explore detail panel, Add starts the job on a teammate.
  await fresh(p, '/agents/explore?a=crm-hygiene'); const n0 = (await st(p)).agents.length
  await p.evaluate(() => document.querySelector('.explore-panel-foot .btn.primary')?.click()); await wt(1500)
  const n1 = (await st(p)).agents.length
  ok(`${w} hire a teammate from Explore`, n1 === n0 + 1, `${n0} -> ${n1}`)
  // 8. Approve 2 changes in the bell's drawer (approvals left Home, 22 Oct 2026); the first approval of a new account shows the invite prompt once.
  await fresh(p, '/home')
  await put(p, "s.stage = 'new'; s.build = { closed: true }; s.invitePrompt = null; s.analytics = [...s.analytics, { name: 'stage_start', at: new Date().toISOString(), stage: 'new' }]")
  await go(p, '/home', 900)
  const waiting = s => s.reviewItems.filter(u => u.status === 'pending').length + (s.crm?.suggestions || []).filter(u => u.status === 'pending').length
  const pend0 = waiting(await st(p))
  const approveInDrawer = () => p.evaluate(() => { [...document.querySelectorAll('.approvals-drawer-bell, .nav-notify')].find(b => b.checkVisibility())?.click() })
  const clickApprove = () => p.evaluate(() => [...document.querySelectorAll('aside.approvals-drawer .btn')].find(b => b.textContent.trim() === 'Approve')?.click())
  await approveInDrawer(); await wt(500); await clickApprove(); await wt(2900)
  const toast = await p.evaluate(() => document.querySelector('.toast')?.textContent)
  await clickApprove(); await wt(2900)
  const s8 = await st(p)
  ok(`${w} approve 2 changes in the drawer`, waiting(s8) === pend0 - 2, `${pend0} pending before, ${waiting(s8)} after`)
  ok(`${w} first approval -> invite prompt once`, /Raya works better with your team\. Invite a teammate\./.test(toast || '') && s8.analytics.filter(e => e.name === 'invite_prompt_shown').length === 1, toast)
  // 9. Team thread: start a playbook, answer its question, teammates hand off.
  await fresh(p, '/team-thread/new')
  await p.evaluate(() => document.querySelector('.choices .choice')?.click()); await wt(100)
  await clickText(p, '.choices-foot .btn', '^Start$'); await wt(800)
  const th = await p.evaluate(() => location.hash)
  let hof = 0
  for (let i = 0; i < 30 && !hof; i++) {
    await p.evaluate(() => { const c = document.querySelector('.team-thread-thread .choices:not(.done) .choice, .agent-chat-thread .choices:not(.done) .choice, main .choices:not(.done) .choice'); if (c) { c.click(); [...document.querySelectorAll('main .choices-foot .btn')].pop()?.click() } })
    await wt(1000); hof = ((await st(p)).threads || []).reduce((n, t) => n + (t.handoffs || []).length, 0)
  }
  ok(`${w} team thread hands off`, /^#\/team-thread\/thr_/.test(th) && hof > 0, `${th} handoffs=${hof}`)
  // 10. Admin console: write rules render; pause and resume writes, with a banner while paused.
  await fresh(p, '/settings/rules')
  ok(`${w} write rules page`, await p.evaluate(() => /People and approvals/.test(document.querySelector('.set-h1')?.textContent || '') && /Write rules/.test(document.querySelector('[aria-selected="true"]')?.textContent || '') && /approval/.test(document.querySelector('.set-main').textContent)))
  await go(p, '/settings/pause', 600)
  await clickText(p, '.admin-kill .btn', 'Pause all writes'); await wt(200); await clickText(p, '.modal .btn', 'Pause all writes'); await wt(600)
  const paused = (await st(p)).admin.paused?.on, banner = await p.evaluate(() => /paused/i.test(document.querySelector('main').textContent))
  await clickText(p, '.admin-kill .btn', 'Resume writes'); await wt(200); await clickText(p, '.modal .btn', 'Resume writes'); await wt(600)
  ok(`${w} kill switch pauses and resumes`, paused === true && banner && (await st(p)).admin.paused?.on === false)
  // 11. Plans and billing.
  await go(p, '/settings/plans', 700)
  ok(`${w} Starter = $267/month per workspace`, (await p.evaluate(() => document.querySelector('.plan-price')?.textContent)) === '$267/month')
  const prices = await p.evaluate(() => [...document.querySelectorAll('.plan-tile')].map(t => [t.querySelector('.plan-name')?.textContent, t.querySelector('.plan-price')?.textContent]))
  ok(`${w} plans show the founder's prices (Lightfield tiers), no TBD`, JSON.stringify(prices) === JSON.stringify([['Starter', '$267/month'], ['Pro', '$999/month'], ['Growth', '$1,999/month'], ['Enterprise', 'Custom pricing']]), JSON.stringify(prices))
  ok(`${w} no horizontal scroll on plans`, !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)))
  await go(p, '/settings/billing?add=1', 700); const c0 = (await st(p)).billing.credits
  const packs = await p.evaluate(() => [...document.querySelectorAll('.modal .pack')].map(x => x.textContent.replace(/\s+/g, ' ').trim()))
  ok(`${w} top-up packs priced at $0.01 a credit ($1, $5, $20), no TBD`, JSON.stringify(packs) === JSON.stringify(['100credits · $1', '500credits · $5', '2,000credits · $20']), JSON.stringify(packs))
  await p.evaluate(() => document.querySelector('.modal .btn.primary')?.click()); await wt(500)
  ok(`${w} add credits`, (await st(p)).billing.credits > c0)
  // 12. Knowledge base > Memory: confirm a memory with its icon action.
  await go(p, '/settings/memory', 700)
  const key = await p.evaluate(() => { const b = document.querySelector('button[aria-label^="Confirm:"]'); b?.click(); return b?.getAttribute('aria-label') })
  await wt(300)
  ok(`${w} Vault confirm`, !!key && Object.values((await st(p)).memory.items).some(x => x.status === 'confirmed'), key)
  // 13. Connectors: connected rows and Manage opens the drawer.
  await go(p, '/agents/connectors', 700)
  const rows = await p.evaluate(() => document.querySelectorAll('#cx-connected .plugin-catalog-row').length)
  await clickText(p, '#cx-connected .btn', '^Manage$'); await wt(400)
  ok(`${w} connectors: connected rows, Manage opens`, rows >= 4 && await p.evaluate(() => !!document.querySelector('.drawer, [role="dialog"]')), `rows=${rows}`)
  // 14. Settings nav (8 Nov 2026: no search box; 6 sections). At 375 the sidebar hides: the top bar's section picker stands in.
  await go(p, '/settings', 600)
  if (await p.evaluate(() => !!document.querySelector('.set-nav')?.offsetParent)) {
    ok(`${w} settings nav lists the sections, no search`, await p.evaluate(() => !document.querySelector('.set-nav input') && [...document.querySelectorAll('.set-nav .nav-row .grow')].some(x => x.textContent.trim() === 'Account')))
  } else ok(`${w} settings section picker on phones`, await p.evaluate(() => !!document.querySelector('.settings-picker-mobile .select-button')))
  await p.close()
}
await done(b)
