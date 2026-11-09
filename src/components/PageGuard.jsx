import { Component } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import '../styles/page-guard.css'

/* Page safety net (8 Nov 2026, "20 UX patterns" pass: graceful error recovery, a not-found page, skeleton loaders).
   PageError: 1 crash inside a page shows a way back instead of blanking the whole app. App.jsx keys it on the route,
   so moving to another page clears it. The sidebar, chat panel and top bar sit outside it and keep working. */
export class PageError extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('Page crashed', error, info?.componentStack) }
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
        <button className="btn primary" onClick={() => go('/today')}>Back to Today</button>
        <button className="btn" onClick={onSearch}>Search</button>
      </div>
    </div>
  )
}

/* While a page's code loads (the first visit to it), a quiet outline of a list page: a title bar and 6 rows.
   It fades in after 200ms, so a fast load never flashes it. Screen readers hear "Loading". */
export function PageSkeleton() {
  return (
    <div className="page-skeleton" aria-busy="true" aria-label="Loading">
      <div className="page-skeleton-hero"><span className="sk sk-title" /><span className="grow" /><span className="sk sk-btn" /></div>
      <div className="page-skeleton-rows">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="page-skeleton-row"><span className="sk sk-box" /><span className="sk sk-line" /><span className="sk sk-meta" /></div>)}</div>
    </div>
  )
}
