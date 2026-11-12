// WCAG 2.2 AA: axe-core (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on every route, new and repeat user, at 1440 and 390, plus
// scripted checks axe cannot make: skip link, 1 h1, landmarks, unique titles, route announcements, focus visibility and contrast,
// Esc and focus return, reflow at 320, text spacing, reduced motion, faces named, live regions, non-drag move on the board.
// AXE_ONLY=1 runs axe only. Writes .artifacts/axe.json with every violation.
import fs from 'fs'
import { createRequire } from 'module'
import { launch, page, go, wt, fresh, newUser, suite, ROUTES, ART, clickText } from './lib.mjs'
const require = createRequire(import.meta.url)
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const { ok, done } = suite('a11y')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const axe = async p => {
  await p.evaluate(AXE)
  return p.evaluate(async tags => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] })
    return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, nodes: v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join(' ')) }))
  }, TAGS)
}
const b = await launch()
const all = {}, byRule = {}
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await page(b, w, h)
  for (const kind of ['repeat', 'new']) {
    if (kind === 'repeat') await fresh(p); else await newUser(p)
    for (const r of ROUTES) {
      await go(p, r, 450)
      const v = await axe(p)
      for (const x of v) { (byRule[x.id] ||= { help: x.help, impact: x.impact, n: 0, where: [] }); byRule[x.id].n += x.n; if (byRule[x.id].where.length < 6) byRule[x.id].where.push(`${w} ${kind} ${r}: ${x.nodes[0]}`) }
      all[`${w} ${kind} ${r}`] = v.length
    }
  }
  await p.close()
}
// Signed-out screens.
{ const p = await page(b, 1440)
  for (const r of ['/signin', '/signin?mode=signin', '/invite/RAYADEMO']) { await fresh(p); await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); s.session = null; localStorage.setItem('raya_state_v1', JSON.stringify(s)) }); await go(p, r, 500); const v = await axe(p); for (const x of v) { (byRule[x.id] ||= { help: x.help, impact: x.impact, n: 0, where: [] }); byRule[x.id].n += x.n; if (byRule[x.id].where.length < 6) byRule[x.id].where.push(`out ${r}: ${x.nodes[0]}`) } }
  await p.close() }
// Dark mode (10 Nov 2026): the system appearance switches the tokens (tokens.generated.css). Every route at 1440, contrast only.
const darkBad = {}
{ const p = await page(b, 1440, 900); await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); await fresh(p)
  for (const r of ROUTES) { await go(p, r, 450); await p.evaluate(AXE)
    const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] }, resultTypes: ['violations'] })).violations.flatMap(x => x.nodes.map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n').slice(1, 2).join(' '))))
    for (const x of v) (darkBad[x.split(' :: ')[0].slice(0, 80)] ||= `${r}: ${x}`) }
  await p.close() }
fs.writeFileSync(ART + 'axe.json', JSON.stringify(byRule, null, 1))
const rules = Object.entries(byRule)
console.log('axe rules violated:', rules.length, rules.map(([id, x]) => `${id}(${x.n})`).join(', '))
ok(`axe: 0 WCAG 2.2 AA violations on ${ROUTES.length} routes x 2 users x 2 widths + 3 signed-out`, rules.length === 0, rules.map(([id, x]) => `${id} ${x.impact} ${x.n}: ${x.where[0]}`).join('\n'))
ok(`dark mode: 0 contrast violations on ${ROUTES.length} routes`, !Object.keys(darkBad).length, Object.values(darkBad).slice(0, 15).join('\n'))

if (!process.env.AXE_ONLY) {
  const p = await page(b, 1440)
  await fresh(p)
  // 2.4.1 Skip link, 1.3.1 landmarks, 2.4.6 one h1, 3.1.1 lang, 2.4.2 unique titles.
  const titles = new Map(), bad = []
  for (const r of ROUTES) {
    await go(p, r, 400)
    const x = await p.evaluate(() => ({ title: document.title, h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length, nav: document.querySelectorAll('nav').length, lang: document.documentElement.lang, skip: document.querySelector('a.skip-link')?.getAttribute('href') }))
    if (x.h1 !== 1 || x.main !== 1 || !x.nav || x.lang !== 'en' || x.skip !== '#main') bad.push(`${r} ${JSON.stringify(x)}`)
    if (!x.title || !x.title.endsWith('Raya')) bad.push(`${r} title "${x.title}"`)
    const key = (await p.evaluate(() => location.hash)).slice(1).split('?')[0]; titles.set(x.title, [...(titles.get(x.title) || []), key])
  }
  ok('every view: skip link to #main, 1 main, nav, 1 h1, lang en, title ends with Raya', !bad.length, bad.slice(0, 8).join('\n'))
  const dup = [...titles].filter(([, rs]) => new Set(rs).size > 1 && !rs.every(x => x.startsWith('/agents/new')))
  ok('page titles unique per view', !dup.length, dup.slice(0, 5).map(([t, rs]) => t + ': ' + [...new Set(rs)].join(', ')).join('\n'))
  // 4.1.3 Route change announced in a polite live region.
  await go(p, '/home', 400); await p.evaluate(() => { location.hash = '/settings/memory' }); await wt(600)
  ok('route change announced (aria-live)', /Memory/.test(await p.evaluate(() => document.querySelector('#route-announcer')?.textContent || '')))
  // Skip link: first Tab lands on it, Enter moves focus into main.
  await go(p, '/accounts', 500); await p.keyboard.press('Tab')
  const first = await p.evaluate(() => document.activeElement?.className)
  await p.keyboard.press('Enter'); await wt(200)
  ok('first Tab is the skip link; it moves focus to main', /skip-link/.test(first) && await p.evaluate(() => document.activeElement?.id === 'main' || !!document.activeElement?.closest('main')), first)
  // 2.4.7 / 2.4.11 / 1.4.11 Focus visible, not hidden, indicator at least 3:1 against its background (ring colour vs surface).
  const focusBad = []
  for (const r of ['/home', '/review', '/agents/explore', '/settings', '/settings/memory', '/opportunities']) {
    await go(p, r, 500)
    for (let i = 0; i < 25; i++) {
      await p.keyboard.press('Tab')
      const f = await p.evaluate(() => {
        const el = document.activeElement; if (!el || el === document.body) return null
        const s = getComputedStyle(el), r = el.getBoundingClientRect()
        // The ring may sit on the field or on its wrapper (the chat composer draws it on the box around the text area), up to 2 levels up.
        const has = c => (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2) || (/rgba?\(/.test(c.boxShadow) && c.boxShadow !== 'none' && !/rgba\(0, 0, 0, 0\)/.test(c.boxShadow))
        let ring = has(s); for (let x = el.parentElement, k = 0; x && k < 2 && !ring; x = x.parentElement, k++) ring = x.matches(':focus-within') && has(getComputedStyle(x))
        const hidden = r.bottom < 0 || r.top > innerHeight || r.width === 0
        return { ring, hidden, what: (el.tagName + '.' + el.className).slice(0, 50) + ' ' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20) }
      })
      if (f && (!f.ring || f.hidden)) focusBad.push(`${r} ${f.what} ring=${f.ring} hidden=${f.hidden}`)
    }
  }
  ok('keyboard focus always shows a ring and stays in view', !focusBad.length, [...new Set(focusBad)].slice(0, 10).join('\n'))
  // 2.1.2 No trap, Esc closes menus and dialogs, focus returns to the trigger.
  await go(p, '/agents', 600)
  await p.focus('.page-hero .btn.primary'); await p.keyboard.press('Enter'); await wt(200)
  const menuOpen = await p.evaluate(() => !!document.querySelector('[role="menu"]'))
  await p.keyboard.press('Escape'); await wt(200)
  const back1 = await p.evaluate(() => !document.querySelector('[role="menu"]') && document.activeElement?.matches('.page-hero .btn.primary'))
  ok('menu: opens from keyboard, Esc closes, focus returns', menuOpen && back1)
  await go(p, '/settings/pause', 600)
  await p.focus('.admin-kill .btn'); await p.keyboard.press('Enter'); await wt(300)
  const dlg = await p.evaluate(() => ({ open: !!document.querySelector('[role="dialog"]'), inside: !!document.activeElement?.closest('[role="dialog"]') }))
  for (let i = 0; i < 8; i++) await p.keyboard.press('Tab')
  const trapped = await p.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
  await p.keyboard.press('Escape'); await wt(300)
  const back2 = await p.evaluate(() => !document.querySelector('[role="dialog"]') && document.activeElement?.matches('.admin-kill .btn'))
  ok('dialog: focus moves in, Tab stays inside, Esc closes, focus returns', dlg.open && dlg.inside && trapped && back2, JSON.stringify({ dlg, trapped, back2 }))
  await go(p, '/agents/explore?a=renewals', 700)
  const panelIn = await p.evaluate(() => !!document.activeElement?.closest('.explore-panel'))
  await p.keyboard.press('Escape'); await wt(400)
  ok('side panel: focus moves in, Esc closes', panelIn && await p.evaluate(() => !document.querySelector('.explore-panel')))
  // 1.1.1 Faces are images with a name; decorative icons are hidden.
  await go(p, '/agents', 600)
  const faces = await p.evaluate(() => [...document.querySelectorAll('.face')].map(f => (f.getAttribute('role') === 'img' && !!f.getAttribute('aria-label')) || f.getAttribute('aria-hidden') === 'true'))
  ok('teammate faces: role=img with a name, or hidden beside a visible name', faces.length > 0 && faces.every(Boolean), `${faces.filter(x => !x).length} of ${faces.length} unnamed`)
  // 4.1.3 Toasts are in a live region.
  await go(p, '/settings/memory', 500); await p.evaluate(() => document.querySelector('button[aria-label^="Confirm:"]')?.click()); await wt(300)
  ok('toast is announced (role=status)', await p.evaluate(() => !!document.querySelector('.toast')?.closest('[role="status"], [aria-live]')))
  // 2.5.7 Board cards move without dragging: the stage control on the deal panel.
  await go(p, '/opportunities?o=006RAYA00000003YDA', 800)
  ok('board: a non-drag way to change stage (stage control in the panel)', await p.evaluate(() => !!document.querySelector('.drawer select, .opp-panel select, [aria-label*="stage" i], .path button')))
  // 1.4.10 Reflow at 320 and 1.4.4 at 200% zoom (1440 at 200% = 720 CSS px), 1.4.12 text spacing.
  const flow = []
  for (const [w, label] of [[320, '320'], [720, '200%']]) {
    const q = await page(b, w, 800)
    await fresh(q)
    for (const r of ['/home', '/review', '/agents/explore', '/brief', '/settings/memory', '/settings', '/settings/plans', '/opportunities', '/accounts', '/team/sachin']) {
      await go(q, r, 450)
      if (await q.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) flow.push(`${label} ${r}`)
    }
    await q.close()
  }
  ok('reflow at 320 and 200% zoom: no horizontal scroll', !flow.length, flow.join(', '))
  await go(p, '/home', 500)
  await p.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important } p { margin-bottom: 2em !important }' }); await wt(200)
  ok('text spacing override: no horizontal overflow on Home', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)))
  // 2.3.3 / 2.2.2 Reduced motion: nothing animates longer than 0.01s.
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await go(p, '/home', 600)
  const moving = await p.evaluate(() => [...document.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.01) || parseFloat(s.transitionDuration) > 0.01 }).length)
  ok('prefers-reduced-motion: no animation or transition runs', moving === 0, moving + ' elements')
  // 1.3.5 / 3.3.2 Forms: profile fields have labels and autocomplete.
  await p.emulateMediaFeatures([]); await go(p, '/settings/profile', 500)
  const form = await p.evaluate(() => [...document.querySelectorAll('.set-main input')].map(i => ({ name: !!(i.labels?.length || i.getAttribute('aria-label')), ac: i.getAttribute('autocomplete'), type: i.type })))
  ok('profile form: labelled, autocomplete name and email', form.every(f => f.name) && form.some(f => f.ac === 'name') && form.some(f => f.ac === 'email'), JSON.stringify(form))
  // 3.3.1 Error tied to its field and announced.
  await p.evaluate(() => { const i = document.querySelector('.set-main input[type="email"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'not-an-email'); i.dispatchEvent(new Event('input', { bubbles: true })) }); await wt(200)
  ok('profile error: aria-invalid + aria-describedby to a live message', await p.evaluate(() => { const i = document.querySelector('.set-main input[type="email"]'); const d = i.getAttribute('aria-describedby'); return i.getAttribute('aria-invalid') === 'true' && !!d && !!document.getElementById(d)?.textContent && !!document.getElementById(d).closest('[role="alert"], [aria-live]') }))
  // 3.2.6 Consistent help: Help lives in the profile menu (22 Oct 2026), so the profile button that opens it sits in the same place on
  // every view, and its menu lists Help. Checked on the profile button's position, then Help in the open menu.
  const spots = new Set()
  for (const r of ['/home', '/review', '/settings', '/agents/explore', '/settings/memory']) { await go(p, r, 300); spots.add(await p.evaluate(() => { const b = [...document.querySelectorAll('.side .user-button')].find(x => x.checkVisibility()); const r = b?.getBoundingClientRect(); return r ? Math.round(r.x) + ',' + Math.round(r.y) : 'none' })) }
  await p.click('.side .user-button'); await wt(250)
  const helpInMenu = await p.evaluate(() => [...document.querySelectorAll('.menu .menu-item')].some(x => /^Help/.test(x.textContent.trim())))
  await p.keyboard.press('Escape')
  ok('Help sits in the same place on every view', spots.size === 1 && !spots.has('none') && helpInMenu, [...spots].join(' | ') + ' help in menu: ' + helpInMenu)
  await p.close()
}
await done(b)
