import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetNavHeader } from '@/components/ui/sheet'

export interface LibraryDetailSheetProps {
  title: string
  subtitle?: string
  lead?: ReactNode
  body: ReactNode
  footer: ReactNode
  onClose(): void
  blocked?: boolean
}

export function LibraryDetailSheet({ title, subtitle, lead, body, footer, onClose, blocked = false }: LibraryDetailSheetProps) {
  const opener = useRef<HTMLElement | null>(null)

  return (
    <Sheet open modal={!blocked} onOpenChange={open => { if (!open && !blocked) onClose() }}>
      <SheetContent data-agents-template-sheet="" showOverlay={!blocked} showCloseButton={false}
        onInteractOutside={event => { if (blocked) event.preventDefault() }}
        onEscapeKeyDown={event => { if (blocked) event.preventDefault() }}
        onOpenAutoFocus={event => {
          if (blocked) {
            event.preventDefault()
            return
          }
          if (!opener.current && document.activeElement instanceof HTMLElement) opener.current = document.activeElement
        }}
        onCloseAutoFocus={event => {
          event.preventDefault()
          requestAnimationFrame(() => {
            if (!document.querySelector('[data-agents-template-sheet][data-state="open"]') && opener.current?.isConnected) {
              opener.current.focus()
            }
          })
        }}>
        <SheetNavHeader onBack={() => { if (!blocked) onClose() }} backLabel="Close"
          title={<>{lead && <span data-agents-template-lead="">{lead}</span>}{title}</>} description={subtitle || 'Agent job template'} />
        <SheetBody>{body}</SheetBody>
        <SheetFooter data-agents-template-footer="">{footer}</SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
