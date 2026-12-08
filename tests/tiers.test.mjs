// Lead and specialist teammates (18 Oct 2026): Chief of Staff and Forecast Analyst lead on Explore, the Team tab and the sidebar; 10 specialists;
// the 'Chief of Staff sent this to <name>' chip shows only above a reply that ran that teammate's job, and Switch hands the ask over.
import { launch, page, go, wt, st, fresh, suite, ART, TEST_UI } from './lib.mjs'
const { ok, done } = suite('tiers')
const b = await launch()
for (const w of [1440, 390]) {
  const p = await page(b, w, w < 500 ? 844 : 900)
  await fresh(p, '/agents/explore')
  const r = await p.evaluate(() => ({
    leads: [...document.querySelectorAll('.lead-card .lead-name')].map(x => x.textContent),
    badges: [...document.querySelectorAll('.lead-card .lead-badge')].map(x => x.textContent),
    specs: [...document.querySelectorAll('.spec-card b')].map(x => x.textContent),
    leadFirst: !!document.querySelector('.roster') && document.querySelector('.roster').compareDocumentPosition(document.querySelector('#explore-rec') || document.body) & Node.DOCUMENT_POSITION_FOLLOWING,
    request: [...document.querySelectorAll('.explore-spec-heading .btn')].map(x => x.textContent).join(),
    cols: getComputedStyle(document.querySelector('.spec-grid')).gridTemplateColumns.split(' ').length,
    rules: !!document.querySelector('.lead-card .link-button'),
  }))
  await p.screenshot({ path: ART + `after-teammates-explore-${w}.png`, fullPage: false })
  ok(`${w} 2 leads: Chief of Staff then Forecast Analyst, with badges`, r.leads.join() === 'Chief of Staff,Forecast Analyst' && r.badges.join() === 'Team lead,RevOps lead', JSON.stringify(r))
  ok(`${w} 10 specialists, leads not among them`, r.specs.length === 10 && !r.specs.includes('Chief of Staff') && !r.specs.includes('Forecast Analyst'), r.specs.join())
  ok(`${w} roster sits above the job library`, !!r.leadFirst)
  // 10 Nov 2026 (IA step 2): the step builder left, so the specialists' button opens the agent Library.
  ok(`${w} Find an agent opens the Library`, /Find an agent/.test(r.request) && await p.evaluate(() => { [...document.querySelectorAll('.explore-spec-heading .btn')][0].click(); return true }) && (await wt(400), (await p.evaluate(() => location.hash)) === '#/agents/marketplace'))
  ok(`${w} specialist grid: ${w < 640 ? 1 : 3} columns`, r.cols === (w < 640 ? 1 : 3), r.cols)
  ok(`${w} Forecast Analyst's card links to the admin write rules`, r.rules)
  // Team tab and sidebar: leads first.
  await go(p, '/agents', 700)
  await p.screenshot({ path: ART + `after-teammates-team-${w}.png` })
  const flags = (TEST_UI || '').split(',')
  const teamSelector = flags.includes('shell') && flags.includes('agents') ? '[data-agents-card] [data-agents-card-link]' : '.mate-card h3'
  const team = await p.$$eval(teamSelector, cards => cards.map(card => card.textContent.trim()))
  ok(`${w} Team tab: Forecast Analyst (lead) first`, team[0] === 'Forecast Analyst', team.join())
  if (w === 1440) {
    // The sidebar Team section was removed (22 Oct 2026): no teammate rows in the sidebar.
    const side = await p.evaluate(() => document.querySelectorAll('.side .team-row').length)
    ok('sidebar has no Team section', side === 0, String(side))
  }
  // Routing: an outbound ask runs Outbound Prospector's job, so the chip names him. Switch hands the ask to another teammate's chat.
  await go(p, '/home', 600)
  await p.focus('.home-hero textarea'); await p.keyboard.type('Find CTOs of AI startups in NYC, qualify them and book meetings'); await p.keyboard.press('Enter'); await wt(2500)
  const chip = await p.evaluate(() => document.querySelector('.route-chip')?.getAttribute('aria-label'))
  // 9 Nov 2026 (Shell.jsx RouteChip): the chip says who is on it, not the internal hand-off.
  ok(`${w} routed ask shows "Outbound Prospector is on this"`, chip === 'Outbound Prospector is on this', chip)
  if (w === 1440) await p.screenshot({ path: ART + 'after-route-chip-1440.png' })
  await p.evaluate(() => document.querySelector('.route-switch')?.click()); await wt(300)
  const picked = await p.evaluate(() => { const it = [...document.querySelectorAll('.menu-item')].find(x => /Forecast Analyst/.test(x.textContent)); it?.click(); return !!it })
  await wt(1800)
  const sw = await p.evaluate(() => location.hash), s = await st(p)
  // 10 Nov 2026 (IA step 2): Renewals Manager had a job only through the Upsell report, now an automation. Forecast Analyst keeps one.
  ok(`${w} Switch hands the ask to Forecast Analyst's chat`, picked && sw === '#/team/arjun' && JSON.stringify(s).includes('Find CTOs of AI startups in NYC, qualify them and book meetings'), sw)
  // An ask that runs no teammate's job gets no chip.
  await go(p, '/home', 600)
  await p.focus('.home-hero textarea'); await p.keyboard.type('remind me to call Ron at 3pm'); await p.keyboard.press('Enter'); await wt(2200)
  ok(`${w} unrouted ask: no chip`, await p.evaluate(() => /^#\/chat\//.test(location.hash) && !document.querySelector('.route-chip')))
  await p.close()
}
await done(b)
