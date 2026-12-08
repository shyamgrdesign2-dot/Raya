import { useLayoutEffect, useRef, useState } from 'react'
import {
  DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, MouseSensor, TouchSensor, closestCenter,
  pointerWithin, useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core'
import { Icon } from '@/components/icons'
import { HeaderStatusTag } from '@/components/patterns/card-shell'
import { PeopleStack, tintFor } from '@/components/patterns/field-extras'
import { recordPath } from '@/components/Suggestion'
import { Logo } from '@/components/ui'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { OBJECTS, display, fieldOf, getPath, optionsOf, primaryOf } from '@/crm'
import { LOGOS } from '@/logos.generated'

const statusTones = {
  Healthy: 'success', Watch: 'warning', 'At risk': 'error', New: 'info', Contacted: 'info', Qualified: 'success',
  Unqualified: 'error', Converted: 'success', Champion: 'success', Supporter: 'info', Blocker: 'error',
  Invited: 'info', Registered: 'info', Attended: 'success', Met: 'success', 'No-show': 'warning',
}
/* What each colour-coded value means (8 Dec 2026, user: "a colour alone says nothing; hovering should tell me"). Shown in a
   tooltip on the tag, with the field's own definition underneath when it adds something. */
const MEANING = {
  Healthy: 'Steady email and meeting activity in the last 90 days.',
  Watch: 'Activity has slowed. Worth a check-in soon.',
  'At risk': 'Little recent activity or a negative signal. Act now.',
  'Tier 1': 'Best fit: ICP fit 85 or more and an open deal.',
  'Tier 2': 'Good fit, worth steady attention.',
  'Tier 3': 'Weaker fit. Light touch only.',
  Champion: 'Pushes for your deal inside their company.',
  Supporter: 'Positive about the deal, but not driving it.',
  Neutral: 'No clear lean yet.',
  Blocker: 'Opposes or slows the deal. Plan around them.',
  'Changed role': 'Moved to a new role. Check they still matter to the deal.',
  New: 'Not contacted yet.',
  Contacted: 'Reached out. No qualifying answer yet.',
  Qualified: 'Fits and has a need. Ready to convert to a deal.',
  Unqualified: 'Not a fit right now.',
  Converted: 'Now a deal.',
  'Invite drafted': 'An invite waits for approval.',
  Invited: 'The invite was sent.',
  Registered: 'Signed up to attend.',
  Attended: 'Came to the event.',
  Met: 'Talked with the team at the event.',
  'No-show': 'Registered but did not come. A good follow-up target.',
}
const MONEY_MEANING = { Cost: 'What the event costs in total.', Pipeline: 'Open deal value that came from this event.' }

function Explained({ title, body, ai, children }) {
  if (!title && !body) return children
  return <Tooltip>
    <TooltipTrigger asChild><span data-record-board-explain="" tabIndex={-1}>{children}</span></TooltipTrigger>
    <TooltipContent side="top" data-record-board-tip="" data-tone={ai ? 'ai' : undefined}>
      {title && (ai ? <strong data-ai-tip-title=""><Icon name="spark" size="xs" variant="bulk" />{title}</strong> : <strong>{title}</strong>)}
      {body && <span>{body}</span>}
    </TooltipContent>
  </Tooltip>
}
const explainTag = (name, value) => ({ title: name ? `${name}: ${value}` : value, body: MEANING[value] })

const statusKeys = { company: 'raya.health', person: 'raya.stance', lead: 'Status', attendance: 'status' }
const blank = value => value == null || value === ''
const laneId = value => `value:${typeof value}:${value}`
const number = new Intl.NumberFormat()

function groupedValue(field, value) {
  if (blank(value)) return null
  return field.type === 'yesno' ? value === true || value === 'true' : value
}

function boardLanes(rows, field, allLabel) {
  if (!field) return [{ id: 'all', label: allLabel, value: null, rows }]
  const values = field.type === 'yesno' ? [true, false] : optionsOf(field).map(option => groupedValue(field, option.value))
  const groups = new Map(values.map(value => [value, []]))
  for (const row of rows) {
    const value = groupedValue(field, getPath(row, field.key))
    const group = groups.get(value)
    if (group) group.push(row)
    else groups.set(value, [row])
  }
  return [...groups].map(([value, records]) => ({ id: laneId(value), label: display(field, value) || 'Empty', value, rows: records }))
}

function cardFacts(object, row, field) {
  const visible = (key, value) => key !== field?.key && !blank(value) ? String(value) : ''
  const statusKey = statusKeys[object]
  const status = statusKey ? visible(statusKey, getPath(row, statusKey)) : ''
  if (object === 'attendance') {
    const event = display(fieldOf(object, 'event'), row.event)
    const suffix = event ? ` at ${event}` : ''
    const name = suffix && row.name?.endsWith(suffix) ? row.name.slice(0, -suffix.length) : row.name
    return { name, status, primary: visible('event', event), secondary: [row.company, visible('source', row.source)].filter(Boolean).join(' · ') || row.email }
  }
  if (object === 'company') {
    const domain = String(row.Website || '').replace(/^https?:\/\//i, '').split('/')[0]
    const employeeCount = Number(row.NumberOfEmployees)
    const staff = blank(row.NumberOfEmployees) || !Number.isFinite(employeeCount) ? '' : `${number.format(employeeCount)} ${employeeCount === 1 ? 'employee' : 'employees'}`
    return { status, primary: visible('Industry', row.Industry) || domain, secondary: [staff, row.Industry && domain].filter(Boolean).join(' · ') }
  }
  const company = object === 'person' ? visible('AccountId', display(fieldOf(object, 'AccountId'), row.AccountId)) : visible('Company', row.Company)
  const detail = object === 'person' ? visible('MailingCity', row.MailingCity) : visible('LeadSource', row.LeadSource)
  return { status, primary: visible('Title', row.Title), secondary: [company, detail].filter(Boolean).join(' · ') || row.Email }
}

function RecordBoardIdentity({ object, id, title }) {
  const company = object === 'company'
  if (object === 'event') return <span data-record-board-identity="company" aria-hidden="true"><Icon name="calendar" size="md" variant="bulk" /></span>
  return <span data-record-board-identity={company ? 'company' : 'person'} aria-hidden="true">
    {company ? Object.hasOwn(LOGOS, title) ? <Logo name={title} size={32} /> : <Icon name="building" size="md" variant="bulk" />
      : <PeopleStack people={[{ id, name: title }]} size={32} />}
  </span>
}

function RecordBoardFacts({ facts }) {
  return <>
    {facts.primary && <span data-record-board-primary-fact="" title={facts.primary}>{facts.primary}</span>}
    {(facts.secondary || facts.status) && <span data-record-board-secondary-facts="">
      {facts.secondary && <span title={facts.secondary}>{facts.secondary}</span>}
      {facts.status && <Explained {...explainTag('Status', facts.status)}><HeaderStatusTag label={facts.status} tone={statusTones[facts.status]} /></Explained>}
    </span>}
  </>
}

/* Board card body (8 Dec 2026, sixteenth review, revised the same day: "the tag, ICP fit and employees don't align; readability").
   Each object maps its fields to 3 shapes, top to bottom:
   - tags: status-like values only (health, tier, stance, lead status), tone-coded; the field the board is grouped by is left out
     because the lane already says it;
   - rows: a two-column property list, a fixed label column and a value column, so every value starts on the same edge. A value is
     a tag (industry, source), a scale (ICP fit as a meter with its number, toned 85+ success, 60+ warning, else neutral) or text
     that wraps to 2 lines before it clamps;
   - footer: under a hairline, the owner's avatar and the next step when there is one ("who does what next"), else the owner's name.
   Missing values are skipped, so a sparse record gives a short card and a full one a tall card, never an empty row. */
const fitTone = score => score >= 85 ? 'success' : score >= 60 ? 'warning' : 'neutral'
function richCard(object, row, field) {
  const skip = key => key === field?.key
  const val = key => skip(key) ? '' : getPath(row, key)
  const has = value => !blank(value)
  const ownerName = has(row.OwnerId) ? display(fieldOf(object, 'OwnerId'), row.OwnerId) : ''
  const tag = (label, tone = 'neutral', key) => has(label) ? { label: String(label), tone, name: key ? fieldOf(object, key)?.label : '' } : null
  const text = (label, value) => has(value) ? { label, kind: 'text', value: String(value) } : null
  const chip = (label, value) => has(value) ? { label, kind: 'tag', value: String(value) } : null
  const money = (label, value) => has(value) ? { label, kind: 'money', value: String(value) } : null
  if (object === 'company') {
    const domain = String(row.Website || '').replace(/^https?:\/\//i, '').split('/')[0]
    const staff = Number(row.NumberOfEmployees)
    const fit = Number(getPath(row, 'raya.fitScore'))
    return {
      sub: domain,
      tags: [tag(val('raya.health'), statusTones[val('raya.health')], 'raya.health'), tag(val('raya.tier'), 'info', 'raya.tier')].filter(Boolean),
      rows: [
        chip('Industry', val('Industry')),
        !skip('raya.fitScore') && Number.isFinite(fit) && has(getPath(row, 'raya.fitScore')) ? { label: 'ICP fit', kind: 'scale', value: fit, tone: fitTone(fit) } : null,
        Number.isFinite(staff) && has(row.NumberOfEmployees) ? text('Size', `${number.format(staff)} ${staff === 1 ? 'person' : 'people'}`) : null,
      ].filter(Boolean),
      next: has(val('raya.nextStep')) ? String(val('raya.nextStep')) : '',
      owner: ownerName,
      // Lookalike of closed-won (user, 8 Dec 2026): an AI tag on the card instead of its own saved-view tab.
      lookalike: !skip('raya.fitScore') && Number.isFinite(fit) && fit >= 85,
    }
  }
  if (object === 'person') {
    const company = has(val('AccountId')) ? display(fieldOf(object, 'AccountId'), row.AccountId) : ''
    return {
      sub: val('Title') ? String(val('Title')) : '',
      tags: [tag(val('raya.stance'), statusTones[val('raya.stance')], 'raya.stance')].filter(Boolean),
      rows: [text('Company', company), text('City', val('MailingCity')), text('Email', row.Email)].filter(Boolean),
      owner: ownerName,
    }
  }
  if (object === 'event') {
    const when = has(row.date) ? display(fieldOf(object, 'date'), row.date) : ''
    return {
      sub: [when, row.city].filter(Boolean).join(' · '),
      tags: [],
      rows: [money('Cost', has(row.cost) ? display(fieldOf(object, 'cost'), row.cost) : ''), text('Invited', row.invited || ''),
        text('Booth leads', row.leads || ''), text('Meetings', row.meetings || ''),
        money('Pipeline', row.pipeline ? display(fieldOf(object, 'cost'), row.pipeline) : '')].filter(Boolean),
      next: Array.isArray(row._next) ? row._next[0] : '',
      owner: '',
    }
  }
  if (object === 'lead') {
    return {
      sub: val('Title') ? String(val('Title')) : '',
      tags: [tag(val('Status'), statusTones[val('Status')], 'Status')].filter(Boolean),
      rows: [text('Company', val('Company')), chip('Source', val('LeadSource')), text('Email', row.Email)].filter(Boolean),
      owner: ownerName,
    }
  }
  return null
}

function RecordBoardRow({ item }) {
  if (item.kind === 'tag') return <HeaderStatusTag label={item.value} tone="neutral" />
  if (item.kind === 'money') return <Explained title={`${item.label}: ${item.value}`} body={MONEY_MEANING[item.label]}><span data-record-board-money="">{item.value}</span></Explained>
  if (item.kind === 'scale') return <Explained ai title={`${item.label}: ${item.value} of 100`}
    body={`${item.tone === 'success' ? 'Strong fit.' : item.tone === 'warning' ? 'Partial fit.' : 'Weak fit.'} 85 and up is strong (green), 60 to 84 partial (amber), below 60 weak.`}>
    <span data-record-board-scale="" data-tone={item.tone}>
    <span data-record-board-scale-track="" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.value} aria-label={item.label}>
      <span ref={node => node?.style.setProperty('--fill', `${Math.max(0, Math.min(100, item.value))}%`)} />
    </span>
    <b>{item.value}</b>
  </span></Explained>
  return <span data-record-board-row-text="" title={item.value}>{item.value}</span>
}

// Lookalike (user, 8 Dec 2026): sits beside the name so it is seen first; hover or focus explains it in the AI tooltip.
const LookalikeTag = () => <Explained ai title="Lookalike of closed-won" body="Raya scored this company 85 or more on ICP fit, against the companies you have won. Check it before you act on it.">
  <span data-record-board-lookalike=""><Icon name="spark" size="xs" variant="bulk" />Lookalike</span></Explained>

function RecordBoardBody({ rich }) {
  return <>
    {!!rich.tags.length && <span data-record-board-tags="">
      {rich.tags.map(item => <Explained key={item.label} {...explainTag(item.name, item.label)}><HeaderStatusTag label={item.label} tone={item.tone} /></Explained>)}
    </span>}
    {!!rich.rows.length && <dl data-record-board-rows="">
      {rich.rows.map(item => <div key={item.label} data-kind={item.kind}><dt>{item.label}</dt><dd><RecordBoardRow item={item} /></dd></div>)}
    </dl>}
    {(rich.owner || rich.next) && <span data-record-board-footer="" data-next={rich.next ? '' : undefined}>
      {rich.owner && <i className="crm-field-avatar" data-person-tint={tintFor(rich.owner)} title={`Owner: ${rich.owner}`} aria-label={`Owner: ${rich.owner}`}>{initialsOf(rich.owner)}</i>}
      {rich.next ? <span data-record-board-next="" title={`Next step: ${rich.next}`}><small>Next step</small><span>{rich.next}</span></span>
        : <span data-record-board-owner-name="">{rich.owner}</span>}
      <Icon name="right" size="sm" />
    </span>}
  </>
}
const initialsOf = name => String(name).trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] ?? '').join('').toLocaleUpperCase()

function RecordBoardCard({ item, lane, destinations, draggable, checked, onOpen, onOpenFull, onSelect, onMove }) {
  const { row, object, title, facts } = item
  const rich = item.rich
  const [open, setOpen] = useState(false)
  const action = useRef(null)
  const grab = useDraggable({ id: row.Id, data: { item, lane }, disabled: !draggable })
  const href = '#' + recordPath(object, row.Id)
  const openRecord = event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    if (!grab.isDragging) onOpen(row.Id, event)
  }
  function keys(event) {
    if (event.defaultPrevented) return
    if (grab.isDragging) {
      if (['ArrowLeft', 'ArrowRight', 'Enter', 'Space'].includes(event.code)) event.preventDefault()
      return
    }
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      ;(onOpenFull || onOpen)(row.Id)
    } else if (!event.metaKey && !event.ctrlKey && !event.altKey) {
      const key = event.key.toLowerCase()
      if (key === 'm' && draggable && !event.repeat) grab.listeners?.onKeyDown?.(event)
      else if (key === '.' || (key === 'm' && destinations.length)) {
        event.preventDefault()
        action.current?.focus()
        setOpen(true)
      } else if (key === ' ' || key === 'o') {
        event.preventDefault()
        onOpen(row.Id, event)
      } else if (key === 'x' && onSelect) {
        event.preventDefault()
        onSelect(row.Id)
      }
    }
  }
  function startPointer(event) {
    if (!draggable || !event.currentTarget.contains(event.target) || event.target.closest('button')) return
    if (event.type === 'touchstart') grab.listeners?.onTouchStart?.(event)
    else grab.listeners?.onMouseDown?.(event)
  }

  return <li ref={grab.setNodeRef} data-record-board-card="" data-selected={checked || undefined} data-dragging={grab.isDragging || undefined}
    data-draggable={draggable || undefined} onMouseDown={startPointer} onTouchStart={startPointer}>
    <div data-record-board-card-top="" data-rich={rich ? '' : undefined}>
      <a ref={grab.setActivatorNodeRef} href={href} data-record-board-link={row.Id} draggable={false} title={title}
        aria-keyshortcuts={draggable ? 'M' : undefined} aria-describedby={draggable ? grab.attributes['aria-describedby'] : undefined}
        onClick={openRecord} onKeyDown={keys}>
        <RecordBoardIdentity object={object} id={row.Id} title={facts.name || title} />
        {item.rich ? <span data-record-board-name="">
          <span data-record-board-name-line=""><span>{facts.name || title}</span>{item.rich.lookalike && <LookalikeTag />}</span>
          {item.rich.sub && <small title={item.rich.sub}>{item.rich.sub}</small>}
        </span> : <span>{facts.name || title}</span>}
      </a>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild><Button ref={action} type="button" size="icon-sm" variant="ghost" aria-label={`Actions for ${title}`}>
          <Icon name="more" size="sm" variant="bold" />
        </Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild variant="action"><a href={href} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
            event.preventDefault()
            ;(onOpenFull || onOpen)(row.Id)
          }}>Open record <Icon name="right" size="sm" /></a></DropdownMenuItem>
          {onSelect && <DropdownMenuItem onSelect={() => onSelect(row.Id)}>{checked ? 'Deselect record' : 'Select record'}</DropdownMenuItem>}
          {!!destinations.length && <>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
              <DropdownMenuSubContent data-record-board-moves="">
                {destinations.map(target => <DropdownMenuItem key={target.id} onSelect={() => onMove(row, target.value)}>{target.label}</DropdownMenuItem>)}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </>}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    {item.rich ? <RecordBoardBody rich={item.rich} /> : <RecordBoardFacts facts={facts} />}
  </li>
}

function RecordBoardLane({ lane, grouped, collapsed, onCollapse, empty, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: lane.id, data: { lane }, disabled: !grouped })
  const trigger = useRef(null)
  const toggle = () => { onCollapse(); requestAnimationFrame(() => trigger.current?.focus()) }
  const count = lane.rows.length
  const label = `${lane.label}, ${count} ${count === 1 ? 'record' : 'records'}`
  return <section ref={setNodeRef} data-record-board-lane={lane.id} data-collapsed={collapsed || undefined} data-drop-target={isOver || undefined} aria-label={label}>
    {collapsed ? <button type="button" ref={trigger} data-record-board-strip="" aria-label={`Expand ${label}`} onClick={toggle}>
      <span>{lane.label}</span><span data-record-board-count="">{count}</span>
    </button> : <>
      <div data-record-board-lane-header="">
        <h2>{lane.label}</h2><span data-record-board-count="" title={`${count} ${count === 1 ? 'record' : 'records'}`}>{count}</span>
        {grouped && <DropdownMenu>
          <DropdownMenuTrigger asChild><Button ref={trigger} type="button" size="icon-sm" variant="ghost" aria-label={`Options for ${lane.label}`}>
            <Icon name="more" size="sm" variant="bold" />
          </Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end"><DropdownMenuItem onSelect={toggle}>Collapse column</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>}
      </div>
      <ul data-record-board-cards="">
        {children}
        {/* Empty lane (8 Dec 2026, user: "very plain"): the object's icon on a tonal tile, what is missing, and what to do. */}
        {!count && <li data-record-board-empty="">
          <span data-record-board-empty-icon="" aria-hidden="true"><Icon name={empty?.icon || 'file'} size="md" variant="bulk" /></span>
          <strong>{empty?.title || 'Nothing here yet'}</strong>
          {empty?.hint && <span>{empty.hint}</span>}
        </li>}
      </ul>
    </>}
  </section>
}

export function RecordsBoard({ object, rows, field, onMove, onOpen, onOpenFull, selected, onSelect, locked = false }) {
  const [active, setActive] = useState(null)
  const [collapsed, setCollapsed] = useState({})
  const board = useRef(null)
  const meta = OBJECTS[object]
  const primary = primaryOf(object)
  const lanes = boardLanes(rows, field, `All ${meta.label.toLowerCase()}`)
  const grouped = Boolean(field)
  const moveLanes = grouped && !lanes.some(lane => lane.value === null) ? [...lanes, { id: laneId(null), label: 'Empty', value: null }] : lanes
  const groupKey = field?.key
  useLayoutEffect(() => {
    const scroller = board.current
    if (object !== 'attendance' || !groupKey || !scroller) return
    scroller.scrollLeft = 0
    const firstLane = scroller.querySelector('[data-record-board-card]')?.closest('[data-record-board-lane]')
    if (!firstLane) return
    const viewport = scroller.getBoundingClientRect()
    const first = firstLane.getBoundingClientRect()
    if (first.left + first.width / 2 > viewport.right) scroller.scrollLeft = first.left - viewport.left
  }, [object, groupKey])
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 7 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 7 } }),
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ['KeyM'], cancel: ['Escape'], end: ['Enter', 'Space'] }, scrollBehavior: 'auto',
      coordinateGetter(event, { context }) {
        const direction = event.code === 'ArrowLeft' ? -1 : event.code === 'ArrowRight' ? 1 : 0
        if (!direction) return
        event.preventDefault()
        const origin = context.over?.id || context.active?.data.current?.lane.id
        const next = lanes[lanes.findIndex(lane => lane.id === origin) + direction]
        const rect = next && context.droppableRects.get(next.id)
        if (!rect || !context.collisionRect) return
        return { x: rect.left + (rect.width - context.collisionRect.width) / 2, y: rect.top + rect.height / 2 - context.collisionRect.height / 2 }
      },
    }),
  )
  function move(row, value) {
    if (!field || groupedValue(field, getPath(row, field.key)) === value || onMove(row, field, value) === false) return
    requestAnimationFrame(() => {
      const card = board.current?.querySelector(`[data-record-board-link="${CSS.escape(String(row.Id))}"]`)
      const target = board.current?.querySelector(`[data-record-board-lane="${CSS.escape(laneId(value))}"]`)
      if (!document.querySelector('[role="dialog"],[role="alertdialog"]')) (card || target?.querySelector('[data-record-board-strip]'))?.focus()
    })
  }
  const destination = entry => entry?.data.current?.lane.label
  const accessibility = {
    screenReaderInstructions: { draggable: 'Press M to move a record. Use Left or Right to choose a column, Enter to drop, or Escape to cancel.' },
    announcements: {
      onDragStart: ({ active }) => `Picked up ${active.data.current.item.title}.`,
      onDragOver: ({ over }) => destination(over) && `Over ${destination(over)}.`,
      onDragEnd: ({ active, over }) => destination(over) && active.data.current.lane.id !== over.id ? `Move requested to ${destination(over)}.` : 'Record remains in its column.',
      onDragCancel: () => 'Move cancelled.',
    },
  }
  return <DndContext id={`${object}-records-board`} sensors={sensors} accessibility={accessibility}
    measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
    collisionDetection={args => args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)}
    onDragStart={({ active }) => setActive(active.data.current.item)} onDragCancel={() => setActive(null)}
    onDragEnd={({ active, over }) => {
      setActive(null)
      if (over) move(active.data.current.item.row, over.data.current.lane.value)
    }}>
    <div ref={board} data-records-board={grouped ? 'grouped' : 'all'} role="region" tabIndex={0}
      aria-label={grouped ? `Board grouped by ${field.label}` : `${meta.label} board`}>
      {lanes.map(lane => {
        const key = `${field?.key}:${lane.id}`
        const destinations = grouped && !locked ? moveLanes.filter(target => target.id !== lane.id) : []
        const noun = meta.label.toLowerCase()
        const empty = {
          icon: meta.icon,
          title: grouped ? `No ${noun} in ${lane.label}` : `No ${noun} yet`,
          hint: grouped && !locked && lanes.length > 1 ? `Drag a card here to move it to ${lane.label}.` : grouped ? 'They show here when they reach this stage.' : undefined,
        }
        return <RecordBoardLane key={key} lane={lane} grouped={grouped} collapsed={collapsed[key]} empty={empty}
          onCollapse={() => setCollapsed(previous => ({ ...previous, [key]: !previous[key] }))}>
          {lane.rows.map(row => <RecordBoardCard key={row.Id} lane={lane} destinations={destinations}
            item={{ row, object, title: String(getPath(row, primary.key) || `Untitled ${meta.one.toLowerCase()}`), facts: cardFacts(object, row, field), rich: richCard(object, row, field) }}
            draggable={grouped && !locked && lanes.length > 1} checked={selected?.has(row.Id)}
            onOpen={onOpen} onOpenFull={onOpenFull} onMove={move} onSelect={onSelect} />)}
        </RecordBoardLane>
      })}
    </div>
    <DragOverlay dropAnimation={null}>
      {active && <div data-record-board-card="" data-record-board-preview="" aria-hidden="true">
        <div data-record-board-preview-title=""><RecordBoardIdentity object={object} id={active.row.Id} title={active.facts.name || active.title} />{active.facts.name || active.title}</div>
        <RecordBoardFacts facts={active.facts} />
      </div>}
    </DragOverlay>
  </DndContext>
}
