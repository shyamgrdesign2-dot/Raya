import { useCallback, useRef, useState } from 'react'
import { useBlocker } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { dirtyForms } from '@/lib/unsaved'

interface NavigationRequest {
  forms: ReturnType<typeof dirtyForms>
  finish: (cancel: boolean) => void
}

const overlayQuery = new Set(['inbox', 'peek', 'scope', 'related'])
const peekIn = (search: unknown) => search && typeof search === 'object' && 'peek' in search ? search.peek : undefined
function comparableSearch(value: unknown) {
  return value && typeof value === 'object'
    ? JSON.stringify(Object.entries(value).filter(([key]) => !overlayQuery.has(key)).sort(([a], [b]) => a.localeCompare(b)))
    : ''
}

export function RouterBlocker() {
  const pending = useRef<NavigationRequest | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [request, setRequest] = useState<NavigationRequest | null>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const confirmNavigation = useCallback(({ current, next }: {
    current: { pathname: string; search: unknown }
    next: { pathname: string; search: unknown }
  }) => {
    const overlayOnly = current.pathname === next.pathname && comparableSearch(current.search) === comparableSearch(next.search)
    const leavingDealEmail = peekIn(current.search) !== peekIn(next.search) && dirtyForms('overlay:deal-email').length > 0
    if (overlayOnly && !leavingDealEmail) return false
    // Keep the first transition's resolver while the dialog is open. Further exits stay blocked.
    if (pending.current) return true
    const forms = dirtyForms()
    if (!forms.length) return false
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return new Promise<boolean>(finish => {
      const next = { forms, finish }
      pending.current = next
      setRequest(next)
    })
  }, [])
  const hasDirtyForm = useCallback(() => dirtyForms().length > 0, [])
  useBlocker({ shouldBlockFn: confirmNavigation, enableBeforeUnload: hasDirtyForm })

  function finish(cancel: boolean) {
    const current = pending.current
    if (!current) return
    current.finish(cancel)
    pending.current = null
    setRequest(null)
    setFailed(false)
  }

  function keepEditing() {
    if (!saving) finish(true)
  }

  async function leave(save: boolean) {
    if (!request || saving) return
    if (save) {
      setSaving(true)
      try {
        for (const form of request.forms) {
          if (form.dirty() && !await form.save?.()) {
            setFailed(true)
            return
          }
        }
      } catch {
        setFailed(true)
        return
      } finally {
        setSaving(false)
      }
    } else {
      for (const form of request.forms) form.discard()
    }
    finish(false)
  }

  const first = request?.forms.at(0)
  const invalid = first?.invalidFields ?? 0
  const saveable = request?.forms.every(form => form.save && !form.invalidFields)

  return <AlertDialog open={Boolean(first)} onOpenChange={next => { if (!next) keepEditing() }}>
    {first && <AlertDialogContent size="sm" showCloseButton={false}
      onEscapeKeyDown={event => { event.preventDefault(); keepEditing() }}
      onCloseAutoFocus={event => {
        event.preventDefault()
        if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
      }}>
      <AlertDialogHeader>
        <AlertDialogTitle>{failed ? 'Changes not saved' : 'Discard changes?'}</AlertDialogTitle>
        <AlertDialogDescription>
          {failed ? `Raya could not save your last changes to ${first.label}.`
            : `You have unsaved changes in ${first.label}.${invalid ? ` ${invalid} ${invalid === 1 ? 'field needs' : 'fields need'} a fix before it can be saved.` : ''}`}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" theme="error" disabled={saving} data-guard-discard="" onClick={() => void leave(false)}>Discard</Button>
        <AlertDialogCancel variant={saveable ? 'outline' : 'solid'} disabled={saving}>Keep editing</AlertDialogCancel>
        {saveable && <Button disabled={saving} onClick={() => void leave(true)}>{failed ? 'Try again' : 'Save and leave'}</Button>}
      </AlertDialogFooter>
    </AlertDialogContent>}
  </AlertDialog>
}
