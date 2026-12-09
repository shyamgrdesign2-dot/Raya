import { useEffect, useMemo, useRef, useState } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { extraFields, typeOf } from '../schema'
import { OBJECTS, SLUG_OF, fieldOf, historyOf, localRecords, recordsOf } from '../crm'
import { hubTabs, listPathOf, tabPath } from '../ia'
import { RecordIndex } from './Crm'
import { rel } from '../time'
import { FieldInput, FieldValue } from '../components/CrmField'
import { useStore } from '../store'
import { flags, threadShell } from '../app/flags'
import Icon from '../icons'
import { RayaThemeScope } from '../app/providers/raya-theme-provider'
import { Icon as RayaIcon } from '../components/icons'
import { HeaderStatusTag } from '../components/patterns/card-shell'
import { PageHeader } from '../components/patterns/page-frames'
import { Button } from '../components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../components/ui/dropdown-menu'
import { Input } from '../components/ui/input'
import RecordTable from '../components/RecordTable'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { SegmentedControl } from '../components/patterns/section-toolbar'
import { SearchField } from '../components/patterns/search-field'
import { FilterBar } from '../components/patterns/filter-bar'
import { RecordChip } from '../components/patterns/record-controls'
import { Menu, Meter, Modal, Select, Segmented } from '../components/ui'
import { openApprovals } from '../components/ReviewTable'
import { recordPath } from '../components/Suggestion'
import { NewRecordSheet } from '../features/record-entry/new-record-sheet'
import { RecordToolbar } from '../features/records-list/record-toolbar'
import { RecordsBoard } from '../features/records-board'
import { createRecord, newId, trashIds, untrashIds, useLocal } from '../data/crmViews'
import { parseCsv } from '../contactImport'
import { BADGE_SCANNERS, CALL_AFTER_DAYS, FOLLOWUP_STEPS, WINDOW_DAYS, channelFor, warmPath, INVITE_STEPS, LEAD_FIELDS, SAMPLE_EXPORT, SCANNERS, SEED_BOOTH_LEADS, attendeesOf, boothLeadsOf, liveBoothLeads, callDue, daysTo, eventOf, eventsOf, fill,
  guessLeadField, inviteList, leadState, matchLead, phaseOf, rankLeads, results, sentAtOf } from '../data/events'
import { currencyCode, fmtMoney, regionFor, regionsOf } from '../locale'
import '../styles/events.css'
import '../features/events-pilot/events.css'
import '../features/events-pilot/events-list.css'

/* Events, the whole lifecycle (25 Oct 2026; roadmap 1, 2, 5 to 9, 11, 12; docs/clarify-ux-by-roadmap.md M4).
   #/events lists them with what each returned. #/events/<id>?tab= is 1 event:
   overview (the 3 stages and the next step), invites (ranked CRM people near the event) and outreach (the invite drafts) before it,
   booth (import a scanner export, map once per scanner, match to the CRM) at it, followups (ranked booth leads, follow-up drafts from
   the booth note, the call queue) and results (replies, meetings, pipeline) after it. Every email is a draft that waits in Approvals.
   Clarify has no event object; the ranked tables and the step editor copy its Lead Finder and Campaign editor. */

const usd = fmtMoney // workspace currency (locale.js)
const day = ymd => new Date(ymd + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const calendarDate = ymd => new Date(ymd + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const short = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const draftsFor = (state, id, origin) => (state.drafts || []).filter(d => d.origin === origin && d.eventId === id)
const eventNumber = value => <span data-event-number="">{value}</span>
/* The events list (8 Dec 2026): the same integrated record table as Deals (tonal filter bar, sticky header, 48px rows, Open in a
   sticky Actions column, the totals row only while a column is summed), and a board beside it, switched with Board and Table like
   every record list (8 Dec 2026, user: a calendar adds little for a handful of dated events). The board groups by stage. Each column keeps a plain value to sort on; render shows it the Events way. */
const dash = value => value ? value : '–'
const EVENT_FIELDS = go => [
  { key: 'name', label: 'Event', type: 'text', primary: true },
  { key: 'date', label: 'Date', type: 'date', ro: true, render: e => <span className="events-when"><time dateTime={e.date} title={day(e.date)}>{calendarDate(e.date)}</time><span className="crm-meta">{phaseWords(e)}</span></span> },
  { key: 'city', label: 'City', type: 'text', ro: true, render: e => <span data-event-city="" title={e.city}>{e.city}</span> },
  { key: 'cost', label: 'Cost', type: 'currency', ro: true, render: e => eventNumber(usd(e.cost)) },
  { key: 'invited', label: 'Invited', type: 'number', ro: true, render: e => eventNumber(e.invited) },
  { key: 'leads', label: 'Booth leads', type: 'number', ro: true, render: e => eventNumber(dash(e.leads)) },
  { key: 'followed', label: 'Followed up', type: 'number', ro: true, render: e => eventNumber(e.leads ? `${e.followed} of ${e.leads}` : '–') },
  { key: 'meetings', label: 'Meetings', type: 'number', ro: true, render: e => eventNumber(dash(e.meetings)) },
  { key: 'pipeline', label: 'Pipeline', type: 'currency', ro: true, render: e => eventNumber(e.pipeline ? usd(e.pipeline) : '–') },
  { key: 'next', label: 'Next step', type: 'text', ro: true, render: e => { const [label, t] = e._next; return <button className="link-button" data-events-next="" onClick={click => { click.stopPropagation(); go(`/events/${e.id}${t === 'overview' ? '' : '?tab=' + t}`) }}>{label}</button> } },
]
// Before an event there are no results yet, so Upcoming leads with where, what it costs and the next step.
const UPCOMING_FIELDS = ['name', 'date', 'city', 'cost', 'invited', 'next']
const EVENT_LAYOUTS = [{ value: 'board', label: 'Board', icon: 'pipeline' }, { value: 'table', label: 'Table', icon: 'column' }]
// Board lanes: the stage comes from the dates, so cards are not dragged between lanes.
const STAGE_FIELD = { key: '_stage', label: 'Stage', type: 'select', options: [{ value: 'at', label: 'On now' }, { value: 'before', label: 'Upcoming' }, { value: 'after', label: 'Past' }] }
const EVENT_VIEWS = [{ id: 'all', label: 'All', icon: 'column' }, { id: 'upcoming', label: 'Upcoming', icon: 'calendar' }, { id: 'past', label: 'Past', icon: 'history' }]
const STATE_LABEL = { new: 'Not contacted', waiting: 'Waiting for approval', sent: 'Follow-up sent', replied: 'Replied', meeting: 'Meeting booked', closed: 'Not interested' }
const MATCH_LABEL = { person: 'In Raya', account: 'Company in Raya', new: 'New' }
// The next step for an event, from the stage the calendar is in. The list and the overview both lead with it.
function nextStep(state, e) {
  const p = phaseOf(e), leads = liveBoothLeads(state, e.id)
  if (p === 'before') return ['Pick who to invite', 'invites']
  if (!leads.length) return ['Import booth leads', 'booth']
  const due = leads.filter(l => { const d = callDue(state, l); return d && d <= new Date().toISOString() }).length
  if (due) return [`${due} ${due === 1 ? 'call' : 'calls'} due`, 'followups']
  if (leads.some(l => leadState(state, l) === 'new')) return ['Write follow-ups', 'followups']
  return p === 'at' ? ['Import more leads', 'booth'] : ['See results', 'results']
}
const phaseWords = e => { const d = daysTo(e), p = phaseOf(e); return p === 'before' ? (d === 1 ? 'Tomorrow' : `In ${d} days`) : p === 'at' ? 'On now' : `${-d} days ago` }

// Write helpers: events and booth leads move into state on the first change (until then they are the seed).
function useEventWrites() {
  const { state, dispatch } = useStore()
  return {
    setEvents: fn => dispatch({ type: 'set', key: 'events', value: fn(eventsOf(state)) }),
    setLeads: (id, fn) => { const all = state.boothLeads || SEED_BOOTH_LEADS; dispatch({ type: 'set', key: 'boothLeads', value: { ...all, [id]: fn(all[id] || []) } }) },
  }
}

export function Events({ id, tab }) {
  if (id) return <RayaThemeScope className="events-page" data-events-page="detail"><EventPage key={id} id={id} tab={tab || 'overview'} /></RayaThemeScope>
  // The Events module (src/ia.js): Events is the plan list; Attendance (and any custom object homed here) is a tab of the same page.
  const t = hubTabs('events').find(x => x.id === tab)
  const related = t && t.object !== 'event'
  return <RayaThemeScope data-events-page={related ? 'related' : 'list'}>
    {related ? <EventRecords key={t.id} item={t} /> : <EventList />}
  </RayaThemeScope>
}

function EventModuleTabs({ value }) {
  return <nav aria-label="Events sections" data-workspace-tabs="" data-events-tabs="">
    {hubTabs('events').map(item => <a key={item.id} href={`#${tabPath('events', item.id)}`} aria-current={value === item.id ? 'page' : undefined}>
      {item.icon && <RayaIcon name={item.icon} size="sm" variant={value === item.id ? 'bulk' : 'linear'} />}<span>{item.label}</span></a>)}
  </nav>
}

function EventRecords({ item }) {
  const { route } = useStore()
  const titleId = `${item.id}-events-title`
  const resultsId = `${item.id}-events-results`
  return <div data-record-list={item.object} aria-labelledby={titleId}>
    <RecordIndex slug={SLUG_OF[item.object]} title="Events" head={null} initialQuery={route.query} resultsId={resultsId} EntrySheet={NewRecordSheet} BoardComponent={RecordsBoard}
      renderHeader={({ waiting, onNew, onImport, onOpenForm }) => <div data-events-records-header="">
        <PageHeader title="Events" titleId={titleId} icon="event" variant="section" primary={{ id: 'new', label: `New ${OBJECTS[item.object].one.toLowerCase()}`, icon: 'plus', variant: 'solid', onSelect: onNew }}
          more={[
            ...(item.object === 'attendance' ? [] : [{ id: 'import', label: 'Import', icon: 'upload', onSelect: onImport }]),
            { id: 'form', label: 'Intake form', icon: 'form', onSelect: onOpenForm },
            ...(waiting ? [{ id: 'suggestions', label: waiting === 1 ? 'Suggestion' : 'Suggestions', icon: 'spark', theme: 'ai', count: waiting, onSelect: openApprovals, separate: true }] : []),
          ]} />
        <EventModuleTabs value={item.id} />
      </div>}
      renderRecordToolbar={controls => <RecordToolbar controls={controls} searchLabel={`Search ${item.label.toLowerCase()}`} deal={false} resultsId={resultsId} />} />
  </div>
}

function EventList() {
  const { state, go, route, dispatch } = useStore()
  useLocal() // a trash or restore in Records redraws the list
  const { setEvents } = useEventWrites()
  const page = useRef(null)
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState(() => route.query.q || '')
  const [sort, setSort] = useState(null)
  const view = EVENT_VIEWS.find(item => item.id === route.query.view)?.id || 'all'
  // Status flows open on the board (user, 8 Dec 2026): events move Upcoming, On now, Past, so the board is the default.
  // The thread shell opens every record list as a table (plan E); Board stays in its view menu.
  const defaultLayout = threadShell ? 'table' : 'board'
  const layout = ['table', 'board'].includes(route.query.layout) ? route.query.layout : defaultLayout
  const resultsId = 'event-list-results'
  useEffect(() => setQuery(route.query.q || ''), [route.query.q])
  // "/" jumps to the search, as on every record list.
  useEffect(() => {
    const onKey = event => {
      if (event.key !== '/' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      if (!(event.target instanceof HTMLElement) || event.target.closest('input,textarea,select,[contenteditable="true"],[role="menu"]')) return
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      const field = page.current?.querySelector('[data-record-search]')
      if (field) { event.preventDefault(); field.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const needle = query.trim().toLowerCase()
  const setParams = patch => {
    const params = new URLSearchParams(route.query)
    Object.entries(patch).forEach(([key, value]) => value == null ? params.delete(key) : params.set(key, value))
    go(`/events${params.size ? `?${params}` : ''}`)
  }
  const setView = id => setParams({ view: id === 'all' ? null : id })
  const setLayout = next => setParams({ layout: next === defaultLayout ? null : next })
  const all = eventsOf(state).filter(e => `${e.name} ${e.city}`.toLowerCase().includes(needle)).map(e => {
    const r = results(state, e)
    return { ...e, Id: e.id, _next: nextStep(state, e), invited: draftsFor(state, e.id, 'event').filter(draft => draft.status === 'sent').length,
      leads: r.leads, followed: r.followed, meetings: r.meetings, pipeline: r.pipeline }
  })
  const upcoming = all.filter(e => phaseOf(e) !== 'after').sort((a, b) => (phaseOf(b) === 'at') - (phaseOf(a) === 'at') || a.date.localeCompare(b.date))
  const past = all.filter(e => phaseOf(e) === 'after').sort((a, b) => b.date.localeCompare(a.date))
  const rows = view === 'upcoming' ? upcoming : view === 'past' ? past : [...upcoming, ...past]
  const fields = EVENT_FIELDS(go).filter(field => view !== 'upcoming' || UPCOMING_FIELDS.includes(field.key))
  const valueOf = (row, key) => key === 'next' ? row._next[0] : key === 'cost' ? Number(row.cost) || 0 : row[key]
  const sorted = !sort ? rows : [...rows].sort((a, b) => {
    const x = valueOf(a, sort.key), y = valueOf(b, sort.key)
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''))
    return sort.dir === 'asc' ? order : -order
  })
  const onSort = key => setSort(current => current?.key !== key ? { key, dir: 'asc' } : current.dir === 'asc' ? { key, dir: 'desc' } : null)
  const sortLabel = sort && fields.find(field => field.key === sort.key)?.label
  // Edit name (the row's ⋯): the same write and history line as Edit details.
  const editName = (row, field, value) => {
    const name = String(value ?? '').trim()
    if (field.key !== 'name' || !name) return false
    setEvents(list => list.map(item => item.id === row.Id ? { ...item, name } : item))
    dispatch({ type: 'crmLog', object: 'event', id: row.Id, field: 'name', from: row.name, to: name })
  }
  const open = id => go('/events/' + id)
  return (
    <div ref={page} data-record-list="event" data-events-list={layout} aria-labelledby="event-list-title">
      <div data-record-list-chrome="">
        <div data-events-records-header="">
          <PageHeader title="Events" titleId="event-list-title" icon="event" variant="section" count={rows.length}
            primary={{ id: 'new', label: 'New event', icon: 'plus', variant: 'solid', onSelect: () => setAdding(true) }}
            more={flags.shell && flags.pages.meetings ? [{ id: 'meetings', label: 'Meetings', icon: 'meet', href: '#/meetings' }] : undefined} />
          <EventModuleTabs value="events" />
        </div>
      </div>
      <div className="crm-body" id={resultsId} data-record-list-body="">
        <div data-record-table-tools="">
          {/* 8 Dec 2026 (user): All / Upcoming / Past is a segmented filter in the toolbar, not a row of view tabs. */}
          <div data-record-table-toolbar="" role="group" aria-label="Event view controls">
            <SearchField className="record-search-field" data-record-search="" label="Search events" value={query} onChange={setQuery} shortcut="/" />
            {layout === 'table' && <div data-record-toolbar-actions="">
              <SegmentedControl label="Event timing" value={view} onChange={setView}
                options={EVENT_VIEWS.map(item => ({ value: item.id, label: item.label, count: item.id === 'upcoming' ? upcoming.length : item.id === 'past' ? past.length : upcoming.length + past.length }))} />
            </div>}
            <span data-record-layout="">
              {threadShell ? <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="ghost" size="sm" data-record-view-menu="" aria-label="View options"><RayaIcon name="dotsH" size="sm" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {[...EVENT_LAYOUTS].reverse().map(item => <DropdownMenuItem key={item.value} role="menuitemradio" aria-checked={layout === item.value}
                    onSelect={() => setLayout(item.value)}><RayaIcon name={item.icon} size="sm" />{item.label}
                    {layout === item.value && <RayaIcon name="check" size="sm" data-record-view-check="" />}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu> : <SegmentedControl label="Events layout" value={layout} onChange={setLayout} options={EVENT_LAYOUTS} />}
            </span>
          </div>
          {sort && layout === 'table' && <FilterBar label="Active sorting" onClearAll={() => setSort(null)}>
            <RecordChip label={`${sortLabel} ${sort.dir === 'asc' ? 'ascending' : 'descending'}`}
              icon={<RayaIcon name={sort.dir === 'asc' ? 'up' : 'down'} size="xs" />} onRemove={() => setSort(null)} />
          </FilterBar>}
        </div>
        {layout === 'table'
          ? <RecordTable object="event" fields={fields} rows={sorted} pilot integrated sort={sort ? [sort] : []} onSort={onSort}
            onOpen={open} onEdit={editName}
            empty={needle ? { icon: 'filter', title: 'No events match your search.', body: 'Clear the search to see more.' }
              : { icon: 'calendar', title: view === 'all' ? 'No events yet.' : `No ${view} events.`, body: view === 'all' ? 'Add an event to plan who to invite and follow up after it.' : undefined }} />
          : <RecordsBoard object="event" rows={[...upcoming, ...past].map(e => ({ ...e, _stage: phaseOf(e) }))} field={STAGE_FIELD} locked onOpen={open} />}
      </div>
      {adding && <EventModal onClose={() => setAdding(false)} />}
    </div>
  )
}

// New event and Edit details: the record's fields. Region comes from the city when Raya knows it, so the invite list can find people.
function EventModal({ e, onClose }) {
  const { state, go, notify, dispatch } = useStore()
  const { setEvents } = useEventWrites()
  const [f, setF] = useState(() => e ? { ...e } : { name: '', city: '', region: '', date: '', days: 1, cost: '', booth: '', boothNo: '', audience: '', goal: '' })
  // The region follows the city when the workspace lists that place (Settings > Workspace, 9 Nov 2026).
  const up = (k, v) => setF(x => ({ ...x, [k]: v, ...(k === 'city' && regionFor(state, v) ? { region: regionFor(state, v) } : {}) }))
  const ok = f.name.trim() && f.city.trim() && f.date
  const save = () => {
    const rec = { ...f, name: f.name.trim(), city: f.city.trim(), days: Math.max(1, Number(f.days) || 1), cost: Number(String(f.cost).replace(/\D/g, '')) || 0 }
    // Traced (9 Nov 2026): each changed field leaves 1 Change on the event (crmLog), a new event 1 line, so Details > History has them.
    const log = x => dispatch({ type: 'crmLog', object: 'event', ...x })
    if (e) { setEvents(list => list.map(x => x.id === e.id ? rec : x)); notify('Event saved.')
      Object.keys(rec).filter(k => k !== 'id' && String(rec[k] ?? '') !== String(e[k] ?? '')).forEach(k => log({ id: e.id, field: k, from: e[k] ?? null, to: rec[k] })) }
    else { const id = newId('ev'); setEvents(list => [...list, { ...rec, id }]); log({ id, text: `created the event ${rec.name}`, icon: 'plus' }); notify(`${rec.name} added.`); go('/events/' + id) }
    onClose()
  }
  const field = (k, label, props = {}) => <label className="events-field"><span>{label}</span><input className="input" value={f[k]} onChange={ev => up(k, ev.target.value)} {...props} /></label>
  return (
    <Modal title={e ? 'Edit event' : 'New event'} onClose={onClose} foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!ok} onClick={save}>{e ? 'Save' : 'Add event'}</button></>}>
      <div className="events-form">
        {field('name', 'Name', { autoFocus: true, placeholder: 'RevOps Summit Chicago' })}
        <div className="events-form-two">
          {field('city', 'City', { placeholder: 'City' })}
          <label className="events-field"><span>Region</span><Select className="input select" aria-label="Region" placeholder="Pick a region" value={f.region} onChange={ev => up('region', ev.target.value)}>{regionsOf(state).map(r => <option key={r.name}>{r.name}</option>)}</Select></label>
        </div>
        <div className="events-form-two">
          {field('date', 'First day', { type: 'date', className: 'input' + (f.date ? '' : ' is-empty') })}
          {field('days', 'Days', { type: 'number', min: 1 })}
        </div>
        <div className="events-form-two">
          {field('cost', `Cost (${currencyCode()})`, { inputMode: 'numeric', placeholder: '12000' })}
          {field('boothNo', 'Booth', { placeholder: 'B14' })}
        </div>
        {field('booth', 'Booth team', { placeholder: 'Ben, Alex Morgan' })}
        {field('audience', 'Audience', { placeholder: 'RevOps leads and CRM admins' })}
        {field('goal', 'Goal', { placeholder: '10 booth meetings' })}
      </div>
    </Modal>
  )
}

function EventPage({ id, tab }) {
  const { state, go, send, dispatch, notify, getState } = useStore()
  const { setEvents } = useEventWrites()
  useLocal() // hand-made attendance and the trash live in the Records store
  const e = eventOf(state, id)
  const [editing, setEditing] = useState(false)
  const tabsList = useRef(null)
  useEffect(() => {
    const list = tabsList.current
    const chosen = list?.querySelector('[aria-selected="true"]')
    if (!chosen) return
    const frame = list.getBoundingClientRect(), tabBox = chosen.getBoundingClientRect()
    if (tabBox.right > frame.right) list.scrollLeft += tabBox.right - frame.right + 12
    else if (tabBox.left < frame.left) list.scrollLeft -= frame.left - tabBox.left + 12
  }, [tab])
  const invites = useMemo(() => e ? inviteList(state, e) : [], [state.opps, e])
  if (!e) return <>
    <PageHeader title="Event not found" actions={[{ id: 'back', label: 'Back to Events', href: '#/events', icon: 'left' }]} />
    <div data-events-canvas="empty"><p className="crm-none">This event is no longer available.</p></div>
  </>
  // Booth leads with the Attendance grid's changes and trash applied (P0-3, P0-4), so the tabs and Results agree with it.
  const leads = liveBoothLeads(state, id)
  const people = attendeesOf(state, id)
  const inviteDrafts = draftsFor(state, id, 'event')
  const due = leads.filter(l => { const d = callDue(state, l); return d && d <= new Date().toISOString() }).length
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'invites', label: 'Who to invite', count: invites.length },
    { id: 'outreach', label: 'Invites', count: inviteDrafts.length },
    { id: 'booth', label: 'Booth leads', count: leads.length },
    { id: 'followups', label: 'Follow-ups', count: due },
    { id: 'people', label: 'People', count: people.length },
    { id: 'results', label: 'Results' },
  ]
  const active = tabs.some(item => item.id === tab) ? tab : 'overview'
  const phase = phaseOf(e)
  const setTab = t => go(`/events/${id}${t === 'overview' ? '' : '?tab=' + t}`)
  const ask = () => dispatch({ type: 'set', key: 'sideChat', value: send(phaseOf(e) === 'before' ? `Who should I invite to ${e.name}?` : `Follow up with the booth leads from ${e.name}`) })
  // Delete keeps the booth leads and drafts (Undo brings the event back with them). Sent emails stay in Activity either way.
  // It also moves the event to the trash (10 Nov 2026, UX research P0-5): an event made in the Records grid lives outside the plan
  // list, and eventsOf merged it back in, so it came back after Delete. The trash is the 1 place both lists leave out.
  const remove = () => {
    const isLocal = localRecords('event').some(record => record.Id === id)
    setEvents(list => list.filter(item => item.id !== id))
    trashIds([id])
    go('/events')
    dispatch({ type: 'crmLog', object: 'event', id, text: `deleted the event ${e.name}`, icon: 'trash' })
    notify(`${e.name} deleted.`, { label: 'Undo', onClick: () => {
      if (getState().user?.Id !== state.user?.Id) return
      if (!isLocal) {
        const current = eventsOf(getState())
        if (!current.some(item => item.id === id)) dispatch({ type: 'set', key: 'events', value: [...current, e] })
      }
      untrashIds([id])
      dispatch({ type: 'crmLog', object: 'event', id, text: `brought back the event ${e.name}`, icon: 'undo' })
    } })
  }
  return (
    <>
      <div data-events-title-row="">
        <PageHeader title={e.name} status={{ label: phaseWords(e), tone: phase === 'at' ? 'success' : phase === 'before' ? 'info' : 'neutral' }}
          facts={[
            { key: 'back', text: <a href="#/events" data-events-back=""><RayaIcon name="left" size="xs" />Events</a> },
            { key: 'city', text: e.city },
            { key: 'date', text: <time dateTime={e.date}>{day(e.date)}</time> },
          ]} primary={{ id: 'ask', label: 'Ask Raya', icon: 'ai-mark', theme: 'ai', onSelect: ask }} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon-sm" theme="neutral" aria-label="Event options" data-events-more="">
            <RayaIcon name="more" size="sm" variant="bold" />
          </Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setEditing(true)}><RayaIcon name="edit" size="sm" variant="bulk" />Edit details</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={remove}><RayaIcon name="trash" size="sm" />Delete event</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <TabsPrimitive.Root value={active} onValueChange={setTab} activationMode="manual" data-events-detail-tabs="">
        <TabsPrimitive.List ref={tabsList} className="page-tabs" data-workspace-tabs="" data-events-tabs="" aria-label="Event details sections">
          {tabs.map(item => <TabsPrimitive.Trigger key={item.id} value={item.id} className={active === item.id ? 'tab on' : 'tab'}>
            {item.label}{item.count > 0 && <span data-events-tab-count="" aria-hidden="true">{item.count}</span>}
          </TabsPrimitive.Trigger>)}
        </TabsPrimitive.List>
        <TabsPrimitive.Content value={active} data-events-canvas="detail" data-events-panel={active}>
          <div className="events-split">
            <div className="events-main">
              {active === 'invites' ? <InviteTab e={e} list={invites} />
                : active === 'outreach' ? <OutreachTab e={e} drafts={inviteDrafts} onPick={() => setTab('invites')} />
                  : active === 'booth' ? <BoothTab e={e} leads={leads} />
                    : active === 'followups' ? <FollowupsTab e={e} leads={leads} onImport={() => setTab('booth')} />
                      : active === 'results' ? <ResultsTab e={e} />
                        : active === 'people' ? <PeopleTab e={e} people={people} />
                          : <Overview e={e} invites={invites} inviteDrafts={inviteDrafts} leads={leads} due={due} setTab={setTab} />}
            </div>
            {active === 'overview' && <aside className="events-side" aria-label="Event details">
              <div data-events-side-header=""><h2>Details</h2><Button type="button" size="sm" variant="ghost" onClick={() => setEditing(true)}><RayaIcon name="edit" size="sm" />Edit</Button></div>
              {[['pin', 'City', e.city], ['calendar', 'Date', `${day(e.date)}${e.days > 1 ? `, ${e.days} days` : ''}`], ['people', 'Audience', e.audience], ['wallet', 'Cost', usd(e.cost)],
                ['personAdd', 'Booth team', e.booth], ['flag', 'Booth', e.boothNo], ['checklist', 'Goal', e.goal]].map(([ic, k, v]) => (
                <div key={k} className="events-kv"><span className="events-k"><Icon name={ic} />{k}</span><span className={'events-v' + (v ? '' : ' empty')}>{v || 'Not set'}</span></div>))}
              {extraFields('event').map(f => <EventExtra key={f.key} f={f} e={e} />)}
              <button className="link-button events-all-fields" onClick={() => go('/settings/data-model?object=event')}>Add a field to every event</button>
              <EventHistory id={id} />
            </aside>}
          </div>
        </TabsPrimitive.Content>
      </TabsPrimitive.Root>
      {editing && <EventModal e={e} onClose={() => setEditing(false)} />}
    </>
  )
}

/* History (9 Nov 2026, the trace): every change to this event, newest first, from the 1 history list (crmEdit and crmLog both write
   to it). Who, what, from, to and when; nothing is left out or merged. */
function EventHistory({ id }) {
  const { state } = useStore()
  const list = historyOf(state, 'event', id)
  const who = h => h.by === 'raya' ? 'Raya' : h.by === 'import' ? 'Import' : 'You'
  const word = v => v == null || v === '' ? 'empty' : String(v)
  return (
    <section className="events-history" aria-labelledby="ev-hist">
      <h3 id="ev-hist">History</h3>
      {!list.length ? <p className="crm-meta">No changes yet. Every edit to this event shows here, with who made it.</p>
        : <ol className="events-history-list">{list.slice(0, 12).map(h => <li key={h.id}>
          <span><b>{who(h)}</b> {h.text || <>changed {fieldOf('event', h.field)?.label || h.field} from <s>{word(h.from)}</s> to <b>{word(h.to)}</b></>}</span>
          <time className="crm-meta" dateTime={h.at}>{rel(h.at)}</time></li>)}</ol>}
    </section>
  )
}

// 1 added field on the event: its value, and a click edits it in place. The change is logged in the record's history (crmEdit).
function EventExtra({ f, e }) {
  const { dispatch, notify } = useStore()
  const [on, setOn] = useState(false), v = e[f.key]
  const commit = x => { setOn(false); if (x !== v) { dispatch({ type: 'crmEdit', object: 'event', id: e.id, field: f.key, value: x }); notify(`${f.label} saved.`) } }
  return (
    <div className="events-kv"><span className="events-k"><Icon name={typeOf(f).icon} />{f.label}</span>
      {on ? <FieldInput f={f} value={v} label={f.label} onCommit={commit} onCancel={() => setOn(false)} />
        : <button className={'link-button events-v' + (v == null || v === '' ? ' empty' : '')} onClick={() => setOn(true)} aria-label={`Edit ${f.label}`}><FieldValue f={f} v={v} empty="Not set" /></button>}
    </div>
  )
}

// The 3 stages, each with its numbers and 1 action. The stage the calendar is in leads with the primary button.
function Overview({ e, invites, inviteDrafts, leads, due, setTab }) {
  const { state } = useStore()
  const p = phaseOf(e), r = results(state, e)
  const sentInv = inviteDrafts.filter(d => d.status === 'sent').length, waitInv = inviteDrafts.filter(d => d.status === 'pending').length
  const notYet = leads.filter(l => leadState(state, l) === 'new').length
  const ORDER = ['before', 'at', 'after'], past = id => ORDER.indexOf(id) < ORDER.indexOf(p), later = id => ORDER.indexOf(id) > ORDER.indexOf(p)
  // A stage that has not started shows when it opens, not a row of large zeros (8 Nov 2026, declutter; audit open item 4).
  const OPENS = { at: 'Opens on the event day.', after: 'Opens after the event.' }
  const stages = [
    { id: 'before', title: 'Before the event', line: 'Fill the booth with people already in your CRM.',
      stats: [[invites.length, 'near the event'], [invites.filter(x => x.score === 'High').length, 'high fit'], [sentInv, 'invites sent'], [waitInv, 'waiting for approval']],
      action: past('before') ? null : ['Pick who to invite', 'invites'] },
    { id: 'at', title: 'At the event', line: 'Bring every booth lead and note into Raya the same day.',
      stats: [[leads.length, 'booth leads'], [r.matched, 'matched to the CRM'], [leads.length - r.matched, 'new to Raya']],
      action: [leads.length ? 'Import more leads' : 'Import booth leads', 'booth'] },
    { id: 'after', title: 'After the event', line: 'Follow up within 48 hours, then call who does not reply.',
      stats: [[notYet, 'not contacted'], [r.followed, 'followed up'], [due, 'calls due'], [r.meetings, 'meetings booked']],
      action: [due ? 'Open the call queue' : 'Write follow-ups', 'followups'] },
  ]
  return (
    <div className="events-overview">
      <ol className="events-stages">{stages.map(st => (
        <li key={st.id} className={'events-stage' + (st.id === p ? ' now' : '')} aria-current={st.id === p ? 'step' : undefined}>
          <div className="events-stage-head"><h2>{st.title}</h2>{st.id === p ? <HeaderStatusTag label="Now" tone="success" /> : past(st.id) && <HeaderStatusTag label="Done" />}</div>
          <p>{st.line}</p>
          {later(st.id) ? <p className="events-stage-later">{OPENS[st.id]}</p> : <dl className="events-stats">{st.stats.map(([n, l]) => <div key={l}><dt>{l}</dt><dd>{n}</dd></div>)}</dl>}
          {st.action && !later(st.id) && <Button type="button" variant="tonal" size="sm" theme={st.id === p ? 'primary' : 'neutral'} onClick={() => setTab(st.action[1])}>{st.action[0]}</Button>}
        </li>))}</ol>
      <button className="events-results-line" onClick={() => setTab('results')}>
        <Icon name="metrics" /><span className="grow">{r.leads ? `${r.replies} ${r.replies === 1 ? 'reply' : 'replies'}, ${r.meetings} ${r.meetings === 1 ? 'meeting' : 'meetings'} and ${usd(r.pipeline)} pipeline so far, on ${usd(e.cost)} spent.` : `Results show here once booth leads are in. Cost so far: ${usd(e.cost)}.`}</span><Icon name="right" />
      </button>
    </div>
  )
}

// Who to invite (Event Invite List): Clarify's Lead Finder table, with Score and Why.
function InviteTab({ e, list }) {
  const { state, go } = useStore()
  const [picked, setPicked] = useState(() => new Set())
  const [drafting, setDrafting] = useState(false)
  if (drafting) return <StepEditor e={e} kind="invite" people={list.filter(p => picked.has(p.id))} onBack={() => setDrafting(false)} onDone={() => { setPicked(new Set()); setDrafting(false); go(`/events/${e.id}?tab=outreach`) }} />
  return (
    <>
      <div className="crm-bar row gap8">
        <span className="crm-meta">{list.length} people in your CRM near {e.city.split(',')[0]}, best first</span><span className="grow" />
        <button className="btn" onClick={() => setPicked(new Set(list.filter(p => p.score === 'High').map(p => p.id)))}>Pick all High</button>
        <button className="btn primary" disabled={!picked.size} onClick={() => setDrafting(true)}>Draft {picked.size || ''} {picked.size === 1 ? 'invite' : 'invites'}</button>
      </div>
      {!list.length ? <div className="empty"><h3>Nobody nearby yet</h3><p>People show here once their city is in the CRM and the event has a region.</p></div>
        : <PickTable rows={list} picked={picked} setPicked={setPicked} label="Who to invite" cols={[
          ['Person', p => <><b>{p.name}</b><div className="crm-meta">{p.title}</div></>],
          ['Company', p => p.deal ? <button className="link-button" onClick={() => go(recordPath('deal', p.deal.Id))}>{p.company}</button> : p.company],
          ['City', p => p.city], ['Score', p => <ScoreChip s={p.score} />], ['Why', p => <span className="events-why">{p.why}</span>],
          ['Who knows them', p => <span className="events-why">{warmPath(state, p) || 'No one yet'}</span>], ['Channel', p => <Channel c={channelFor(p, e)} />]]} />}
    </>
  )
}

// Invites sent for this event: every draft and its state.
function OutreachTab({ e, drafts, onPick }) {
  if (!drafts.length) return <div className="empty"><h3>No invites yet</h3><p>Invites you draft for {e.name} show here with their state.</p><button className="btn primary" onClick={onPick}>Pick who to invite</button></div>
  return <DraftList drafts={drafts} title="Invites" />
}

// Booth leads (Event Import and Match and Merge): the imported list, matched to the CRM.
function BoothTab({ e, leads }) {
  const { state, go } = useStore()
  const [importing, setImporting] = useState(false)
  return (
    <>
      <div className="crm-bar row gap8">
        <span className="crm-meta">{leads.length ? `${leads.length} booth leads, ${leads.filter(l => l.match !== 'new').length} matched to the CRM` : 'No booth leads yet'}</span><span className="grow" />
        {leads.length > 0 && <button className="btn" onClick={() => go(`/events/${e.id}?tab=followups`)}>Follow up</button>}
        <button className="btn primary" onClick={() => setImporting(true)}><Icon name="upload" />Import booth leads</button>
      </div>
      {!leads.length ? <div className="empty"><h3>No booth leads yet</h3><p>Drop the export from Popl, iCapture, Captello or any CSV. Raya maps the columns once per scanner and matches each lead to the CRM.</p><button className="btn primary" onClick={() => setImporting(true)}><Icon name="upload" />Import booth leads</button></div>
        : <div className="plays-scroll" tabIndex={0} role="region" aria-label="Booth leads"><table className="autofill-table events-table">
          <thead><tr><th scope="col">Person</th><th scope="col">Company</th><th scope="col">Booth note</th><th scope="col">In Raya</th><th scope="col">State</th><th scope="col">Scanner</th></tr></thead>
          <tbody>{leads.map(l => <tr key={l.id}>
            <td><b>{l.name}</b><div className="crm-meta">{l.title || l.email}</div></td>
            <td>{l.accountId ? <button className="link-button" onClick={() => go('/accounts/' + l.accountId)}>{l.company}</button> : l.company || '–'}</td>
            <td className="events-why">{l.note || '–'}</td>
            <td><span className={'chip events-match ' + l.match}>{MATCH_LABEL[l.match]}</span></td>
            <td><StateChip s={leadState(state, l)} /></td>
            <td className="crm-meta">{l.scanner}</td>
          </tr>)}</tbody></table></div>}
      {importing && <ImportModal e={e} onClose={() => setImporting(false)} />}
    </>
  )
}

// Import: 1 source (scanner and file), 2 columns (saved per scanner), 3 match (person, account or new). Duplicates by email are skipped.
function ImportModal({ e, onClose }) {
  const { state, dispatch, notify } = useStore()
  const { setLeads } = useEventWrites()
  const [step, setStep] = useState(0)
  const [scanner, setScanner] = useState(SCANNERS[0])
  const [rows, setRows] = useState(null), [fileName, setFileName] = useState('')
  const [map, setMap] = useState([]), [keep, setKeep] = useState(true)
  const saved = (state.scannerMaps || {})[scanner]
  const load = (text, name) => {
    const t = parseCsv(text); if (t.length < 2) return notify('That file has no rows to import.')
    const head = t[0]; setRows(t); setFileName(name)
    setMap(head.map(h => saved && h in saved ? saved[h] : guessLeadField(h)))
    setStep(1)
  }
  const head = rows?.[0] || [], body = rows?.slice(1) || []
  const existing = new Set(boothLeadsOf(state, e.id).map(l => String(l.email || '').toLowerCase()))
  const parsed = body.map(r => { const v = k => { const i = map.indexOf(k); return i >= 0 ? (r[i] || '').trim() : '' }
    const name = v('name') || [v('first'), v('last')].filter(Boolean).join(' ')
    return { name, first: v('first') || name.split(' ')[0], email: v('email'), phone: v('phone'), company: v('company'), title: v('title'), city: v('city'), country: v('country'), note: v('note') } }).filter(x => x.name || x.email)
  const matched = parsed.map(x => ({ ...x, ...matchLead(x), company: x.company || matchLead(x).company, title: x.title || matchLead(x).title, dupe: existing.has(x.email.toLowerCase()) }))
  const fresh = matched.filter(x => !x.dupe)
  const finish = () => {
    if (keep) dispatch({ type: 'set', key: 'scannerMaps', value: { ...(state.scannerMaps || {}), [scanner]: Object.fromEntries(head.map((h, i) => [h, map[i]])) } })
    // A booth lead that matches no one in the CRM becomes a Lead (10 Nov 2026, UX research P0-6): source Event, Sourced by event set,
    // and its creation traced. Before, it lived only in the event. The booth lead keeps the link (leadId), so both point at each other.
    // An email that is already a Lead links to it; no 2nd lead is made.
    const leadByEmail = new Map([...localRecords('lead'), ...recordsOf(state, 'lead')].filter(r => r.Email).map(r => [r.Email.toLowerCase(), r.Id]))
    const made = fresh.map(x => { const known = x.email && leadByEmail.get(x.email.toLowerCase())
      const lead = x.match === 'new' && !known ? { Id: newId('lead'), Name: x.name, FirstName: x.first || '', Company: x.company || '', Title: x.title || '', Email: x.email || '', Phone: x.phone || '',
      City: x.city || '', Status: 'New', LeadSource: 'Event', SourceEventId: e.id, raya: {} } : null
      if (lead) createRecord(dispatch, 'lead', lead, `created this lead from a ${scanner} booth scan at ${e.name}`)
      return { id: newId('bl'), scanner, importedAt: new Date().toISOString(), ...x, dupe: undefined, ...(lead ? { leadId: lead.Id } : known ? { leadId: known } : {}) } })
    setLeads(e.id, list => [...list, ...made])
    const nNew = made.filter(x => x.leadId && !leadByEmail.has(String(x.email || '').toLowerCase())).length
    notify(`${fresh.length} booth ${fresh.length === 1 ? 'lead' : 'leads'} added to ${e.name}.${nNew ? ` ${nNew} new to Raya ${nNew === 1 ? 'is' : 'are'} now in Leads.` : ''}${keep ? ` Columns saved for ${scanner}.` : ''}`)
    onClose()
  }
  return (
    <Modal title="Import booth leads" onClose={onClose} foot={<>
      {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon name="left" />Back</button>}<span className="grow" />
      {step === 1 && <button className="btn primary" disabled={!map.includes('email') || !(map.includes('name') || map.includes('first'))} onClick={() => setStep(2)}>Match to the CRM</button>}
      {step === 2 && <button className="btn primary" disabled={!fresh.length} onClick={finish}>Add {fresh.length} {fresh.length === 1 ? 'lead' : 'leads'}</button>}</>}>
      <ol className="events-import-steps">{['Source', 'Columns', 'Match'].map((s, i) => <li key={s} className={i === step ? 'now' : i < step ? 'done' : ''}>{i + 1}. {s}</li>)}</ol>
      {step === 0 && <div className="events-form">
        <label className="events-field"><span>Scanner</span><Select className="input select" aria-label="Scanner" value={scanner} onChange={ev => setScanner(ev.target.value)}>{SCANNERS.map(s => <option key={s}>{s}</option>)}</Select></label>
        {saved && <p className="crm-meta"><Icon name="check" />Columns for {scanner} are saved from last time.</p>}
        <label className="events-drop"><Icon name="upload" /><span>Choose a CSV export</span><input type="file" accept=".csv,text/csv" onChange={async ev => { const f = ev.target.files?.[0]; if (f) load(await f.text(), f.name) }} /></label>
        <button className="link-button" onClick={() => load(SAMPLE_EXPORT, 'Sample Popl export')}>Use a sample {scanner === 'CSV or spreadsheet' ? 'export' : scanner + ' export'}</button>
      </div>}
      {step === 1 && <div className="events-form">
        <p className="crm-meta">{fileName}: {body.length} rows. Each column goes to 1 field.</p>
        <table className="autofill-table events-map"><thead><tr><th scope="col">Column in the file</th><th scope="col">First row</th><th scope="col">Goes to</th></tr></thead>
          <tbody>{head.map((h, i) => <tr key={h + i}><td>{h}</td><td className="crm-meta">{body[0]?.[i]}</td>
            <td><Select className="input select" aria-label={`Field for ${h}`} value={map[i]} onChange={ev => setMap(m => m.map((x, j) => j === i ? ev.target.value : x))}>{LEAD_FIELDS.map(([k, l]) => <option key={l} value={k}>{l}</option>)}</Select></td></tr>)}</tbody></table>
        <label className="row gap8"><input type="checkbox" checked={keep} onChange={() => setKeep(!keep)} />Save these columns for {scanner}</label>
      </div>}
      {step === 2 && <div className="events-form">
        <p className="crm-meta">{matched.filter(x => x.match === 'person').length} already in Raya, {matched.filter(x => x.match === 'account').length} at a company in Raya, {matched.filter(x => x.match === 'new').length} new{matched.some(x => x.dupe) ? `, ${matched.filter(x => x.dupe).length} already on this event (skipped)` : ''}.</p>
        <ul className="events-match-list">{matched.map((x, i) => <li key={i} className={x.dupe ? 'dupe' : ''}><span className="grow min-width-0"><b>{x.name}</b> <span className="crm-meta">{[x.title, x.company].filter(Boolean).join(', ')}</span></span>
          <span className={'chip events-match ' + x.match}>{x.dupe ? 'Skipped' : MATCH_LABEL[x.match]}</span></li>)}</ul>
      </div>}
    </Modal>
  )
}

// Follow-ups (Booth Shortlist, Follow-up Drafts, Call Queue, Outreach Tracking).
function FollowupsTab({ e, leads, onImport }) {
  const { state, go } = useStore()
  const { setLeads } = useEventWrites()
  const ranked = useMemo(() => rankLeads(state, leads), [state.opps, leads])
  const [picked, setPicked] = useState(() => new Set())
  const [drafting, setDrafting] = useState(false)
  if (!leads.length) return <div className="empty"><h3>No booth leads yet</h3><p>Follow-ups start from the leads you met at the booth.</p><button className="btn primary" onClick={onImport}><Icon name="upload" />Import booth leads</button></div>
  if (drafting) return <StepEditor e={e} kind="followup" people={ranked.filter(l => picked.has(l.id))} onBack={() => setDrafting(false)} onDone={() => { setPicked(new Set()); setDrafting(false) }} />
  const open = ranked.filter(l => leadState(state, l) === 'new')
  const log = (l, outcome) => setLeads(e.id, list => list.map(x => x.id !== l.id ? x : outcome === 'No answer' || outcome === 'Left a message' ? { ...x, calls: [...(x.calls || []), { at: new Date().toISOString(), outcome }] }
    : { ...x, outcome, calls: [...(x.calls || []), { at: new Date().toISOString(), outcome: STATE_LABEL[outcome] }] }))
  const now = new Date().toISOString()
  // The queue: follow-ups with no reply, replies to book, and leads the channel rule sent to a call (no email, or WhatsApp not connected).
  const callable = l => leadState(state, l) === 'sent' || (leadState(state, l) === 'new' && l.callAsk)
  const queue = ranked.filter(l => callable(l) || leadState(state, l) === 'replied').map(l => ({ l, due: l.callAsk && leadState(state, l) === 'new' ? now : callDue(state, l) })).sort((a, b) => String(a.due || '').localeCompare(String(b.due || '')))
  return (
    <>
      <section className="events-queue" aria-label="Call queue">
        <h2>Call queue</h2>
        <p className="crm-meta">A call is due {CALL_AFTER_DAYS} days after a follow-up with no reply. Log what happened and the lead moves on.</p>
        {!queue.length ? <p className="crm-none">Nobody to call yet. Leads join after their follow-up is sent.</p> : <ul className="events-queue-list">{queue.map(({ l, due }) => { const st = leadState(state, l), late = due && due <= now; return (
          <li key={l.id} className={'events-queue-row' + (late ? ' due' : '')}>
            <span className="grow min-width-0"><b>{l.name}</b> <span className="crm-meta">{l.company}</span>
              <span className="events-queue-meta">{st === 'replied' ? 'Replied. Book the meeting.' : st === 'new' ? `${l.callAsk}.${l.phone ? ' ' + l.phone : ''}` : `Follow-up sent ${short(sentAtOf(state, l))}, no reply.${l.calls?.length ? ` Last call: ${l.calls.at(-1).outcome}, ${short(l.calls.at(-1).at)}.` : ''}`}</span></span>
            {callable(l) && <span className={'chip events-due' + (late ? ' late' : '')}>{late ? 'Call now' : `Call ${short(due)}`}</span>}
            {callable(l) && <Menu align="right" width={200} items={['Replied', 'No answer', 'Left a message', 'Not interested'].map(o => ({ label: o, onClick: () => log(l, o === 'Replied' ? 'replied' : o === 'Not interested' ? 'closed' : o) }))}
              trigger={({ open, toggle }) => <button className="btn sm" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="call" />Log call</button>} />}
            <button className="btn sm" onClick={() => log(l, 'meeting')}>Meeting booked</button>
          </li>) })}</ul>}
      </section>
      <section aria-label="Shortlist">
        <div className="crm-bar row gap8">
          <span className="crm-meta">{ranked.length} booth leads, best first. {open.length} not contacted yet.</span><span className="grow" />
          <button className="btn" disabled={!open.length} onClick={() => setPicked(new Set(open.slice(0, 20).map(l => l.id)))}>Pick the best {Math.min(20, open.length)}</button>
          <button className="btn primary" disabled={!picked.size} onClick={() => setDrafting(true)}>Draft {picked.size || ''} {picked.size === 1 ? 'follow-up' : 'follow-ups'}</button>
        </div>
        <PickTable rows={ranked} picked={picked} setPicked={setPicked} label="Booth leads, best first" canPick={l => leadState(state, l) === 'new'} cols={[
          ['Person', l => <><b>{l.name}</b><div className="crm-meta">{l.title}</div></>],
          ['Company', l => l.accountId ? <button className="link-button" onClick={() => go('/accounts/' + l.accountId)}>{l.company}</button> : l.company || '–'],
          ['Booth note', l => <span className="events-why">{l.note || '–'}</span>], ['Score', l => <ScoreChip s={l.score} />], ['Channel', l => <Channel c={channelFor(l, e)} />],
          ['Why', l => <span className="events-why">{l.why}</span>], ['State', l => <StateChip s={leadState(state, l)} />]]} />
      </section>
    </>
  )
}

// Results (Event ROI): within 90 days of the event, from the booth leads and the deals at the accounts they work at.
function ResultsTab({ e }) {
  const { state, go } = useStore()
  const r = results(state, e)
  const funnel = [['Booth leads', r.leads], ['Matched to the CRM', r.matched], ['Followed up', r.followed], ['Replied', r.replies], ['Meeting booked', r.meetings]]
  return (
    <div className="events-overview">
      <div className="events-tiles">
        {[[r.sourcedDeals.length ? usd(r.sourced) : '–', 'Sourced'], [usd(r.pipeline), 'Influenced'], [r.won.length ? usd(r.wonAmount) : '–', `Won${r.won.length ? ` (${r.won.length})` : ''}`], [r.meetings, 'Meetings booked'], [r.costPerMeeting != null ? usd(r.costPerMeeting) : '–', 'Cost per meeting'], [r.perDollar != null ? usd(r.perDollar) : '–', 'Pipeline per $1 spent']].map(([v, l]) => (
          <div key={l} className="events-tile"><b>{v}</b><span>{l}</span></div>))}
      </div>
      <section className="events-funnel" aria-label="Funnel">
        <h2>From booth to meeting</h2>
        {funnel.map(([l, n]) => <div key={l} className="events-funnel-row"><span className="events-funnel-label">{l}</span><Meter value={n} max={Math.max(1, r.leads)} label={l} /><b>{n}</b></div>)}
      </section>
      <section className="events-funnel" aria-label="Sourced deals">
        <h2>Deals sourced by this event</h2>
        {!r.sourcedDeals.length ? <p className="crm-none">No deal names this event yet. Set Sourced by event on a deal that started here.</p> : <ul className="events-queue-list">{r.sourcedDeals.map(o => <li key={o.Id} className="events-queue-row">
          <button className="link-button grow" onClick={() => go(recordPath('deal', o.Id))}>{o.Name}</button><span className="chip">{o.StageName}</span><b>{usd(o.Amount)}</b></li>)}</ul>}
      </section>
      <section className="events-funnel" aria-label="Pipeline">
        <h2>Influenced: pipeline at the companies you met</h2>
        {!r.deals.length ? <p className="crm-none">No open deals at these companies yet.</p> : <ul className="events-queue-list">{r.deals.map(o => <li key={o.Id} className="events-queue-row">
          <button className="link-button grow" onClick={() => go(recordPath('deal', o.Id))}>{o.Name}</button><span className="chip">{o.StageName}</span><b>{usd(o.Amount)}</b></li>)}</ul>}
        <p className="crm-meta">Open deals and deals won at companies matched to a booth lead, from {day(e.date)} to {day(r.windowEnd)} ({WINDOW_DAYS} days). Cost {usd(e.cost)}.</p>
      </section>
    </div>
  )
}

/* People (9 Nov 2026, data model step 3): every Attendance row for this event in 1 list. Rows come from invites and booth scans,
   plus any added by hand in Records > Attendance. A row opens its Attendance record; a matched person opens their page. */
function PeopleTab({ e, people }) {
  const [adding, setAdding] = useState(false)
  const who = row => row.name?.replace(` at ${e.name}`, '') || 'Someone'
  const statusTone = status => ['Attended', 'Met'].includes(status) ? 'success' : status === 'No-show' ? 'warning' : 'neutral'
  return (
    <section className="events-funnel" aria-labelledby="event-attendance-heading" data-event-attendance="">
      <div className="row gap8" data-event-attendance-title="">
        <h2 id="event-attendance-heading" className="grow">Attendance <span data-journey-tab-count="">{people.length}</span></h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setAdding(true)}><RayaIcon name="plus" size="sm" />Add attendee</Button>
      </div>
      {!people.length ? <p className="crm-none">No attendees yet. Add a person here or import booth leads.</p>
        : <ul className="events-queue-list" aria-label="Attendees">{people.map(row => {
          const status = row.status || 'Registered'
          return <li key={row.Id} data-event-attendee="">
            <span data-event-attendee-tile="" aria-hidden="true"><RayaIcon name="people" variant="bold" size="sm" /></span>
            <div data-event-attendee-name="">
              <div>
                <a href={`#${recordPath('attendance', row.Id)}`}>{who(row)}</a>
                <HeaderStatusTag label={status} tone={statusTone(status)} />
              </div>
              {(row.company || row.source || row.email) && <span data-event-attendee-meta="">
                {row.company && <span>{row.company}</span>}{row.source && <span>{row.source}</span>}
                {!row.company && row.email && <span>{row.email}</span>}
              </span>}
            </div>
            {row.person && <Button asChild variant="ghost" size="sm" data-event-attendee-open="">
              <a aria-label={`Open person, ${who(row)}`} href={`#${recordPath('person', row.person)}`}><span>Person</span><RayaIcon name="right" size="sm" /></a>
            </Button>}
          </li>
        })}</ul>}
      <Button asChild size="sm" variant="ghost" data-event-attendance-all="">
        <a href={`#${listPathOf('attendance')}`}>View all attendance<RayaIcon name="right" size="sm" /></a>
      </Button>
      {adding && <AddEventAttendee event={e} onClose={() => setAdding(false)} />}
    </section>
  )
}

function AddEventAttendee({ event, onClose }) {
  const { dispatch, notify } = useStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const validEmail = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const create = () => {
    if (!name.trim() || !validEmail) return false
    createRecord(dispatch, 'attendance', { Id: newId('att'), event: event.id, name: `${name.trim()} at ${event.name}`,
      email: email.trim(), company: company.trim(), status: 'Registered', source: 'By hand' }, 'added this attendee')
    notify(`${name.trim()} added to attendance.`)
    onClose()
    return true
  }
  return <NewRecordSheet title="Add attendee" description={event.name} onClose={onClose} onCreate={create}
    createDisabled={!name.trim() || !validEmail} createLabel="Add attendee" hasChanges={() => Boolean(name || email || company)}>
    <div data-event-attendee-form="">
      <label>Name<Input required autoComplete="name" value={name} onChange={change => setName(change.target.value)} /></label>
      <label>Email<Input type="email" autoComplete="email" value={email} aria-invalid={!validEmail || undefined} aria-describedby={!validEmail ? 'attendee-email-error' : undefined} onChange={change => setEmail(change.target.value)} /></label>
      {!validEmail && <p id="attendee-email-error">Enter an email address, such as name@company.com.</p>}
      <label>Company<Input autoComplete="organization" value={company} onChange={change => setCompany(change.target.value)} /></label>
    </div>
  </NewRecordSheet>
}

// A ranked table with a checkbox per row. canPick: rows that can be picked (others show their state instead).
function PickTable({ rows, picked, setPicked, cols, label, canPick = () => true }) {
  const able = rows.filter(canPick), all = able.length > 0 && able.every(r => picked.has(r.id))
  const flip = id => setPicked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  return (
    <div className="plays-scroll" tabIndex={0} role="region" aria-label={label}>
      <table className="autofill-table events-table">
        <thead><tr><th scope="col"><input type="checkbox" aria-label="Pick all" checked={all} disabled={!able.length} onChange={() => setPicked(all ? new Set() : new Set(able.map(r => r.id)))} /></th>{cols.map(([h]) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.id} className={picked.has(r.id) ? 'on' : ''}>
          <td>{canPick(r) && <input type="checkbox" aria-label={`Pick ${r.name}`} checked={picked.has(r.id)} onChange={() => flip(r.id)} />}</td>
          {cols.map(([h, f]) => <td key={h}>{f(r)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

// The step editor for invites and follow-ups: Edit or Preview as any picked person, then 1 draft each into Approvals.
function StepEditor({ e, kind, people, onBack, onDone }) {
  const { dispatch, notify } = useStore()
  const { setLeads } = useEventWrites()
  const [steps, setSteps] = useState(kind === 'invite' ? INVITE_STEPS : FOLLOWUP_STEPS)
  const [mode, setMode] = useState('edit'), [as, setAs] = useState(people[0]?.id)
  const who = people.find(p => p.id === as) || people[0]
  const edit = (i, k, v) => setSteps(s => s.map((x, j) => j === i ? { ...x, [k]: v } : x))
  const byMail = people.filter(p => channelFor(p, e).kind === 'email'), other = people.filter(p => channelFor(p, e).kind !== 'email')
  const send = () => {
    const ids = {}
    byMail.forEach(p => { const id = newId('drf'); ids[p.id] = id
      dispatch({ type: 'draftCreate', draft: { id, origin: kind === 'invite' ? 'event' : 'eventFollowup', eventId: e.id, whoId: p.personId || p.id, leadId: kind === 'invite' ? undefined : p.id,
        toAddress: p.email, subject: fill(steps[0].subject, p, e), body: fill(steps[0].body, p, e), status: 'pending', source: { title: e.name },
        ...(kind === 'followup' && BADGE_SCANNERS.includes(p.scanner) ? { verifiedBy: 'badge' } : {}) } }) })
    const asks = Object.fromEntries(other.map(p => [p.id, channelFor(p, e).why.replace(/\.$/, '')]))
    if (kind === 'followup') setLeads(e.id, list => list.map(l => ids[l.id] ? { ...l, draftId: ids[l.id] } : asks[l.id] ? { ...l, callAsk: asks[l.id] } : l))
    notify(`${byMail.length} ${kind === 'invite' ? 'invite' : 'follow-up'}${byMail.length === 1 ? ' waits' : 's wait'} for your approval. Nothing was sent.${other.length ? ` ${other.length} ${kind === 'followup' ? 'moved to the call queue' : 'left out: no email channel'}.` : ''}`, { label: 'Review', onClick: openApprovals })
    onDone()
  }
  return (
    <div className="events-editor">
      <div className="row gap8 events-editor-bar">
        <button className="btn ghost" onClick={onBack}><Icon name="left" />Back</button>
        <Segmented mode="pressed" label="Mode" value={mode} onChange={setMode} opts={[{ id: 'edit', label: 'Edit', icon: 'edit' }, { id: 'preview', label: 'Preview', icon: 'mail' }]} />
        {mode === 'preview' && <label className="row gap8 crm-meta">As<Select className="input select" aria-label="Preview as" value={who?.id} onChange={ev => setAs(ev.target.value)}>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></label>}
        <span className="grow" />
        <button className="btn primary" disabled={!byMail.length && kind === 'invite'} onClick={send}>Send {byMail.length} for approval</button>
      </div>
      {other.length > 0 && <p className="crm-meta events-vars"><Icon name="call" />{other.map(p => `${p.name}: ${channelFor(p, e).why}`).join(' · ')}{kind === 'followup' ? ' They go to the call queue.' : ''}</p>}
      {mode === 'preview' && who && <p className="crm-meta events-vars">Best time for {who.name}: {channelFor(who, e).why}.</p>}
      {mode === 'edit' && <p className="crm-meta events-vars">Fills per person: {'{first_name}'}, {'{company}'}, {'{event}'}, {'{date}'}, {'{booth}'}{kind === 'followup' ? ', {note}' : ''}.</p>}
      {steps.map((st, i) => (
        <section key={st.label} className="events-step" aria-label={`Step ${i + 1}, ${st.label}`}>
          {st.wait && <p className="crm-meta events-wait"><Icon name="clock" />{st.wait} days later, if no reply. Raya drafts it then, for your approval.</p>}
          <div className="events-step-card">
            <div className="events-step-head"><Icon name="mail" />Step {i + 1} · {st.label}</div>
            <div className="events-step-body">
              <div className="events-line"><span>To</span>{mode === 'preview' ? <span>{who.name} &lt;{who.email}&gt;</span> : <span className="crm-meta">{people.map(p => p.name).join(', ')}</span>}</div>
              <div className="events-line"><span>Subject</span>{mode === 'edit' ? <input className="input" aria-label={`Step ${i + 1} subject`} value={st.subject} onChange={ev => edit(i, 'subject', ev.target.value)} /> : <b>{fill(st.subject, who, e)}</b>}</div>
              {mode === 'edit' ? <textarea className="input events-text" aria-label={`Step ${i + 1} body`} value={st.body} onChange={ev => edit(i, 'body', ev.target.value)} /> : <div className="events-text preview">{fill(st.body, who, e)}</div>}
            </div>
          </div>
        </section>))}
    </div>
  )
}

function DraftList({ drafts, title }) {
  const n = k => drafts.filter(d => d.status === k).length
  return (
    <section className="events-overview" aria-label={title}>
      <div className="events-tiles">{[[n('pending'), 'Waiting for approval'], [n('sent'), 'Sent'], [n('skipped'), 'Rejected'], [drafts.filter(d => d.held).length, 'Held at send']].map(([v, l]) => <div key={l} className="events-tile"><b>{v}</b><span>{l}</span></div>)}</div>
      <ul className="events-queue-list">{drafts.map(d => <li key={d.id} className="events-queue-row"><span className="grow min-width-0"><b>{d.toAddress}</b> <span className="crm-meta">{d.subject}</span>{d.held && <span className="events-queue-meta">Held: {d.held}</span>}</span>
        <span className={'chip events-state ' + d.status}>{d.status === 'pending' ? 'Waiting' : d.status === 'sent' ? 'Sent' : 'Rejected'}</span></li>)}</ul>
      {n('pending') > 0 && <button className="btn" onClick={openApprovals}><Icon name="bell" />Review in Notifications</button>}
    </section>
  )
}

const Channel = ({ c }) => <span className="events-why"><b>{c.label}</b> {c.why}</span>
const ScoreChip = ({ s }) => <span className={'chip events-score ' + s.toLowerCase()}>{s}</span>
const StateChip = ({ s }) => <span className={'chip events-lead ' + s}>{STATE_LABEL[s]}</span>
