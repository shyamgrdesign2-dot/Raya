import { Component, useEffect, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { PageShapeSkeleton, routeShape } from './patterns/page-skeletons'

/* Page safety net (8 Nov 2026, "20 UX patterns" pass: graceful error recovery, a not-found page, skeleton loaders).
   PageError: 1 crash inside a page shows a way back instead of blanking the whole app. App.jsx keys it on the route,
   so moving to another page clears it. The sidebar, chat panel and top bar sit outside it and keep working. */
export class PageError extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('Page crashed', error, info?.componentStack) }
  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null })
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="page-guard" role="alert">
        <span className="page-guard-icon"><Icon name="info" /></span>
        <h1>This page hit a problem</h1>
        <p>Your work is saved in this browser. Reload the page, or go back to Today.</p>
        <div className="row gap8">
          <button className="btn primary" onClick={() => window.location.reload()}>Reload</button>
          <button className="btn" onClick={() => { window.location.hash = '#/today' }}>Back to Today</button>
        </div>
      </div>
    )
  }
}

// A route no page answers to (#/zzz). Bad record ids keep their own not-found states inside each page.
export function NotFound({ onSearch }) {
  const { go } = useStore()
  return (
    <div className="page-guard">
      <span className="page-guard-icon"><Icon name="search" /></span>
      <h1>Page not found</h1>
      <p>This link may be old or mistyped. Search for what you need, or go back to Today.</p>
      <div className="row gap8">
        <button className="btn primary" onClick={() => go('/home')}>Back to Home</button>
        <button className="btn" onClick={onSearch}>Search</button>
      </div>
    </div>
  )
}

/* Route loading, after Peerlist (10 Nov 2026, Mothi: "copy fake loader, fake skeleton from peerlist"). Peerlist runs a 2px green
   bar across the top on every page change and holds pulsing skeletons until the page's data lands. Raya's data is already in the
   browser, so both are timed: the bar runs on every path change, and a move to another section (first path part) holds the skeleton
   for HOLD_MS. Only after a click or key press, so a redirect, a pasted link or Back never waits. Reduced motion: no bar, no hold. */
const HOLD_MS = 400, DONE_MS = 250, INPUT_MS = 1000
let lastInput = -INPUT_MS
if (typeof window !== 'undefined') for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => { lastInput = performance.now() }, true)
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// phase: 'run' while the bar trickles, 'done' while it fills and fades, null at rest. held: show the skeleton instead of the page.
export function useRouteLoad(path, section) {
  const [shown, setShown] = useState({ path, section }), [phase, setPhase] = useState(null)
  const byHand = performance.now() - lastInput < INPUT_MS && !calm()
  useEffect(() => {
    if (shown.path === path) { setPhase(null); return }
    if (!byHand) { setShown({ path, section }); setPhase(null); return }
    setPhase('run')
    const land = setTimeout(() => { setShown({ path, section }); setPhase('done') }, HOLD_MS)
    const rest = setTimeout(() => setPhase(null), HOLD_MS + DONE_MS)
    return () => { clearTimeout(land); clearTimeout(rest) }
  }, [path, section])
  return { phase, held: byHand && shown.path !== path && shown.section !== section }
}

export function RouteProgress({ phase }) {
  if (!phase) return null
  return <div className={'route-progress' + (phase === 'done' ? ' is-done' : '')} aria-hidden="true"><span className="route-progress-bar" /></div>
}

// Never settles: rendered inside the page's Suspense while a route is held, so the same skeleton covers the hold and the code load.
const never = new Promise(() => {})
export function RouteHold() { throw never }

/* While a page loads (its code on the first visit, or a held move to another section), Peerlist's outline: a title bar, then 3 blocks
   of a 40px circle and 5 pulsing lines. On a code load it fades in after 200ms, so a fast load never flashes it; on a held move it
   shows at once. Screen readers hear "Loading". */
export function PageSkeleton({ held }) {
  const [instant] = useState(!!held)
  // Dec 2026 review: pages with a shape of their own (Inbox, the Deals board, record tables) load into a skeleton of that shape;
  // since 8 Dec 2026 every page with a header gets the header shimmer too. Home and chats keep the outline below.
  const shape = routeShape(window.location.hash)
  if (shape) return <div className={'page-skeleton' + (instant ? ' is-instant' : '')}><PageShapeSkeleton shape={shape} /></div>
  return (
    <div className={'page-skeleton' + (instant ? ' is-instant' : '')} aria-busy="true" aria-label="Loading">
      <div className="page-skeleton-hero"><span className="sk sk-title" /><span className="grow" /><span className="sk sk-btn" /></div>
      <div className="page-skeleton-blocks">{[1, 2, 3].map(i => <div key={i} className="page-skeleton-block"><span className="sk sk-avatar" /><div className="page-skeleton-lines"><span className="sk sk-name" />{[1, 2, 3, 4].map(n => <span key={n} className="sk sk-line" />)}</div></div>)}</div>
    </div>
  )
}
