import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, addMonths, endOfMonth, isSameDay, startOfDay, startOfMonth } from 'date-fns'
import { enIN } from 'date-fns/locale'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Calendar, CalendarDayButton } from '@/components/ui/calendar'
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/glyphs'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { DateRange as CalendarRange, DayButton } from 'react-day-picker'

export type DateRange = { start: Date; end: Date }

type SharedProps = {
  label: string
  id?: string
  className?: string
  disabled?: boolean
  aiApplied?: boolean
  placeholder?: string
  minDate?: Date
  maxDate?: Date
  isDateDisabled?: (date: Date) => boolean
}

export type DateRangePickerProps = SharedProps & (
  | { mode: 'range'; value?: DateRange | null; defaultValue?: DateRange | null; onChange?: (value: DateRange | null) => void }
  | { mode?: 'single' | 'month'; value?: Date | null; defaultValue?: Date | null; onChange?: (value: Date | null) => void }
)

type Selection = Date | DateRange | null
type Panel = 'days' | 'months' | 'years'
type Draft = { start?: Date; end?: Date }

const dateFormatter = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })
const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Date(2026, month, 1).toLocaleDateString('en-IN', { month: 'long' }),
)

function firstDate(value: Selection) {
  return value instanceof Date ? value : value?.start
}

function formatRange(range: DateRange) {
  return `${dateFormatter.format(range.start)} to ${dateFormatter.format(range.end)}`
}

function formatSelection(value: Selection, mode: DateRangePickerProps['mode']) {
  if (!value) return ''
  if (!(value instanceof Date)) return formatRange(value)
  return mode === 'month' ? monthFormatter.format(value) : dateFormatter.format(value)
}

function makeDate(year: number, month: number, day: number) {
  if (year < 100 || year > 9999) return null
  const date = new Date(year, month, day)
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null
}

function monthIndex(name: string) {
  const lower = name.toLowerCase()
  return monthNames.findIndex(month => month.toLowerCase() === lower || month.slice(0, 3).toLowerCase() === lower)
}

function readDate(text: string, monthOnly: boolean) {
  if (monthOnly) {
    const numeric = /^(\d{1,2})[/.\-](\d{4})$/.exec(text)
    if (numeric) return makeDate(Number(numeric[2]), Number(numeric[1]) - 1, 1)
    const named = /^([a-z]+)\s+(\d{4})$/i.exec(text)
    return named ? makeDate(Number(named[2]), monthIndex(named[1]), 1) : null
  }
  const numeric = /^(\d{1,2})([/.\-])(\d{1,2})\2(\d{4})$/.exec(text)
  if (numeric) return makeDate(Number(numeric[4]), Number(numeric[3]) - 1, Number(numeric[1]))
  const named = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(text)
  return named ? makeDate(Number(named[3]), monthIndex(named[2]), Number(named[1])) : null
}

function orderRange(first: Date, second: Date): DateRange {
  return first <= second ? { start: first, end: second } : { start: second, end: first }
}

const presets: { label: string; dates: (today: Date) => DateRange }[] = [
  { label: 'Today', dates: today => orderRange(today, today) },
  { label: 'Yesterday', dates: today => orderRange(addDays(today, -1), addDays(today, -1)) },
  { label: 'Past 7 days', dates: today => orderRange(addDays(today, -6), today) },
  { label: 'Past 30 days', dates: today => orderRange(addDays(today, -29), today) },
  { label: 'This month', dates: today => orderRange(startOfMonth(today), today) },
  { label: 'Last month', dates: today => {
    const month = addMonths(startOfMonth(today), -1)
    return orderRange(month, startOfDay(endOfMonth(month)))
  } },
  { label: 'This year', dates: today => orderRange(new Date(today.getFullYear(), 0, 1), today) },
  { label: 'Last year', dates: today => {
    const year = today.getFullYear() - 1
    return orderRange(new Date(year, 0, 1), new Date(year, 11, 31))
  } },
]

function PickerDayButton({ children, ...props }: React.ComponentProps<typeof DayButton>) {
  return <CalendarDayButton {...props} aria-current={props.modifiers.today ? 'date' : undefined}>
    <span>{children}</span>
  </CalendarDayButton>
}

export function DateRangePicker(props: DateRangePickerProps) {
  const {
    mode = 'single', label, id, className, disabled, aiApplied, placeholder, minDate,
    maxDate, isDateDisabled,
  } = props
  const isRange = mode === 'range'
  const monthOnly = mode === 'month'
  const min = minDate && startOfDay(minDate)
  const max = maxDate && startOfDay(maxDate)
  const today = startOfDay(new Date())
  const clamp = (date: Date) => min && date < min ? min : max && date > max ? max : date
  const dayUnavailable = (date: Date) => Boolean((min && date < min) || (max && date > max) || isDateDisabled?.(date))

  function spanAvailable(start: Date, end: Date) {
    return (!min || end >= min) && (!max || start <= max)
  }

  function monthAvailable(month: Date) {
    const end = startOfDay(endOfMonth(month))
    if (!spanAvailable(month, end)) return false
    if (!isDateDisabled) return true
    for (let date = clamp(month); date <= end && (!max || date <= max); date = addDays(date, 1)) {
      if (!isDateDisabled(date)) return true
    }
    return false
  }

  function rangeAvailable(range: DateRange) {
    if (dayUnavailable(range.start) || dayUnavailable(range.end)) return false
    if (!isDateDisabled) return true
    for (let date = addDays(range.start, 1); date < range.end; date = addDays(date, 1)) {
      if (isDateDisabled(date)) return false
    }
    return true
  }

  const reactId = useId()
  const inputId = id ?? `date-picker-${reactId}`
  const errorId = `${inputId}-error`
  const dialogId = `${inputId}-dialog`
  const aiId = `${inputId}-provenance`
  const [uncontrolled, setUncontrolled] = useState<Selection>(props.defaultValue ?? null)
  const committed = props.value === undefined ? uncontrolled : props.value
  const [reviewedValue, setReviewedValue] = useState<Selection | undefined>(undefined)
  const showAi = Boolean(aiApplied && committed && reviewedValue !== committed)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState<string | null>(null)
  const [inputError, setInputError] = useState('')
  const [rangeError, setRangeError] = useState('')
  const [draft, setDraft] = useState<Draft>({})
  const [chosenPreset, setChosenPreset] = useState<string | null>(null)
  const [month, setMonth] = useState(() => startOfMonth(clamp(firstDate(committed) ?? today)))
  const [panel, setPanel] = useState<Panel>(monthOnly ? 'months' : 'days')
  const rootRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const moveFocus = useRef(false)

  function focusPanel() {
    const selector = panel === 'days'
      ? '.rdp-day button[tabindex="0"]:not(:disabled)'
      : '[data-choice][aria-pressed="true"]:not(:disabled), [data-choice]:not(:disabled)'
    const popup = popupRef.current
    const pressed = popup?.querySelector<HTMLButtonElement>('[data-choice][aria-pressed="true"]:not(:disabled)')
    const target = pressed ?? popup?.querySelector<HTMLButtonElement>(selector)
      ?? popup?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  useLayoutEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    focusPanel()
  }, [panel])

  function showPanel(next: Panel) {
    moveFocus.current = true
    setPanel(next)
  }

  function commit(value: Selection) {
    setReviewedValue(value)
    if (props.value === undefined) setUncontrolled(value)
    if (props.mode === 'range') props.onChange?.(value instanceof Date ? null : value)
    else props.onChange?.(value instanceof Date ? value : null)
    setTyped(null)
    setInputError('')
    setOpen(false)
  }

  function loadDraft(initial: Selection) {
    const start = firstDate(initial)
    setDraft(initial && !(initial instanceof Date)
      ? orderRange(startOfDay(initial.start), startOfDay(initial.end))
      : {})
    setChosenPreset(null)
    setRangeError('')
    setMonth(startOfMonth(clamp(start ?? today)))
    setPanel(monthOnly ? 'months' : 'days')
    setOpen(true)
  }

  function parseTyped() {
    const text = typed?.trim() ?? ''
    if (!text) {
      if (isRange) loadDraft(null)
      else commit(null)
      return true
    }
    if (isRange) {
      const fields = text.split(/\s+(?:to|[-–])\s+/i)
      const first = readDate(fields[0], false)
      const last = fields.length === 2 ? readDate(fields[1], false) : null
      if (!first || !last) {
        setInputError('Enter two dates as DD/MM/YYYY to DD/MM/YYYY.')
        return false
      }
      const range = orderRange(clamp(first), clamp(last))
      if (!rangeAvailable(range)) {
        setInputError('Choose a range with available dates.')
        return false
      }
      setInputError('')
      setTyped(null)
      loadDraft(range)
      return true
    }
    const date = readDate(text, monthOnly)
    if (!date) {
      setInputError(monthOnly ? 'Enter a month as MM/YYYY.' : 'Enter a date as DD/MM/YYYY.')
      return false
    }
    const bounded = clamp(date)
    const value = monthOnly ? startOfMonth(bounded) : bounded
    if (monthOnly ? !monthAvailable(value) : dayUnavailable(value)) {
      setInputError(monthOnly ? 'Choose an available month.' : 'Choose an available date.')
      return false
    }
    commit(value)
    return true
  }

  function changeOpen(next: boolean) {
    if (next) {
      if (isRange && typed !== null && parseTyped()) return
      loadDraft(committed)
    } else {
      setOpen(false)
    }
  }

  function handleInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      changeOpen(true)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (typed === null) changeOpen(true)
      else parseTyped()
    } else if (event.key === 'Escape' && typed !== null) {
      setTyped(null)
      setInputError('')
    }
  }

  function pickDay(date: Date) {
    if (dayUnavailable(date)) return
    if (!isRange) {
      commit(date)
      return
    }
    if (!draft.start || draft.end) {
      setDraft({ start: date })
      setChosenPreset(null)
      setRangeError('')
      return
    }
    const range = orderRange(draft.start, date)
    if (!rangeAvailable(range)) {
      setRangeError('Choose an end date that keeps every day available.')
      return
    }
    setDraft(range)
    setRangeError('')
  }

  function navigateChoices(event: KeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLButtonElement) || !event.target.hasAttribute('data-choice')) return
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[event.key]
    if (offset === undefined) return
    event.preventDefault()
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-choice]'))
    for (let index = buttons.indexOf(event.target) + offset; index >= 0 && index < buttons.length; index += offset) {
      if (!buttons[index].disabled) {
        buttons[index].focus()
        return
      }
    }
  }

  const year = month.getFullYear()
  const yearBlock = Math.floor(year / 12) * 12
  const monthNumber = month.getMonth()
  const offset = panel === 'days' ? 1 : panel === 'months' ? 12 : 144
  const unit = panel === 'days' ? 'month' : panel === 'months' ? 'year' : '12 years'
  const previous = addMonths(month, -offset)
  const next = addMonths(month, offset)
  function canNavigate(to: Date) {
    if (panel === 'days') return spanAvailable(to, endOfMonth(to))
    const firstYear = to.getFullYear()
    if (panel === 'months') return spanAvailable(new Date(firstYear, 0, 1), new Date(firstYear, 11, 31))
    const first = Math.floor(firstYear / 12) * 12
    return spanAvailable(new Date(first, 0, 1), new Date(first + 11, 11, 31))
  }

  const daySelection = isRange ? {
    mode: 'range' as const,
    selected: draft.start && { from: draft.start, to: draft.end },
    onSelect: (_selection: CalendarRange | undefined, clicked: Date) => pickDay(clicked),
  } : {
    mode: 'single' as const,
    selected: committed instanceof Date ? committed : undefined,
    onSelect: (_selection: Date | undefined, clicked: Date) => pickDay(clicked),
  }
  const complete = draft.start && draft.end ? { start: draft.start, end: draft.end } : null
  const quickRanges = isRange ? presets.map(preset => {
    const source = preset.dates(today)
    const range = orderRange(clamp(source.start), clamp(source.end))
    return { label: preset.label, range, unavailable: !spanAvailable(source.start, source.end) || !rangeAvailable(range) }
  }) : []
  const matchingPreset = complete && quickRanges.find(({ range, unavailable }) =>
    !unavailable && isSameDay(complete.start, range.start) && isSameDay(complete.end, range.end),
  )
  const activePreset = chosenPreset ?? matchingPreset?.label
  const hasCommitted = Boolean(committed)
  const canApply = Boolean((complete && rangeAvailable(complete)) || (!draft.start && hasCommitted))
  const summary = rangeError || (complete ? formatRange(complete)
    : draft.start ? `From ${dateFormatter.format(draft.start)}. Choose an end date.`
      : hasCommitted ? 'Apply to clear the range.' : 'Choose a start and end date.')
  const ownFocus = (target: EventTarget | null) => target instanceof Node
    && Boolean(rootRef.current?.contains(target) || popupRef.current?.contains(target))

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <div data-date="root" data-date-mode={mode} className={className} ref={rootRef}>
        <label data-date="label" htmlFor={inputId}>{label}</label>
        <PopoverAnchor asChild>
          <div data-date="field" data-invalid={Boolean(inputError)} data-ai-applied={showAi}>
            <Input
              id={inputId}
              data-date="input"
              type="text"
              autoComplete="off"
              placeholder={placeholder ?? (isRange ? 'Select a date range' : monthOnly ? 'Select a month' : 'Select a date')}
              value={typed ?? formatSelection(committed, mode)}
              aria-describedby={inputError ? errorId : showAi ? aiId : undefined}
              aria-invalid={Boolean(inputError)}
              disabled={disabled}
              onChange={event => {
                setTyped(event.target.value)
                setReviewedValue(committed)
                setInputError('')
              }}
              onKeyDown={handleInputKey}
            />
            {showAi && <span data-date="ai">
              <Icon name="spark" size="xs" />
              <span id={aiId} className="sr-only">Filled by Raya. Edit to confirm.</span>
            </span>}
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" data-date="trigger"
                disabled={disabled} aria-label={`Open calendar for ${label}`} aria-controls={open ? dialogId : undefined}>
                <Icon name="calendar" size="sm" active={open} />
              </Button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>
        {inputError && <span id={errorId} role="alert" data-date="error">{inputError}</span>}
      </div>
      <PopoverContent
        ref={popupRef}
        id={dialogId}
        align="start"
        sideOffset={6}
        collisionPadding={12}
        data-date="popover"
        data-range={isRange}
        aria-label={`Calendar for ${label}`}
        onOpenAutoFocus={event => { event.preventDefault(); focusPanel() }}
        onInteractOutside={event => { if (ownFocus(event.target)) event.preventDefault() }}
      >
        <div data-date="body">
          {isRange && (
            <nav data-date="presets" aria-label="Quick date ranges">
              <span>Presets</span>
              {quickRanges.map(({ label, range, unavailable }) => (
                <Button key={label} type="button" variant="ghost" size="sm"
                  aria-pressed={label === activePreset}
                  disabled={unavailable}
                  onClick={() => {
                    setDraft(range)
                    setChosenPreset(label)
                    setRangeError('')
                    setMonth(startOfMonth(range.start))
                    setPanel('days')
                  }}>{label}</Button>
              ))}
            </nav>
          )}
          <div data-date="view">
            <div data-date="nav">
              <div data-date="period">
                {panel === 'days' && <Button type="button" variant="ghost" size="sm"
                  aria-label={`Choose month, ${monthNames[monthNumber]}`} onClick={() => showPanel('months')}>
                  {monthNames[monthNumber]}
                </Button>}
                {panel === 'years' ? <span>{yearBlock} to {yearBlock + 11}</span>
                  : <Button type="button" variant="ghost" size="sm"
                    aria-label={`Choose year, ${year}`} onClick={() => showPanel('years')}>{year}</Button>}
              </div>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Previous ${unit}`}
                disabled={!canNavigate(previous)} onClick={() => setMonth(previous)}><ChevronLeftIcon /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Next ${unit}`}
                disabled={!canNavigate(next)} onClick={() => setMonth(next)}><ChevronRightIcon /></Button>
            </div>
            {panel === 'days' ? (
              <Calendar
                {...daySelection}
                data-date="calendar"
                components={{ DayButton: PickerDayButton }}
                disabled={dayUnavailable}
                endMonth={max}
                fixedWeeks
                hideNavigation
                locale={enIN}
                month={month}
                numberOfMonths={isRange ? 2 : 1}
                onMonthChange={setMonth}
                showOutsideDays={false}
                startMonth={min}
                weekStartsOn={1}
              />
            ) : (
              <div data-date="choices" role="group" aria-label={panel === 'months' ? 'Months' : 'Years'}
                onKeyDown={navigateChoices}>
                {panel === 'months' ? monthNames.map((name, index) => {
                  const date = new Date(year, index, 1)
                  return <Button key={name} type="button" variant="ghost" size="sm" data-choice=""
                    aria-label={name} aria-pressed={index === monthNumber} disabled={!monthAvailable(date)}
                    onClick={() => {
                      if (monthOnly) commit(date)
                      else { setMonth(date); showPanel('days') }
                    }}>{name.slice(0, 3)}</Button>
                }) : Array.from({ length: 12 }, (_, index) => {
                  const candidate = yearBlock + index
                  return <Button key={candidate} type="button" variant="ghost" size="sm" data-choice=""
                    aria-pressed={candidate === year}
                    disabled={!spanAvailable(new Date(candidate, 0, 1), new Date(candidate, 11, 31))}
                    onClick={() => { setMonth(new Date(candidate, monthNumber, 1)); showPanel('months') }}>
                    {candidate}
                  </Button>
                })}
              </div>
            )}
          </div>
        </div>
        <footer data-date="footer">
          <Button type="button" variant="ghost" size="sm"
            onClick={() => {
              if (isRange) { setDraft({}); setChosenPreset(null); setRangeError('') }
              else commit(null)
            }}>Clear</Button>
          {isRange && <>
            <span data-date="summary" role="status">{summary}</span>
            <Button type="button" variant="tonal" size="sm" disabled={!canApply} onClick={() => commit(complete)}>Apply</Button>
          </>}
        </footer>
      </PopoverContent>
    </Popover>
  )
}
