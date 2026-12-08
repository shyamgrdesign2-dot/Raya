import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/spinner'

export interface RecordChoice {
  value: string
  label: string
  description?: string
  keywords?: readonly string[]
  icon?: ReactNode
  disabled?: boolean
}

type ChipTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info'

export function RecordChip({
  label,
  tone = 'neutral',
  icon,
  onSelect,
  onRemove,
  selected,
  armed,
  disabled,
}: {
  label: string
  tone?: ChipTone
  icon?: ReactNode
  onSelect?: () => void
  onRemove?: () => void
  selected?: boolean
  armed?: boolean
  disabled?: boolean
}) {
  return <Badge variant={tone} data-record-chip="" data-armed={armed || undefined} data-chip-disabled={disabled || undefined}>
    {icon}
    {onSelect
      ? <button type="button" data-record-chip-label="" title={label} aria-pressed={selected} disabled={disabled} onClick={onSelect}>{label}</button>
      : <span data-record-chip-label="" title={label}>{label}</span>}
    {onRemove && <button type="button" data-record-chip-remove="" aria-label={`Remove ${label}`} disabled={disabled} onClick={onRemove}>
      <Icon name="x" size="xs" />
    </button>}
  </Badge>
}

interface ChoiceCommandProps {
  label: string
  placeholder: string
  options: readonly RecordChoice[]
  query: string
  onQuery: (query: string) => void
  onPick: (option: RecordChoice) => void
  input: RefObject<HTMLInputElement | null>
  selected?: readonly string[]
  recent?: readonly string[]
  multiple?: boolean
  loading?: boolean
  busyMessage?: string
  allowCreate?: boolean
  onCreate?: (label: string) => void
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
}

function fold(value: string) {
  return value.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase()
}

function ChoiceCommand({
  label, placeholder, options, query, onQuery, onPick, input, selected = [], recent = [], multiple, loading,
  busyMessage, allowCreate, onCreate, onKeyDown,
}: ChoiceCommandProps) {
  const search = fold(query)
  const results = search
    ? options.filter(option => [option.label, option.description, ...(option.keywords ?? [])].some(text => text && fold(text).includes(search)))
    : options
  const recentValues = search ? [] : recent
  const recentChoices = recentValues.map(value => results.find(option => option.value === value)).filter((option): option is RecordChoice => Boolean(option))
  const otherChoices = results.filter(option => !recentValues.includes(option.value))
  const canCreate = allowCreate && Boolean(search) && !options.some(option => fold(option.label) === search)
  const pickRow = (option: RecordChoice) => {
    const picked = selected.includes(option.value)
    return <CommandItem key={option.value} value={`choice:${option.value}`} disabled={option.disabled}
      aria-checked={multiple ? picked : undefined} data-record-choice="" onSelect={() => onPick(option)}>
      {option.icon && <span data-record-choice-icon="" aria-hidden="true">{option.icon}</span>}
      <span data-record-choice-copy="">
        <span>{option.label}</span>
        {option.description && <span data-record-choice-meta="">{option.description}</span>}
      </span>
      <span data-record-choice-check="" aria-hidden="true">{picked && <Icon name="check" size="sm" variant="bold" />}</span>
    </CommandItem>
  }
  return <Command label={label} shouldFilter={false} loop data-record-command="">
    <CommandInput ref={input} value={query} onValueChange={onQuery} onKeyDown={onKeyDown} placeholder={placeholder} />
    <CommandList label={label} aria-multiselectable={multiple || undefined} aria-busy={loading || undefined}>
      {recentChoices.length > 0 && <CommandGroup heading="Recent">{recentChoices.map(pickRow)}</CommandGroup>}
      {otherChoices.map(pickRow)}
      {canCreate && <CommandItem value="create:option" onSelect={() => onCreate?.(query.trim())}
        className="text-[var(--action-fg)] data-[selected=true]:bg-[var(--action-hover)] data-[selected=true]:text-[var(--action-fg)] [&_svg]:text-[var(--action-fg)]"
        data-record-choice="" data-record-action="">
        <Icon name="plus" size="sm" /><span>Create “{query.trim()}”</span>
      </CommandItem>}
      {!results.length && !canCreate && !loading && <CommandEmpty>No matches</CommandEmpty>}
    </CommandList>
    {!loading && <span role="status" className="sr-only">{search ? `${results.length} ${results.length === 1 ? 'match' : 'matches'}` : ''}</span>}
    {loading && <div role="status" data-record-command-status=""><Spinner />{busyMessage ?? 'Loading options'}</div>}
  </Command>
}

interface ChoiceBaseProps {
  label: string
  options: readonly RecordChoice[]
  placeholder?: string
  description?: string
  error?: string
  disabled?: boolean
  loading?: boolean
  onCreate?: (label: string) => void
}

type ChoiceFieldProps = ChoiceBaseProps & {
  value: string | null
  onChange: (value: string) => void
  recent?: readonly string[]
  multiple?: false
} | ChoiceBaseProps & {
  value: readonly string[]
  onChange: (value: string[]) => void
  maxSelected?: number
  multiple: true
}

function ChoiceField(props: ChoiceFieldProps) {
  const { label, options, description, error, disabled, loading, onCreate } = props
  const placeholder = props.placeholder ?? (props.multiple ? 'Add options' : 'Select an option')
  const labelId = useId()
  const noteId = useId()
  const textId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [armed, setArmed] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const values = props.multiple ? props.value : props.value === null ? [] : [props.value]
  const picked = options.find(option => option.value === values[0])
  const last = values.at(-1)
  const limit = props.multiple ? props.maxSelected : undefined
  const full = limit !== undefined && values.length >= limit

  function changeOpen(next: boolean) {
    setOpen(next)
    setArmed(null)
    if (!next) setQuery('')
  }

  function remove(value: string, restoreFocus = true) {
    if (!props.multiple || disabled) return
    props.onChange(props.value.filter(item => item !== value))
    setAnnouncement(`Removed ${options.find(option => option.value === value)?.label ?? value}`)
    setArmed(null)
    if (restoreFocus) requestAnimationFrame(() => (input.current ?? trigger.current)?.focus())
  }

  function select(option: RecordChoice) {
    if (props.multiple) {
      if (props.value.includes(option.value)) {
        remove(option.value, false)
      } else if (full) {
        setAnnouncement(`Remove an option to add ${option.label}.`)
      } else {
        props.onChange([...props.value, option.value])
        setAnnouncement(`Added ${option.label}`)
      }
    } else {
      props.onChange(option.value)
      changeOpen(false)
    }
  }

  function armOrRemove(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Backspace' || query || !last || !props.multiple) {
      setArmed(null)
      return
    }
    event.preventDefault()
    if (event.repeat) return
    if (armed === last) remove(last, false)
    else {
      setArmed(last)
      setAnnouncement(`Press Backspace again to remove ${options.find(option => option.value === last)?.label ?? last}.`)
    }
  }

  function onTriggerKey(event: KeyboardEvent<HTMLButtonElement>) {
    armOrRemove(event)
    if (event.defaultPrevented) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      changeOpen(true)
    } else if (event.key.length === 1 && event.key !== ' ' && !event.altKey && !event.metaKey && !event.ctrlKey) {
      event.preventDefault()
      setQuery(event.key)
      changeOpen(true)
    }
  }

  const shown = props.multiple ? placeholder : picked?.label ?? props.value ?? placeholder
  const choices = options.map(option => ({ ...option, disabled: option.disabled || (full && !values.includes(option.value)) }))
  return <div data-record-choice-field="" data-invalid={Boolean(error) || undefined}>
    <div data-record-label="">
      <span id={labelId}>{label}</span>
      {limit !== undefined && <span data-record-count="">{values.length} of {limit}</span>}
    </div>
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverAnchor asChild><div data-record-choice-frame="">
        {props.multiple && values.map(value => {
          const option = options.find(item => item.value === value)
          return <RecordChip key={value} label={option?.label ?? value} icon={option?.icon}
            armed={armed === value} disabled={disabled} onRemove={disabled ? undefined : () => remove(value)} />
        })}
        <PopoverTrigger asChild>
          <button type="button" data-record-choice-trigger="" ref={trigger} disabled={disabled} aria-invalid={Boolean(error) || undefined}
            aria-labelledby={`${labelId} ${textId}`} aria-describedby={error || description ? noteId : undefined} onKeyDown={onTriggerKey}>
            {!props.multiple && picked?.icon && <span data-record-choice-icon="" aria-hidden="true">{picked.icon}</span>}
            <span id={textId} title={shown} data-record-placeholder={props.multiple || !picked ? '' : undefined}>{shown}</span>
            <Icon name="chev" size="sm" aria-hidden="true" />
          </button>
        </PopoverTrigger>
      </div></PopoverAnchor>
      <PopoverContent align="start" aria-label={label} data-record-popover=""
        onOpenAutoFocus={event => { event.preventDefault(); input.current?.focus() }}>
        <ChoiceCommand options={choices} label={`Search ${label.toLocaleLowerCase()}`} placeholder="Search options"
          selected={values} multiple={props.multiple} recent={props.multiple ? undefined : props.recent} input={input}
          query={query} onQuery={next => { setQuery(next); setArmed(null) }} onPick={select} loading={loading}
          onKeyDown={armOrRemove} allowCreate={Boolean(onCreate) && !full && !loading}
          onCreate={text => { onCreate?.(text); if (!props.multiple) changeOpen(false); else setQuery('') }} />
        {full && <p data-record-command-status="">Remove an option to add another.</p>}
      </PopoverContent>
    </Popover>
    {(error || description) && <p id={noteId} data-record-note="" data-tone={error ? 'warning' : undefined}>{error && <Icon name="warn" size="sm" variant="bulk" />}{error || description}</p>}
    <span className="sr-only" role="status">{announcement}</span>
  </div>
}

export function RecordCombobox(props: Omit<Extract<ChoiceFieldProps, { multiple?: false }>, 'multiple'>) {
  return <ChoiceField {...props} />
}

export function RecordMultiSelect(props: Omit<Extract<ChoiceFieldProps, { multiple: true }>, 'multiple'>) {
  return <ChoiceField {...props} multiple />
}

export type RecordFilterValue = string | number | boolean | readonly string[] | null

export interface RecordFilterClause {
  id: string
  key: string
  op: string
  value: RecordFilterValue
}

export interface RecordFilterOperator {
  id: string
  label: string
  input?: 'text' | 'number' | 'date' | 'choice' | 'multiple'
  unit?: string
}

export interface RecordFilterField {
  key: string
  label: string
  operators: readonly RecordFilterOperator[]
  options?: readonly RecordChoice[]
}

type FilterStep =
  | { kind: 'fields' }
  | { kind: 'operator'; field: RecordFilterField }
  | { kind: 'value'; field: RecordFilterField; operator: RecordFilterOperator }

export function RecordFilter({
  fields,
  value,
  onChange,
  label = 'Filter',
}: {
  fields: readonly RecordFilterField[]
  value: readonly RecordFilterClause[]
  onChange: (filters: RecordFilterClause[]) => void
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<RecordFilterClause[]>([])
  const [step, setStep] = useState<FilterStep>({ kind: 'fields' })
  const [query, setQuery] = useState('')
  const [typed, setTyped] = useState('')
  const [checked, setChecked] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const nextId = useRef(0)
  const prefix = useId()
  const valueId = useId()

  function move(next: FilterStep) {
    setStep(next)
    setQuery('')
    setTyped('')
    setChecked([])
    requestAnimationFrame(() => input.current?.focus())
  }

  function changeOpen(next: boolean) {
    setOpen(next)
    if (next) {
      setDraft([...value])
      move({ kind: 'fields' })
    }
  }

  function add(field: RecordFilterField, operator: RecordFilterOperator, filterValue: RecordFilterValue) {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${prefix}-${++nextId.current}`
    setDraft(filters => [...filters, { id, key: field.key, op: operator.id, value: filterValue }])
    move({ kind: 'fields' })
  }

  function filterText(clause: RecordFilterClause) {
    const field = fields.find(item => item.key === clause.key)
    const operator = field?.operators.find(item => item.id === clause.op)
    const values = Array.isArray(clause.value) ? clause.value : clause.value == null ? [] : [clause.value]
    const words = values.map(item => field?.options?.find(option => option.value === item)?.label ?? String(item)).join(', ')
    return [field?.label ?? clause.key, operator?.label ?? clause.op, words, words && operator?.unit].filter(Boolean).join(' ')
  }

  const title = step.kind === 'fields' ? 'Filter by' : step.kind === 'operator' ? step.field.label : step.operator.label
  const path = step.kind === 'fields' ? undefined : step.kind === 'operator' ? step.field.label : step.field.label + ' / ' + step.operator.label
  const optionInput = step.kind === 'value' && (step.operator.input === 'choice' || step.operator.input === 'multiple')
  const searchInput = step.kind !== 'value' || optionInput
  const choices = step.kind === 'fields'
    ? fields.filter(field => field.operators.length > 0).map(field => ({ value: field.key, label: field.label }))
    : step.kind === 'operator'
      ? step.field.operators.map(operator => ({ value: operator.id, label: operator.label }))
      : step.field.options ?? []
  const showFooter = step.kind === 'fields' || (step.kind === 'value' && step.operator.input !== 'choice')
  const canAddValue = step.kind === 'value' && (step.operator.input === 'multiple'
    ? checked.length > 0
    : Boolean(typed.trim()) && (step.operator.input !== 'number' || Number.isFinite(Number(typed))))

  function pick(option: RecordChoice) {
    if (step.kind === 'fields') {
      const field = fields.find(item => item.key === option.value)
      if (field) move({ kind: 'operator', field })
    } else if (step.kind === 'operator') {
      const operator = step.field.operators.find(item => item.id === option.value)
      if (!operator) return
      if (operator.input) move({ kind: 'value', field: step.field, operator })
      else add(step.field, operator, null)
    } else if (step.operator.input === 'multiple') {
      setChecked(values => values.includes(option.value) ? values.filter(item => item !== option.value) : [...values, option.value])
    } else {
      add(step.field, step.operator, option.value)
    }
  }

  function addValue() {
    if (step.kind !== 'value' || !canAddValue) return
    const filterValue = step.operator.input === 'multiple' ? checked : step.operator.input === 'number' ? Number(typed) : typed.trim()
    add(step.field, step.operator, filterValue)
  }

  return <div data-record-filter="">
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <Button ref={trigger} type="button" variant="tonal" theme="neutral" size="md" aria-pressed={value.length > 0 || undefined}>
          <Icon name="filter" size="sm" variant={open || value.length > 0 ? 'bulk' : 'linear'} />{label}
          {value.length > 0 && <Badge variant="count">{value.length}</Badge>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" data-record-popover="" data-record-filter-panel="" aria-label={label}
        onOpenAutoFocus={event => { event.preventDefault(); input.current?.focus() }}>
        <header data-record-filter-header="">
          {step.kind !== 'fields' && <Button type="button" variant="ghost" size="icon-sm" aria-label="Previous filter step" onClick={() => {
            move(step.kind === 'operator' ? { kind: 'fields' } : { kind: 'operator', field: step.field })
          }}>
            <Icon name="left" size="sm" />
          </Button>}
          <span>{path ?? title}</span>
        </header>
        {searchInput
          ? <ChoiceCommand input={input} label={title} placeholder={step.kind === 'fields' ? 'Search fields' : 'Search options'}
            options={choices} query={query} onQuery={setQuery} onPick={pick} selected={checked}
            multiple={step.kind === 'value' && step.operator.input === 'multiple'} />
          : <div data-record-filter-value="">
            <label htmlFor={valueId}>Value{step.kind === 'value' && step.operator.unit && ` (${step.operator.unit})`}</label>
            <Input id={valueId} ref={input} value={typed} type={step.kind === 'value' && step.operator.input === 'date' ? 'date' : 'text'}
              inputMode={step.kind === 'value' && step.operator.input === 'number' ? 'decimal' : undefined}
              onChange={event => setTyped(event.target.value)} onKeyDown={event => {
                if (event.key === 'Enter' && canAddValue) { event.preventDefault(); addValue() }
              }} />
          </div>}
        {step.kind === 'fields' && draft.length > 0 && <div data-record-filter-draft="" aria-label="Pending filters">
          {draft.map(clause => <RecordChip key={clause.id} label={filterText(clause)} tone="info"
            onRemove={() => { setDraft(filters => filters.filter(item => item.id !== clause.id)); input.current?.focus() }} />)}
        </div>}
        {showFooter && <div data-record-filter-footer="">
          {step.kind === 'fields' ? <>
            <Button type="button" variant="ghost" size="sm" disabled={!draft.length} onClick={() => setDraft([])}>Clear all</Button>
            <Button type="button" variant="tonal" theme="primary" size="sm" onClick={() => { onChange(draft); changeOpen(false) }}>Apply filters</Button>
          </> : <Button
            type="button" variant="tonal" theme="primary" size="sm" disabled={!canAddValue} onClick={addValue}>Add filter</Button>}
        </div>}
      </PopoverContent>
    </Popover>
    {value.map(clause => <RecordChip key={clause.id} tone="info" label={filterText(clause)} onRemove={() => {
      onChange(value.filter(item => item.id !== clause.id))
      requestAnimationFrame(() => trigger.current?.focus())
    }} />)}
  </div>
}
