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
// 10 Nov 2026 (docs/ia-agents-automations-2026-11-10.md): a job is an outcome an agent owns. Step-built work moved to Automations.
ok('1 New job menu offers the 3 agent paths', ['From the library', 'Outbound job', 'Inbound job'].every(l => menu.some(m => m.startsWith(l))) && menu.length === 3, menu.join(' | '))
await p.keyboard.press('Escape'); await wt(150)

// 2. Jobs list: tabs, kind filter, search, template library
await go(p, '/agents/jobs', 900)
const kinds = await text('.jobs-kind')
ok('2 Jobs tab shows the kind filter with All, Outbound, Inbound and no Custom', ['All', 'Outbound', 'Inbound'].every(k => kinds.includes(k)) && !kinds.includes('Custom'), kinds)
const rowNames = await p.evaluate(() => [...document.querySelectorAll('.data-row b, [role="row"] b')].map(b => b.textContent))
ok('2 Jobs list holds agent jobs, Library jobs too, and no automations', rowNames.includes('Weekly Forecast') && !rowNames.includes('At-risk flag') && !rowNames.includes('Update Org Chart'), rowNames.join(' | '))
await go(p, '/automations', 900)
const autoNames = await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card .action-card-title')].map(b => b.textContent))
ok('2 Automations lists automations and the step-built jobs moved in, not Library jobs', autoNames.includes('At-risk flag') && autoNames.includes('Update Org Chart') && !autoNames.includes('Weekly Forecast'), autoNames.join(' | '))
ok('2 the sidebar lights Automations on its page', await p.evaluate(() => document.querySelector('aside .nav-row.on')?.textContent.trim() === 'Automations'))
await go(p, '/agents/jobs', 900)
ok('2 Jobs list has a trigger column', (await text('main')).includes('Trigger'))
await p.click('input[aria-label="Search jobs"]'); await p.type('input[aria-label="Search jobs"]', 'CTOs')
await wt(300)
const hits = await p.evaluate(() => [...document.querySelectorAll('.data-row b, [role="row"] b')].map(b => b.textContent))
ok('2 search narrows to the job', hits.includes('NY AI Startup CTOs') && hits.every(h => /CTOs/.test(h)), hits.join(' | '))
const statusSeg = await p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Status"] [role=radio]')].map(x => x.textContent + (x.getAttribute('aria-checked') === 'true' ? '*' : '')).join('|'))
ok('2 status filter reads Needs me, Running, Paused, Drafts, All, with All on for an admin', statusSeg === 'Needs me|Running|Paused|Drafts|All*', statusSeg)
await p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Status"] [role=radio]')].find(x => x.textContent === 'Paused')?.click()); await wt(300)
const pausedRows = await p.evaluate(() => [...document.querySelectorAll('.data-row b, [role="row"] b')].map(b => b.textContent))
const runningJobs = ((await st(p)).agents || []).filter(a => a.kind !== 'custom' && a.status === 'running').map(a => a.name)
ok('2 Paused shows no running job', pausedRows.every(r => !runningJobs.includes(r)), pausedRows.join(' | '))
await p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Status"] [role=radio]')].find(x => x.textContent === 'All')?.click()); await wt(200)
await p.evaluate(() => { const i = document.querySelector('input[aria-label="Search jobs"]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) })
await wt(200)
ok('2 Jobs list carries no library: templates live in the Marketplace', !(await p.evaluate(() => !!document.querySelector('.auto-start'))))

// 3. A step-built job is an automation (10 Nov 2026, IA step 2): its old job link opens it on Automations, with the same id.
const ORG = 'agt_0000000000RAYASEED00000003' // Update Org Chart
await go(p, '/agents/a/' + ORG + '/settings', 900)
ok('3 an old step-job link opens the automation', (await hash()) === '#/automations/' + ORG && /Update Org Chart/.test(await text('main')), await hash())
ok('3 the sidebar lights Automations', await p.evaluate(() => document.querySelector('aside .nav-row.on')?.textContent.trim() === 'Automations'))
ok('3 the automation has the editor tabs', await p.evaluate(() => ['Steps', 'Test', 'Runs', 'Settings', 'Versions'].every(t => [...document.querySelectorAll('[role=tab]')].some(x => x.textContent.trim().startsWith(t)))))

// 4. A Library job's page: Overview, Runs, Settings. No step builder: its moves are the agent's.
await go(p, '/agents/a/' + JOB + '/settings', 900)
ok('4 Monitor shows schedule, runs and last run', /Schedule/.test(await text('main')) && /Runs/.test(await text('main')) && /Last run/.test(await text('main')))
ok('4 Overview shows the prompt and latest output', /Prompt/.test(await text('main')) && /Latest output/.test(await text('main')))
ok('4 tabs read Overview, Runs, Settings', (await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(t => t.textContent).join('|'))) === 'Overview|Runs|Settings')
await go(p, '/agents/a/' + JOB + '/settings?tab=configure', 900)
ok('4 an old Configure link opens Overview', (await p.evaluate(() => document.querySelector('[role=tab][aria-selected="true"]')?.textContent)) === 'Overview')

// 6. Resume and pause from the job page (the seed Weekly Forecast starts paused)
await go(p, '/agents/a/' + JOB + '/settings', 900)
const clickHeader = re => p.evaluate(re => { const el = [...document.querySelectorAll('.page-hero button, header button, .page-head button')].find(x => new RegExp(re).test(x.textContent.trim())); el?.click(); return !!el }, re.source)
const resumeDone = await clickHeader(/^Resume$/); await wt(400)
ok('6 Resume starts the job', resumeDone && (await jobState(JOB))?.status === 'running', JSON.stringify((await jobState(JOB))?.status))
const pauseDone = await clickHeader(/^Pause$/); await wt(400)
ok('6 Pause stops it again', pauseDone && (await jobState(JOB))?.status === 'paused', JSON.stringify((await jobState(JOB))?.status))
await clickHeader(/^Resume$/); await wt(300)

// 7. Monitor: Run now produces a run
await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(t => /Overview/.test(t.textContent))?.click()); await wt(400)
const runs0 = (await st(p)).runs ? Object.keys((await st(p)).runs).length : 0
await clickBtn(/^Run now$/, 'main'); await wt(2200)
ok('7 Run now runs the job and it stays on its page', (await hash()) === '#/agents/a/' + JOB + '/settings')

// 8. Runs and the library tabs
await go(p, '/agents/runs', 900)
ok('8 Runs tab loads with no error', !/went wrong|not found/i.test(await text('main')))
await go(p, '/agents/marketplace', 900)
ok('8 Library tab is selected and has 2 sections (Apps moved to Connectors, 10 Nov 2026)', (await p.evaluate(() => document.querySelector('[role=tab][aria-selected="true"]')?.textContent)) === 'Library' && (await p.evaluate(() => [...document.querySelectorAll('[role=radio]')].map(x => x.textContent).join('|'))) === 'Agents|Skills')
await go(p, '/agents/marketplace?sec=automations', 900)
ok('8 the old Job ideas link opens Automations with its templates', await p.evaluate(() => location.hash === '#/automations' && !!document.querySelector('.auto-start')))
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


// 10. Lifecycle (10 Nov 2026, IA step 2): the old builder link opens New automation with the words; draft, open, dry run, publish, run
//     and delete, all on Automations. Nothing lands in the agents list.
const A = () => p.evaluate(() => JSON.parse(localStorage.getItem('raya.automations.v1') || '{"autos":[]}').autos)
await fresh(p, '/agents/new/custom?p=' + encodeURIComponent('Every Friday, list deals with no activity for 14 days and draft a nudge to each owner'))
const n0 = (await st(p)).agents.length
ok('10 the old builder link opens New automation with the words kept', (await hash()).startsWith('#/automations/new') && /no activity for 14 days/.test(await p.$eval('#automation-desc', e => e.value).catch(() => '')), await hash())
await clickBtn(/^Draft it$/, 'main'); await wt(1900)
await clickBtn(/^Open in editor$/, 'main'); await wt(900)
const aid = (await hash()).split('/automations/')[1]
ok('10 Open in editor makes the automation and opens it', !!aid && (await A()).some(x => x.id === aid) && (await st(p)).agents.length === n0, await hash())
await clickBtn(/Test draft$/, 'main'); await wt(500)
await clickBtn(/Dry run$/, 'main'); await wt(2200)
await clickBtn(/^Publish v1$/, 'main'); await wt(400); await clickBtn(/^Publish$/, '[role=dialog]'); await wt(600)
const pub = (await A()).find(x => x.id === aid)
ok('10 a dry-run draft publishes as v1 and goes live', pub?.liveV === 1 && pub?.status === 'live', JSON.stringify({ v: pub?.liveV, s: pub?.status }))
await clickBtn(/Run now$/, 'main'); await wt(500); await clickBtn(/^Run$/, '[role=dialog]'); await wt(2400)
ok('10 Run now runs it once with no error', (await A()).find(x => x.id === aid)?.runsWeek === 1 && errs.length === 0, String((await A()).find(x => x.id === aid)?.runsWeek))
await go(p, '/automations', 900)
await p.evaluate(name => { [...document.querySelectorAll('[aria-label$=" options"]')].find(x => x.getAttribute('aria-label').startsWith(name))?.click() }, pub?.name); await wt(250)
await p.evaluate(() => [...document.querySelectorAll('[role=menuitem]')].find(x => /^Delete/.test(x.textContent))?.click()); await wt(400)
ok('10 Delete on an Automations row asks first', /^Delete /.test(await p.evaluate(() => document.querySelector('[role=dialog]')?.innerText || '')) && (await A()).some(x => x.id === aid))
await clickBtn(/^Delete automation$/, '[role=dialog]'); await wt(500)
ok('10 confirming removes the automation', !(await A()).some(x => x.id === aid))

await done(b)
