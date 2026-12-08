import { addDays, format } from 'date-fns'
import { useStore } from '../../store'
import { locationWith } from '../../app/router/surfaces'
import { Icon } from '../../components/icons'
import { SectionToolbar } from '../../components/patterns/section-toolbar'
import { Button } from '../../components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../../components/ui/empty'

const dayKey = date => format(date, 'yyyy-MM-dd')
const labelDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const labelTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null
  const date = new Date(value + 'T00:00:00')
  return Number.isFinite(date.getTime()) && dayKey(date) === value ? date : null
}

export function useActivityFilters(defaultDays) {
  const { route, navigation, go } = useStore()
  const { q = '', from, to, range } = route.query
  const customFrom = parseDay(from)
  const customTo = parseDay(to)
  const explicit = customFrom && customTo && customFrom <= customTo
  const today = new Date()
  const term = q.trim().toLowerCase()
  const dates = explicit ? { start: customFrom, end: customTo }
    : defaultDays && range !== 'all' ? { start: addDays(today, 1 - defaultDays), end: today } : null
  const startDay = dates && dayKey(dates.start)
  const endDay = dates && dayKey(dates.end)

  function update(changes, push = false) {
    const next = locationWith(route.path, route.query, changes)
    if (next === locationWith(route.path, route.query, {})) return
    if (push || !navigation) go(next)
    else navigation.replace(next)
  }

  return {
    query: route.query, search: q, dates, update,
    setDates: value => update(value ? { from: dayKey(value.start), to: dayKey(value.end), range: null }
      : { from: null, to: null, range: defaultDays ? 'all' : null }, true),
    inRange: at => {
      const date = new Date(at)
      if (!at || !Number.isFinite(date.getTime())) return false
      if (!dates) return true
      const day = dayKey(date)
      return day >= startDay && day <= endDay
    },
    matches: (...values) => !term || values.some(value => String(value ?? '').toLowerCase().includes(term)),
    customRange: Boolean(explicit || range === 'all'),
  }
}

export function groupActivityByDay(rows) {
  const today = dayKey(new Date())
  const yesterday = dayKey(addDays(new Date(), -1))
  const buckets = new Map()
  for (const row of rows) {
    const date = new Date(row.at)
    if (!Number.isFinite(date.getTime())) continue
    const key = dayKey(date)
    if (!buckets.has(key)) buckets.set(key, { key, label: key === today ? 'Today' : key === yesterday ? 'Yesterday' : labelDay.format(date), rows: [] })
    buckets.get(key).rows.push(row)
  }
  return [...buckets.values()]
}

export function ActivityTime({ at }) {
  const date = new Date(at)
  return <time dateTime={at} title={date.toLocaleString('en-GB')}>{labelTime.format(date)}</time>
}

/* Dec 2026 review: Decided and the activity pages use the same toolbar as Needs you and Updates (SectionToolbar): the search with
   its "/" key on the left, segments and dates on the right, 1 line, pinned glass when stuck. No result count: the list shows it. */
export function ActivityToolbar({ searchLabel, filters, segments, children }) {
  return <SectionToolbar search={{ label: searchLabel, value: filters.search, onChange: value => filters.update({ q: value || null }) }}
    segments={segments} dates={{ label: 'Date range', value: filters.dates, onChange: filters.setDates, placeholder: 'All dates' }}>
    {children}
  </SectionToolbar>
}

export function ActivityEmpty({ icon, title, description, action }) {
  return <div data-activity-frame="">
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Icon name={icon} size="md" variant="bulk" /></EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action.href ? <Button variant="outline" asChild><a href={action.href}>{action.label}</a></Button>
        : <Button variant="outline" type="button" onClick={action.onSelect}>{action.label}</Button>}</EmptyContent>}
    </Empty>
  </div>
}
