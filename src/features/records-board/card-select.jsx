import { useEffect, useRef } from 'react'
import { Icon } from '@/components/icons'
import { Checkbox } from '@/components/ui/checkbox'

/* Board card lead (user, 8 Dec 2026): a 6-dot grip says "drag me", and a checkbox selects the card. Both show on hover or focus;
   the checkbox stays on every card while anything is selected (select mode), and on a selected card. Used by the Deals board and
   the records boards so both behave the same. */
export function CardLead({ label, selected, onSelect, draggable }) {
  return <span data-board-card-lead="">
    {draggable && <span data-board-grip="" aria-hidden="true" title="Drag to move"><Icon name="drag" size="sm" /></span>}
    {onSelect && <Checkbox data-board-check="" checked={!!selected} onCheckedChange={() => onSelect()}
      aria-label={`${selected ? 'Deselect' : 'Select'} ${label}`} onClick={event => event.stopPropagation()} />}
  </span>
}

/* Press and hold to select (user, 8 Dec 2026). A still mouse press of 450 ms selects the card; moving 6 px first means a drag, so the
   board's drag (which starts at 7 px) still wins. The click that ends a hold is swallowed so the card does not also open.
   Touch keeps the checkbox, since a touch hold starts the drag. */
export function usePressSelect(onSelect) {
  const timer = useRef(null), start = useRef(null), fired = useRef(false)
  const clear = () => { clearTimeout(timer.current); timer.current = null; start.current = null }
  useEffect(() => clear, [])
  const onMouseDown = event => {
    if (!onSelect || event.button !== 0 || event.target.closest('button,a[role="menuitem"],[role="menuitem"]')) return
    fired.current = false
    start.current = { x: event.clientX, y: event.clientY }
    const move = e => { if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 6) stop() }
    const stop = () => { clear(); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', stop) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', stop)
    timer.current = setTimeout(() => { fired.current = true; onSelect(); stop() }, 450)
  }
  const swallowClick = event => {
    if (!fired.current) return false
    fired.current = false
    event.preventDefault()
    event.stopPropagation()
    return true
  }
  return { onMouseDown, swallowClick }
}
