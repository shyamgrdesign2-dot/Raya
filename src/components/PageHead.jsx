import { useStore } from '../store'
import Icon from '../icons'

// Moved from pages/Agents.jsx (23 Oct 2026, performance pass): every page uses it, so it must not pull the Agents page in.
/* List pages pass `desc`: one title block with the actions on its right, no top bar, so the name shows once.
   Detail pages have no `desc`: a 64px top bar with back, small title and actions. className goes on the top bar. */
export function PageHead({ title, children, back, desc, hero, className = '' }) {
  const { go } = useStore()
  // hero: a list page's title block. desc is optional and stays short (state, never instructions: 18 Oct 2026).
  if (hero || desc) return (
    <div className="page-hero row top gap12">
      <div className="grow min-width-0"><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
      {children && <div className="row gap8 hero-actions">{children}</div>}
    </div>
  )
  return (
    <header className={'topbar' + (className ? ' ' + className : '')}>
      <div className="row gap8 min-width-0">{back && <button className="icon-button" aria-label="Back" onClick={() => go(back)}><Icon name="left" /></button>}<h1 className="truncate topbar-heading">{title}</h1></div>
      <div className="row gap8">{children}</div>
    </header>
  )
}
