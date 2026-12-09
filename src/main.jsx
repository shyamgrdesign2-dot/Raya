import React from 'react'
import './theme' // first: sets data-theme on <html> before anything paints
import { createRoot } from 'react-dom/client'
import { RayaThemeProvider } from './app/providers/raya-theme-provider'
import { flags, threadShell } from './app/flags'
import './app/styles/index.css'
// After index.css: this module pulls in feature CSS, and loading that first would reorder the cascade layers (legacy over components).
import { AppBoot } from './features/first-run-wave'
import App from './App'
import { StoreProvider } from './store'

/* Input modality (9 Nov 2026, Mothi: "why green borderline?" on a clicked sidebar row). Chrome can match :focus-visible after a click
   when the last input was a key (typing in the Ask bar, then clicking). The rings follow how you move instead: a pointer press sets
   html[data-input=mouse] and hides rings (focus.css), and Tab, arrows, Enter, Space or Escape set keyboard and bring them back. */
const setInput = m => { if (document.documentElement.dataset.input !== m) document.documentElement.dataset.input = m }
window.addEventListener('pointerdown', () => setInput('mouse'), true)
window.addEventListener('keydown', e => { if (/^(Tab|Arrow|Enter$| $|Escape|Home|End|PageUp|PageDown)/.test(e.key)) setInput('keyboard') }, true)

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

const HashRouter = React.lazy(() => import('./app/router/hash-router'))
const renderApp = navigation => <StoreProvider navigation={navigation}><App /></StoreProvider>

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RayaThemeProvider>
      {/* Top level so it always mounts and always clears the static first paint (index.html); it plays only in the thread shell and
          not on sign-in or the design system pages. */}
      <AppBoot enabled={threadShell && !/^#\/(signin|signup|ds|design-system|demo)/.test(location.hash)} />
      {flags.shell ? <React.Suspense fallback={null}><HashRouter render={renderApp} /></React.Suspense> : renderApp()}
    </RayaThemeProvider>
  </React.StrictMode>
)
