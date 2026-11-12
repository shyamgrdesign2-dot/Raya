// Knowledge module (8 Nov 2026): #/knowledge (Docs), ?tab=made, #/settings/memory, #/autofill/<id>, and the old links (/files, /vault,
// /knowledge?tab=memory, /autofill). Repeat and new user, at 1440, 1280 and 390, with Ask Raya closed and open (400px panel at the right;
// under 900px it overlays). Then the flows: selling facts (empty, 5,000 chars, HTML as text, long word), file upload (empty, wrong type,
// HTML name), search (no match, clear), memory edit and forget with confirm, questionnaire review, reload, redirects, bad ids, back/forward.
// Run: BASE=http://localhost:5175/ node tests/modules/knowledge.test.mjs
import fs from 'fs'
import { launch, page, go, wt, fresh, newUser, put, st, clickText, suite, loadSrc, ART } from '../lib.mjs'
const { ok, done } = suite('knowledge')
const AF = await loadSrc('src/data/autofill.js'), MEMO = await loadSrc('src/memory.js')
const QID = 'afd_ktest00000001'

// A questionnaire made the way chat makes one (store.jsx rfpStart), already answered (createdAt 10 minutes ago).
async function seedQuestionnaire(p) {
  const s = await st(p)
  const doc = { ...AF.newQuestionnaire(s, { id: QID, category: 'Infosec', ownerId: s.user.Id }), createdAt: new Date(Date.now() - 600000).toISOString() }
  await put(p, `const af = { ...(s.autofill || {}) }; af.docs = [${JSON.stringify(doc)}, ...(af.docs || []).filter(d => d.id !== '${QID}')]; s.autofill = af`)
}
const setVal = (p, sel, v) => p.evaluate((sel, v) => {
  const el = document.querySelector(sel); if (!el) return false
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true
}, sel, v)
const clk = (p, sel) => p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return false; el.click(); return true }, sel)
const txt = (p, sel) => p.evaluate(sel => document.querySelector(sel)?.textContent ?? null, sel)
const has = (p, sel) => p.evaluate(sel => !!document.querySelector(sel), sel)
const hash = p => p.evaluate(() => location.hash)
const h1 = p => p.evaluate(() => [...document.querySelectorAll('h1')].map(h => h.textContent.trim()).join(' | '))
const enter = p => p.keyboard.press('Enter')

// Geometry of the screen: 1 h1, no sideways scroll, chat panel beside main (or over it under 900), nothing past main, h1 on 1 line, no squeezed text.
const layout = p => p.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }
  const m = document.querySelector('main'), mr = m.getBoundingClientRect()
  const a = document.querySelector('.side-chat'), ar = a?.getBoundingClientRect()
  const h1s = [...document.querySelectorAll('h1')].filter(vis)
  const h = h1s[0]
  const hlh = h ? parseFloat(getComputedStyle(h).lineHeight) || parseFloat(getComputedStyle(h).fontSize) * 1.3 : 0
  const h1Wraps = h ? h.getBoundingClientRect().height > hlh * 1.5 : false
  const clipped = e => { for (let x = e.parentElement; x && x !== m.parentElement; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o !== 'visible') return x.getBoundingClientRect().right <= mr.right + 1 } return false }
  const past = [], squeezed = []
  for (const e of m.querySelectorAll('*')) {
    if (!vis(e) || getComputedStyle(e).position === 'fixed') continue
    const r = e.getBoundingClientRect()
    if (r.right > mr.right + 1 && !clipped(e)) past.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} r=${Math.round(r.right)}>${Math.round(mr.right)}`)
    const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()
    const lh = parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.3
    if (own.length >= 10 && r.width < 56 && r.height > lh * 2.5) squeezed.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} w=${Math.round(r.width)} "${own.slice(0, 24)}"`)
  }
  return {
    h1: h1s.length, h1Text: h?.textContent.trim(), h1Wraps,
    docX: document.documentElement.scrollWidth > innerWidth + 1, mainX: m.scrollWidth > m.clientWidth + 1,
    chat: !!a, chatRight: a ? (innerWidth > 900 ? ar.left >= mr.right - 1 && Math.round(ar.width) === 400 && ar.right <= innerWidth + 1 : ar.left <= 1 && ar.right >= innerWidth - 1) : null,
    chatX: a ? a.scrollWidth > a.clientWidth + 1 : false,
    past: past.slice(0, 4), squeezed: squeezed.slice(0, 4),
  }
})

const b = await launch()
const WIDTHS = [[1440, 900], [1280, 800], [390, 844]]

// ---------- 1. Every screen, every width, both users, chat closed and open ----------
for (const [w, hgt] of WIDTHS) {
  const p = await page(b, w, hgt)
  for (const kind of ['repeat', 'new']) {
    if (kind === 'repeat') await fresh(p, '/knowledge'); else await newUser(p)
    await seedQuestionnaire(p)
    await go(p, '/knowledge?tab=made', 700)
    const fileId = await p.evaluate(() => { document.querySelector('.files-preview-button')?.click(); return new URLSearchParams(location.hash.split('?')[1] || '').get('f') })
    const routes = ['/knowledge', '/knowledge?tab=made', ...(fileId ? ['/knowledge?tab=made&f=' + encodeURIComponent(fileId)] : []), '/settings/memory', '/autofill/' + QID, '/autofill/nope', '/knowledge?tab=made&f=nope']
    for (const chat of [false, true]) {
      await put(p, `s.sideChat = ${chat ? "'new'" : 'null'}`)
      for (const r of routes) {
        await go(p, r, 650)
        const g = await layout(p)
        const tag = `${w} ${kind} chat ${chat ? 'open' : 'closed'} ${r}`
        const fail = []
        if (g.h1 !== 1) fail.push(`h1 count ${g.h1}`)
        if (g.docX) fail.push('page scrolls sideways')
        if (g.mainX) fail.push('main scrolls sideways')
        if (g.past.length) fail.push('past main: ' + g.past.join('; '))
        if (g.h1Wraps) fail.push(`h1 wraps "${g.h1Text}"`)
        if (g.squeezed.length) fail.push('squeezed: ' + g.squeezed.join('; '))
        if (chat && !g.chat) fail.push('chat panel missing')
        if (chat && g.chat && !g.chatRight) fail.push(w > 900 ? 'chat panel not 400px right of main' : 'chat panel does not overlay')
        if (chat && g.chatX) fail.push('chat panel scrolls sideways')
        ok(`layout ${tag}`, !fail.length, fail.join(' | '))
        if (fail.length) await p.screenshot({ path: ART + `knowledge-${w}-${kind}-${chat ? 'chat' : 'nochat'}-${r.replace(/[^a-z0-9]+/gi, '_')}.png` })
      }
    }
    await put(p, 's.sideChat = null')
  }
  await p.close()
}

// ---------- 2. Flows: repeat user at 1440 and 390, new user at 1280 ----------
const tmp = ART + 'kb-uploads/'
fs.mkdirSync(tmp, { recursive: true })
const HTML = '<img src=x onerror="window.__xss=1"><b>bold</b> & <script>window.__xss=2</script>'
fs.writeFileSync(tmp + 'good.md', '# Pricing notes\nOur quokka plan costs 40 per seat. ' + HTML)
fs.writeFileSync(tmp + 'empty.txt', '')
fs.writeFileSync(tmp + 'tool.exe', 'MZ\x00\x01binary')
const HTMLNAME = tmp + '<i>name<img src=x onerror=window.__xss=3>.txt'
fs.writeFileSync(HTMLNAME, 'harmless body text')

async function flows(w, hgt, kind) {
  const p = await page(b, w, hgt)
  const T = s => `${w} ${kind}: ${s}`
  if (kind === 'repeat') await fresh(p, '/knowledge'); else { await newUser(p); await go(p, '/knowledge', 900) }

  // Selling facts: empty save, 5,000 chars, HTML as text, a long unbroken word, cancel, reload.
  const role = await p.evaluate(() => !!document.querySelector('button[aria-label="Add What you sell"], button[aria-label="Edit What you sell"]'))
  ok(T('facts visible to this role'), role)
  await clk(p, 'button[aria-label="Add What you sell"]'); await wt(150)
  await setVal(p, 'textarea[aria-label="What you sell"]', '   ')
  await clickText(p, '.kb-edit button', '^Save$'); await wt(200)
  const card = sel => p.evaluate(l => { const c = [...document.querySelectorAll('.kb-card')].find(x => x.querySelector('.kb-card-head b')?.textContent === l); return c ? { status: c.querySelector('.kb-status')?.textContent, value: c.querySelector('.kb-value')?.textContent, imgs: c.querySelectorAll('img,script,b.injected').length, right: c.getBoundingClientRect().right, mainRight: document.querySelector('main').getBoundingClientRect().right } : null }, sel)
  ok(T('blank fact stays Missing'), (await card('What you sell'))?.status === 'Missing' && !(await st(p)).crmFacts?.what)
  const long = Array.from({ length: 1000 }, (_, i) => 'word' + (i % 10)).join(' ').slice(0, 5000)
  await clk(p, 'button[aria-label="Add What you sell"]'); await wt(150)
  await setVal(p, 'textarea[aria-label="What you sell"]', long)
  await clickText(p, '.kb-edit button', '^Save$'); await wt(200)
  let c = await card('What you sell')
  ok(T('5,000 char fact saves whole'), c?.status === 'Added' && (await st(p)).crmFacts?.what?.length === 5000, `len ${(await st(p)).crmFacts?.what?.length}`)
  ok(T('5,000 char fact stays inside main'), c && c.right <= c.mainRight + 1 && !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), JSON.stringify(c && { r: c.right, m: c.mainRight }))
  await clk(p, 'button[aria-label="Edit What you sell"]'); await wt(150)
  ok(T('edit opens with the saved text'), (await p.evaluate(() => document.querySelector('textarea[aria-label="What you sell"]')?.value.length)) === 5000)
  await setVal(p, 'textarea[aria-label="What you sell"]', HTML)
  await clickText(p, '.kb-edit button', '^Save$'); await wt(200)
  c = await card('What you sell')
  ok(T('HTML fact shows as text'), c?.value === HTML && c.imgs === 0 && !(await p.evaluate(() => window.__xss)), JSON.stringify(c))
  await clk(p, 'button[aria-label="Edit What you sell"]'); await wt(150)
  await setVal(p, 'textarea[aria-label="What you sell"]', 'should not save')
  await clickText(p, '.kb-edit button', '^Cancel$'); await wt(200)
  ok(T('cancel keeps the old text'), (await card('What you sell'))?.value === HTML)
  const word = 'https://example.com/' + 'a'.repeat(400)
  await clk(p, 'button[aria-label="Add Competitors"]'); await wt(150)
  await setVal(p, 'textarea[aria-label="Competitors"]', word)
  await clickText(p, '.kb-edit button', '^Save$'); await wt(200)
  c = await card('Competitors')
  const sx = await p.evaluate(() => { const m = document.querySelector('main'); return { doc: document.documentElement.scrollWidth > innerWidth + 1, main: m.scrollWidth > m.clientWidth + 1 } })
  ok(T('400 char unbroken link wraps inside its card'), c && c.right <= c.mainRight + 1 && !sx.doc && !sx.main, JSON.stringify({ cardRight: Math.round(c?.right), mainRight: Math.round(c?.mainRight), ...sx }))
  if (!(c && c.right <= c.mainRight + 1)) await p.screenshot({ path: ART + `knowledge-longword-${w}-${kind}.png` })

  // Upload: a readable doc, an empty file, a wrong type, an HTML file name.
  const input = await p.$('.kb-sec input[type=file]')
  await input.uploadFile(tmp + 'good.md', tmp + 'empty.txt', tmp + 'tool.exe', HTMLNAME); await wt(700)
  const rows = await p.evaluate(() => [...document.querySelectorAll('#kb-files ~ * .kb-row, .kb-sec:has(#kb-files) .kb-row')].map(r => ({ name: r.querySelector('b')?.textContent, status: r.querySelector('.kb-status')?.textContent, imgs: r.querySelectorAll('img').length })))
  const row = n => rows.find(r => r.name === n)
  ok(T('readable md upload is Read'), row('good.md')?.status === 'Read', JSON.stringify(rows))
  ok(T('empty file is not Read'), row('empty.txt') && row('empty.txt').status !== 'Read', JSON.stringify(row('empty.txt')))
  ok(T('wrong type (.exe) is not Read'), !row('tool.exe') || row('tool.exe').status !== 'Read', JSON.stringify(row('tool.exe')))
  const hn = rows.find(r => r.name?.startsWith('<i>name'))
  ok(T('HTML file name shows as text'), hn && hn.imgs === 0 && !(await p.evaluate(() => window.__xss)), JSON.stringify(hn))
  ok(T('uploaded files have a remove action'), await p.evaluate(() => [...document.querySelectorAll('.kb-sec:has(#kb-files) .kb-row')].some(r => r.querySelector('button'))), 'Your files rows have no Remove/Delete button; knowledge.js has kbRemove but no UI calls it')

  // Search: a hit with its source, HTML as text, no match, then clear.
  await setVal(p, 'input[aria-label="Search your knowledge"]', 'quokka'); await p.focus('input[aria-label="Search your knowledge"]'); await p.keyboard.press('Enter'); await wt(200)
  const hits = await p.evaluate(() => [...document.querySelectorAll('.kb-sec:has(#kb-ask) .kb-card')].map(c => ({ v: c.querySelector('.kb-value')?.textContent, src: c.querySelector('.kb-used')?.textContent, imgs: c.querySelectorAll('img,script').length })))
  ok(T('search finds the uploaded doc and names it'), hits.some(h => h.src === 'Source: good.md' && /quokka/.test(h.v) && h.imgs === 0) && !(await p.evaluate(() => window.__xss)), JSON.stringify(hits).slice(0, 200))
  await setVal(p, 'input[aria-label="Search your knowledge"]', 'zzqqxxnomatch'); await p.focus('input[aria-label="Search your knowledge"]'); await p.keyboard.press('Enter'); await wt(200)
  ok(T('search with no match says so'), /No match/.test(await p.evaluate(() => document.querySelector('.kb-sec:has(#kb-ask)').innerText)))
  await setVal(p, 'input[aria-label="Search your knowledge"]', ''); await wt(200)
  const cleared = await p.evaluate(() => document.querySelector('.kb-sec:has(#kb-ask)').innerText)
  ok(T('clearing search clears the old result'), !/No match/.test(cleared) && /Type a word/.test(cleared), cleared.replace(/\n/g, ' / ').slice(0, 220))
  ok(T('Search button off when empty'), await p.evaluate(() => [...document.querySelectorAll('.kb-sec:has(#kb-ask) button')].find(b => b.textContent === 'Search')?.disabled))

  // Reload: facts and files stay.
  await go(p, '/knowledge', 700)
  const after = await p.evaluate(() => ({ what: [...document.querySelectorAll('.kb-card')].find(x => x.querySelector('.kb-card-head b')?.textContent === 'What you sell')?.querySelector('.kb-value')?.textContent, files: [...document.querySelectorAll('.kb-sec:has(#kb-files) .kb-row b')].map(b => b.textContent) }))
  ok(T('facts and files survive reload'), after.what === HTML && after.files.includes('good.md') && after.files.length === 4, JSON.stringify(after).slice(0, 200))

  // Made by Raya: search no match then clear, open a file, a bad file id, back.
  await go(p, '/knowledge?tab=made', 700)
  const n0 = await p.evaluate(() => document.querySelectorAll('.files-card').length)
  if (n0) {
    await setVal(p, 'input[aria-label="Search files"]', 'zzqqxxnomatch'); await wt(200)
    ok(T('made: no match shown'), await p.evaluate(() => !document.querySelector('.files-card') && /No match/.test(document.querySelector('main').innerText)))
    await setVal(p, 'input[aria-label="Search files"]', ''); await wt(200)
    ok(T('made: clear brings every file back'), (await p.evaluate(() => document.querySelectorAll('.files-card').length)) === n0)
    await clk(p, '.files-preview-button'); await wt(400)
    ok(T('made: open file sets ?f= and opens the side view'), /f=/.test(await hash(p)) && await has(p, '.side-panel[role=dialog]'))
    await p.goBack(); await wt(500)
    ok(T('made: back closes the file'), !/f=/.test(await hash(p)) && !(await has(p, '.side-panel[role=dialog]')) && (await h1(p)) === 'Made by Raya', await hash(p))
  } else ok(T('made: new user sees the empty state'), /Nothing to share yet/.test(await p.evaluate(() => document.querySelector('main').innerText)))
  await go(p, '/knowledge?tab=made&f=nope', 700)
  ok(T('made: bad file id shows the list, no panel'), !(await has(p, '.side-panel[role=dialog]')) && (await h1(p)) === 'Made by Raya')

  // Back and forward across the tabs.
  await go(p, '/knowledge', 500)
  await p.evaluate(() => { location.hash = '#/knowledge?tab=made' }); await wt(400)
  await p.evaluate(() => { location.hash = '#/settings/memory' }); await wt(400)
  await p.goBack(); await wt(400); const b1 = await h1(p)
  await p.goBack(); await wt(400); const b2 = await h1(p)
  await p.goForward(); await wt(400); const f1 = await h1(p)
  await p.goForward(); await wt(400); const f2 = await h1(p)
  ok(T('back/forward lands on each tab'), b1 === 'Made by Raya' && b2 === 'Knowledge base' && f1 === 'Made by Raya' && f2 === 'Your data' && /settings\/memory/.test(await hash(p)), [b1, b2, f1, f2].join(' > '))

  // Memory: search, edit (empty blocked, HTML as text), forget with confirm, forget a source with a modal, reload.
  await go(p, '/settings/memory', 700)
  const rowsN = () => p.evaluate(() => document.querySelectorAll('.vault-row').length)
  const m0 = await rowsN()
  if (!m0) ok(T('memory: new user sees the empty state'), /Nothing here yet/.test(await p.evaluate(() => document.querySelector('main').innerText)))
  else {
    await setVal(p, 'input[aria-label="Search memory"]', 'zzqqxxnomatch'); await wt(200)
    ok(T('memory: no match shown'), (await rowsN()) === 0 && /No match/.test(await p.evaluate(() => document.querySelector('main').innerText)))
    await setVal(p, 'input[aria-label="Search memory"]', ''); await wt(200)
    ok(T('memory: clear brings every row back'), (await rowsN()) === m0)
    const editSel = '.vault-row button[aria-label^="Edit: "]'
    const target = await p.evaluate(s => document.querySelector(s)?.getAttribute('aria-label').slice(6), editSel)
    await clk(p, editSel); await wt(150)
    await setVal(p, 'textarea[aria-label="Correct this memory"]', '   '); await wt(100)
    ok(T('memory: blank correction cannot be saved'), await p.evaluate(() => [...document.querySelectorAll('.vault-row button')].find(b => b.textContent === 'Save')?.disabled))
    const MEM = 'Prefers <b>short</b> calls <img src=x onerror="window.__xss=4">'
    await setVal(p, 'textarea[aria-label="Correct this memory"]', MEM); await wt(100)
    await clickText(p, '.vault-row button', '^Save$'); await wt(250)
    const shown = await p.evaluate(m => [...document.querySelectorAll('.vault-row p')].find(x => x.textContent === m) ? [...document.querySelectorAll('.vault-row img')].length : -1, MEM)
    ok(T('memory: correction saved and shown as text'), shown >= 0 && !(await p.evaluate(() => window.__xss)), 'was: ' + target)
    const forgetSel = '.vault-row button[aria-label^="Forget: "]'
    const gone = await p.evaluate(s => document.querySelectorAll(s)[1]?.getAttribute('aria-label').slice(8), forgetSel)
    await p.evaluate(s => document.querySelectorAll(s)[1].click(), forgetSel); await wt(150)
    const asked = await p.evaluate(s => document.querySelectorAll(s)[1]?.title, forgetSel)
    ok(T('memory: first Forget click only asks'), (await rowsN()) === m0 && /again/.test(asked || ''), asked)
    await p.evaluate(s => document.querySelectorAll(s)[1].click(), forgetSel); await wt(250)
    ok(T('memory: second click forgets'), (await rowsN()) === m0 - 1 && !(await p.evaluate(g => [...document.querySelectorAll('.vault-row p')].some(x => x.textContent === g), gone)))
    await go(p, '/settings/memory', 700)
    const kept = await p.evaluate((m, g) => { const t = [...document.querySelectorAll('.vault-row p')].map(x => x.textContent); return { edited: t.includes(m), forgotten: !t.includes(g), n: t.length } }, MEM, gone)
    ok(T('memory: edit and forget survive reload'), kept.edited && kept.forgotten && kept.n === m0 - 1, JSON.stringify(kept))
    // Forget everything from a source: Cancel keeps it, Forget everything drops it, Learn again brings it back.
    const srcBtn = await p.evaluate(() => document.querySelector('button[aria-label^="Forget all from "]')?.getAttribute('aria-label'))
    if (srcBtn) {
      const total = async () => MEMO.memoryItems(await st(p)).length
      const t0 = await total()
      await clk(p, `button[aria-label="${srcBtn}"]`); await wt(250)
      await clickText(p, '[role=dialog] button', '^Cancel$'); await wt(250)
      ok(T('memory: Cancel keeps the source'), (await total()) === t0 && !(await has(p, '[role=dialog]')))
      await clk(p, `button[aria-label="${srcBtn}"]`); await wt(250)
      await clickText(p, '[role=dialog] button', '^Forget everything$'); await wt(300)
      const t1 = await total()
      ok(T('memory: Forget everything drops that source'), t1 < t0 && await p.evaluate(() => [...document.querySelectorAll('button')].some(b => b.textContent === 'Learn again')), `${t0} -> ${t1}`)
      await go(p, '/settings/memory', 600)
      ok(T('memory: forgotten source survives reload'), (await total()) === t1)
      await clickText(p, 'button', '^Learn again$'); await wt(300)
      ok(T('memory: Learn again brings it back'), (await total()) === t0, `${await total()} vs ${t0}`)
    }
  }

  // Questionnaire review: search, edit with HTML, approve every answer, complete, comment, reload, then it shows in Made by Raya.
  await seedQuestionnaire(p)
  await go(p, '/autofill/' + QID, 800)
  const qn = await p.evaluate(() => document.querySelectorAll('.autofill-question').length)
  ok(T('questionnaire loads its questions'), qn > 0 && (await h1(p)).length > 0, `${qn} ${await h1(p)}`)
  await setVal(p, 'input[aria-label="Search questions and answers"]', 'zzqqxxnomatch'); await wt(200)
  ok(T('questionnaire: no match shown'), (await p.evaluate(() => document.querySelectorAll('.autofill-question').length)) === 0 && /No match/.test(await p.evaluate(() => document.querySelector('main').innerText)))
  await setVal(p, 'input[aria-label="Search questions and answers"]', ''); await wt(200)
  ok(T('questionnaire: clear brings every question back'), (await p.evaluate(() => document.querySelectorAll('.autofill-question').length)) === qn)
  const ANS = 'Yes. <img src=x onerror="window.__xss=5"> AES-256'
  await clickText(p, '.autofill-question:first-child .autofill-question-foot button', '^(Edit|Write answer)$'); await wt(150)
  await setVal(p, 'textarea[aria-label="Answer 1"]', ANS)
  await clickText(p, '.autofill-question:first-child .autofill-response button', '^Save$'); await wt(250)
  ok(T('questionnaire: edited answer shows as text'), (await txt(p, '.autofill-question:first-child .autofill-response p')) === ANS && !(await p.evaluate(() => window.__xss)))
  const markOff = () => p.evaluate(() => [...document.querySelectorAll('button')].find(b => /Mark as complete/.test(b.textContent))?.disabled)
  ok(T('questionnaire: Mark as complete off until all approved'), await markOff())
  for (let i = 1; i <= qn; i++) { await clk(p, `[aria-label="Approve answer ${i}"]`); await wt(60) }
  await wt(200)
  ok(T('questionnaire: every answer approved enables complete'), (await markOff()) === false, `disabled=${await markOff()}`)
  await clickText(p, '.autofill-question:first-child .autofill-question-foot button', '^Comments'); await wt(300)
  ok(T('questionnaire: empty comment cannot post'), await p.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent === 'Add comment')?.disabled))
  await setVal(p, '[role=dialog] textarea[aria-label="Comment"]', 'Check with <b>security</b>'); await wt(100)
  await clickText(p, '[role=dialog] button', '^Add comment$'); await wt(250)
  ok(T('questionnaire: comment posted as text'), await p.evaluate(() => [...document.querySelectorAll('.autofill-comments p')].some(x => x.textContent === 'Check with <b>security</b>')))
  await p.keyboard.press('Escape'); await wt(250)
  if (await has(p, '[role=dialog]')) await clk(p, '[role=dialog] button[aria-label^="Close"]')
  await wt(200)
  await clickText(p, 'button', 'Mark as complete'); await wt(300)
  await go(p, '/autofill/' + QID, 700)
  const saved = (await st(p)).autofill?.docs?.find(d => d.id === QID)
  ok(T('questionnaire: answer, approvals, comment and complete survive reload'), saved?.status === 'completed' && saved.questions[0].answer === ANS && saved.questions.every(q => q.approved) && saved.questions[0].comments.length === 1 && !(await p.evaluate(() => [...document.querySelectorAll('button')].some(b => /Mark as complete/.test(b.textContent)))), JSON.stringify({ st: saved?.status, a: saved?.questions[0].answer }))
  await go(p, '/knowledge?tab=made', 700)
  ok(T('completed questionnaire is in Made by Raya, as the toast says'), /Vendor security questionnaire/.test(await p.evaluate(() => document.querySelector('main').innerText)))
  await go(p, '/autofill/nope', 600)
  ok(T('bad questionnaire id: not-found state with a way back'), /not found/i.test(await h1(p)) && await p.evaluate(() => [...document.querySelectorAll('main button')].some(b => b.textContent === 'Open Knowledge base')))

  // Old links land on the right tab.
  const red = [['/files', '#/knowledge?tab=made'], ['/files?f=abc', '#/knowledge?tab=made&f=abc'], ['/vault', '#/settings/memory'], ['/vault?tab=files', '#/knowledge?tab=made'],
    ['/vault?tab=knowledge', '#/knowledge'], ['/knowledge?tab=memory', '#/settings/memory'], ['/autofill', '#/knowledge']]
  const bad = []
  for (const [from, to] of red) { await go(p, from, 600); const hsh = await hash(p); if (hsh !== to || (await p.evaluate(() => document.querySelectorAll('h1').length)) !== 1) bad.push(`${from} -> ${hsh}`) }
  ok(T('old links redirect to the right tab'), !bad.length, bad.join(', '))
  await p.goBack(); await wt(500)
  ok(T('back after a redirect does not bounce'), !/autofill$/.test(await hash(p)), await hash(p))
  await p.close()
}
await flows(1440, 900, 'repeat')
await flows(1280, 800, 'new')
await flows(390, 844, 'repeat')
await done(b)
