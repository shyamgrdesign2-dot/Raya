// Automations UX (10 Nov 2026, docs/automations-ux-2026-11-10.md): list hierarchy, 1 primary per view, text rhythm, phone layout.
// Run: BASE=http://localhost:5175/ node tests/automations-ux.test.mjs
import { launch, page, go, fresh, suite, TEST_UI } from './lib.mjs'
const { ok, done } = suite('automations-ux')
const b = await launch()
const flags = (TEST_UI || '').split(',')
const modern = flags.includes('shell') && flags.includes('automations')
const workspaceTab = modern ? '[data-auto-editor-tabs] nav a' : '.tabs [role=tab]'
const chooseTab = (p, name) => p.evaluate((selector, label) => [...document.querySelectorAll(selector)].find(x => x.textContent.trim().startsWith(label))?.click(), workspaceTab, name)


for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(b, w, h)
  await fresh(p, '/automations')
  if (modern) {
    await p.waitForSelector('[data-auto-table] table')
    const list = await p.evaluate(() => {
      const rows = [...document.querySelectorAll('[data-auto-table] tbody tr')]
      const cta = document.querySelector('[data-auto-split] button')
      const actionFits = rows.every(row => {
        const bounds = row.getBoundingClientRect()
        const actions = row.querySelector('[data-auto-row-actions]').getBoundingClientRect()
        return actions.right <= bounds.right + 1 && actions.bottom <= bounds.bottom + 1
      })
      return {
        rows: rows.length, actionFits,
        cta: cta?.textContent.trim(),
        primaries: document.querySelectorAll('[data-auto-split] > button:first-child.raya-button--solid').length,
        triggers: rows.every(row => row.querySelector('[data-auto-trigger], [data-auto-row-name] > span')?.textContent.trim()),
        overflow: document.scrollingElement.scrollWidth > innerWidth + 1,
      }
    })
    ok(`${w} automation list shows seeded rows and their triggers`, list.rows >= 9 && list.triggers, JSON.stringify(list))
    ok(`${w} each row keeps its actions inside the table and the page does not scroll sideways`, list.actionFits && !list.overflow)
    ok(`${w} New automation is the single labeled primary action on the list`, list.cta === 'New automation' && list.primaries === 1)
    await go(p, '/automations/new', 900)
    await p.waitForSelector('[data-auto-new]')
    const dialog = await p.$eval('[data-auto-new]', el => {
      const box = el.getBoundingClientRect()
      const button = el.querySelector('[data-auto-new-footer] button:last-child')
      const draft = button?.getBoundingClientRect()
      return { fits: box.left >= 0 && box.right <= innerWidth + 1 && draft?.right <= box.right, emptyDisabled: button?.disabled }
    })
    ok(`${w} the empty draft action is disabled and inside the dialog`, dialog.fits && dialog.emptyDisabled, JSON.stringify(dialog))
  } else {
    const r = await p.evaluate(() => {
      // 10 Nov 2026: the list is the design system's ActionCard grid (components/Cards.jsx), the same card as Templates.
      const rows = [...document.querySelectorAll('[aria-labelledby="au-yours"] .action-card')]
      const geo = rows.map(row => {
        const n = row.querySelector('.action-card-title').getBoundingClientRect(), m = row.querySelector('.action-card-body').getBoundingClientRect()
        const eye = row.querySelector('.action-card-eyebrow').getBoundingClientRect()
        const act = row.querySelector('.action-card-actions').getBoundingClientRect(), rr = row.getBoundingClientRect()
        return { name: row.querySelector('.action-card-title').textContent, below: m.top >= n.bottom - 1, gap: Math.round(m.top - n.bottom),
          iconFits: eye.bottom <= n.top + 1, actInside: act.bottom <= rr.bottom + 1 && act.top >= rr.top - 1 && act.right <= rr.right + 1 && act.left >= rr.left - 1,
          meta: row.querySelector('.action-card-eyebrow').textContent.split(' · ')[0] + ' · ' + row.querySelector('.action-card-body').textContent }
      })
      const primaries = [...document.querySelectorAll('main .btn.primary, .automation .btn.primary')].filter(x => x.getBoundingClientRect().width > 0).map(x => x.textContent.trim())
      return { geo, primaries: [...new Set(primaries)], sideways: document.scrollingElement.scrollWidth > innerWidth + 1,
        summary: document.querySelector('.automation-summary-line')?.getBoundingClientRect().height || 0, lh: parseFloat(getComputedStyle(document.querySelector('.automation-summary-line')).lineHeight) }
    })
    ok(`${w} list has 9 or more rows`, r.geo.length >= 9, String(r.geo.length))
    ok(`${w} each name sits above its trigger line, -4 to 8px apart (the name's 32px hit box may overlap by 4px; the text does not)`, r.geo.every(g => g.gap >= -4 && g.gap <= 8), JSON.stringify(r.geo.filter(g => !g.below || g.gap < 2 || g.gap > 8).map(g => [g.name, g.gap])))
    ok(`${w} the trigger line sits above the name`, r.geo.every(g => g.iconFits))
    ok(`${w} the card action stays inside its card`, r.geo.every(g => g.actInside), JSON.stringify(r.geo.filter(g => !g.actInside).map(g => g.name)))
    ok(`${w} 1 primary button on the list: New automation`, r.primaries.length === 1 && /New automation/.test(r.primaries[0]), JSON.stringify(r.primaries))
    ok(`${w} every schedule row says Schedule first`, r.geo.filter(g => /^Every|· Every/.test(g.meta)).every(g => /^Schedule · /.test(g.meta)), JSON.stringify(r.geo.map(g => g.meta)))
    ok(`${w} no sideways scroll on the list`, !r.sideways)
    ok(`${w} summary line is at most 2 lines`, r.summary <= r.lh * 2 + 1, `${r.summary}px at ${r.lh}px a line`)

    await go(p, '/automations/new', 900)
    const n = await p.evaluate(() => {
      const foot = document.querySelector('.automation-compose-foot'), kids = [...foot.children].filter(x => x.getBoundingClientRect().width > 0)
      return { footH: foot.getBoundingClientRect().height, kbdLines: Math.round((document.querySelector('.automation-kbd')?.getBoundingClientRect().height || 0) / 16), visible: kids.length, sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }
    })
    ok(`${w} New: the shortcut hint never breaks over lines`, n.kbdLines <= 1, `${n.kbdLines} lines`)
    ok(`${w} New: no sideways scroll`, !n.sideways)
  }

  await go(p, '/automations/a1', 900)
  const e = await p.evaluate(selector => {
    const s = document.querySelector(selector)
    return { text: s?.textContent || '', title: s?.title || '' }
  }, modern ? '[data-auto-cost]' : '.automation-summary')
  if (w === 1440) {
    const clearCost = modern ? /^About \d+ cr per run$/.test(e.text) && /Estimated credits per run/.test(e.title)
      : /^About \d+ credits a run\./.test(e.text) && /When a meeting ends/.test(e.title)
    ok('1440 a1: the bar shows the estimated cost per run', clearCost, e.text)
  }
  // Canvas (React Flow): a1 is a draft, so it shows the trigger, 7 steps and 1 "+" at the end. A click opens that step in the panel.
  // Canvas only (Mothi, 10 Nov: "replace steps with canvas"): no Steps or Canvas switch anywhere.
  const sw = await p.evaluate(() => !!document.querySelector('.automation-view-switch'))
  await new Promise(r => setTimeout(r, 1500))
  const m = await p.evaluate(() => ({ nodes: document.querySelectorAll('.au-map .react-flow__node').length, mapVis: (document.querySelector('.au-map')?.getBoundingClientRect().height || 0) > 0,
    cards: [...document.querySelectorAll('.automation-flow > li')].filter(x => x.getBoundingClientRect().height > 0).length }))
  if (w === 1440) {
    ok('1440 a1: the canvas is the steps view: trigger, 7 steps, 1 add button and the optional goal, no switch', !sw && m.nodes === 10, JSON.stringify(m))
    ok('1440 a1: no step cards and no Add step button beside the canvas', m.cards === 0 && !(await p.evaluate(() => [...document.querySelectorAll('.automation-add')].some(x => x.getBoundingClientRect().width > 0))), JSON.stringify(m))
    await p.evaluate(() => document.querySelectorAll('.au-map .react-flow__node')[3]?.click()); await new Promise(r => setTimeout(r, 300))
    ok('1440 a1: a click on a canvas node opens that step in the panel', /^3\. Draft email/.test(await p.evaluate(() => document.querySelector('.automation-panel-heading')?.textContent || '')))
  } else ok('390 a1: no canvas on a phone, the step cards show', !sw && !m.mapVis && m.cards >= 8, JSON.stringify({ sw, ...m }))

  // Journey (a5, seeded): opens on the canvas, paths side by side and named, a "+" adds a branching step with its own paths.
  await go(p, '/automations/a5', 1500)
  const j = await p.evaluate(() => ({ nodes: document.querySelectorAll('.au-map .react-flow__node').length, adds: document.querySelectorAll('.au-map-add').length,
    labels: [...document.querySelectorAll('.au-map-edge text')].map(t => t.textContent), paths: [...document.querySelectorAll('.automation-paths')].filter(x => x.getBoundingClientRect().height > 0).map(x => x.textContent) }))
  if (w === 1440) {
    ok('1440 a5: a journey opens on the canvas, with the goal beside the trigger', j.nodes === 16 && !!(await p.$('.au-map-node.goal')), JSON.stringify(j))
    ok('1440 a5: each path is named on its first line', ['Happened', 'No reply in 3 days', 'Visited pricing', 'Everyone else', 'A: email, 50%', 'B: LinkedIn, 50%'].every(l => j.labels.includes(l)), JSON.stringify(j.labels))
    await p.evaluate(() => document.querySelector('.au-map-add')?.click()); await new Promise(r => setTimeout(r, 300))
    await p.evaluate(() => [...document.querySelectorAll('.automation-add-item')].find(x => /Wait until/.test(x.textContent))?.click()); await new Promise(r => setTimeout(r, 800))
    const j2 = await p.evaluate(() => ({ nodes: document.querySelectorAll('.au-map .react-flow__node').length, panel: document.querySelector('.automation-panel-heading')?.textContent || '' }))
    ok('1440 a5: + then Wait until adds the step and 2 paths, each with its own +', j2.nodes === j.nodes + 2 && /Wait until/.test(j2.panel), JSON.stringify(j2))
    await chooseTab(p, 'Test'); await new Promise(r => setTimeout(r, 300))
    await p.evaluate(() => [...document.querySelectorAll('main button')].find(x => /Dry run/.test(x.textContent))?.click()); await new Promise(r => setTimeout(r, 1500))
    const dry = await p.evaluate(() => document.querySelector('main').innerText)
    ok('1440 a5: the dry run reads the CRM at each branch and says why it took that path', /Takes "[^"]+"\. Looked back 3 days/.test(dry) || /Would not enter/.test(dry), dry.slice(0, 600))
    // Bound to the CRM (Mothi, 10 Nov: "Yes, bind them"): 5 seeded companies, 5 different outcomes, each with its evidence.
    const runOn = async name => {
      await p.click('[aria-label^="Test company"]'); await new Promise(r => setTimeout(r, 200))
      await p.evaluate(n => [...document.querySelectorAll('.menu .menu-item')].find(x => x.textContent.trim() === n)?.click(), name); await new Promise(r => setTimeout(r, 200))
      await p.evaluate(() => [...document.querySelectorAll('main button')].find(x => /Dry run/.test(x.textContent))?.click()); await new Promise(r => setTimeout(r, 1300))
      return p.evaluate(() => [...document.querySelectorAll('.automation-r p')].map(x => x.textContent).join(' || '))
    }
    const CASES = [['Acme Corp', /Already meets the goal \(Meeting booked\)/], ['Northstar Bio', /Takes "Happened"\. .*replied/], ['HarborGrid', /Takes "Visited pricing"\. .*visits to \/pricing/],
      ['Valeo Systems', /Takes "Everyone else"[\s\S]*Takes "(A: email|B: LinkedIn)"\. Assigned by a fixed draw/], ['Vantage Freight', /Meets an exit rule \(ICP fit below \d+\)\. ICP fit is \d+/]]
    for (const [name, re] of CASES) { const t = await runOn(name); ok(`1440 a5 bound: ${name} gets its own outcome, with evidence`, re.test(t), t.slice(0, 300)) }
    const ns = await runOn('Northstar Bio')
    ok('1440 a5 apps: the Slack step posts to your team in the dry run', /Would post to #sales in Slack/.test(ns), ns.slice(0, 400))
    // Connectors and the data model (Mothi, 10 Nov: "call all connectors, data models").
    await chooseTab(p, 'Steps'); await new Promise(r => setTimeout(r, 1200))
    await p.evaluate(() => document.querySelector('.au-map-add')?.click()); await new Promise(r => setTimeout(r, 300))
    await p.evaluate(() => [...document.querySelectorAll('.automation-add-item')].find(x => /App action/.test(x.textContent))?.click()); await new Promise(r => setTimeout(r, 500))
    await p.click('[aria-label^="App"]'); await new Promise(r => setTimeout(r, 250))
    const apps = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].map(x => x.textContent.trim()))
    ok('1440 apps: every connector with an action is offered, connected first', apps.length >= 30 && /\(connected\)$/.test(apps[0]) && apps.some(x => /^LinkedIn/.test(x)), apps.slice(0, 5).join(' | '))
    await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].find(x => /^LinkedIn/.test(x.textContent.trim()))?.click()); await new Promise(r => setTimeout(r, 500))
    const blk = await p.evaluate(() => ({ node: [...document.querySelectorAll('.au-map-node.blocked')].map(x => x.innerText).join(' '), panel: document.querySelector('.automation-panel').innerText }))
    ok('1440 apps: an app that is not connected is blocked on the canvas and says how to fix it', /Blocked: LinkedIn is not connected/.test(blk.node) && /Connect it in Settings > Connectors/.test(blk.panel), JSON.stringify(blk).slice(0, 300))
    await p.evaluate(() => document.querySelectorAll('.au-map .react-flow__node')[0]?.click()); await new Promise(r => setTimeout(r, 300))
    await p.click('[aria-label^="Runs on"]'); await new Promise(r => setTimeout(r, 250))
    const objs = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].map(x => x.textContent.trim())); await p.keyboard.press('Escape')
    ok('1440 data model: Runs on offers every object', ['Companies', 'People', 'Deals'].every(x => objs.includes(x)) && objs.length >= 6, objs.join(', '))
    await p.evaluate(() => [...document.querySelectorAll('.au-map .react-flow__node')].find(x => /Split/.test(x.textContent))?.click()); await new Promise(r => setTimeout(r, 300))
    await p.click('.automation-rule [aria-label^="Rule"]'); await new Promise(r => setTimeout(r, 250))
    const rules = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].map(x => x.textContent.trim())); await p.keyboard.press('Escape')
    ok('1440 data model: a split rule reads connector activity and every company field', ['Activity: Job change', 'Activity: Usage drop', 'Activity: Deal stage change', 'Field: Industry', 'Field: ICP fit'].every(x => rules.includes(x)), rules.join(', '))
  } else ok('390 a5: the step cards name each branch\'s paths in words', j.paths.some(t => /2 paths: Happened, No reply in 3 days/.test(t)), JSON.stringify(j.paths))
  await p.close()
}
{
  // 1 thing to build (10 Nov 2026, Mothi: "why do we have both"). The New menu offers 3 ways to start and no second kind of
  // automation; a blank one can take a goal, and lose it again. The journey shape is a template.
  const p = await page(b, 1440, 900), wait = ms => new Promise(r => setTimeout(r, ms)); await fresh(p, '/automations')
  const menuItem = '[role="menu"] [role="menuitem"]'
  const openNewMenu = async () => {
    if (modern) await p.click('[data-auto-split] button:last-child')
    else await p.evaluate(() => [...document.querySelectorAll('main .btn.primary')].find(x => /New automation/.test(x.textContent))?.click())
    await p.waitForSelector(menuItem, { visible: true })
  }
  await openNewMenu()
  const menu = await p.$$eval(menuItem, (items, styled) => items.map(x => styled ? x.textContent.trim() : x.querySelector('.grow')?.childNodes[0]?.textContent), modern)
  const templateLabel = modern ? 'From a template' : 'Start from a template'
  ok('New automation offers three ways to start', menu.join('|') === 'Describe it|Start blank|' + templateLabel, menu.join('|'))
  if (modern) await go(p, '/automations/templates', 900)
  const tpl = await p.$$eval(modern ? '[data-auto-templates] h2' : '[aria-labelledby="as-h"] .action-card-title', items => items.map(x => x.textContent.trim()))
  ok('the journey shape is a template: Funding signal to meeting', tpl.includes('Funding signal to meeting'), tpl.join(', '))
  if (modern) await openNewMenu()
  const blank = (await p.evaluateHandle(sel => [...document.querySelectorAll(sel)].find(x => /Start blank/.test(x.textContent)), menuItem)).asElement()
  await blank?.click(); await wait(1500)
  const nodes = () => p.evaluate(() => [...document.querySelectorAll('.au-map-node')].map(x => x.innerText.replace(/\n+/g, ' | ')))
  const pick = async (label, opt) => { await p.evaluate(l => document.querySelector(`.select-button[aria-label^="${l}"]`)?.click(), label); await wait(250); await p.evaluate(o => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].find(x => x.textContent.trim() === o)?.click(), opt); await wait(400) }
  const n0 = await nodes(); await pick('Stops when', 'Meeting booked'); const n1 = await nodes()
  await p.evaluate(() => [...document.querySelectorAll('.au-map-node')].find(x => /Goal:/.test(x.innerText))?.click()); await wait(300); await pick('Goal', 'No goal'); const n2 = await nodes()
  ok('a blank automation offers a goal, takes one, and drops it again', n0.some(x => /^Add a goal/.test(x)) && n1.some(x => /^Goal: Meeting booked/.test(x)) && n2.some(x => /^Add a goal/.test(x)) && !n2.some(x => /Once only/.test(x)), JSON.stringify({ n0, n1, n2 }))
  await p.close()
}
await done(b)
