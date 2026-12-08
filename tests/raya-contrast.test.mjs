import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contrast, apcaLc } from '../docs/frontend-foundation/color/detector.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const palette = read('../docs/frontend-foundation/color/palette.css')
const primitives = read('../src/tokens/primitives.css')
const semantic = read('../src/tokens/semantic.css')
const declarations = css => [...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])
assert.deepEqual(declarations(primitives + semantic), declarations(palette), 'Palette token names and values must match the approved sheet')

const [lightBlock, darkBlock] = [...semantic.matchAll(/(?:^|\n):where\([^\n]+\) \{\n([\s\S]*?)\n\}/g)].slice(0, 2)
const light = Object.fromEntries(declarations(lightBlock[1]))
const dark = { ...light, ...Object.fromEntries(declarations(darkBlock[1])) }

const surfaces = ['background', 'background-subtle', 'card', 'popover', 'muted', 'accent', 'selected', 'sidebar', 'sidebar-accent']
const thresholds = { body: [4.5, 75], label: [4.5, 60], ui: [3, 45] }
let checks = 0
let approvedExceptions = 0
const failures = []

for (const [scheme, tokens] of Object.entries({ light, dark })) {
  function check(foreground, background, role, label = foreground) {
    const fg = tokens[foreground] ?? foreground
    const bg = tokens[background] ?? background
    if (!/^#[0-9A-F]{6}$/i.test(fg) || !/^#[0-9A-F]{6}$/i.test(bg)) {
      failures.push(`${scheme}: invalid contrast pair ${foreground} on ${background}`)
      return
    }
    checks++
    const ratio = contrast(fg, bg)
    const lc = Math.abs(apcaLc(fg, bg))
    const [minimumRatio, minimumLc] = thresholds[role]
    if (ratio >= minimumRatio && lc >= minimumLc) return
    if (scheme === 'dark' && role === 'label' && ratio >= 4.5
      && ['foreground-tertiary', 'foreground-placeholder'].includes(foreground)) {
      approvedExceptions++
      return
    }
    failures.push(`${scheme}: ${label} on ${background} is ${ratio.toFixed(2)}:1 and Lc ${lc.toFixed(1)}`)
  }

  const across = (foreground, role, extras = []) => {
    for (const surface of [...surfaces, ...extras]) check(foreground, surface, role)
  }
  for (const name of ['foreground', 'heading', 'accent-foreground', 'selected-foreground']) across(name, 'body')
  for (const surface of surfaces.filter(surface => surface !== 'selected')) check('muted-foreground', surface, 'label')
  across('sidebar-foreground', 'label')
  for (const surface of ['background', 'card', 'popover']) {
    check('foreground-tertiary', surface, 'label')
    check('foreground-placeholder', surface, 'label')
  }
  for (const name of ['ring', 'sidebar-ring', 'ai-ring', 'control-line', 'brand-solid']) across(name, 'ui')
  across('brand-fg', 'label', ['brand-soft'])
  for (const zone of ['card', 'popover', 'secondary', 'sidebar', 'surface-inverse', 'toast']) {
    check(`${zone}-foreground`, zone, zone === 'card' || zone === 'popover' ? 'body' : 'label')
  }
  for (const name of ['primary', 'success', 'warning', 'info', 'destructive']) {
    check(`${name}-foreground`, name, 'label')
    check(`${name}-foreground`, `${name}-hover`, 'label')
    if (name === 'primary') continue
    across(`${name}-soft-foreground`, 'label', [`${name}-soft`])
    across(`${name}-solid`, 'ui', [`${name}-soft`])
    check(`toast-${name}-icon`, 'toast', 'ui')
  }
  check('sidebar-primary-foreground', 'sidebar-primary', 'label')
  check('ai-on-fill', 'ai-fill', 'label')
  check('ai-on-fill', 'ai-fill-hover', 'label')
  const aiBackgrounds = ['ai-bg-subtle', 'ai-bg-subtle-hover', ...tokens['ai-gradient-fill'].match(/#[A-F0-9]{6}/gi)]
  across('ai-fg', 'label', aiBackgrounds)
  across('ai-solid', 'ui', ['ai-bg-subtle'])
  for (const stop of tokens['ai-gradient'].match(/#[A-F0-9]{6}/gi)) {
    for (const surface of surfaces) check(stop, surface, 'ui', 'AI stroke stop')
  }
  for (const stop of tokens['ai-gradient-text'].match(/#[A-F0-9]{6}/gi)) {
    for (const surface of [...surfaces, ...aiBackgrounds]) check(stop, surface, 'label', 'AI text stop')
  }
}

assert.equal(failures.length, 0, failures.join('\n'))
console.log(`${checks} WCAG and APCA pairs checked, ${approvedExceptions} documented dark placeholder or tertiary APCA exceptions`)
