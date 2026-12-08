import { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react'
import { flags } from '@/app/flags'
import { SettingsSection as LegacySettingsSection, SectionSave as LegacySectionSave } from '@/components/ui'

export const modernSettings = flags.shell && flags.pages.settings
export const DraftContext = createContext(null)

export function SettingsSection(props) {
  const frame = useContext(DraftContext)
  if (!modernSettings) return <LegacySettingsSection {...props} />
  const Heading = frame?.embedded ? 'h4' : 'h2'
  const { id, title, why, action, tone, children, hideTitle } = props
  return <section data-settings-section="" data-settings-tone={tone} aria-labelledby={id}>
    <header data-settings-section-heading="" data-heading-hidden={hideTitle || undefined}>
      <div><Heading id={id} className={hideTitle ? 'sr-only' : undefined}>{title}</Heading>{why && <p>{why}</p>}</div>
      {action}
    </header>
    {children && <div data-settings-section-card="">{children}</div>}
  </section>
}

export function SettingsRow({ label, hint, htmlFor, children, inline = false }) {
  return <div data-settings-row="" data-settings-inline={inline || undefined}>
    <div data-settings-row-label="">
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
      {hint && <p>{hint}</p>}
    </div>
    <div data-settings-row-control="">{children}</div>
  </div>
}

export function useDraftAction({ id, dirty, ok, save, discard }) {
  const register = useContext(DraftContext)?.register
  const current = useRef({ ok, save, discard })
  useLayoutEffect(() => { current.current = { ok, save, discard } }, [ok, save, discard])
  useEffect(() => {
    if (!register || !dirty) return
    return register(id, current)
  }, [register, id, dirty])
}

export function TextSave({ dirty, ok, onSave, onDiscard }) {
  if (modernSettings) return null
  return <LegacySectionSave dirty={dirty} ok={ok} onSave={onSave} onDiscard={onDiscard} />
}

