// Design tokens (23 Oct 2026). Reads every token's computed value in the running app, so a later rule that overrides a token is caught.
//   1. Every colour token with a background ("on") reaches its ratio there: 4.5:1 text, 3:1 icons, large text and meaningful edges.
//   2. Stripe's rule holds in every scale: any 2 steps 5 levels apart >= 4.5:1, 4 levels apart >= 3:1.
//   3. Every token resolves to the value src/tokens.js gives it (nothing redefines it later).
//   4. z-index tokens rise in order; every shadow token is defined.
// Writes tests/.artifacts/tokens.json with every pair and its ratio. Run: node tests/tokens.test.mjs
import fs from 'fs'
import { launch, page, go, suite } from './lib.mjs'
import { allColor, Z, SHADOW } from '../src/tokens.js'
const SCALES = JSON.parse(fs.readFileSync(new URL('../src/tokens.generated.json', import.meta.url)))
const { ok, done } = suite('tokens')

const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
// What src/tokens.js says a token is, as a hex.
const expected = name => { const t = allColor().find(x => x.name === name); if (!t) return null; const v = t.value
  return v === 'white' ? '#FFFFFF' : v.startsWith('--') ? expected(v) : SCALES.scales[v.split('-')[0]][v.split('-')[1]] }

const b = await launch(), p = await page(b, 1440)
await go(p, '/home', 600)
const names = [...allColor().map(t => t.name), ...Object.keys(SCALES.scales).flatMap(n => SCALES.steps.map(s => `--${n}-${s}`)), ...Z.map(z => z[0]), ...SHADOW.map(s => s[0])]
const got = await p.evaluate(names => {
  const cs = getComputedStyle(document.documentElement), probe = document.createElement('i'); document.body.append(probe)
  const out = {}
  for (const n of names) {
    const raw = cs.getPropertyValue(n).trim(); probe.style.color = ''; probe.style.color = raw
    const c = getComputedStyle(probe).color.match(/\d+/g)
    out[n] = { raw, hex: c && /^(#|rgb|var|white)/i.test(raw) ? '#' + c.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null }
  }
  probe.remove(); return out
}, names)

// 1. Pairs.
const pairs = [], low = []
for (const t of allColor().filter(t => t.on)) {
  const fg = got[t.name]?.hex, bg = t.on === 'white' ? '#FFFFFF' : got[t.on]?.hex
  const r = fg && bg ? ratio(fg, bg) : 0
  pairs.push({ token: t.name, fg, on: t.on, bg, ratio: +r.toFixed(2), min: t.min, use: t.use })
  if (r < t.min) low.push(`${t.name} ${fg} on ${t.on} ${bg}: ${r.toFixed(2)} < ${t.min}`)
}
ok(`every foreground passes on its background (${pairs.length} pairs)`, !low.length, low.join('\n'))

// 2. Stripe's level-distance rule, on the colours the browser actually uses.
const dist = []
for (const n of Object.keys(SCALES.scales)) for (let i = 0; i < SCALES.steps.length; i++) for (let j = i + 4; j < SCALES.steps.length; j++) {
  const a = got[`--${n}-${SCALES.steps[i]}`].hex, c = got[`--${n}-${SCALES.steps[j]}`].hex, need = j - i >= 5 ? 4.5 : 3, r = ratio(a, c)
  if (r < need) dist.push(`${n} ${SCALES.steps[i]} vs ${SCALES.steps[j]}: ${r.toFixed(2)} < ${need}`)
}
ok('scales: 5 levels apart >= 4.5:1, 4 levels apart >= 3:1, in all 5 scales', !dist.length, dist.join('\n'))

// 3. Nothing redefines a token.
const drift = allColor().filter(t => got[t.name]?.hex !== expected(t.name)).map(t => `${t.name}: ${got[t.name]?.raw} (${got[t.name]?.hex}), expected ${expected(t.name)}`)
ok(`every colour token resolves to its definition (${allColor().length} tokens)`, !drift.length, drift.slice(0, 12).join('\n'))

// 4. Layers and elevation.
const zs = Z.map(([n, v]) => [n, +got[n].raw, v])
ok('z-index tokens are defined and rise in order', zs.every(([, g, v]) => g === v) && zs.every((z, i) => !i || z[1] > zs[i - 1][1]), JSON.stringify(zs))
ok('shadow tokens are defined', SHADOW.every(([n]) => got[n].raw && got[n].raw.length > 0), SHADOW.map(([n]) => n + '=' + got[n].raw).join(' | '))

fs.writeFileSync(new URL('./.artifacts/tokens.json', import.meta.url), JSON.stringify({ pairs, scales: SCALES.scales }, null, 1))
await done(b)
