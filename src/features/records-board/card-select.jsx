import { useEffect, useRef } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

/* Board card lead (user, 8 Dec 2026): a 6-dot grip says "drag me", and a checkbox selects the card. Both show on hover or focus;
   the checkbox stays on every card while anything is selected (select mode), and on a selected card. Used by the Deals board and
   the records boards so both behave the same. */
export function CardLead({ label, selected, onSelect, draggable }) {
  return <span data-board-card-lead="">
    {draggable && <span data-board-grip="" aria-hidden="true" title="Drag to move"><Icon name="drag" size="sm" variant="bold" /></span>}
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

/* Card header actions, shared by every board (user, 8 Dec 2026). "Open" sits upfront at the right end of the title row and always
   opens the full record. The ⋯ menu holds the rest: Quick view (the side panel) and Select. Add any card-specific item through
   `items` so every board keeps the same two controls in the same place. */
export function CardHeadActions({ label, href, onOpenFull, onPeek, onSelect, selected, open, onOpenChange, menuRef, items }) {
  const full = event => {
    event.stopPropagation()
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    onOpenFull()
  }
  return <span data-board-card-actions="">
    <Button asChild variant="tonal" theme="neutral" size="xs"><a href={href} onClick={full} aria-label={`Open ${label}`} data-board-open="">Open<Icon name="right" size="xs" /></a></Button>
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild><Button ref={menuRef} type="button" size="icon-xs" variant="ghost" aria-label={`More for ${label}`}
        onClick={event => event.stopPropagation()}>
        <Icon name="more" size="sm" variant="bold" />
      </Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {onPeek && <DropdownMenuItem onSelect={onPeek}><Icon name="sidebar" size="sm" variant="bulk" />Quick view</DropdownMenuItem>}
        {items}
        {onSelect && <><DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onSelect}><Icon name="checkCircle" size="sm" variant={selected ? 'bold' : 'bulk'} />{selected ? 'Deselect' : 'Select'}</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
  </span>
}
