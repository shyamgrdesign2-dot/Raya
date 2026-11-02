// Geometry survey (30 Oct 2026): node tests/geometry-survey.mjs out.json 1440. See docs/drawings/README.md.
// Survey: walk every Raya route at 1440, measure component geometry, write survey.json with histograms + outliers.
import fs from 'fs'
const L = './lib.mjs'
const { launch, page, go, ROUTES, wt } = await import(L)
const OUT = process.argv[2] || './survey.json'
const W = +(process.argv[3] || 1440)
const b = await launch()
const p = await page(b, W)
const all = []
for (const r of ROUTES) {
  try { await go(p, r, 700) } catch (e) { console.log('NAV FAIL', r, String(e).slice(0, 80)); continue }
  const rows = await p.evaluate(() => {
    const out = []
    const shell = document.querySelector('.shell') || document.querySelector('main') || document.body
    const sx = shell.getBoundingClientRect().left
    const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
    const sig = el => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''))
    const px = v => Math.round(parseFloat(v) || 0)
    const rec = (kind, el) => {
      const r = el.getBoundingClientRect(), s = getComputedStyle(el)
      out.push({ kind, sig: sig(el), h: Math.round(r.height), w: Math.round(r.width), x: Math.round(r.left - sx),
        rad: px(s.borderTopLeftRadius), pt: px(s.paddingTop), pr: px(s.paddingRight), pb: px(s.paddingBottom), pl: px(s.paddingLeft),
        gap: px(s.rowGap || s.gap), fs: px(s.fontSize), lh: px(s.lineHeight), fw: s.fontWeight, bw: px(s.borderTopWidth), text: (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 30) })
    }
    const inSide = el => el.closest('.side')
    document.querySelectorAll('button, a.btn, [role=button]').forEach(el => { if (vis(el) && !inSide(el)) rec('button', el) })
    document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=range]), select, textarea').forEach(el => { if (vis(el) && !inSide(el)) rec('input', el) })
    document.querySelectorAll('[role=tab], .tab, .page-tabs button, .scroll-tabs button').forEach(el => { if (vis(el)) rec('tab', el) })
    document.querySelectorAll('[role=dialog], .modal, .sheet').forEach(el => { if (vis(el)) rec('dialog', el) })
    document.querySelectorAll('h1').forEach(el => { if (vis(el)) rec('h1', el) })
    document.querySelectorAll('.chip, .badge, .pill, .tag').forEach(el => { if (vis(el) && !inSide(el)) rec('chip', el) })
    // Cards: any bordered, rounded box with a background inside the shell.
    shell.querySelectorAll('div, section, article, li').forEach(el => {
      if (!vis(el)) return
      const s = getComputedStyle(el), r = el.getBoundingClientRect()
      if (px(s.borderTopWidth) >= 1 && px(s.borderTopLeftRadius) >= 4 && r.width > 120 && r.height > 48 && s.borderTopStyle !== 'none') rec('card', el)
    })
    // Off-grid spacing: padding/gap not multiple of 4 (ignore 0, 1, 2, borders).
    let off = []
    shell.querySelectorAll('*').forEach(el => {
      const s = getComputedStyle(el)
      for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap']) {
        const v = parseFloat(s[k]); if (v > 2 && Math.abs(v % 4) > .01 && Math.abs(v % 4 - 4) > .01) off.push(sig(el) + ' ' + k + ' ' + v)
      }
    })
    const fsizes = {}
    shell.querySelectorAll('*').forEach(el => { if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; if (!vis(el)) return; const s = getComputedStyle(el); const k = s.fontSize + '/' + s.lineHeight; fsizes[k] = (fsizes[k] || 0) + 1 })
    return { out, off: [...new Set(off)], fsizes }
  })
  all.push({ route: r, ...rows })
  process.stdout.write('.')
}
await b.close()
fs.writeFileSync(OUT, JSON.stringify(all, null, 1))
console.log('\nwrote', OUT, all.length, 'routes')
