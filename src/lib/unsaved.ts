import { useEffect, useLayoutEffect, useRef } from 'react'

export interface UnsavedForm {
  label: string
  scope: 'page' | `overlay:${string}` | `sheet-level:${number}`
  dirty: () => boolean
  discard: () => void
  save?: () => boolean | Promise<boolean>
  invalidFields?: number
}

const forms = new Map<string, () => UnsavedForm>()
const getForms = () => Array.from(forms.values(), getForm => getForm()).reverse()

export function dirtyForms(scope?: UnsavedForm['scope']) {
  return getForms().filter(form => (!scope || form.scope === scope) && form.dirty())
}

export function useUnsavedChanges(id: string, form: UnsavedForm | null) {
  const current = useRef(form)
  useLayoutEffect(() => { current.current = form }, [form])
  const enabled = form !== null

  useEffect(() => {
    if (!enabled) return
    const getForm = () => current.current ?? { label: '', scope: 'page', dirty: () => false, discard: () => {} } as const
    forms.set(id, getForm)
    return () => {
      if (forms.get(id) === getForm) forms.delete(id)
    }
  }, [id, enabled])
}
