import { useEffect, useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Icon } from '@/components/icons'
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'

export interface NumberFieldProps {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  currency?: string
  suffix?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  readOnly?: boolean
  description?: string
}
const locale = 'en-IN'
const compactUnits: Record<string, number> = { k: 1000, m: 1_000_000 }

function parseNumber(input: string, symbol?: string, currency?: string) {
  let value = input.trim()
  if (currency && value.toUpperCase().endsWith(currency)) value = value.slice(0, -currency.length).trim()
  if (symbol && value.startsWith(symbol)) value = value.slice(symbol.length).trim()
  const match = /^(-?(?:\d[\d,]*(?:\.\d*)?|\.\d+))\s*([km])?$/i.exec(value)
  if (!match) return null
  const amount = Number(match[1].replaceAll(',', '')) * (compactUnits[match[2]?.toLowerCase()] ?? 1)
  return Number.isFinite(amount) ? amount : null
}

export function NumberField({
  label, value, onChange, currency, suffix, min, max, step = 1, disabled, readOnly, description,
}: NumberFieldProps) {
  const id = useId()
  const hintId = id + '-hint'
  const [draft, setDraft] = useState(value?.toString() ?? '')
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 })
  const monetary = currency ? new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }) : null
  const symbol = monetary?.formatToParts(0).find(part => part.type === 'currency')?.value
  const parsed = parseNumber(draft, symbol, currency)
  const expanded = monetary && parsed !== null && /[km]\s*$/i.test(draft.trim()) ? monetary.format(parsed) : null
  const stepped = !monetary && !readOnly

  useEffect(() => {
    if (!editing && !error) setDraft(value?.toString() ?? '')
  }, [value, editing, error])

  function commit() {
    setEditing(false)
    if (!draft.trim()) {
      setError('')
      onChange(null)
      return
    }
    if (parsed === null || (!monetary && /[km]\s*$/i.test(draft))) {
      setError(monetary ? 'Use a number, like 250k.' : 'Enter a number.')
      return
    }
    const format = (input: number) => monetary?.format(input) ?? number.format(input)
    if (min !== undefined && parsed < min) { setError(`Enter ${format(min)} or more.`); return }
    if (max !== undefined && parsed > max) { setError(`Enter ${format(max)} or less.`); return }
    setError('')
    onChange(parsed)
  }

  function changeBy(delta: number) {
    const total = (parsed ?? value ?? 0) + step * delta
    const next = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, Number(total.toPrecision(12))))
    setDraft(String(next))
    setError('')
    onChange(next)
  }

  function keydown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled || readOnly) return
    if (event.key === 'Enter') {
      event.preventDefault()
      event.currentTarget.blur()
    } else if (stepped && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault()
      changeBy((event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 1))
    }
  }

  const text = editing || error ? draft : value === null ? '' : number.format(value)
  return <div data-number-field="">
    <Label htmlFor={id}>{label}</Label>
    <InputGroup data-number-control="">
      {symbol && <InputGroupAddon aria-hidden="true">{symbol}</InputGroupAddon>}
      <InputGroupInput id={id} type="text" inputMode="decimal" value={text} readOnly={readOnly} disabled={disabled}
        role={stepped ? 'spinbutton' : undefined}
        aria-valuemin={stepped ? min : undefined} aria-valuemax={stepped ? max : undefined}
        aria-valuenow={stepped ? parsed ?? value ?? undefined : undefined}
        aria-invalid={Boolean(error)} aria-describedby={error || description || expanded ? hintId : undefined}
        onFocus={() => { if (!error) setDraft(value?.toString() ?? ''); setEditing(true) }}
        onChange={event => { setDraft(event.target.value); setError('') }}
        onBlur={() => { if (!disabled && !readOnly) commit(); else setEditing(false) }} onKeyDown={keydown} />
      {(currency || suffix || stepped) && <InputGroupAddon align="inline-end">
        {(currency || suffix) && <span aria-hidden="true">{currency || suffix}</span>}
        {stepped && <div data-number-step="">
          <Button type="button" variant="ghost" size="icon-xs" tabIndex={-1} disabled={disabled}
            aria-label={`Decrease ${label.toLowerCase()}`} onMouseDown={event => event.preventDefault()} onClick={() => changeBy(-1)}>
            <Icon name="minus" size="xs" />
          </Button>
          <Button type="button" variant="ghost" size="icon-xs" tabIndex={-1} disabled={disabled}
            aria-label={`Increase ${label.toLowerCase()}`} onMouseDown={event => event.preventDefault()} onClick={() => changeBy(1)}>
            <Icon name="add" size="xs" />
          </Button>
        </div>}
      </InputGroupAddon>}
    </InputGroup>
    {(error || description || expanded) && <small id={hintId} data-number-error={error ? '' : undefined} role={error ? 'alert' : undefined}>
      {error || (expanded ? `= ${expanded}` : description)}
    </small>}
  </div>
}

export interface PersonFace { id: string; name?: string; photo?: string }

export function tintFor(name: string) {
  return Array.from(name).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) % 8
}

export function PeopleStack({ people, limit = 4, size = 24 }: { people: readonly PersonFace[]; limit?: number; size?: 16 | 20 | 24 | 32 | 40 }) {
  if (!people.length) return null
  const visible = people.slice(0, Math.max(1, limit))
  const rest = people.length - visible.length
  const sizes = { 16: 'size-4', 20: 'size-5', 24: 'size-6', 32: 'size-8', 40: 'size-10' } as const
  const label = people.map(person => person.name || 'Unnamed person').join(', ')
  return <AvatarGroup data-people-stack="" role="group" aria-label={label}>
    {visible.map(person => {
      const name = person.name?.trim() || ''
      const initials = name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] ?? '').join('').toLocaleUpperCase()
      return <Avatar key={person.id} className={sizes[size]} data-person-tint={tintFor(name)} aria-hidden="true">
        {person.photo && <AvatarImage src={person.photo} alt="" />}
        <AvatarFallback className="bg-[var(--avatar-tone)] text-[color:var(--avatar-ink)]">{initials || <Icon name="person" size="xs" variant="bold" />}</AvatarFallback>
      </Avatar>
    })}
    {rest > 0 && <AvatarGroupCount className={sizes[size] + ' ring-1'} aria-hidden="true">+{rest}</AvatarGroupCount>}
  </AvatarGroup>
}
