import { useRef, type FocusEventHandler, type PointerEventHandler, type ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { RayaThemeScope } from '@/app/providers/raya-theme-provider'
import { OverlayCloseIcon } from '@/components/ui/glyphs'

/* Toast, after the HMS reference toast: a solid dark surface that drops in from the top. Only the status icon is coloured
   (success, warning, error; white for info). An optional action (Undo, Open, Retry) and a dismiss. Hover or focus pauses the
   timer (the host wires onHold). */
export type ToastStatus = 'success' | 'warning' | 'error' | 'info'

const statusIcon: Record<ToastStatus, IconName> = { success: 'verified', warning: 'warn', error: 'warn', info: 'info' }

type ToastProps = {
  open: boolean
  status?: ToastStatus
  title?: ReactNode
  subtext?: ReactNode
  action?: { label: string; onClick: () => void } | null
  onDismiss: () => void
  onPointerEnter?: PointerEventHandler
  onPointerLeave?: PointerEventHandler
  onFocus?: FocusEventHandler
  onBlur?: FocusEventHandler
}

export function Toast({ open, onDismiss, ...props }: ToastProps) {
  // The last content stays on screen while the toast slides out, so it never closes as an empty box.
  const last = useRef(props)
  if (open) last.current = props
  const { status = 'info', title, subtext, action, onPointerEnter, onPointerLeave, onFocus, onBlur } = open ? props : last.current
  const hold = { onPointerEnter, onPointerLeave, onFocus, onBlur }
  // Rendered at the app root, outside the shell, so it carries its own theme scope like the other overlays.
  return (
    <RayaThemeScope className="raya-overlay-theme" data-toast-scope="">
    <div data-toast="" data-state={open ? 'open' : 'closed'} data-status={status} role={status === 'error' ? 'alert' : 'status'} aria-live={status === 'error' ? 'assertive' : 'polite'} {...hold}>
      {title && <>
        <span data-toast-icon="" aria-hidden="true"><Icon name={statusIcon[status]} size="md" variant="bulk" /></span>
        <span data-toast-copy="">
          <span data-toast-title="">{title}</span>
          {subtext && <span data-toast-subtext="">{subtext}</span>}
        </span>
        {action && <Button type="button" variant="tonal" size="sm" data-toast-action="" onClick={action.onClick}>{action.label}</Button>}
        <button type="button" data-toast-close="" aria-label="Dismiss" onClick={onDismiss}><OverlayCloseIcon size="sm" /></button>
      </>}
    </div>
    </RayaThemeScope>
  )
}
