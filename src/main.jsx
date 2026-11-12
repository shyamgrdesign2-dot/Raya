import React from 'react'
import './theme' // first: sets data-theme on <html> before anything paints
import { createRoot } from 'react-dom/client'
// Before App: page stylesheets keep their place ahead of styles.css now that pages load lazily (pageStyles.js).
import './pageStyles'
import App from './App'
import { StoreProvider } from './store'
import './styles.css'
import './styles/linear.css'
import './styles/devrev.css'
import './styles/light.css'
import './styles/palette.css'
// Design system (22 Oct 2026): controls, states, tables, page widths. Last, so it is the 1 source for them.
import './styles/system.css'
// Components (22 Oct 2026): buttons from variables only. Last of all.
import './styles/components.css'
// Meter (23 Oct 2026): the 1 bar for an amount of a whole.
import './styles/meter.css'
// Logos and avatars (23 Oct 2026): size and tone variants.
import './styles/ui-identity.css'
import './styles/teammate-faces.css'
// Theme (22 Oct 2026): the Peerlist palette and every colour role. The very last stylesheet, so it is the 1 source for colour.
import './styles/tokens.generated.css'
import './styles/theme.css'
// Settings layout (23 Oct 2026): follows the design tokens on every settings page. Last, so it wins over the older files.
import './styles/settings-layout.css'
// Content area (24 Oct 2026): the centre padding of every page. Last, so it wins over page files.
import './styles/content-area.css'
// Focus (24 Oct 2026): one ring per control, per the design system. Last of all, so it wins over the page files.
import './styles/focus.css'

/* Input modality (9 Nov 2026, Mothi: "why green borderline?" on a clicked sidebar row). Chrome can match :focus-visible after a click
   when the last input was a key (typing in the Ask bar, then clicking). The rings follow how you move instead: a pointer press sets
   html[data-input=mouse] and hides rings (focus.css), and Tab, arrows, Enter, Space or Escape set keyboard and bring them back. */
const setInput = m => { if (document.documentElement.dataset.input !== m) document.documentElement.dataset.input = m }
window.addEventListener('pointerdown', () => setInput('mouse'), true)
window.addEventListener('keydown', e => { if (/^(Tab|Arrow|Enter$| $|Escape|Home|End|PageUp|PageDown)/.test(e.key)) setInput('keyboard') }, true)
// Controls (24 Oct 2026): switch hit area and breadcrumb links at 32px, everywhere.
import './styles/controls.css'
import './styles/pill.css'
// Borders, shadows and radius (24 Oct 2026): 1px borders, no side stripes, shadows only on popovers and modals.
import './styles/borders.css'
// Geometry (30 Oct 2026): container radius, insets and hit areas, 1 variable set. Spec sheets in docs/drawings/.
import './styles/geometry.css'
// Record grid after Airtable (9 Nov 2026): last, so it wins over the older table rules.
import './styles/grid.css'

/* Website hero prompt (17 Oct 2026): the site sends #/signin?next=/home&prompt=<text>. The prompt lives in the hash only (never a query
   string, so no server sees it). Before the app reads the route, it moves to sessionStorage (trimmed, 500 characters max) and leaves the
   URL; Home's composer is prefilled with it once (Workspace.jsx ChatHero) and never sends it by itself. */
try {
  const h = location.hash, i = h.indexOf('?')
  if (i > -1) {
    const q = new URLSearchParams(h.slice(i + 1))
    if (q.has('prompt')) {
      const t = (q.get('prompt') || '').trim().slice(0, 500)
      if (t) sessionStorage.setItem('raya_hero_prompt', t)
      q.delete('prompt')
      const rest = [...q].map(([k, v]) => k + '=' + (k === 'next' ? v : encodeURIComponent(v))).join('&')
      history.replaceState(null, '', location.pathname + location.search + h.slice(0, i) + (rest ? '?' + rest : ''))
    }
  }
} catch {}

/* Cut-off text (7 Nov 2026): anything shortened with an ellipsis shows its full text on hover, on every page. It checks the hovered
   element and 2 parents, and adds a title only while the text is really cut off and nothing else gave one. */
document.addEventListener('mouseover', e => {
  for (let el = e.target, i = 0; el instanceof HTMLElement && i < 3; el = el.parentElement, i++) {
    if (el.title || el.closest('[title]')) return
    if (getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) {
      const t = (el.textContent || '').trim()
      if (t) { el.title = t; el.addEventListener('mouseleave', () => el.removeAttribute('title'), { once: true }) }
      return
    }
  }
}, { passive: true })

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider><App /></StoreProvider>
  </React.StrictMode>
)
