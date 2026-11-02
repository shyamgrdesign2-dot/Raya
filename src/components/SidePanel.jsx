import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../icons'
import { useDialogFocus } from './ui'
import '../styles/sidepanel.css'

/* A side view (Proposed, 18 Oct 2026): a sheet on the right that dims the page, as Rox's file viewer (cdA0ywcHCrA @ 0:28) and
   Autofill's comments drawer (82KLSJ1IlEQ @ 2:28). Esc and the scrim close it; focus is trapped and returns to the opener.
   At 640px and below it takes the full width. head: extra controls beside the title. */
// size: small (440px), medium (560px, the default) or large (640px). At 640px wide and below it is the full screen.
export function SidePanel({ title, head, onClose, children, size = 'medium', foot }) {
  const box = useRef()
  useDialogFocus(box)
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return createPortal(
    <div className="side-panel-scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <aside className={'side-panel side-panel-size-' + size} ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="side-panel-head">
          {typeof title === 'string' ? <h2 className="truncate">{title}</h2> : title}
          <span className="row gap8 side-panel-tools">{head}<button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="x" /></button></span>
        </div>
        <div className="side-panel-body">{children}</div>
        {foot && <div className="side-panel-foot">{foot}</div>}
      </aside>
    </div>, document.body)
}
