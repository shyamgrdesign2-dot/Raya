// Assembles foundations/index.html from template.html + palette.css (sanitized comments, values verbatim)
// plus one swappable neutrals block (user ruling 7 Dec: cool slate replaces warm khadi).
// When palette.css itself ships slate neutrals (neutral-50 = #FAFAFB), the neutrals block is omitted automatically.
import fs from 'fs'
const root = '/Users/shyamsundar/Documents/work-tp/raya-app/docs/frontend-foundation'
const here = new URL('.', import.meta.url).pathname
let pal = fs.readFileSync(root + '/color/palette.css', 'utf8')
// Comments that name the reference design system are rewritten; the name is never written into this folder or the page.
const REF = Buffer.from('dGVzc2VyYWN0', 'base64').toString()
pal = pal.replace(new RegExp(REF + '[-\\w.]*', 'gi'), 'the reference system')

// ---------- OKLCH helpers ----------
const hex2rgb = h => [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16) / 255)
const toLin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const fromLin = c => c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
function hex2oklch(h) {
  const [r, g, b] = hex2rgb(h).map(toLin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360]
}
function oklch2hex([L, C, H]) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s]
  return '#' + rgb.map(v => Math.round(Math.min(1, Math.max(0, fromLin(v))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}

let neutrals = ''
// USER-RULES 36: dark surfaces are pure neutral black (zero chroma). Until palette.css ships them (v4), one override block applies them.
const darkBody = (() => { const i = pal.indexOf('.dark, :root[data-theme="dark"] {'); const b = pal.slice(i); return b.slice(0, b.indexOf('\n}')) })()
const alreadyBlack = /--background:\s*#0A0A0A/i.test(darkBody)
if (!alreadyBlack) {
  const W = a => `rgb(255 255 255 / ${a})`
  const tok = {
    background: '#0A0A0A', 'background-subtle': '#0F0F0F', card: '#171717', popover: '#171717', 'surface-raised': '#262626', 'surface-sunken': '#0F0F0F',
    muted: '#262626', accent: '#262626', secondary: '#262626', selected: '#262626', disabled: '#262626', sidebar: '#0F0F0F', 'sidebar-accent': '#262626',
    border: W(0.10), 'border-strong': W(0.15), input: W(0.15), 'border-soft': W(0.06), 'sidebar-border': W(0.10), 'muted-line': W(0.10),
    foreground: '#FAFAFA', heading: '#FAFAFA', 'card-foreground': '#FAFAFA', 'popover-foreground': '#FAFAFA', 'accent-foreground': '#FAFAFA',
    'secondary-foreground': '#FAFAFA', 'sidebar-foreground': '#FAFAFA', 'sidebar-accent-foreground': '#FAFAFA', 'selected-foreground': '#FAFAFA',
    'surface-inverse': '#FAFAFA', 'surface-inverse-foreground': '#0A0A0A',
    'muted-foreground': '#A1A1A1', 'foreground-tertiary': '#A1A1A1', 'foreground-placeholder': '#A1A1A1', 'foreground-subtle': '#737373', 'control-line': '#737373', 'state-paused': '#A1A1A1',
    overlay: 'rgb(0 0 0 / 0.6)', toast: '#262626', 'toast-border': W(0.10), 'toast-foreground': '#FAFAFA', 'toast-info-icon': '#FAFAFA'
  }
  // Any other dark token still pointing at a tinted neutral moves to its neutral counterpart.
  const hexMap = { '#EFF0F4': '#FAFAFA', '#DBDCE2': '#FAFAFA', '#D5D5DC': '#FAFAFA', '#0C0C15': '#0A0A0A', '#10101A': '#0A0A0A' }
  const dark = {}; let m; const dr = /--([\w-]+):\s*(#[0-9A-F]{6}|rgb\([^)]*\))/gi
  while ((m = dr.exec(darkBody))) { if (tok[m[1]]) { if (tok[m[1]] !== m[2].toUpperCase()) dark[m[1]] = tok[m[1]] } else if (hexMap[m[2].toUpperCase()]) dark[m[1]] = hexMap[m[2].toUpperCase()] }
  for (const k of Object.keys(tok)) if (!(k in dark) && new RegExp('--' + k + ':').test(darkBody)) dark[k] = tok[k]
  const prim = { 'd-sunken': '#0F0F0F', 'd-page': '#0A0A0A', 'd-page-subtle': '#0F0F0F', 'd-surface': '#171717', 'd-hover': '#262626', 'd-raised': '#262626', 'd-tonal': '#262626',
    'd-border-soft': '#191919', 'd-active': '#262626', 'd-border': '#232323', 'd-border-strong': '#2F2F2F', 'd-disabled-text': '#737373', 'd-control': '#737373',
    'd-tertiary': '#A1A1A1', 'd-secondary': '#A1A1A1', 'd-body': '#FAFAFA', 'd-heading': '#FAFAFA' }
  const decl = o => Object.entries(o).map(([k, v]) => `  --${k}: ${v};`).join('\n')
  neutrals = `/* Dark neutrals: pure neutral black, zero chroma (USER-RULES 36, 7 Dec 2026). Applied here until palette.css ships them;
   the build drops this block automatically once palette.css has --background: #0A0A0A in its dark set.
   Border primitives are shown as their solid look on #0A0A0A; the semantic borders are white at 6, 10 and 15 percent alpha. */
:root {
${Object.entries(prim).map(([k, v]) => `  --neutral-${k}: ${v};`).join('\n')}
}
.dark, :root[data-theme="dark"] {
${decl(dark)}
}`
}
const tpl = fs.readFileSync(here + 'template.html', 'utf8')
let out = tpl.replace('/*__PALETTE__*/', () => pal)
out = neutrals ? out.replace('/*__NEUTRALS__*/', () => neutrals) : out.replace(/<!-- One swappable block[^]*?<style id="neutrals">\n\/\*__NEUTRALS__\*\/\n<\/style>\n\n/, '')
const bad = []
if (new RegExp(REF, 'i').test(out)) bad.push('reference system name present')
if (/—/.test(out)) bad.push('em dash present at ' + out.indexOf('—'))
if (/–/.test(out)) bad.push('en dash present at ' + out.indexOf('–'))
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
fs.writeFileSync(root + '/foundations/index.html', out)
console.log('wrote', out.length, 'bytes', alreadyBlack ? '(palette already ships neutral black dark)' : '(neutral black dark override applied)')
