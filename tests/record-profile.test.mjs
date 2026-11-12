// Company and person pages against Intercom's (9 Nov 2026, Mothi: "retest again for capabilities matching intercom style for company
// detail & person detail"). Reference: Intercom company page (logo, name with edit, Message company, details with See more and Edit,
// segments, tags, notes, delete; tabs People, Conversations, Tickets; per-person stats) and person page (avatar, type, company,
// location, local time, owner; ⋯ and Send a message; details, notes, qualification, latest conversations, tags; filtered feed).
// Each check is 1 capability. A failing check is a gap, not a flake: it names what Intercom has and Raya does not.
// Run: BASE=http://localhost:5175/ node tests/record-profile.test.mjs
import { launch, page, go, fresh, suite, wt, errs } from './lib.mjs'
const { ok, done } = suite('record-profile')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const q = (sel, fn = 'length') => p.evaluate((s, f) => { const n = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()); return f === 'length' ? n.length : n.map(e => e.innerText.trim()) }, sel, fn)
const text = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const btn = re => p.evaluate(r => [...document.querySelectorAll('main button, main a')].some(x => x.checkVisibility() && new RegExp(r, 'i').test((x.getAttribute('aria-label') || x.innerText).trim())), re.source)

for (const [kind, path] of [['company', '/crm/companies/001RAYA00000009YDA'], ['person', '/crm/people/003RAYA00000007YDA']]) {
  await go(p, path, 1500)
  const K = kind === 'company' ? 'C' : 'P'
  // Header: who
  ok(`${K}1 header: ${kind === 'company' ? 'logo tile' : 'avatar'}, name and type chip`, (await q(kind === 'company' ? '.record-hero-logo' : '.record-hero-avatar .avatar')) === 1 && (await q('.record-hero h1')) === 1 && (await q('.record-hero-kind')) === 1)
  ok(`${K}2 header: status chip (${kind === 'company' ? 'tier' : 'stance'})`, (await q('.record-hero-chip')) === 1)
  const facts = await q('.record-hero-facts li', 'text')
  ok(`${K}3 header: at least 3 key facts in 1 line`, facts.length >= 3, facts.join(' | '))
  if (kind === 'person') {
    ok('P3a header: company links to its page', await btn(/^Brightline Health$/) && (await q('.record-hero .record-page-subtitle')) === 1)
    ok('P3b header: local time, as Intercom shows', facts.some(f => /\d{1,2}:\d{2}|local time/i.test(f)), facts.join(' | '))
    ok('P3c header: owner, as Intercom shows', facts.some(f => /owner|Reed|Morgan|Ben/i.test(f)), facts.join(' | '))
  }
  // Header: numbers
  const stats = await q('.record-hero-stat dt', 'text')
  ok(`${K}4 header: 4 stats, label over value`, stats.length === 4, stats.join(' | '))
  // Header: actions
  ok(`${K}5 header: ⋯ menu with delete`, (await p.evaluate(() => !!document.querySelector('[aria-label$="actions"][aria-haspopup=menu]'))))
  ok(`${K}6 header: 1 primary action (Intercom: ${kind === 'company' ? 'Message company' : 'Send a message'})`, (await q('.record-page .page-hero .btn.primary, .record-hero-actions .btn.primary')) >= 1)
  ok(`${K}7 name edits in place (Intercom: pencil by the name)`, await btn(/^(Edit name|Rename)/))
  // Details column
  const side = await text('.record-page-side')
  ok(`${K}8 Details column on the left of the work`, await p.evaluate(() => { const s = document.querySelector('.record-page-side')?.getBoundingClientRect(), m = document.querySelector('.record-page-main')?.getBoundingClientRect(); return !!s && !!m && s.right <= m.left + 1 }) && /^Details/.test(side))
  await p.evaluate(() => document.querySelector('.record-page-side .record-page-value')?.click()); await wt(300)
  ok(`${K}9 a detail edits in place`, (await q('.record-page-side input, .record-page-side textarea, .record-page-side [role=listbox], [role=menu]')) >= 1)
  await p.keyboard.press('Escape'); await wt(200)
  // Over 6 fields: the first 6, then See N more. 6 or fewer: all of them, no button.
  const nProps = await q('.record-page-side .record-page-property')
  ok(`${K}10 details show 6, then See more (Intercom: See 35 more)`, kind === 'company' ? nProps === 6 && /See 2 more/.test(side) : nProps === 5 && !/See \d+ more/.test(side), `${nProps} shown`)
  ok(`${K}11 tags (Intercom: ${kind === 'company' ? 'Company' : 'User'} tags, + Add tag)`, /tags?/i.test(await text('main')) && await btn(/add tag/))
  ok(`${K}12 a note can be added without leaving the overview (Intercom: Add a note card)`, (await q('.record-page-side textarea, .record-page-main > section textarea')) >= 1 || await btn(/^add (a )?note/))
  // Work column
  const tabs = await q('.record-page-tabs [role=tab]', 'text')
  ok(`${K}13 conversations: emails and meetings tabs with counts`, tabs.some(t => /emails/i.test(t)) && tabs.some(t => /meetings/i.test(t)), tabs.join(' | '))
  ok(`${K}14 activity feed on the overview`, /Activity/.test(await text('.record-page-main')) && (await q('.timeline li')) >= 1)
  ok(`${K}15 activity filter (Intercom: Their messages & conversations ▾)`, (await q('.record-page-main [aria-label*="Filter activity"], .record-page-main [aria-label^="Show:"]')) >= 1)
  if (kind === 'company') {
    const main = await text('.record-page-main')
    ok('C16 the company lists its people', /People/.test(main) && /Ines Duarte/.test(main))
    // Only the People section counts: the next sections (meetings, runs) also carry dates.
    const ppl = await p.evaluate(() => { const h = [...document.querySelectorAll('.record-page-main .section-label-title')].find(x => /^People/.test(x.innerText)); const sec = h?.closest('section') || h?.parentElement?.parentElement; return sec?.innerText || '' })
    ok('C17 each person shows when they were last contacted (Intercom: Last seen, Last contacted)', /Ines Duarte/.test(ppl) && /(last contacted|last touch|ago|yesterday|today)/i.test(ppl), ppl.slice(0, 200))
    ok('C18 the company lists its deals with stage and amount', /Brightline Health, Renewal \+ upsell[\s\S]{0,40}\$640K/.test(main))
  } else {
    ok('P16 role and company are on the overview', /Role/.test(await text('.record-page-main')) && /Head of RevOps/.test(await text('.record-page-main')))
  }
}
// Behaviour: each new capability does what it says, on the person page.
await go(p, '/crm/people/003RAYA00000007YDA', 1200)
const MI = '[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox]'
// Rename
await p.click('[aria-label="Edit name"]'); await wt(200)
await p.evaluate(() => { const i = document.querySelector('.record-hero-rename'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Ines Duarte-Lee'); i.dispatchEvent(new Event('input', { bubbles: true })) })
await p.keyboard.press('Enter'); await wt(400)
ok('B1 rename: Enter saves the new name in the header and the breadcrumb', await p.evaluate(() => document.querySelector('.record-hero h1')?.innerText === 'Ines Duarte-Lee' && /Ines Duarte-Lee/.test(document.querySelector('.crm-breadcrumb')?.innerText || '')))
// Tag
await p.evaluate(() => [...document.querySelectorAll('.rp-side-card button')].find(b => /Add tag/.test(b.textContent))?.click()); await wt(200)
await p.type('[aria-label="New tag"]', 'Budget owner'); await p.keyboard.press('Enter'); await wt(300)
ok('B2 tag: added, shown as a chip, kept after reload', /Budget owner/.test(await text('.rp-tags')))
await p.reload(); await wt(1500)
ok('B2 tag: still there after a reload', /Budget owner/.test(await text('.rp-tags')))
// Note
await p.type('#rp-note', 'Prefers a call on Tuesdays'); await wt(150)
await p.evaluate(() => [...document.querySelectorAll('.rp-note-actions button')].find(b => b.textContent.trim() === 'Add note')?.click()); await wt(400)
ok('B3 note: added from Details, shown on the card and in Activity', /Prefers a call on Tuesdays/.test(await text('.rp-note')) && /added a note: Prefers a call on Tuesdays/.test(await text('.timeline')))
// Filter: All, then Notes and tasks. The filtered list is shorter and holds no field changes.
const allAct = await q('.timeline li')
await p.click('[aria-label^="Filter activity"]'); await wt(250)
await p.evaluate(mi => [...document.querySelectorAll(mi)].find(o => /Notes and tasks/.test(o.textContent))?.click(), MI); await wt(300)
const notesOnly = await q('.timeline li', 'text')
ok('B4 filter: Notes and tasks keeps the note, drops field changes and meetings', notesOnly.some(t => /Prefers a call on Tuesdays/.test(t)) && notesOnly.length < allAct && !notesOnly.some(t => /changed .* to|QBR/.test(t)), `${allAct} all, ${notesOnly.length} shown: ` + JSON.stringify(notesOnly).slice(0, 300))
// Message
await p.evaluate(() => [...document.querySelectorAll('.record-hero-actions button')].find(b => /Send a message/.test(b.textContent))?.click()); await wt(300)
await p.type('[role=dialog] input', 'Pilot plan for Q1'); await wt(100)
await p.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.trim() === 'Save draft')?.click()); await wt(500)
const dr = await p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).drafts.find(d => d.origin === 'record'))
ok('B5 message: saves a pending draft to the person, nothing sent', dr?.status === 'pending' && dr.toAddress === 'ines.d@brightline.health' && dr.subject === 'Pilot plan for Q1', JSON.stringify(dr || {}).slice(0, 160))
// Company: See more opens the rest.
await go(p, '/crm/companies/001RAYA00000009YDA', 1200)
await p.evaluate(() => [...document.querySelectorAll('.rp-more')][0]?.click()); await wt(250)
ok('B6 See 2 more shows all 8 company fields, then Show less', (await q('.record-page-side .record-page-property')) === 8 && /Show less/.test(await text('.record-page-side')))

// Dividers (9 Nov 2026, Mothi: "fix the divider line throughout"): the column divider runs the page's full length, and each section
// has 1 edge: a card, with no 2nd rule line drawn inside it.
for (const path of ['/crm/companies/001RAYA00000003YDA', '/crm/people/003RAYA00000007YDA']) {
  await go(p, path, 1200)
  const d = await p.evaluate(async () => { const c = document.querySelector('.record-page-cols'); c.scrollTop = c.scrollHeight; await new Promise(r => setTimeout(r, 200))
    const a = document.querySelector('.record-page-side').getBoundingClientRect(), m = document.querySelector('.record-page-main').getBoundingClientRect()
    const secs = [...document.querySelectorAll('.record-page-main .record-page-sec')]
    return { full: Math.abs(a.bottom - m.bottom) < 2 && Math.abs(a.height - m.height) < 2, cards: secs.every(s => getComputedStyle(s).borderTopWidth === '1px'), rules: [...document.querySelectorAll('.record-page-main .section-label-rule')].filter(r => r.checkVisibility()).length, n: secs.length } })
  ok(`D1 ${path.split('/')[2]}: the column divider runs the full length`, d.full)
  ok(`D2 ${path.split('/')[2]}: every section is 1 card, no rule line inside`, d.cards && d.rules === 0 && d.n >= 3, JSON.stringify(d))
}

// Tabs stay put (9 Nov 2026, Mothi: "each tab is wobbling, on click its jumping"): every tab sits at the same x on every tab, so a
// click never slides the bar. It slid 129px when the work column shrank to a narrow tab's content.
for (const path of ['/crm/companies/001RAYA00000003YDA', '/crm/people/003RAYA00000001YDA']) {
  await go(p, path, 1200)
  const lefts = () => p.evaluate(() => [...document.querySelectorAll('.record-page-tabs [role=tab]')].map(t => Math.round(t.getBoundingClientRect().left)).join(','))
  const first = await lefts(), moved = []
  for (const name of ['TASKS', 'NOTES', 'EMAILS', 'MEETINGS', 'FILES', 'OVERVIEW']) {
    await p.evaluate(n => [...document.querySelectorAll('.record-page-tabs [role=tab]')].find(t => t.innerText.trim().toUpperCase().startsWith(n))?.click(), name); await wt(350)
    const now = await lefts(); if (now !== first) moved.push(`${name}: ${now}`)
  }
  ok(`T1 ${path.split('/')[2]}: the tab bar does not move when a tab is clicked`, !moved.length && !!first, moved.length ? `first ${first} | ${moved.join(' | ')}` : first)
}

// No rule under the header (Mothi: "the horizontal divider line is unnecessary"), and a tab's keyboard ring is whole: it sits inside
// the tab, so the scrolling tab row cannot clip its top and bottom (it showed as 2 green bars).
await go(p, '/crm/companies/001RAYA00000003YDA', 1200)
ok('H1 no rule line under the header', await p.evaluate(() => getComputedStyle(document.querySelector('.record-hero')).borderBottomWidth === '0px'))
await p.click('.record-page-tabs [role=tab]'); await p.keyboard.press('Tab'); await p.keyboard.down('Shift'); await p.keyboard.press('Tab'); await p.keyboard.up('Shift'); await wt(300)
const ring = await p.evaluate(() => { const t = document.activeElement, s = getComputedStyle(t), r = t.getBoundingClientRect(), l = t.closest('[role=tablist]')?.getBoundingClientRect(); const o = parseFloat(s.outlineOffset), w = parseFloat(s.outlineWidth)
  return { tab: t.getAttribute('role'), fv: t.matches(':focus-visible'), inside: !!l && r.top - o - w >= l.top - 0.5 && r.bottom + o + w <= l.bottom + 0.5, s: [s.outlineStyle, s.outlineWidth, s.outlineOffset].join(' ') } })
ok('H2 a tab\'s keyboard ring is whole inside the tab row', ring.tab === 'tab' && ring.fv && ring.inside, JSON.stringify(ring))
// Labels in Details stay on 1 line ("Employees" broke as "Employee s" at 72px).
{ const broke = await p.evaluate(() => [...document.querySelectorAll('.rp-details .record-page-label')].filter(l => { const r = document.createRange(); r.selectNodeContents(l); const lh = parseFloat(getComputedStyle(l).lineHeight) || 20, tops = [...r.getClientRects()].map(x => x.top); return Math.max(...tops) - Math.min(...tops) > lh / 2 }).map(l => l.innerText))
  ok('H3 every Details label sits on 1 line', !broke.length, broke.join(', ')) }

// Phone width: nothing scrolls sideways, stats wrap to 2 by 2.
await p.setViewport({ width: 375, height: 812 }); await go(p, '/crm/people/003RAYA00000007YDA', 1200)
ok('M1 phone: no sideways scroll on the person page', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
ok('M3 phone: the name and facts keep at least 220px beside the avatar', await p.evaluate(() => (document.querySelector('.record-hero-who')?.getBoundingClientRect().width || 0) >= 220), String(await p.evaluate(() => Math.round(document.querySelector('.record-hero-who')?.getBoundingClientRect().width || 0))))
ok('M2 phone: stats sit 2 by 2', await p.evaluate(() => { const s = [...document.querySelectorAll('.record-hero-stat')].map(e => Math.round(e.getBoundingClientRect().top)); return s.length === 4 && s[0] === s[1] && s[2] === s[3] && s[2] > s[0] }))
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close(); done()
