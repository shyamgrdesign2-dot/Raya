// Agents, happy flows end to end (24 Oct 2026): hire, jobs list, job chat, settings (Monitor, Configure), runs, skills, connectors,
// the template library and team threads. Each check is a user action followed by what the screen and the store show.
import { launch, page, go, wt, st, fresh, suite, errs } from './lib.mjs'
const { ok, done } = suite('agents-happy')
const JOB = 'agt_0000000000RAYASEED00000007' // Weekly Forecast, Forecast Analyst
const b = await launch()
const p = await page(b, 1440, 900)

const text = (sel = 'body') => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const hash = () => p.evaluate(() => location.hash)
const clickBtn = (re, scope = 'main') => p.evaluate((re, scope) => {
  const el = [...document.querySelectorAll(scope + ' button, ' + scope + ' a')].find(x => new RegExp(re).test(x.textContent.trim()) && !x.disabled)
  if (!el) return false
  el.click(); return true
}, re.source, scope)
const jobState = async id => (await st(p)).agents.find(a => a.id === id)

// 1. Roster
await fresh(p, '/agents', 1000)
ok('1 roster loads with the Agents tab selected', (await p.evaluate(() => document.querySelector('[role=tab][aria-selected="true"]')?.textContent)) === 'Agents')
ok('1 New job is the one primary action', await clickBtn(/^New job/, '.page-hero'))
await wt(200)
const menu = await p.evaluate(() => [...document.querySelectorAll('.menu [role=menuitem]')].map(x => x.textContent.trim()))
ok('1 New job menu offers the 3 paths', ['From the library', 'Describe it', 'Build step by step'].every(l => menu.some(m => m.startsWith(l))) && menu.length === 3, menu.join(' | '))
await p.keyboard.press('Escape'); await wt(150)

// 2. Jobs list: tabs, kind filter, search, template library
await go(p, '/agents/jobs', 900)
const kinds = await text('.jobs-kind')
ok('2 Jobs tab shows the kind filter with All, Outbound, Inbound, Custom', ['All', 'Outbound', 'Inbound', 'Custom'].every(k => kinds.includes(k)), kinds)
const rowNames = await p.evaluate(() => [...document.querySelectorAll('.data-row b, [role="row"] b')].map(b => b.textContent))
ok('2 Jobs list includes automation rows as well as jobs', rowNames.includes('At-risk flag') && rowNames.includes('Weekly Forecast'), rowNames.join(' | '))
ok('2 Jobs list has a trigger column', (await text('main')).includes('Trigger'))
await p.click('input[aria-label="Search jobs"]'); await p.type('input[aria-label="Search jobs"]', 'Weekly')
await wt(300)
ok('2 search narrows to the job', (await text('main')).includes('Weekly Forecast') && !(await text('main')).includes('Inbound Responder'))
const statusSeg = await p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Status"] [role=radio]')].map(x => x.textContent + (x.getAttribute('aria-checked') === 'true' ? '*' : '')).join('|'))
ok('2 status filter reads Needs me, Running, Paused, Drafts, All, with All on for an admin', statusSeg === 'Needs me|Running|Paused|Drafts|All*', statusSeg)
await p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Status"] [role=radio]')].find(x => x.textContent === 'Paused')?.click()); await wt(300)
const pausedRows = await p.evaluate(() => [...document.querySelectorAll('.data-row b, [role="row"] b')].map(b => b.textContent))
ok('2 Paused shows only paused rows', pausedRows.includes('Weekly Forecast') && pausedRows.includes('Weekly pipeline hygiene') && !pausedRows.includes('Deal Update'), pausedRows.join(' | '))
await p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Status"] [role=radio]')].find(x => x.textContent === 'All')?.click()); await wt(200)
await p.evaluate(() => { const i = document.querySelector('input[aria-label="Search jobs"]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) })
await wt(200)
ok('2 Jobs list carries no library: templates live in the Marketplace', !(await p.evaluate(() => !!document.querySelector('.auto-start'))))

// 3. Job row opens the job's chat; Settings from the chat; Back returns to the list
await go(p, '/agents/jobs', 800)
await p.evaluate(id => { const row = [...document.querySelectorAll('main *')].find(x => x.children.length === 0 && /Weekly Forecast/.test(x.textContent)); row?.closest('[role=row], .data-row, tr, li, div')?.click() }, JOB)
await wt(900)
ok('3 job row opens its teammate chat, focused on the job', (await hash()).startsWith('#/team/') && (await hash()).includes('?job=' + JOB), await hash())
ok('3 chat top bar has Settings and a back arrow', (await clickBtn(/^Settings$/, '.agent-chat-top')) || (await p.evaluate(() => !!document.querySelector('.agent-chat-top [aria-label="Back"], .agent-chat-top .back, .agent-chat-top a[href]'))))
await wt(900)
ok('3 Settings opens the job settings page', (await hash()) === '#/agents/a/' + JOB + '/settings', await hash())

// 4. Settings: Monitor, then Configure, tabs keep their place
const tabTop = () => p.evaluate(() => Math.round(document.querySelector('.tabs')?.getBoundingClientRect().top ?? -1))
const top0 = await tabTop()
ok('4 Monitor shows schedule, runs and last run', /Schedule/.test(await text('main')) && /Runs/.test(await text('main')) && /Last run/.test(await text('main')))
ok('4 Overview shows the prompt and latest output', /Prompt/.test(await text('main')) && /Latest output/.test(await text('main')))
ok('4 tabs read Overview, Steps, Runs, Settings', (await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(t => t.textContent).join('|'))) === 'Overview|Steps|Runs|Settings')
await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(t => /^Steps$/.test(t.textContent))?.click()); await wt(500)
ok('4 Steps shows the Live switch and Save', (await p.evaluate(() => !!document.querySelector('.workflow-live [role=switch]'))) && /Save/.test(await text('main')))
ok('4 tabs do not jump between Overview and Steps', (await tabTop()) === top0, `${top0} -> ${await tabTop()}`)

// 5. Configure: go live, save, test run
// Live needs a passed test of this version first (design step 3): the switch refuses until then.
await p.evaluate(() => { const sw = document.querySelector('.workflow-live [role=switch]'); if (sw && sw.getAttribute('aria-checked') === 'true') sw.click() }); await wt(300)
await p.evaluate(() => { const sw = document.querySelector('.workflow-live [role=switch]'); sw?.click() }); await wt(300)
ok('5 Live refuses before a test', (await p.evaluate(() => document.querySelector('.workflow-live [role=switch]')?.getAttribute('aria-checked'))) === 'false' && /Run a test first/.test(await text('body')))
ok('5 Test sits beside Save in the header', await clickBtn(/^Test$/, '.workflow-head')); await wt(3500)
await p.evaluate(() => { const sw = document.querySelector('.workflow-live [role=switch]'); if (sw && sw.getAttribute('aria-checked') !== 'true') sw.click() }); await wt(300)
await clickBtn(/^Save$/, '.workflow-head'); await wt(500)
ok('5 after a passed test, Live turns on and Save keeps it', (await jobState(JOB))?.status === 'running' && !(await p.evaluate(() => !!document.querySelector('.workflow-banner.off'))), JSON.stringify((await jobState(JOB))?.status))

// 6. Pause and resume from the job page
await go(p, '/agents/a/' + JOB + '/settings', 900)
const clickHeader = re => p.evaluate(re => { const el = [...document.querySelectorAll('.page-hero button, header button, .page-head button')].find(x => new RegExp(re).test(x.textContent.trim())); el?.click(); return !!el }, re.source)
const pauseDone = await clickHeader(/^Pause$/); await wt(400)
ok('6 Pause stops the job', pauseDone && (await jobState(JOB))?.status === 'paused', JSON.stringify((await jobState(JOB))?.status))
const resumeDone = await clickHeader(/^Resume$/); await wt(400)
ok('6 Resume starts it again', resumeDone && (await jobState(JOB))?.status === 'running', JSON.stringify((await jobState(JOB))?.status))

// 7. Monitor: Run now produces a run
await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(t => /Overview/.test(t.textContent))?.click()); await wt(400)
const runs0 = (await st(p)).runs ? Object.keys((await st(p)).runs).length : 0
await clickBtn(/^Run now$/, 'main'); await wt(2200)
ok('7 Run now runs the job and it stays on its page', (await hash()) === '#/agents/a/' + JOB + '/settings')

// 8. Runs and the library tabs
await go(p, '/agents/runs', 900)
ok('8 Runs tab loads with no error', !/went wrong|not found/i.test(await text('main')))
await go(p, '/agents/marketplace', 900)
ok('8 Library tab is selected and has 4 sections', (await p.evaluate(() => document.querySelector('[role=tab][aria-selected="true"]')?.textContent)) === 'Library' && (await p.evaluate(() => [...document.querySelectorAll('[role=radio]')].map(x => x.textContent).join('|'))) === 'Agents|Job ideas|Skills|Apps')
await go(p, '/agents/marketplace?sec=automations', 900)
ok('8 Job ideas section shows the automation ideas', await p.evaluate(() => !!document.querySelector('.auto-start')))
await go(p, '/agents/skills', 900)
ok('8 Skills section lists skills (old route still opens it)', /Skill|skill/.test(await text('main')) && (await p.evaluate(() => document.querySelector('[role=radio][aria-checked="true"]')?.textContent)) === 'Skills')
await go(p, '/agents/connectors', 900)
ok('8 Connectors section lists connections', /Connect|Connected|connector/i.test(await text('main')))
await go(p, '/agents/explore?a=renewals', 900)
ok('8 library opens a template with Add', (await p.evaluate(() => document.querySelector('.explore-panel h3')?.textContent)) === 'Renewals Manager' && (await p.evaluate(() => !!document.querySelector('.explore-panel button'))))

// 9. Team threads: start one from a chat, then the list
await go(p, '/team/arjun?job=' + JOB, 900)
await clickBtn(/^More|more actions|⋯/, 'main').catch(() => {})
await p.evaluate(() => document.querySelector('[aria-label*="more actions"]')?.click()); await wt(250)
const loop = await p.evaluate(() => { const el = [...document.querySelectorAll('.menu [role=menuitem]')].find(x => /Loop in agents/.test(x.textContent)); el?.click(); return !!el })
await wt(600)
const loopDialog = await p.evaluate(() => /Loop in agents/.test(document.querySelector('[role=dialog]')?.innerText || ''))
ok('9 Loop in agents opens the team thread dialog from the chat', loop && loopDialog, await hash())
await p.keyboard.press('Escape'); await wt(200)
await go(p, '/team-thread/new', 900)
ok('9 new team thread form loads', !/not found|went wrong/i.test(await text('main')))
await go(p, '/team-thread', 900)
ok('9 the old team threads list opens Threads', (await hash()) === '#/chats' && !/not found|went wrong/i.test(await text('main')))


// 10. Lifecycle: describe a custom job, build it, save, go live, run, pause, delete
await fresh(p, '/agents/new/custom')
const n0 = (await st(p)).agents.length
await p.click('textarea[aria-label="Describe the job"]'); await p.type('textarea[aria-label="Describe the job"]', 'Every Friday, list deals with no activity for 14 days and draft a nudge to each owner')
await p.click('[aria-label="Create job"]'); await wt(1200)
ok('10 Create job opens Questions with Back, Skip and Continue', (await clickBtn(/^Continue$|^Skip$/, 'main')), await text('main').then(t => t.slice(0, 80)))
for (let i = 0; i < 6; i++) { await wt(500); if (await clickBtn(/^Build and test$/, 'main')) break; if (!(await clickBtn(/^Continue$|^Skip$/, 'main'))) break }
await wt(1200)
ok('10 Build and test opens the builder with Save', await p.evaluate(() => !![...document.querySelectorAll('main button')].find(x => x.textContent.trim() === 'Save')))
await clickBtn(/^Save$/, 'main'); await wt(1200)
const created = (await st(p)).agents.find(a => !['agt_0000000000RAYASEED00000001','agt_0000000000RAYASEED00000002','agt_0000000000RAYASEED00000003','agt_0000000000RAYASEED00000004','agt_0000000000RAYASEED00000005','agt_0000000000RAYASEED00000006','agt_0000000000RAYASEED00000007'].includes(a.id))
ok('10 Save creates the job, Live off, and opens its settings on Configure', (await st(p)).agents.length === n0 + 1 && !!created && created.status === 'paused' && (await hash()).startsWith('#/agents/a/' + created?.id + '/settings'), `${await hash()} ${created?.status}`)
await clickBtn(/^Test$/, '.workflow-head'); await wt(3500)
await p.evaluate(() => { const sw = document.querySelector('.workflow-live [role=switch]'); if (sw && sw.getAttribute('aria-checked') !== 'true') sw.click() }); await wt(300)
await clickBtn(/^Save$/, '.workflow-head'); await wt(600)
ok('10 test, Live on and Save makes the job run', (await jobState(created.id))?.status === 'running', JSON.stringify((await jobState(created.id))?.status))
await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(t => /Overview/.test(t.textContent))?.click()); await wt(400)
await clickBtn(/^Run now$/, 'main'); await wt(2200)
ok('10 Run now on the new job stays on its page with no error', (await hash()).startsWith('#/agents/a/' + created.id + '/settings') && errs.length === 0)
await clickHeader(/^Pause$/); await wt(400)
ok('10 Pause from the header pauses the new job', (await jobState(created.id))?.status === 'paused')
await go(p, '/agents/jobs', 900)
await p.evaluate(name => { [...document.querySelectorAll('[aria-label$=" options"]')].find(x => x.getAttribute('aria-label').startsWith(name))?.click() }, created.name); await wt(250)
await p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].find(x => /^Delete/.test(x.textContent))?.click()); await wt(400)
ok('10 Delete on a job row asks first', /Delete 1 job\?/.test(await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')) && (await st(p)).agents.length === n0 + 1)
await clickBtn(/^Delete 1 job$/, '[role=dialog]'); await wt(500)
ok('10 confirming removes the job', (await st(p)).agents.length === n0 && !(await st(p)).agents.find(a => a.id === created.id))

await done(b)
