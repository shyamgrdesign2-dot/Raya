import { useState } from 'react'
import { Icon } from '../../components/icons'
import { Button } from '../../components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover'
import { cssVars } from '../../components/ui'

/* Events calendar (8 Dec 2026): the month view of the Events list, the way an appointments module shows its bookings. Week rows
   under a weekday header, today marked in the product green, each event a tonal chip on its date that spans its days (across
   week rows too). A day with more events than fit shows "+N more", which lists them all. A chip opens the event like a row does. */

const WEEKDAYS = [['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'], ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday']]
const LANES = 3 // chip rows per week before "+N more"
const pad = n => String(n).padStart(2, '0')
const noon = ymd => new Date(ymd + 'T12:00') // noon, so a daylight-saving change never moves a day
const addDays = (date, n) => { const next = new Date(date); next.setDate(next.getDate() + n); return next }
export const ymdOf = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
export const monthOf = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
export const shiftMonth = (key, n) => { const [y, m] = key.split('-').map(Number); return monthOf(new Date(y, m - 1 + n, 1, 12)) }
export const isMonthKey = key => /^\d{4}-(0[1-9]|1[0-2])$/.test(key || '')
const lastDayOf = event => ymdOf(addDays(noon(event.date), Math.max(1, Number(event.days) || 1) - 1))
const monthLabel = key => noon(key + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const dayLabel = date => date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const rangeLabel = event => {
  const first = noon(event.date), last = noon(lastDayOf(event))
  const fmt = date => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return event.date === lastDayOf(event) ? fmt(first) : `${fmt(first)} to ${fmt(last)}`
}

// Monday-first weeks that cover the month.
function weeksOf(key) {
  const [y, m] = key.split('-').map(Number)
  const first = new Date(y, m - 1, 1, 12), last = new Date(y, m, 0, 12)
  const start = addDays(first, -((first.getDay() + 6) % 7)), end = addDays(last, 6 - ((last.getDay() + 6) % 7))
  const weeks = []
  for (let day = start; day <= end; day = addDays(day, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)))
  return weeks
}

// The chips of 1 week: where each starts, how many days it spans, and its lane (longer events take the upper lanes).
function layoutWeek(days, events) {
  const keys = days.map(ymdOf), first = keys[0], last = keys[6]
  const lanes = []
  return events.map(event => ({ event, start: event.date, end: lastDayOf(event) }))
    .filter(item => item.start <= last && item.end >= first)
    .sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end) || a.event.name.localeCompare(b.event.name))
    .map(item => {
      const from = item.start < first ? 0 : keys.indexOf(item.start)
      const to = item.end > last ? 6 : keys.indexOf(item.end)
      let lane = lanes.findIndex(taken => taken < from)
      if (lane < 0) { lane = lanes.length; lanes.push(to) } else lanes[lane] = to
      return { ...item, from, to, lane, before: item.start < first, after: item.end > last }
    })
}

function EventChip({ event, phase, onOpen, segment, inList }) {
  const label = `${event.name}, ${rangeLabel(event)}${event.city ? `, ${event.city}` : ''}`
  return <button type="button" data-events-cal-chip={inList ? 'list' : ''} data-tone={phase(event)} title={label} aria-label={`Open ${label}`}
    data-before={segment?.before ? '' : undefined} data-after={segment?.after ? '' : undefined}
    ref={segment ? cssVars({ '--events-cal-col': segment.from + 1, '--events-cal-span': segment.to - segment.from + 1, '--events-cal-lane': segment.lane + 2 }) : undefined}
    onClick={() => onOpen(event)}>
    <span>{event.name}</span>
    {inList && <span data-events-cal-chip-meta="">{[rangeLabel(event), event.city].filter(Boolean).join(', ')}</span>}
  </button>
}

function MoreOnDay({ date, column, hidden, events, phase, onOpen }) {
  const [open, setOpen] = useState(false)
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" data-events-cal-more="" ref={cssVars({ '--events-cal-col': column + 1, '--events-cal-lane': LANES + 2 })}
        aria-label={`${hidden} more on ${dayLabel(date)}`}>+{hidden} more</button>
    </PopoverTrigger>
    <PopoverContent align="start" data-events-cal-day-popover="" aria-label={dayLabel(date)}>
      <p data-events-cal-day-title="">{dayLabel(date)}</p>
      <div data-events-cal-day-list="">
        {events.map(event => <EventChip key={event.id} event={event} phase={phase} inList onOpen={item => { setOpen(false); onOpen(item) }} />)}
      </div>
    </PopoverContent>
  </Popover>
}

export function EventCalendar({ events, month, onMonth, onOpen, phase }) {
  const today = ymdOf(new Date())
  const thisMonth = monthOf(new Date())
  const weeks = weeksOf(month)
  const inMonth = events.filter(event => event.date.slice(0, 7) <= month && lastDayOf(event).slice(0, 7) >= month).length
  const titleId = 'event-calendar-month'
  return <section data-events-calendar="" aria-labelledby={titleId}>
    <header data-events-cal-head="">
      <h2 id={titleId} data-events-cal-month="" aria-live="polite">{monthLabel(month)}</h2>
      <span data-events-cal-count="">{inMonth === 1 ? '1 event' : `${inMonth} events`}</span>
      <div data-events-cal-nav="" role="group" aria-label="Change month">
        <Button type="button" size="sm" variant="tonal" theme="neutral" disabled={month === thisMonth} onClick={() => onMonth(thisMonth)}>Today</Button>
        <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label="Previous month" onClick={() => onMonth(shiftMonth(month, -1))}>
          <Icon name="left" size="sm" />
        </Button>
        <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label="Next month" onClick={() => onMonth(shiftMonth(month, 1))}>
          <Icon name="right" size="sm" />
        </Button>
      </div>
    </header>
    <div data-events-cal-weekdays="" aria-hidden="true">
      {WEEKDAYS.map(([short, long]) => <span key={short} title={long}>{short}</span>)}
    </div>
    <div data-events-cal-grid="">
      {weeks.map(days => {
        const segments = layoutWeek(days, events)
        const shown = segments.filter(segment => segment.lane < LANES)
        const hiddenOn = column => segments.filter(segment => segment.lane >= LANES && segment.from <= column && segment.to >= column).length
        const onDay = column => segments.filter(segment => segment.from <= column && segment.to >= column).map(segment => segment.event)
        return <div key={ymdOf(days[0])} data-events-cal-week="" data-overflow={segments.some(segment => segment.lane >= LANES) ? '' : undefined}>
          {days.map((date, column) => {
            const key = ymdOf(date)
            return <div key={key} data-events-cal-day="" data-outside={key.slice(0, 7) !== month ? '' : undefined}
              data-today={key === today ? '' : undefined} data-weekend={column > 4 ? '' : undefined}
              ref={cssVars({ '--events-cal-col': column + 1 })}>
              <time dateTime={key} data-events-cal-date="" aria-label={`${dayLabel(date)}${key === today ? ', today' : ''}`}
                aria-current={key === today ? 'date' : undefined}>{date.getDate()}</time>
            </div>
          })}
          {shown.map(segment => <EventChip key={segment.event.id} event={segment.event} phase={phase} segment={segment} onOpen={onOpen} />)}
          {days.map((date, column) => {
            const hidden = hiddenOn(column)
            return hidden > 0 && <MoreOnDay key={ymdOf(date)} date={date} column={column} hidden={hidden} events={onDay(column)} phase={phase} onOpen={onOpen} />
          })}
        </div>
      })}
    </div>
  </section>
}
