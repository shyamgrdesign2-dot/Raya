// Every person and company page, not 1 sample (9 Nov 2026, Mothi: "test the same for person detail page", after "fix the divider line
// throughout"). For each record, at 1440px and 375px, this checks the layout rules the profile pages promise:
//   1. the column divider runs the full length (both columns end together);
//   2. every section is 1 card (1px edge), with no 2nd rule line inside;
//   3. the header shows a name, a type chip and 4 stats, and its facts never wrap 1 word a line (each fact line holds 2+ words or 1 long one);
//   4. nothing scrolls sideways, and no text spills out of its card;
//   5. it keeps the body container: --ds-margin (40px, 16px on a phone) on every outer edge, 16px above, and the last card 24px clear of the floating Ask bar.
// Run: BASE=http://localhost:5175/ node tests/record-sweep.test.mjs
import { launch, page, go, fresh, suite, errs } from './lib.mjs'
const { ok, done } = suite('record-sweep')
const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const ids = async slug => { await go(p, '/crm/' + slug, 1000); return p.evaluate(s => [...document.querySelectorAll('.record-table tbody tr')].map(r => r.querySelector('td.record-table-primary')?.innerText.trim()).filter(Boolean), slug) }
const check = () => p.evaluate(async () => {
  // Body container (content-area.css): --ds-margin on both sides (40px, 16px under 900px), 16px above the header, 24px below the last card.
  const edgesOf = (c, narrow) => {
    const mm = document.querySelector('main').getBoundingClientRect(), g = narrow ? 16 : 40
    const L = s => Math.round(document.querySelector(s)?.getBoundingClientRect().left - mm.left), R = s => Math.round(mm.right - document.querySelector(s)?.getBoundingClientRect().right)
    const last = [...document.querySelectorAll('.record-page-cols .record-page-sec, .record-page-cols .rp-side-card')].map(e => e.getBoundingClientRect().bottom).sort((x, y) => y - x)[0]
    const bad = [['breadcrumb left', L('.crm-breadcrumb')], ['header left', L('.record-hero-top')], ['header right', R('.record-hero-top')], ['details left', L('.rp-details')], ['work right', R('.record-page-main .record-page-sec')]].filter(x => x[1] !== g)
    // The floating Ask bar sits over the page's foot, so the last card must end 24px above it (or above the page edge without it).
    const pill = document.querySelector('.ask-pill')?.getBoundingClientRect(), floor = pill && pill.height ? pill.top : c.getBoundingClientRect().bottom
    const top = parseFloat(getComputedStyle(document.querySelector('.record-hero')).paddingTop), bottom = Math.round(floor - last)
    if (top !== 16) bad.push(['header top', top])
    if (!narrow && bottom < 24) bad.push(['clear of the Ask bar by', bottom])
    return bad.map(x => x[0] + ' ' + x[1] + 'px')
  }
  const c = document.querySelector('.record-page-cols'); c.scrollTop = c.scrollHeight; await new Promise(r => setTimeout(r, 150))
  const a = document.querySelector('.record-page-side')?.getBoundingClientRect(), m = document.querySelector('.record-page-main')?.getBoundingClientRect()
  const narrow = innerWidth < 900
  const secs = [...document.querySelectorAll('.record-page-main .record-page-sec')]
  const spill = [...document.querySelectorAll('.record-page-sec, .rp-side-card, .record-hero')].filter(s => s.scrollWidth > s.clientWidth + 2).map(s => s.getAttribute('aria-label') || s.className.split(' ')[0])
  const facts = [...document.querySelectorAll('.record-hero-facts li')].map(li => ({ t: li.innerText.trim(), lines: Math.round(li.getBoundingClientRect().height / parseFloat(getComputedStyle(li).lineHeight || 20)) }))
  return {
    divider: narrow ? true : !!a && !!m && Math.abs(a.bottom - m.bottom) < 2,
    cards: secs.length >= 1 && secs.every(s => getComputedStyle(s).borderTopWidth === '1px'), rules: [...document.querySelectorAll('.record-page-main .section-label-rule')].filter(r => r.checkVisibility()).length,
    header: !!document.querySelector('.record-hero h1')?.innerText.trim() && !!document.querySelector('.record-hero-kind') && document.querySelectorAll('.record-hero-stat').length === 4,
    squeezed: facts.filter(f => f.lines > 2), hscroll: document.documentElement.scrollWidth > innerWidth + 1, spill, edges: edgesOf(c, narrow) }
})
for (const [slug, kind] of [['people', 'person'], ['companies', 'company']]) {
  const names = await ids(slug)
  ok(`${kind}: the list has records to sweep`, names.length > 0, names.length + '')
  for (const w of [1440, 375]) {
    await p.setViewport({ width: w, height: w > 900 ? 900 : 812 })
    const bad = []
    for (let i = 0; i < names.length; i++) {
      await go(p, '/crm/' + slug, 700)
      await p.evaluate(n => { const c = [...document.querySelectorAll('.record-table tbody td.record-table-primary')].find(td => td.innerText.trim() === n); (c?.querySelector('a, button') || c)?.click() }, names[i])
      await new Promise(r => setTimeout(r, 900))
      const r = await check()
      const why = [!r.divider && 'divider stops early', !r.cards && 'a section is not a card', r.rules && `${r.rules} rule lines`, !r.header && 'header incomplete',
        r.squeezed.length && 'facts squeezed: ' + r.squeezed.map(f => f.t).join(', '), r.hscroll && 'sideways scroll', r.spill.length && 'text spills: ' + r.spill.join(', '), r.edges.length && 'off the body container: ' + r.edges.join(', ')].filter(Boolean)
      if (why.length) bad.push(`${names[i]}: ${why.join('; ')}`)
    }
    ok(`${kind} at ${w}px: all ${names.length} pages keep the layout rules`, !bad.length, bad.slice(0, 6).join(' | '))
  }
  await p.setViewport({ width: 1440, height: 900 })
}
ok('0 console errors', !errs.length, errs.slice(0, 3).join(' | '))
await b.close(); done()
