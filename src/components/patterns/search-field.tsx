import type { InputHTMLAttributes, Ref } from 'react'
import { useRef } from 'react'
import { Icon, type IconName } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Keycaps } from '@/components/ui/keycaps'
import { Spinner } from '@/components/ui/spinner'

/* Search field (Dec 2026 review, after the HMS reference InputBox): the 1 search input every toolbar uses. Its states are owned
   by CSS (search-field.css), the same in every place:
     rest      tonal fill, no stroke                hover     a step darker
     focus     card fill with the focus ring         filled    the clear (x) replaces the shortcut keycap
     disabled  muted, no pointer                     loading   a spinner in the trailing slot
     status    error, warning or success: stroke and a status glyph in the trailing slot, with the message for screen readers
   Sizes follow the toolbar controls: sm 28 and md 32, so a search never sits taller or shorter than its neighbours. */

type Status = 'default' | 'error' | 'warning' | 'success'
const STATUS_ICON: Record<Exclude<Status, 'default'>, IconName> = { error: 'warn', warning: 'warn', success: 'check' }

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'onChange'> {
  label: string
  value: string
  onChange: (value: string) => void
  size?: 'sm' | 'md'
  shortcut?: string
  status?: Status
  message?: string
  loading?: boolean
  icon?: IconName
  inputRef?: Ref<HTMLInputElement>
  className?: string
}

export function SearchField({ label, value, onChange, size = 'md', shortcut, status = 'default', message, loading, icon = 'search',
  inputRef, disabled, className, onKeyDown, ...input }: SearchFieldProps) {
  const own = useRef<HTMLInputElement | null>(null)
  const setRef = (node: HTMLInputElement | null) => {
    own.current = node
    if (typeof inputRef === 'function') inputRef(node)
    else if (inputRef) (inputRef as { current: HTMLInputElement | null }).current = node
  }
  const trailing = loading ? <span data-search-field-slot="" aria-hidden="true"><Spinner /></span>
    : status !== 'default' ? <span data-search-field-slot="" data-search-field-status={status} aria-hidden="true"><Icon name={STATUS_ICON[status]} size="sm" variant="bulk" /></span>
    : value && !disabled ? <Button type="button" size="icon-xs" variant="ghost" theme="neutral" aria-label="Clear search" data-search-field-clear=""
      onClick={() => { onChange(''); own.current?.focus() }}><Icon name="x" size="sm" /></Button>
    : shortcut ? <span data-search-field-slot="" data-search-field-key="" aria-hidden="true"><Keycaps keys={shortcut} /></span> : null
  return <label data-search-field="" data-size={size} data-status={status === 'default' ? undefined : status}
    data-filled={value ? '' : undefined} data-disabled={disabled ? '' : undefined} className={className}>
    <Icon name={icon} size="sm" variant={value ? 'bulk' : 'linear'} />
    <Input {...input} ref={setRef} type="search" aria-label={label} placeholder={input.placeholder ?? label} value={value} disabled={disabled}
      aria-keyshortcuts={shortcut} aria-invalid={status === 'error' || undefined} aria-busy={loading || undefined}
      aria-describedby={message ? `${input.id ?? label}-message` : undefined}
      onChange={event => onChange(event.target.value)}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.key !== 'Escape') return
        if (value) onChange(''); else event.currentTarget.blur()
      }} />
    {trailing}
    {message && <span id={`${input.id ?? label}-message`} className="sr-only">{message}</span>}
  </label>
}
