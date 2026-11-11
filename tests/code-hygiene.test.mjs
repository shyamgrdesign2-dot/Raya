// Code hygiene (23 Oct 2026), static, no browser:
//   1. no inline CSS in source: style={{ }} sets only --variables, and JS sets element styles only through setProperty('--…')
//   2. no dead JS: every file is reachable from src/main.jsx, every export is imported somewhere (tokens.js feeds scripts/).
//      A lazy page import uses only the names lazyNamed() asks for (App.jsx), or default; not every export of the file.
//      No unused import, and no unused local (a name left out of a rest copy, const { a, ...rest }, is the 1 exception).
//   3. no dead CSS: every class a stylesheet styles is produced somewhere in the JS
// Run: node tests/code-hygiene.test.mjs
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'
import { suite } from './lib.mjs'
const { ok, done } = suite('code-hygiene')
const root = new URL('..', import.meta.url).pathname, src = path.join(root, 'src')
const req = createRequire(path.join(root, 'package.json')); const { parse } = req('@babel/parser'); const traverse = req('@babel/traverse').default; const postcss = req('postcss')
const walk = (d, re, o = []) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p, re, o) : re.test(f) && o.push(p) } return o }
const jsFiles = walk(src, /\.jsx?$/), read = f => fs.readFileSync(f, 'utf8'), rel = f => path.relative(root, f)

// 1. Inline CSS
const inline = []
for (const f of jsFiles) {
  const s = read(f), ast = parse(s, { sourceType: 'module', plugins: ['jsx'] })
  traverse(ast, {
    JSXAttribute(p) { if (p.node.name.name !== 'style') return; const v = p.node.value?.expression
      if (v?.type === 'ObjectExpression') for (const pr of v.properties) { const k = pr.key?.value ?? pr.key?.name; if (pr.type !== 'ObjectProperty' || typeof k !== 'string' || !k.startsWith('--')) inline.push(`${rel(f)}:${pr.loc.start.line} style.${k}`) } },
    AssignmentExpression(p) { const t = s.slice(p.node.left.start, p.node.left.end); if (/\.style\.\w+$/.test(t)) inline.push(`${rel(f)}:${p.node.loc.start.line} ${t} =`) },
  })
}
ok('no inline CSS: style sets only --variables', !inline.length, inline.slice(0, 15).join('\n'))

// 2. Dead JS
const resolve = (from, spec) => { if (!spec.startsWith('.')) return null; const b = path.resolve(path.dirname(from), spec); for (const c of [b, b + '.js', b + '.jsx']) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c; return null }
// lazyNamed(() => import('./pages/X'), 'A', 'B') imports A and B; lazy(() => import('./pages/X')) imports default (30 Oct 2026: '*' hid dead page exports)
const lazyNames = (f, spec) => { const m = read(f).match(new RegExp(`lazyNamed\\(\\(\\) => import\\('${spec.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}'\\)((?:,\\s*'[^']+')+)\\)`)); return m ? [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]).join(', ') : 'default' }
const imports = new Map(jsFiles.map(f => [f, [...read(f).matchAll(/(?:import|export)\s+(?:([^'"]*?)\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => ({ names: m[3] ? lazyNames(f, m[3]) : m[1] || '*', to: resolve(f, m[2] || m[3]) }))]))
const seen = new Set(), q = [path.join(src, 'main.jsx')]
while (q.length) { const f = q.pop(); if (seen.has(f)) continue; seen.add(f); for (const x of imports.get(f) || []) if (x.to && /\.jsx?$/.test(x.to)) q.push(x.to) }
const unreached = jsFiles.filter(f => !seen.has(f) && !/generated/.test(f)).map(rel)
ok('every JS file is reachable from main.jsx', !unreached.length, unreached.join('\n'))
const usedOutside = new Set(['allColor', 'cssValue'])  // scripts/build-tokens.mjs and tests/tokens.test.mjs
const deadExports = []
for (const f of jsFiles) {
  const names = [...read(f).matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1])
    .concat([...read(f).matchAll(/export\s*\{([^}]*)\}(?!\s*from)/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(/\s+as\s+/).pop()).filter(Boolean)))
  for (const n of names) if (!usedOutside.has(n) && !jsFiles.some(g => g !== f && (imports.get(g) || []).some(x => x.to === f && (x.names.startsWith('*') || new RegExp('\\b' + n.replace('$', '\\$') + '\\b').test(x.names))))) deadExports.push(`${rel(f)} ${n}`)
}
ok('every export is imported somewhere', !deadExports.length, deadExports.slice(0, 20).join('\n'))
const unusedImports = [], unusedLocals = []
for (const f of jsFiles) {
  const ast = parse(read(f), { sourceType: 'module', plugins: ['jsx'] }), restOmit = new Set()
  traverse(ast, { ObjectPattern(p) { if (p.node.properties.some(q => q.type === 'RestElement')) for (const q of p.node.properties) if (q.type === 'ObjectProperty' && q.value.type === 'Identifier') restOmit.add(q.value) } })
  traverse(ast, {
    Scope(p) { for (const [n, b] of Object.entries(p.scope.bindings)) { if (b.referenced || b.kind === 'param') continue
      const at = `${rel(f)}:${b.identifier.loc.start.line} ${n}`
      if (b.kind === 'module') unusedImports.push(at)
      else if (!restOmit.has(b.identifier) && !b.path.parentPath?.isExportNamedDeclaration() && !b.path.parentPath?.parentPath?.isExportNamedDeclaration()) unusedLocals.push(at) } },
  })
}
ok('no unused imports', !unusedImports.length, unusedImports.slice(0, 20).join('\n'))
ok('no unused locals', !unusedLocals.length, unusedLocals.slice(0, 20).join('\n'))

// 3. Dead CSS: a class is live when its name, or a prefix the JS builds it from ('name-' + x), is in the JS.
const js = jsFiles.map(read).join('\n') + read(path.join(root, 'index.html')), tokens = new Set(js.split(/[^\w-]+/))
const prefixes = [...new Set([...js.matchAll(/([a-zA-Z][\w-]*-)(?:['"`]\s*\+|\$\{)/g)].map(m => m[1].split(/\s/).pop()))]
const deadCss = new Set()
for (const f of walk(src, /\.css$/)) postcss.parse(read(f)).walkRules(r => {
  if (r.parent?.type === 'atrule' && /keyframes/.test(r.parent.name)) return
  for (const sel of r.selectors) for (const m of sel.replace(/:(not|is|where|has)\([^()]*\)/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!tokens.has(m[1]) && !prefixes.some(p => m[1].startsWith(p))) deadCss.add(`${path.basename(f)} .${m[1]}`)
})
ok('every styled class is used in the JS', !deadCss.size, [...deadCss].slice(0, 20).join('\n'))

// 4. Text styles (10 Nov 2026, Mothi: "no text style without following the text styleguide"). docs/design-system.md section 2:
//    12/16 at 400 or 500, 14/20 at 400, 500 or 600, 16/24 at 400 or 600, 20/28 at 600. Every rule names its size, line height, weight,
//    family and tracking by token; a rule that sets a size sets the matching line height. Exceptions, as in the guide: initials in
//    avatars, logo tiles, icon glyphs, font-size 0 (a label hidden in the mini sidebar), and line tabs (12/16 capitals at 600).
const SCALE = { 12: [16, [400, 600]], 14: [20, [400, 500, 600]], 16: [24, [400, 600]], 20: [28, [600]] }
const rootTokens = {}; postcss.parse(read(path.join(src, 'styles.css'))).walkDecls(/^--/, d => { if (d.parent.selector === ':root') rootTokens[d.prop] ??= d.value })
const px = v => { for (let i = 0; i < 4 && v; i++) { const m = /^var\((--[\w-]+)\)$/.exec(v); if (!m) break; v = rootTokens[m[1]] } return /^-?[\d.]+rem$/.test(v || '') ? parseFloat(v) * 16 : /^-?[\d.]+(px)?$/.test(v || '') ? parseFloat(v) : null } // rem (10 Nov 2026): type tokens follow the browser's font size; 1rem = 16px
const byToken = v => /^(var\(--[\w-]+\)|inherit|normal|0)$/.test(v), exempt = /avatar|logo-tile|icon-glyph|tabs-line/
const offType = []
for (const f of walk(src, /\.css$/)) { if (/generated/.test(f)) continue
  postcss.parse(read(f)).walkRules(r => {
    if (r.parent?.type === 'atrule' && /font-face|keyframes/.test(r.parent.name) || exempt.test(r.selector)) return
    const get = p => { let v; r.each(d => { if (d.type === 'decl' && d.prop === p) v = d.value.replace(/\s*!important/, '') }); return v }
    const at = `${rel(f)}:${r.source.start.line} ${r.selector.slice(0, 60)}`, fs = get('font-size'), lh = get('line-height'), fw = get('font-weight')
    for (const p of ['font-size', 'line-height', 'font-weight', 'font-family', 'letter-spacing']) { const v = get(p); if (v && !byToken(v)) offType.push(`${at}: ${p} ${v} is not a token`) }
    const short = get('font'); if (short && short !== 'inherit' && !/^var\(--fw-\w+\) var\(--fs-\w+\)\/var\(--lh-\w+\) var\(--font(-mono)?\)$/.test(short)) offType.push(`${at}: font ${short}`)
    if (!fs || fs === '0' || fs === 'inherit') return
    const size = px(fs), s = SCALE[size]
    if (!s) return offType.push(`${at}: ${fs} is off the scale`)
    if (!lh) return offType.push(`${at}: ${size}px with no line height`)
    if (px(lh) !== s[0]) offType.push(`${at}: ${size}/${px(lh) ?? lh}, wants ${size}/${s[0]}`)
    if (fw && px(fw) && !s[1].includes(px(fw))) offType.push(`${at}: ${size}px at ${px(fw)}`)
  }) }
ok('text styles follow the type scale, by token', !offType.length, offType.slice(0, 30).join('\n'))
await done()
