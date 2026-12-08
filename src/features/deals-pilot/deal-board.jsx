import { useEffect, useRef, useState } from 'react'
import {
  DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, MouseSensor, TouchSensor, closestCenter,
  pointerWithin, useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core'
import { Icon } from '@/components/icons'
import { PeopleStack } from '@/components/patterns/field-extras'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { recordPath } from '@/components/Suggestion'
import { CardLead, usePressSelect } from '@/features/records-board/card-select'
import { OBJECTS, display, getPath, optionsOf, primaryOf } from '@/crm'
import { CLOSED_LOST, CLOSED_WON, STAGES } from '@/data'
import { fmtMoney, fmtMoneyShort } from '@/locale'
import { LOGOS } from '@/logos.generated'

const stageId = value => `stage:${value ?? ''}`
const isClosed = (field, value) => field.key === 'StageName' && (value === CLOSED_WON || value === CLOSED_LOST)
const labeledStage = (field, value) => display(field, value) || 'No stage'
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

function cardDetails(row, fields, primary) {
  const label = String(getPath(row, primary.key) || 'Untitled deal')
  const company = display(fields.company, row.AccountId)
  const suffix = company && label.startsWith(company) ? label.slice(company.length) : ''
  const shortTitle = /^\s*[,|:/-]/.test(suffix) ? suffix.replace(/^[\s,|:/-]+/, '') : ''
  const closeDate = row.CloseDate ? new Date(`${row.CloseDate}T00:00:00`) : null
  return {
    label, name: shortTitle || label, company,
    amount: row.Amount == null || row.Amount === '' ? '' : fmtMoney(row.Amount),
    close: closeDate && Number.isFinite(+closeDate) ? dateFormat.format(closeDate) : row.CloseDate,
    due: dueOf(closeDate),
    owner: display(fields.owner, row.OwnerId),
  }
}

/* Close-date urgency (Dec 2026 review): past and open reads red, within 30 days amber, later stays neutral.
   8 Dec 2026 (user): the colour alone says nothing, so hovering the date says what it means and what to do. */
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
function dueOf(date) {
  if (!date || !Number.isFinite(+date)) return null
  const days = Math.round((date - new Date().setHours(0, 0, 0, 0)) / 864e5)
  if (days < 0) return { tone: 'error', words: `Overdue by ${plural(-days, 'day')}`, why: 'The expected close date has passed and the deal is still open. Move the date or update the stage.' }
  if (days <= 30) return { tone: 'warning', words: days === 0 ? 'Closes today' : `Closes in ${plural(days, 'day')}`, why: 'Within 30 days of the expected close. Check the next step is booked.' }
  return { tone: 'neutral', words: `Closes in ${plural(days, 'day')}`, why: '' }
}

/* The company tile: its logo when we have one, else its initial on a tonal tile. A building glyph on a dark grey tile was invisible
   in dark mode (Dec 2026 review). */
function CompanyMark({ name }) {
  const logo = LOGOS[name]
  return <span data-deal-company-mark="" data-logo={logo ? '' : undefined} aria-hidden="true">
    {logo ? <img src={logo.src} alt="" /> : (Array.from(name.trim())[0] || '?').toLocaleUpperCase()}
  </span>
}

function CardFacts({ info, row }) {
  return <>
    {info.company && <div data-deal-company="">
      <CompanyMark name={info.company} />
      <span title={info.company}>{info.company}</span>
    </div>}
    {(info.amount || info.close || info.owner) && <div data-deal-card-facts="">
      {info.amount ? <span data-deal-card-money="">{info.amount}</span> : <span data-deal-card-money="" data-empty="">No amount</span>}
      {info.close && <Tooltip>
        <TooltipTrigger asChild><time dateTime={row.CloseDate} data-deal-due={info.due?.tone} tabIndex={-1}
          aria-label={`Expected close ${info.close}${info.due ? `. ${info.due.words}` : ''}`}>
          <Icon name="calendar" size="xs" variant={info.due && info.due.tone !== 'neutral' ? 'bulk' : 'linear'} />{info.close}
        </time></TooltipTrigger>
        <TooltipContent side="top" data-deal-due-tip="">
          <strong>Expected close {info.close}</strong>
          {info.due && <span>{info.due.words}.{info.due.why ? ` ${info.due.why}` : ''}</span>}
        </TooltipContent>
      </Tooltip>}
      {info.owner && <Tooltip>
        <TooltipTrigger asChild><span data-deal-card-owner="" tabIndex={-1} aria-label={`Owner: ${info.owner}`}>
          <PeopleStack people={[{ id: row.OwnerId, name: info.owner }]} size={24} />
        </span></TooltipTrigger>
        <TooltipContent side="top">Owner: {info.owner}</TooltipContent>
      </Tooltip>}
    </div>}
  </>
}

function DealCard({ row, object, fields, primary, column, onOpen, onOpenFull, selected, selecting, onSelect }) {
  const info = cardDetails(row, fields, primary)
  const press = usePressSelect(onSelect ? () => onSelect(row.Id) : null)
  const { attributes, isDragging, listeners, setNodeRef, setActivatorNodeRef } = useDraggable({
    id: row.Id,
    data: { row, column, label: info.label },
  })
  const href = '#' + recordPath(object, row.Id)
  const startPointer = event => {
    if (event.type === 'mousedown') press.onMouseDown(event)
    if (event.target.closest('button')) return
    if (event.type === 'touchstart') listeners?.onTouchStart?.(event)
    else listeners?.onMouseDown?.(event)
  }

  function keys(event) {
    if (event.defaultPrevented) return
    if (isDragging) {
      if (['ArrowLeft', 'ArrowRight', 'Enter', 'Space'].includes(event.code)) event.preventDefault()
      return
    }
    if (event.code === 'KeyM' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.repeat) {
      listeners?.onKeyDown?.(event)
      return
    }
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      ;(onOpenFull || onOpen)(row.Id)
    } else if (event.key === ' ' || event.key.toLowerCase() === 'o') {
      event.preventDefault()
      onOpen(row.Id, event)
    } else if (event.key.toLowerCase() === 'x' && onSelect) {
      event.preventDefault()
      onSelect(row.Id)
    }
  }

  /* The whole card is the target (Dec 2026 review): 1 click opens the side panel, a double click opens the full record. Buttons,
     menus and the owner tooltip inside keep their own clicks. */
  const fromControl = event => event.target.closest('button,[role="menuitem"],[data-deal-card-owner]')
  return <li ref={setNodeRef} className="record-board-card" data-deal-card="" data-moving={isDragging ? 'true' : undefined}
    data-selected={selected ? 'true' : undefined} data-selecting={selecting ? 'true' : undefined} onMouseDown={startPointer} onTouchStart={startPointer}
    onClick={event => {
      if (press.swallowClick(event)) return
      if (selecting && onSelect && !fromControl(event) && !event.target.closest('a')) { onSelect(row.Id); return }
      if (isDragging || fromControl(event) || event.target.closest('a') || event.metaKey || event.ctrlKey || event.shiftKey) return
      onOpen(row.Id, event)
    }}
    onDoubleClick={event => {
      if (fromControl(event)) return
      event.preventDefault()
      ;(onOpenFull || onOpen)(row.Id)
    }}>
    <div data-deal-card-top="">
      <CardLead label={info.label} selected={selected} onSelect={onSelect ? () => onSelect(row.Id) : null} draggable />
      <a ref={setActivatorNodeRef} href={href} draggable={false} className="record-board-title" title={info.label}
        data-deal-card-link={row.Id} aria-keyshortcuts="M" aria-describedby={attributes['aria-describedby']}
        onKeyDown={keys} onClick={event => {
          if (press.swallowClick(event)) return
          if (selecting && onSelect) { event.preventDefault(); event.stopPropagation(); onSelect(row.Id); return }
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || isDragging) return
          event.preventDefault()
          onOpen(row.Id, event)
        }}>{info.name}</a>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="icon-sm" variant="ghost" aria-label={`Actions for ${info.label}`}>
            <Icon name="more" variant="bold" size="sm" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {/* Card menu (user, 8 Dec 2026): open and select only, each with its icon. Stage moves are a drag (the grip) or M, not a list. */}
          <DropdownMenuItem onSelect={() => onOpen(row.Id)}><Icon name="sidebar" size="sm" variant="bulk" />Open in side panel</DropdownMenuItem>
          <DropdownMenuItem asChild><a href={href} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
            event.preventDefault()
            ;(onOpenFull || onOpen)(row.Id)
          }}><Icon name="expand" size="sm" variant="bulk" />Open full record</a></DropdownMenuItem>
          {onSelect && <><DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onSelect(row.Id)}><Icon name="checkCircle" size="sm" variant={selected ? 'bold' : 'bulk'} />{selected ? 'Deselect' : 'Select'}</DropdownMenuItem></>}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <CardFacts info={info} row={row} />
  </li>
}

function DealLane({ column, field, rows, collapsed, onToggle, onAdd, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { column } })
  const action = useRef(null)
  function toggle() {
    onToggle()
    requestAnimationFrame(() => action.current?.focus())
  }
  const total = rows.reduce((sum, row) => sum + (Number(row.Amount) || 0), 0)
  const countAndTotal = <><span data-deal-lane-count="">{rows.length}</span>
    <span data-deal-lane-sum="" title={fmtMoney(total)}>{fmtMoneyShort(total)}</span></>
  // 8 Dec 2026 (user): no stage dot before the lane name; the title and count say enough.
  const title = <span data-deal-lane-title="">{column.label}</span>

  return <section ref={setNodeRef} className="record-board-col" data-deal-lane={column.label}
    data-collapsed={collapsed ? 'true' : undefined} data-over={isOver ? 'true' : undefined} aria-label={`${column.label}, ${rows.length} deals`}>
    {collapsed ? <button type="button" data-deal-lane-strip="" aria-expanded="false" aria-label={`Expand ${column.label}, ${rows.length} deals`} ref={action} onClick={toggle}>
      {title}{countAndTotal}
    </button> : <>
      <div data-deal-lane-heading="">
        <h2>{title}{countAndTotal}</h2>
        {onAdd && <Tooltip>
          <TooltipTrigger asChild><Button type="button" size="icon-sm" variant="ghost" aria-label={`New deal in ${column.label}`} data-deal-lane-add=""
            onClick={() => onAdd(column.value)}><Icon name="plus" size="sm" /></Button></TooltipTrigger>
          <TooltipContent side="top">New deal in {column.label}</TooltipContent>
        </Tooltip>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" ref={action} size="icon-sm" variant="ghost" aria-label={`Options for ${column.label}`}>
            <Icon name="more" variant="bold" size="sm" />
          </Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onAdd && <DropdownMenuItem variant="action" onSelect={() => onAdd(column.value)}><Icon name="plus" size="sm" />New deal</DropdownMenuItem>}
            <DropdownMenuItem onSelect={toggle}>Collapse column</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ul className="record-board-list" data-deal-lane-list="">
        {children}
        {rows.length === 0 && <li data-deal-lane-empty="">No deals in {column.label}</li>}
      </ul>
    </>}
  </section>
}

export function DealBoard({ object, rows, field, onMove, onOpen, onOpenFull, onAdd, selected, onSelect }) {
  const [active, setActive] = useState(null)
  const [collapsed, setCollapsed] = useState({})
  const board = useRef(null)
  /* The board fills the rest of the screen (Dec 2026 review), like the table: lanes scroll inside, their headers with the count
     and sum stay pinned. --deal-board-top is where the board starts on the page. */
  useEffect(() => {
    const node = board.current
    if (!node) return
    const place = () => {
      const scroller = node.closest('#main') || document.scrollingElement
      const top = node.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + scroller.getBoundingClientRect().top
      node.style.setProperty('--deal-board-top', Math.round(top) + 'px')
    }
    place()
    const observer = new ResizeObserver(place)
    if (node.parentElement) observer.observe(node.parentElement)
    window.addEventListener('resize', place)
    return () => { observer.disconnect(); window.removeEventListener('resize', place) }
  }, [])
  const defaults = optionsOf(field).map(option => option.value)
  const values = [...new Set([...defaults, ...rows.map(row => getPath(row, field.key) || null)])]
  const columns = values.map(value => ({ value, id: stageId(value), label: labeledStage(field, value) }))
  const primary = primaryOf(object)
  const fields = {
    company: OBJECTS.deal.fields.find(item => item.key === 'AccountId'),
    owner: OBJECTS.deal.fields.find(item => item.key === 'OwnerId'),
  }

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 7 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 7 } }),
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ['KeyM'], cancel: ['Escape'], end: ['Enter', 'Space'] }, scrollBehavior: 'auto',
      coordinateGetter(event, { context }) {
        const direction = event.code === 'ArrowLeft' ? -1 : event.code === 'ArrowRight' ? 1 : 0
        if (!direction) return
        event.preventDefault()
        const from = context.over?.id || context.active?.data.current?.column.id
        const index = columns.findIndex(column => column.id === from)
        const target = columns[index + direction]
        const rect = target && context.droppableRects.get(target.id)
        if (!rect || !context.collisionRect) return
        return { x: rect.left + (rect.width - context.collisionRect.width) / 2, y: context.collisionRect.top }
      },
    }),
  )

  function toggle(column) {
    const key = `${field.key}:${column.id}`
    setCollapsed(previous => ({ ...previous, [key]: !(previous[key] ?? isClosed(field, column.value)) }))
  }

  function move(row, value) {
    if ((getPath(row, field.key) || null) === value) return
    if (onMove(row, field, value) === false) return
    const target = columns.find(column => column.value === value)
    requestAnimationFrame(() => {
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      const card = board.current?.querySelector(`[data-deal-card-link="${CSS.escape(String(row.Id))}"]`)
      const strip = target && [...(board.current?.querySelectorAll('[data-deal-lane]') || [])]
        .find(lane => lane.dataset.dealLane === target.label)?.querySelector('[data-deal-lane-strip]')
      ;(card || strip)?.focus()
    })
  }

  const activeInfo = active ? cardDetails(active, fields, primary) : null
  const getColumn = entry => entry?.data.current?.column.label
  const screenReaderInstructions = {
    draggable: 'Press M to move a deal. Use Left and Right to change stages, Enter to drop, or Escape to cancel.',
  }
  const announcements = {
    onDragStart: ({ active }) => `Picked up ${active.data.current?.label || 'deal'}.`,
    onDragOver: ({ over }) => getColumn(over) ? `Over ${getColumn(over)}.` : undefined,
    onDragEnd: ({ active, over }) => getColumn(over) && active.data.current?.column.id !== over.id
      ? `Move requested to ${getColumn(over)}.` : 'Deal remains in its stage.',
    onDragCancel: () => 'Move cancelled.',
  }

  return <DndContext id="deals-board" sensors={sensors} accessibility={{ announcements, screenReaderInstructions }}
    measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
    collisionDetection={args => args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)}
    onDragStart={({ active }) => setActive(active.data.current?.row || null)} onDragCancel={() => setActive(null)}
    onDragEnd={({ active, over }) => {
      setActive(null)
      const row = active.data.current?.row
      const column = over?.data.current?.column
      if (row && column) move(row, column.value)
    }}>
    <div ref={board} className="record-board" data-deal-board="" role="region" aria-label={`Board grouped by ${field.label}`}>
      {columns.map(column => {
        const laneRows = rows.filter(row => (getPath(row, field.key) || null) === column.value)
        return <DealLane key={column.id} column={column} field={field} rows={laneRows}
          collapsed={collapsed[`${field.key}:${column.id}`] ?? isClosed(field, column.value)}
          onToggle={() => toggle(column)} onAdd={field.key === 'StageName' && STAGES.includes(column.value) ? onAdd : undefined}>
          {laneRows.map(row => <DealCard key={row.Id} row={row} object={object} fields={fields} primary={primary}
            column={column} onOpen={onOpen} onOpenFull={onOpenFull}
            selected={selected?.has(row.Id)} selecting={!!selected?.size} onSelect={onSelect} />)}
        </DealLane>
      })}
    </div>
    <DragOverlay dropAnimation={null}>
      {active && <div className="record-board-card" data-deal-card="" data-deal-drag-preview="" aria-hidden="true">
        <div className="record-board-title">{activeInfo.name}</div>
        <CardFacts info={activeInfo} row={active} />
      </div>}
    </DragOverlay>
  </DndContext>
}
