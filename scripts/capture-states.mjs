// Component state matrix for docs/design-system.html (8 Nov 2026). Renders each component with the app's built CSS, makes Chrome force
// each state (hover, active, focus, focus-visible, focus-within through the DevTools protocol; selected, pressed, error, disabled through
// the component's own attributes), and saves 1 PNG per component and state. Nothing is drawn by hand: the pixels are the app's CSS.
// Usage: node scripts/capture-states.mjs <app.css> <out-dir>
import fs from 'fs'
const PPTR = process.env.PUPPETEER_CORE || '/Users/mothi.venkatesh/.npm/_npx/0f94ee7615faf582/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js'
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const { default: puppeteer } = await import(PPTR)
const [cssPath, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const icons = fs.readFileSync(new URL('../src/icons.generated.js', import.meta.url), 'utf8')
const ICONS = JSON.parse(icons.match(/export const ICONS = (\{.*?\})\n/s)[1]), FILLED = JSON.parse(icons.match(/export const FILLED = (\{.*?\})\n/s)[1])
const icon = n => `<span class="icon-glyph reg" aria-hidden="true"><svg class="icon-glyph-regular" viewBox="0 0 20 20" width="100%" height="100%">${ICONS[n]}</svg><svg class="icon-glyph-filled" viewBox="0 0 20 20" width="100%" height="100%">${FILLED[n] || ICONS[n]}</svg></span>`

// Each component: markup with 1 element marked data-t (the target), and its states. A state is a forced pseudo class, an attribute
// change, or both. 'box' forces the pseudo class on the field's box instead of the field (search boxes ring on :focus-within).
export const MATRIX = [
  { id: 'btn-primary', name: 'Primary button', html: `<button data-t class="btn primary">${icon('plus')}New deal</button>`, states: ['rest', 'hover', 'active', 'focus-visible', 'disabled'] },
  { id: 'btn', name: 'Default button', html: `<button data-t class="btn">${icon('upload')}Import</button>`, states: ['rest', 'hover', 'active', 'focus-visible', 'disabled'] },
  { id: 'btn-ghost', name: 'Ghost button', html: `<button data-t class="btn ghost">Save view</button>`, states: ['rest', 'hover', 'active', 'focus-visible', 'disabled'] },
  { id: 'btn-danger', name: 'Danger button', html: `<button data-t class="btn danger fill">Delete</button>`, states: ['rest', 'hover', 'active', 'focus-visible', 'disabled'] },
  { id: 'icon-button', name: 'Icon button', html: `<button data-t class="icon-button" aria-label="Filter">${icon('filter')}</button>`, states: ['rest', 'hover', 'active', 'focus-visible', 'pressed'] },
  { id: 'tab', name: 'Tab', html: `<div class="tabs" role="tablist"><button data-t class="tab" role="tab">Saved</button></div>`, states: ['rest', 'hover', 'focus-visible', 'selected'] },
  { id: 'seg', name: 'Segmented option', html: `<div class="seg" role="group"><button data-t aria-pressed="false">${icon('column')}Table</button></div>`, states: ['rest', 'hover', 'focus-visible', 'selected'] },
  { id: 'input', name: 'Text field', html: `<input data-t class="input" placeholder="Acme Corp" style="width:200px">`, states: ['rest', 'hover', 'focus', 'error', 'disabled'] },
  { id: 'search', name: 'Search box', html: `<label data-t class="crm-search">${icon('search')}<input placeholder="Search deals"></label>`, states: ['rest', 'hover', 'focus-within'] },
  { id: 'select', name: 'Dropdown', html: `<button data-t class="select-button input" aria-haspopup="menu" aria-expanded="false" style="width:200px"><span class="select-value">Lead Staging</span>${icon('chev')}</button>`, states: ['rest', 'hover', 'focus-visible', 'open', 'disabled'] },
  { id: 'checkbox', name: 'Checkbox', html: `<input data-t type="checkbox">`, states: ['rest', 'hover', 'focus-visible', 'checked', 'disabled'] },
  { id: 'toggle', name: 'Toggle', html: `<button data-t class="toggle" role="switch" aria-checked="false"><i></i></button>`, states: ['rest', 'hover', 'focus-visible', 'on', 'disabled'] },
  { id: 'menu-item', name: 'Menu item', html: `<div class="menu" role="menu" style="position:static;width:200px"><button data-t class="menu-item" role="menuitemradio" aria-checked="false"><span class="menu-check"></span><span class="grow">Company</span></button></div>`, states: ['rest', 'hover', 'focus-visible', 'selected'] },
  { id: 'nav-row', name: 'Sidebar row', dark: true, html: `<nav class="side side-dark" style="display:block;position:static;width:220px;height:auto;min-height:0;overflow:visible;padding:8px;background:var(--side-bg)"><button data-t class="nav-row">${icon('opps')}<span class="label">Pipeline</span></button></nav>`, states: ['rest', 'hover', 'focus-visible', 'current'] },
]
const STATE = {
  hover: { force: ['hover'] }, active: { force: ['active', 'hover'] }, 'focus-visible': { force: ['focus', 'focus-visible'] }, focus: { force: ['focus', 'focus-visible'] },
  'focus-within': { force: ['focus-within'] },
  disabled: { js: e => { e.disabled = true; e.setAttribute('aria-disabled', 'true') } },
  pressed: { js: e => e.setAttribute('aria-pressed', 'true') },
  selected: { js: e => { e.classList.add('on'); e.setAttribute('aria-selected', 'true'); e.setAttribute('aria-checked', 'true'); e.setAttribute('aria-pressed', 'true'); const c = e.querySelector('.menu-check'); if (c) c.innerHTML = '<span class="icon-glyph reg">✓</span>' } },
  current: { js: e => { e.classList.add('on'); e.setAttribute('aria-current', 'page') } },
  open: { js: e => e.setAttribute('aria-expanded', 'true') },
  error: { js: e => e.setAttribute('aria-invalid', 'true') },
  checked: { js: e => { e.checked = true } },
  on: { js: e => { e.classList.add('on'); e.setAttribute('aria-checked', 'true') } },
}
const css = fs.readFileSync(cssPath, 'utf8')
const page = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style><style>html,body{height:auto!important;overflow:visible!important;background:#fff}
.cell{display:inline-flex;align-items:center;justify-content:center;padding:12px;min-width:120px;min-height:56px}.cell.dark{background:var(--side-bg)}
.cell .side{border:0}</style></head><body><div id="lab"></div></body></html>`
const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' })
const p = await b.newPage(); await p.setViewport({ width: 600, height: 400, deviceScaleFactor: 2 }); await p.setContent(page, { waitUntil: 'load' })
const cdp = await p.target().createCDPSession(); await cdp.send('DOM.enable'); await cdp.send('CSS.enable')
for (const c of MATRIX) for (const s of c.states) {
  await p.evaluate((html, dark) => { document.getElementById('lab').innerHTML = `<div class="cell${dark ? ' dark' : ''}" id="cell">${html}</div>` }, c.html, !!c.dark)
  const st = STATE[s] || {}
  if (st.js) await p.evaluate(fn => { const e = document.querySelector('[data-t]'); new Function('e', fn)(e) }, `(${st.js.toString()})(e)`)
  if (st.force) {
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-t]' })
    await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: st.force })
  }
  await new Promise(r => setTimeout(r, 60))
  const el = await p.$('#cell'); await el.screenshot({ path: `${out}/${c.id}--${s}.png` })
}
await b.close()
fs.writeFileSync(`${out}/matrix.json`, JSON.stringify(MATRIX.map(({ id, name, states, dark }) => ({ id, name, states, dark }))))
console.log('states captured', MATRIX.reduce((n, c) => n + c.states.length, 0))
