import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useDialogFocus } from './ui'
import { Icon } from './icons'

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
        {/* HMS reference drawer header (8 Dec 2026): bare back chevron, a divider, then the title; tools sit at the end. */}
        <div className="side-panel-head" data-sheet-nav-header="">
          <button type="button" data-slot="sheet-back" aria-label="Close" title="Close" onClick={onClose}><Icon name="prev" size="md" /></button>
          <span data-slot="sheet-header-divider" aria-hidden="true" />
          <div data-slot="sheet-nav-title">{typeof title === 'string' ? <h2 className="truncate">{title}</h2> : title}</div>
          {head && <span className="row gap8 side-panel-tools">{head}</span>}
        </div>
        <div className="side-panel-body">{children}</div>
        {foot && <div className="side-panel-foot">{foot}</div>}
      </aside>
    </div>, document.body)
}
