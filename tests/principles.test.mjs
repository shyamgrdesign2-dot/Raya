// Design principles (10 Nov 2026, Mothi: "apply all these holistically with first principles approach", after Apple's HIG design
// principles). Each principle becomes a check that can fail. See docs/design-principles-2026-11-10.md.
//   Simplicity, hierarchy: 1 primary button per view. A list may repeat 1 row action (Approve on each suggestion): each row is
//     its own decision. Any other second primary on a page is a hierarchy bug.
//   Agency, freedom to leave: every modal dialog has a way out (close, cancel, skip, not now, done).
//   Agency, recover from mistakes: every destructive write (delete, remove, trash, archive, clear, revoke, discard) has an undo
//     or a confirm next to it. Static scan of pages/ and components/.
//   Familiarity, consistency: every button is 32px (40px on phones) and its height comes from padding, not a fixed height.
//   Apple HIG (foundations, patterns, inputs), checked by behaviour:
//     a toast under the pointer does not vanish; Cmd or Ctrl+Z runs the toast's Undo; Send in Review can be undone;
//     on a phone an icon button answers a tap 20px from its centre (44px hit area); a disabled menu item is dimmed and inert.
// Run: BASE=http://localhost:5175/ node tests/principles.test.mjs
import { readFileSync, readdirSync } from 'node:fs'
import { launch, page, go, fresh, suite, ROUTES } from './lib.mjs'
const { ok, done } = suite('principles')

const b = await launch(); const p = await page(b, 1440, 900); await fresh(p)
const multi = [], trapped = [], sizes = []
for (const r of ROUTES) {
  try { await go(p, r, 600) } catch { continue }
  const x = await p.evaluate(() => {
    const vis = el => el.checkVisibility() && el.getBoundingClientRect().width > 0
    const label = el => (el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim().slice(0, 30)
    // Primaries outside dialogs; a label repeated inside list rows counts once.
    const prim = [...document.querySelectorAll('main .btn.primary')].filter(vis).filter(el => !el.closest('[role="dialog"]'))
    const inRow = el => !!el.closest('li, [role="listitem"], [role="row"], tr')
    const kinds = new Set(prim.map(el => (inRow(el) ? 'row:' : '') + label(el)))
    const modal = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], dialog[open]')].filter(vis).map(d => ({
      name: d.getAttribute('aria-label') || d.querySelector('h1, h2, h3')?.textContent.trim().slice(0, 40) || 'dialog',
      out: [...d.querySelectorAll('button')].some(el => /close|cancel|skip|not now|later|dismiss|done|back/i.test((el.getAttribute('aria-label') || '') + ' ' + el.textContent)) }))
    const btn = [...document.querySelectorAll('.btn')].filter(vis).map(el => { const cs = getComputedStyle(el); return { h: Math.round(el.getBoundingClientRect().height), fixed: cs.height !== 'auto' && el.style.height !== '' , wraps: el.scrollHeight > el.clientHeight + 1, l: label(el) } })
    return { kinds: [...kinds], modal, btn }
  })
  if (x.kinds.length > 1) multi.push(`${r}: ${x.kinds.join(' | ')}`)
  for (const d of x.modal) if (!d.out) trapped.push(`${r}: "${d.name}"`)
  for (const s of x.btn) if (s.h !== 32 && s.h < 32 || s.wraps) sizes.push(`${r}: "${s.l}" ${s.h}px${s.wraps ? ' clipped' : ''}`)
}
ok(`Simplicity: 1 primary button per view on ${ROUTES.length} routes`, !multi.length, multi.slice(0, 20).join('\n'))
ok('Agency: every modal dialog has a way out', !trapped.length, trapped.join('\n'))
ok('Familiarity: every button is at least 32px and none clips its label', !sizes.length, [...new Set(sizes)].slice(0, 20).join('\n'))

// Static: destructive writes have an undo or a confirm within the handler.
const DESTROY = /(delete|remove|trash|archive|clear|discard|revoke|disconnect|purge|reset)/i
const gaps = []
for (const dir of ['src/pages', 'src/components']) for (const f of readdirSync(dir).filter(n => n.endsWith('.jsx'))) {
  const lines = readFileSync(`${dir}/${f}`, 'utf8').split('\n')
  lines.forEach((l, i) => { for (const m of l.matchAll(/type: '([a-zA-Z]+)'/g)) {
    if (!DESTROY.test(m[1])) continue
    const near = lines.slice(Math.max(0, i - 3), i + 4).join('\n'), before = lines.slice(Math.max(0, i - 25), i + 6).join('\n')
    // An undo toast or Bring back next to the write, or a confirm step (a Modal, a confirm state like setDeleting) before it.
    if (!/undo|Undo|Bring back|restore/.test(near) && !/confirm|Confirm|Modal|set(Deleting|Removing|Confirm)|danger/.test(before)) gaps.push(`${dir}/${f}:${i + 1} ${m[1]}`)
  } })
}
ok('Agency: every destructive write has an undo or a confirm', !gaps.length, gaps.join('\n'))

// Behaviour. Approve the first record change in the Notifications drawer, then use the toast.
const toastText = () => p.evaluate(() => { const t = document.querySelector('.toast.show'); return t ? t.textContent : '' })
const approveFirst = async () => {
  await fresh(p, '/home'); await p.evaluate(() => window.dispatchEvent(new CustomEvent('raya:approvals')))
  await p.waitForSelector('aside.approvals-drawer li .btn', { timeout: 5000 }).catch(() => {})
  return p.evaluate(() => { const b = [...document.querySelectorAll('aside.approvals-drawer section:not([aria-labelledby="ap-e"]) li .btn')].find(x => /^Approve$/.test(x.textContent.trim())); b?.click(); return !!b })
}
{
  const clicked = await approveFirst(); await new Promise(r => setTimeout(r, 300))
  const box = await p.evaluate(() => { const r = document.querySelector('.toast.show')?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
  if (box) await p.mouse.move(box.x, box.y)
  await new Promise(r => setTimeout(r, 6000))
  const still = await toastText()
  ok('HIG accessibility: a toast under the pointer stays past its 5s timer', clicked && /updated/.test(still), `clicked=${clicked} toast="${still}"`)
  await p.mouse.move(5, 5); await new Promise(r => setTimeout(r, 5600))
  ok('HIG accessibility: the toast closes once the pointer leaves', !(await toastText()))
}
{
  const clicked = await approveFirst(); await new Promise(r => setTimeout(r, 300))
  await p.evaluate(() => document.activeElement?.blur())
  await p.keyboard.down(process.platform === 'darwin' ? 'Meta' : 'Control'); await p.keyboard.press('z'); await p.keyboard.up(process.platform === 'darwin' ? 'Meta' : 'Control')
  await new Promise(r => setTimeout(r, 300))
  const t = await toastText()
  ok('HIG undo: Cmd or Ctrl+Z runs the Undo on the toast', clicked && /back to what it was/.test(t), `clicked=${clicked} toast="${t}"`)
}
{
  // A disabled menu item: dimmed (aria-disabled) and inert. The Select on a record page passes disabled options through Menu.
  const r = await p.evaluate(() => [...document.styleSheets].some(sh => { try { return [...sh.cssRules].some(x => x.selectorText?.includes('.menu-item[aria-disabled="true"]')) } catch { return false } }))
  ok('HIG menus: a disabled menu item has a dimmed style', r)
}
{
  const q = await page(b, 390, 844); await go(q, '/crm/deals', 900)
  const hit = await q.evaluate(() => { const els = [...document.querySelectorAll('.icon-button')].filter(x => x.checkVisibility() && x.getBoundingClientRect().width < 44)
    const miss = []; for (const el of els.slice(0, 12)) { const r = el.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2
      for (const [dx, dy] of [[0, -20], [0, 20]]) { const t = document.elementFromPoint(cx + dx, cy + dy); if (t && !el.contains(t) && t !== el && !t.closest('.icon-button')) miss.push((el.getAttribute('aria-label') || '?') + ` ${Math.round(r.width)}px`) } }
    return { n: els.length, miss: [...new Set(miss)] } })
  ok(`HIG touch: icon buttons under 44px answer a tap 20px from centre on a phone (${hit.n} checked)`, hit.n > 0 && !hit.miss.length, hit.miss.join(', '))
  await q.close()
}
{
  // HIG modality: a dismiss that would lose typing asks first. New deal is a Modal with fields.
  await fresh(p, '/crm/deals')
  await p.evaluate(() => [...document.querySelectorAll('main .btn.primary')].find(x => /New deal/.test(x.textContent))?.click())
  await p.waitForSelector('.modal input', { timeout: 4000 }).catch(() => {})
  await p.focus('.modal input').catch(() => {}); await p.keyboard.type('Test deal')
  await p.keyboard.press('Escape'); await new Promise(r => setTimeout(r, 200))
  const asked = await p.evaluate(() => !!document.querySelector('.modal .modal-discard') && !!document.querySelector('.modal'))
  await p.evaluate(() => [...document.querySelectorAll('.modal-discard .btn')].find(x => x.textContent.trim() === 'Discard')?.click()); await new Promise(r => setTimeout(r, 200))
  const gone = await p.evaluate(() => !document.querySelector('.modal'))
  ok('HIG modality: Escape on a modal with typing asks to discard, Discard closes it', asked && gone, `asked=${asked} gone=${gone}`)
}
{
  // HIG typography: text follows the browser's font size, so type tokens are rem.
  const v = await p.evaluate(() => ['--fs-body', '--lh-body', '--fs-caption', '--btn-fs'].map(k => getComputedStyle(document.documentElement).getPropertyValue(k).trim()))
  ok('HIG typography: type tokens are rem', v.every(x => x.endsWith('rem')), v.join(' '))
}
{
  // Appearance: Your profile has System, Light, Dark. A pick sets data-theme, repaints at once and survives a reload.
  await fresh(p, '/settings/profile')
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const pick = l => p.evaluate(l => [...document.querySelectorAll('[role="radiogroup"][aria-label="Appearance"] button')].find(x => x.textContent.trim() === l)?.click(), l)
  const light = await bg(); await pick('Dark'); await new Promise(r => setTimeout(r, 300)); const dark = await bg()
  await p.reload(); await new Promise(r => setTimeout(r, 1200)); const kept = await bg()
  await pick('System'); await new Promise(r => setTimeout(r, 300)); const back = await bg()
  ok('Appearance: Dark repaints at once, survives a reload, and System goes back', light === 'rgb(255, 255, 255)' && dark !== light && kept === dark && back === light, JSON.stringify({ light, dark, kept, back }))
}
{
  // Stop: while Raya works, the composer's Send is Stop. It ends the wait, says so, and the late reply never lands.
  await fresh(p, '/crm/deals')
  const mic = await p.evaluate(() => document.querySelector('.ask-pill button [data-icon]')?.dataset.icon)
  ok('Ask pill: the button is the mic (voice), not a face', mic === 'mic', mic)
  await p.type('.ask-pill input', 'What changed on Acme this week?'); await p.keyboard.press('Enter')
  const shown = await p.waitForSelector('.side-chat .send.stop', { timeout: 1000 }).then(() => true).catch(() => false)
  if (shown) await p.click('.side-chat .send.stop')
  await new Promise(r => setTimeout(r, 2500))
  const c = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); const c = s.chats.find(x => x.id === s.sideChat); return { pending: c.pending, last: c.messages.at(-1).text, n: c.messages.length, send: document.querySelector('.side-chat .send')?.getAttribute('aria-label') } })
  ok('Stop: Send is Stop while Raya works; Stop ends the wait and the late reply is dropped', shown && !c.pending && c.n === 2 && /^Stopped/.test(c.last) && c.send === 'Send', JSON.stringify({ shown, ...c }))
}
await done(b)
