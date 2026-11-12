// Component reuse (10 Nov 2026, Mothi: "everything must be reusable components"). A static scan of src/pages and src/components.
// A control is built once, in components/ui.jsx (or a named shell component), and used everywhere. This suite fails when a page
// hand-rolls one.
//   Hard rules (0 allowed): a tab strip (role=tablist), a switch (role=switch) and a native <select> outside ui.jsx.
//   Ratchets (the count may only go down; lower the number when you convert some): buttons with no design-system class, hand-rolled
//   radio groups, and dialogs outside the shell components. Each ratchet is today's measured count, not a target.
// Run: node tests/component-reuse.test.mjs   (no browser)
import { readFileSync, readdirSync } from 'node:fs'
let fails = 0
const ok = (n, c, info = '') => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + n + (info && !c ? '\n  ' + info : '')) }
const files = ['src/pages', 'src/components'].flatMap(d => readdirSync(d).filter(n => n.endsWith('.jsx')).map(n => `${d}/${n}`))
const src = Object.fromEntries(files.map(f => [f, readFileSync(f, 'utf8')]))
const at = (f, i) => `${f.replace('src/', '')}:${src[f].slice(0, i).split('\n').length}`
const find = (re, skip = []) => files.filter(f => !skip.some(s => f.endsWith(s))).flatMap(f => [...src[f].matchAll(re)].map(m => at(f, m.index)))

// The classes a button may carry: each is styled once, as a design-system control.
const DS = /\b(btn|icon-button|link-button|tab|chip|starter|menu-item|send|select-button|toast-button|nav-row|seg|toggle|check-box|list-card-title|action-card-title|preview-card-open)\b/
const bare = files.flatMap(f => [...src[f].matchAll(/<button\b([^>]*?)>/gs)].filter(m => { const c = m[1].match(/className=(?:"([^"]*)"|\{([^}]*)\})/); return !DS.test(c ? c[1] || c[2] : '') }).map(m => at(f, m.index)))
const total = files.reduce((n, f) => n + [...src[f].matchAll(/<button\b/g)].length, 0)

const SHELL = ['ui.jsx']
ok('0 hand-rolled tab strips: role=tablist only in ui.jsx (Tabs, Segmented)', !find(/role="tablist"/g, SHELL).length, find(/role="tablist"/g, SHELL).join(' '))
ok('0 hand-rolled switches: role=switch only in ui.jsx (Toggle)', !find(/role="switch"/g, SHELL).length, find(/role="switch"/g, SHELL).join(' '))
ok('0 native <select>: Select in ui.jsx', !find(/<select\b/g, SHELL).length, find(/<select\b/g, SHELL).join(' '))

const RATCHET = { bare: 130, radio: 10, dialog: 11, menu: 2 }
const radio = find(/role="radiogroup"/g, SHELL), dialog = find(/role="dialog"/g, SHELL), menu = find(/role="menu"/g, SHELL)
ok(`ratchet: buttons with no design-system class <= ${RATCHET.bare} of ${total} (now ${bare.length})`, bare.length <= RATCHET.bare, bare.slice(0, 30).join(' '))
ok(`ratchet: radio groups outside Segmented <= ${RATCHET.radio} (now ${radio.length})`, radio.length <= RATCHET.radio, radio.join(' '))
ok(`ratchet: dialogs outside Modal <= ${RATCHET.dialog} (now ${dialog.length})`, dialog.length <= RATCHET.dialog, dialog.join(' '))
ok(`ratchet: menus outside Menu <= ${RATCHET.menu} (now ${menu.length})`, menu.length <= RATCHET.menu, menu.join(' '))
console.log(`component-reuse: ${7 - fails}/7 passed`)
if (process.argv.includes('--list')) console.log(JSON.stringify({ bare, radio, dialog, menu }, null, 1))
process.exit(fails ? 1 : 0)
