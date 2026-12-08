import { useId, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { ConfirmDialog } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import {
  Sheet, SheetBody, SheetContent, SheetFooter, SheetNavHeader,
} from '@/components/ui/sheet'

export interface NewRecordSheetProps {
  title: string
  description?: ReactNode
  children: ReactNode
  onClose: () => void
  onCreate: () => boolean | void
  createDisabled?: boolean
  createLabel?: string
  hasChanges?: () => boolean
  initialFocusRef?: RefObject<HTMLElement | null>
}

export function NewRecordSheet({
  title, description, children, onClose, onCreate, createDisabled = false,
  createLabel = 'Create', hasChanges, initialFocusRef,
}: NewRecordSheetProps) {
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const dismissFocus = useRef<HTMLElement | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  function focusForm(event: Event) {
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body) opener.current = active
    const target = initialFocusRef?.current ?? form.current?.querySelector<HTMLElement>(
      'input:not(:disabled, [type="hidden"]), textarea:not(:disabled), select:not(:disabled), [role="combobox"]:not([aria-disabled="true"])',
    )
    if (!target) return
    event.preventDefault()
    target.focus({ preventScroll: true })
  }

  function restoreFocus(event: Event) {
    if (!opener.current?.isConnected) return
    event.preventDefault()
    opener.current.focus({ preventScroll: true })
  }

  function requestClose() {
    if (!hasChanges?.()) {
      onClose()
      return
    }
    const active = document.activeElement
    dismissFocus.current = active instanceof HTMLElement ? active : null
    setConfirmDiscard(true)
  }

  return <>
    <Sheet open onOpenChange={open => { if (!open) requestClose() }}>
      <SheetContent data-new-record-sheet="" showCloseButton={false}
        {...(description == null ? { 'aria-describedby': undefined } : {})}
        onOpenAutoFocus={focusForm} onCloseAutoFocus={restoreFocus}>
        <SheetNavHeader onBack={requestClose} backLabel="Close" title={title} description={description ?? undefined} />
        <SheetBody>
          <form id={id} ref={form} noValidate onSubmit={event => {
            event.preventDefault()
            if (!createDisabled) onCreate()
          }}>{children}</form>
        </SheetBody>
        <SheetFooter>
          <Button type="button" variant="tonal" theme="neutral" size="lg" onClick={requestClose}>Cancel</Button>
          <Button type="submit" variant="solid" theme="primary" size="lg" form={id} disabled={createDisabled}>{createLabel}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
    <ConfirmDialog open={confirmDiscard} onOpenChange={setConfirmDiscard} tone="error"
      title="Discard your changes?" description="Your field entries will be lost."
      primary={{ label: 'Discard', onSelect: onClose }} secondary={{ label: 'Keep editing' }} returnFocusRef={dismissFocus} />
  </>
}
