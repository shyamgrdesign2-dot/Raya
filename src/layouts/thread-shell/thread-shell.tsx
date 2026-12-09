/* Thread shell (9 Dec 2026, docs/chat-first-shell-plan.md): the chat-first shell that replaces app-shell.tsx.
   Claude / Codex anatomy: a quiet sidebar (New thread, Search, places, Running, Threads by day, profile), the thread or object in
   the middle, the side chat docked right when an object is open. The old shell stays behind ?shell=legacy until this covers it. */
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react'
import {
  Blocks, Box, Building2, CalendarDays, ChevronRight, Database, FolderClosed, Handshake, Inbox, LayoutGrid, Loader2, Menu, MoreHorizontal,
  PanelLeft, Pencil, Search, SquarePen, Ticket, Trash2, UserPlus, Users, X,
} from '@/components/icons'
import type { LineIcon as LucideIcon } from '@/components/icons'
import { RayaThemeScope } from '@/app/providers/raya-theme-provider'
import { BrandMark, Icon as SetIcon } from '@/components/icons'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CanvasPanel } from './canvas'
import './thread-shell.css'

export interface ShellThread {
  id: string
  title?: string
  createdAt?: number | string
  pending?: boolean
  /** 'onboarding' pins the thread at the top of the list (plan A). */
  kind?: string
  /** A small lead before the title, such as the setup ring. */
  lead?: ReactNode
  /** Quiet text after the title, such as "2 of 4". */
  meta?: string
}

export interface ThreadShellProps {
  path: string
  onNavigate: (path: string) => void
  onSearch: () => void
  onInbox?: (trigger: HTMLElement) => void
  inboxCount?: number
  threads: readonly ShellThread[]
  onRenameThread?: (id: string, title: string) => void
  onDeleteThread?: (id: string) => void
  onPinThread?: (id: string, pinned: boolean) => void
  userMenu?: ReactNode
  /** Setup progress shown as a strip on top of the profile footer while setup is open (rail: the ring alone). */
  setup?: { done: number; total: number; ring: ReactNode; onOpen: () => void }
  /** Raya on your phone (client, seventh session): a quiet footer strip above Getting started. */
  phone?: ReactNode
  /** Custom objects shown in the Records group after the built-in ones (plan E). */
  customRecords?: readonly RecordPlace[]
  banner?: ReactNode
  askPanel?: ReactNode
  /** Plan L: opens the chat column beside the current page (the "Ask Raya" button, top right). Leave out where asking is the page. */
  onAsk?: () => void
  /** True while the chat column is open (the page sits to its right). */
  askOpen?: boolean
  /** Canvas beside a thread (an artifact or a file opened from a card), shown to the right of the chat. */
  canvas?: ReactNode
  children: ReactNode
}

// Plan L chat column width: 420px by default, 360px at least, remembered per browser.
const ASK_KEY = 'raya_ask_width', ASK_MIN = 360, ASK_MAX = 720
const readAskWidth = () => { try { const v = Number(localStorage.getItem(ASK_KEY)); return v >= ASK_MIN && v <= ASK_MAX ? v : 420 } catch { return 420 } }

interface Place { id: string; label: string; icon: LucideIcon; href: string; match: readonly string[] }

export interface RecordPlace { id: string; label: string; href: string; icon?: LucideIcon; match?: readonly string[] }

// The places a thread reads from or writes to. Records is its own collapsible group below them (plan E).
const PLACES: readonly Place[] = [
  { id: 'projects', label: 'Projects', icon: FolderClosed, href: '/projects', match: ['/projects'] },
  { id: 'artifacts', label: 'Artifacts', icon: LayoutGrid, href: '/apps', match: ['/apps', '/artifacts', '/reports', '/dashboards'] },
  { id: 'plugins', label: 'Connectors', icon: Blocks, href: '/connectors', match: ['/connectors', '/agents', '/automations', '/knowledge', '/skills'] },
]

/* Records cluster (plan E, review call 9 Dec 2026): one Records entry that opens Deals, Companies, People, Leads, Meetings, Events and
   any custom object. Companies, People and Leads share the /accounts page (its ?tab picks the list), so a row's tab is part of its match. */
const RECORDS: readonly RecordPlace[] = [
  { id: 'deals', label: 'Deals', icon: Handshake, href: '/pipeline', match: ['/crm/deals', '/deals', '/opportunities'] },
  { id: 'companies', label: 'Companies', icon: Building2, href: '/accounts', match: ['/crm/companies', '/companies', '/customers'] },
  { id: 'people', label: 'People', icon: Users, href: '/accounts?tab=people', match: ['/crm/people', '/contacts', '/people'] },
  { id: 'leads', label: 'Leads', icon: UserPlus, href: '/accounts?tab=leads', match: ['/crm/leads'] },
  { id: 'meetings', label: 'Meetings', icon: CalendarDays, href: '/meetings', match: [] },
  { id: 'events', label: 'Events', icon: Ticket, href: '/events', match: ['/crm/events'] },
]
const RECORDS_KEY = 'raya:thread-shell:records'

function readRecordsOpen() {
  try { return localStorage.getItem(RECORDS_KEY) === 'open' } catch { return false }
}

// A row is current when its page and tab match (the first tab of a page has no ?tab, so "deals" on /pipeline is the same as none).
function recordActive(path: string, item: RecordPlace) {
  const [hrefPath, hrefQuery = ''] = item.href.split('?')
  const tab = (value: string | null) => !value || value === item.id ? '' : value
  const current = pathOnly(path)
  const query = new URLSearchParams(path.replace(/^#/, '').split('?')[1] ?? '')
  if (current === hrefPath && tab(query.get('tab')) === tab(new URLSearchParams(hrefQuery).get('tab'))) return true
  return matches(path, item.match ?? [])
}

const STORAGE_KEY = 'raya:thread-shell:v1'
const mac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)

function readOpen() {
  try { return localStorage.getItem(STORAGE_KEY) !== 'closed' } catch { return true }
}

function routeClick(event: MouseEvent<HTMLAnchorElement>, go: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  go()
}

function pathOnly(path: string) {
  return (path.replace(/^#/, '').split('?')[0].replace(/\/$/, '')) || '/'
}

function matches(path: string, prefixes: readonly string[]) {
  const current = pathOnly(path)
  return prefixes.some(prefix => current === prefix || current.startsWith(prefix + '/'))
}

// Threads by day, like Claude's recents: Today, Yesterday, Previous 7 days, Previous 30 days, Older.
function groupByDay(threads: readonly ShellThread[]) {
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0)
  const day = 86_400_000
  const buckets: [string, ShellThread[]][] = [['Today', []], ['Yesterday', []], ['Previous 7 days', []], ['Previous 30 days', []], ['Older', []]]
  for (const thread of threads) {
    const at = thread.createdAt ? new Date(thread.createdAt).getTime() : Date.now()
    const index = at >= startOfToday.getTime() ? 0 : at >= startOfToday.getTime() - day ? 1
      : at >= startOfToday.getTime() - 7 * day ? 2 : at >= startOfToday.getTime() - 30 * day ? 3 : 4
    buckets[index][1].push(thread)
  }
  return buckets.filter(([, items]) => items.length)
}

function focusNext(event: KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
  const origin = event.target
  if (!(origin instanceof HTMLElement) || !origin.matches('[data-ts-row]')) return
  const rows = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-ts-row]'))
  const at = rows.indexOf(origin)
  const next = rows[event.key === 'ArrowDown' ? Math.min(rows.length - 1, at + 1) : Math.max(0, at - 1)]
  if (!next) return
  event.preventDefault()
  next.focus()
}

function Row({ icon: RowIcon, label, href, active, onGo, trailing, title }: {
  icon: LucideIcon; label: string; href: string; active: boolean; onGo: () => void; trailing?: ReactNode; title?: string
}) {
  return <a data-ts-row="" href={'#' + href} aria-current={active ? 'page' : undefined} title={title}
    onClick={event => routeClick(event, onGo)}>
    <RowIcon aria-hidden="true" data-ts-icon="" />
    <span data-ts-label="">{label}</span>
    {trailing}
  </a>
}

function ThreadRow({ thread, active, onGo, onRename, onDelete, onPin }: {
  thread: ShellThread; active: boolean; onGo: () => void; onRename?: (title: string) => void; onDelete?: () => void
  onPin?: (pinned: boolean) => void
}) {
  const pinned = !!(thread as ShellThread & { pinned?: boolean }).pinned
  const [editing, setEditing] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const title = thread.title?.trim() || 'New thread'
  useEffect(() => { if (editing) input.current?.select() }, [editing])
  const commit = () => {
    const next = input.current?.value.trim()
    if (next && next !== title) onRename?.(next)
    setEditing(false)
  }
  if (editing) return <div data-ts-thread="" data-editing="">
    <input ref={input} data-ts-rename="" defaultValue={title} aria-label="Thread name"
      onBlur={commit} onKeyDown={event => {
        if (event.key === 'Enter') commit()
        if (event.key === 'Escape') setEditing(false)
      }} />
  </div>
  return <div data-ts-thread="" data-active={active ? '' : undefined}>
    <a data-ts-row="" href={'#/chat/' + thread.id} aria-current={active ? 'page' : undefined} title={title}
      onClick={event => routeClick(event, onGo)}>
      {thread.pending ? <Loader2 aria-label="Working" data-ts-spin="" /> : thread.lead}
      <span data-ts-label="">{title}</span>
      {thread.meta && <span data-ts-meta="">{thread.meta}</span>}
    </a>
    {/* Pin or unpin in one click (client, fifth session): shows on hover, and stays shown on a pinned row's hover as Unpin. */}
    {onPin && <button type="button" data-ts-pin="" data-on={pinned ? '' : undefined} aria-label={`${pinned ? 'Unpin' : 'Pin'} ${title}`}
      title={pinned ? 'Unpin' : 'Pin'} onClick={() => onPin(!pinned)}><SetIcon name="pin" size="sm" variant={pinned ? 'bold' : 'linear'} /></button>}
    {(onRename || onDelete) && <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-ts-more="" aria-label={`More for ${title}`}><MoreHorizontal aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="right">
        {onPin && <DropdownMenuItem onSelect={() => onPin(!pinned)}><SetIcon name="pin" size="sm" variant={pinned ? 'linear' : 'bold'} />{pinned ? 'Unpin' : 'Pin'}</DropdownMenuItem>}
        {onRename && <DropdownMenuItem onSelect={() => setEditing(true)}><Pencil aria-hidden="true" />Rename</DropdownMenuItem>}
        {onRename && onDelete && <DropdownMenuSeparator />}
        {onDelete && <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 aria-hidden="true" />Delete</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>}
  </div>
}

/* Expanded: a disclosure row with the record types indented under it; it remembers open or closed, and opens itself when you land on
   a record page. Rail: one Records icon that opens the same list as a small flyout to its right. */
function RecordsGroup({ path, items, expanded, onGo }: {
  path: string; items: readonly RecordPlace[]; expanded: boolean; onGo: (href: string) => void
}) {
  const [open, setOpenRaw] = useState(readRecordsOpen)
  const active = items.find(item => recordActive(path, item))
  const setOpen = (next: boolean) => {
    setOpenRaw(next)
    try { localStorage.setItem(RECORDS_KEY, next ? 'open' : 'closed') } catch { /* stays as is this visit */ }
  }
  const activeId = active?.id
  useEffect(() => { if (activeId) setOpenRaw(true) }, [activeId])
  if (!expanded) return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" data-ts-row="" aria-label="Records" title="Records" data-active={active ? '' : undefined}>
        <Database aria-hidden="true" data-ts-icon="" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" side="right" data-ts-records-menu="">
      {items.map(item => {
        const ItemIcon = item.icon ?? Box
        return <DropdownMenuItem key={item.id} onSelect={() => onGo(item.href)} data-active={item === active ? '' : undefined}>
          <ItemIcon aria-hidden="true" />{item.label}
        </DropdownMenuItem>
      })}
    </DropdownMenuContent>
  </DropdownMenu>
  return <div data-ts-records="" data-open={open ? '' : undefined}>
    <button type="button" data-ts-row="" aria-expanded={open} aria-controls="ts-records-list" onClick={() => setOpen(!open)}
      data-active={active && !open ? '' : undefined}>
      <Database aria-hidden="true" data-ts-icon="" />
      <span data-ts-label="">Records</span>
      <ChevronRight aria-hidden="true" data-ts-chevron="" />
    </button>
    {open && <div id="ts-records-list" data-ts-sublist="" role="group" aria-label="Records">
      {items.map(item => <a key={item.id} data-ts-row="" data-ts-subrow="" href={'#' + item.href}
        aria-current={item === active ? 'page' : undefined} onClick={event => routeClick(event, () => onGo(item.href))}>
        {(() => { const ItemIcon = item.icon ?? Box; return <ItemIcon aria-hidden="true" data-ts-icon="" /> })()}
        <span data-ts-label="">{item.label}</span>
      </a>)}
    </div>}
  </div>
}

export function ThreadShell(props: ThreadShellProps) {
  const { path, onNavigate, onSearch, onInbox, inboxCount = 0, threads, onRenameThread, onDeleteThread, onPinThread } = props
  const [open, setOpenRaw] = useState(readOpen)
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 47.99rem)').matches)
  const [drawer, setDrawer] = useState(false)
  const mainRef = useRef<HTMLDivElement>(null)
  const [askWidth, setAskWidth] = useState(readAskWidth)
  const commitAsk = (w: number) => { const v = Math.round(Math.min(ASK_MAX, Math.max(ASK_MIN, w))); setAskWidth(v); try { localStorage.setItem(ASK_KEY, String(v)) } catch { /* private mode */ } }
  const startResize = (e: PointerEvent<HTMLDivElement>) => {
    const left = mainRef.current?.getBoundingClientRect().left ?? 0
    e.currentTarget.setPointerCapture(e.pointerId)
    const move = (ev: globalThis.PointerEvent) => commitAsk(ev.clientX - left)
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.documentElement.removeAttribute('data-resizing') }
    document.documentElement.setAttribute('data-resizing', '')
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const keyResize = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); commitAsk(askWidth - 24) }
    if (e.key === 'ArrowRight') { e.preventDefault(); commitAsk(askWidth + 24) }
  }
  useEffect(() => {
    const media = matchMedia('(max-width: 47.99rem)')
    const update = () => { setNarrow(media.matches); setDrawer(false) }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const setOpen = (next: boolean) => {
    setOpenRaw(next)
    try { localStorage.setItem(STORAGE_KEY, next ? 'open' : 'closed') } catch { /* stays open this visit */ }
  }
  const go = (to: string) => { onNavigate(to); setDrawer(false) }
  const newThread = () => go('/home')

  // ⌘N (Ctrl N on others is the browser's, so Shift too there) starts a thread; ⌘. toggles the sidebar, as in Claude.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const meta = mac ? event.metaKey : event.ctrlKey
      if (!meta || event.altKey) return
      if (event.key.toLowerCase() === 'o' && event.shiftKey) { event.preventDefault(); newThread() }
      if (event.key === '.') { event.preventDefault(); if (narrow) setDrawer(value => !value); else setOpen(!open) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const current = pathOnly(path)
  const activeThread = current.startsWith('/chat/') ? current.slice(6) : null
  // Pinned: threads the user pinned (and the Showcase). Getting started is not listed while setup is open: the footer strip is its
  // one entry (client, 9 Dec 2026: "showing it twice is confusing"). Once setup is done it is an ordinary thread.
  const listed = props.setup ? threads.filter(thread => thread.kind !== 'onboarding') : threads
  const isPinned = (thread: ShellThread) => !!(thread as ShellThread & { pinned?: boolean }).pinned
  const pinned = listed.filter(isPinned)
  const rest = listed.filter(thread => !isPinned(thread))
  const running = rest.filter(thread => thread.pending)
  const groups = groupByDay(rest.filter(thread => !thread.pending))
  const expanded = narrow ? drawer : open

  const sidebar = <aside data-ts-sidebar="" data-state={expanded ? 'open' : 'closed'} aria-label="Sidebar" inert={narrow && !drawer}>
    <div data-ts-head="">
      {expanded && <a data-ts-wordmark="" href="#/home" aria-label="Raya, new thread" onClick={event => routeClick(event, newThread)}><BrandMark size="sm" data-ts-mark="" />Raya</a>}
      <button type="button" data-ts-icon-button="" aria-label={expanded ? 'Close sidebar' : 'Open sidebar'}
        title={`${expanded ? 'Close' : 'Open'} sidebar (${mac ? '⌘' : 'Ctrl '}.)`}
        onClick={() => narrow ? setDrawer(false) : setOpen(!open)}>
        {narrow ? <X aria-hidden="true" /> : <PanelLeft aria-hidden="true" />}
      </button>
    </div>
    <nav data-ts-nav="" aria-label="Main" onKeyDown={focusNext}>
      <div data-ts-group="">
        <Row icon={SquarePen} label="New thread" href="/home" active={current === '/home' || current === '/'} onGo={newThread}
          title={`New thread (${mac ? '⌘⇧O' : 'Ctrl Shift O'})`} />
        <button type="button" data-ts-row="" onClick={() => { onSearch(); setDrawer(false) }} title={`Search (${mac ? '⌘K' : 'Ctrl K'})`}>
          <Search aria-hidden="true" data-ts-icon="" /><span data-ts-label="">Search</span>
          {expanded && <kbd data-ts-kbd="">{mac ? '⌘K' : 'Ctrl K'}</kbd>}
        </button>
        {onInbox && <button type="button" data-ts-row="" onClick={event => { onInbox(event.currentTarget); setDrawer(false) }}
          aria-label={inboxCount ? `Inbox, ${inboxCount} waiting` : 'Inbox'} title="Inbox">
          <Inbox aria-hidden="true" data-ts-icon="" /><span data-ts-label="">Inbox</span>
          {inboxCount > 0 && <span data-ts-count="">{inboxCount > 99 ? '99+' : inboxCount}</span>}
        </button>}
      </div>
      <div data-ts-group="">
        {PLACES.map(place => <Row key={place.id} icon={place.icon} label={place.label} href={place.href}
          active={matches(path, place.match)} onGo={() => go(place.href)} title={place.label} />)}
        <RecordsGroup path={path} items={[...RECORDS, ...(props.customRecords ?? [])]} expanded={expanded} onGo={go} />
      </div>
      {expanded && <div data-ts-scroll="">
        {/* Plan A: the Getting started thread stays pinned on top, with its setup ring, until the user deletes it. */}
        {pinned.length > 0 && <h2 data-ts-heading="" data-ts-title=""><SetIcon name="pin" size="sm" variant="linear" />Pinned</h2>}
        {pinned.length > 0 && <section data-ts-section="" data-ts-pinned="" aria-label="Pinned">
          {pinned.map(thread => <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThread}
            onGo={() => go('/chat/' + thread.id)}
            onDelete={onDeleteThread ? () => onDeleteThread(thread.id) : undefined}
            onPin={onPinThread ? on => onPinThread(thread.id, on) : undefined} />)}
        </section>}
        {running.length > 0 && <section data-ts-section="" aria-label="Running">
          <h2 data-ts-heading="">Running</h2>
          {running.map(thread => <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThread}
            onGo={() => go('/chat/' + thread.id)} />)}
        </section>}
        {/* Threads (Shyam, 9 Dec 2026): one labelled section, its days as quiet sub-headings, like Claude's Recents. */}
        {groups.length > 0 && <h2 data-ts-heading="" data-ts-title=""><SetIcon name="threads" size="sm" variant="linear" />Threads</h2>}
        {groups.map(([label, items]) => <section key={label} data-ts-section="" aria-label={label}>
          <h3 data-ts-heading="">{label}</h3>
          {items.map(thread => <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThread}
            onGo={() => go('/chat/' + thread.id)}
            onRename={onRenameThread ? title => onRenameThread(thread.id, title) : undefined}
            onDelete={onDeleteThread ? () => onDeleteThread(thread.id) : undefined}
            onPin={onPinThread ? on => onPinThread(thread.id, on) : undefined} />)}
        </section>)}
        {!threads.length && <p data-ts-empty="">Your threads show up here.</p>}
      </div>}
    </nav>
    {/* Raya on your phone sits above the footer hairline (client, seventh session), apart from setup and the profile. */}
    {props.phone}
    <div data-ts-foot="">
      {props.setup && <button type="button" data-ts-setup="" onClick={() => { props.setup?.onOpen(); setDrawer(false) }}
        aria-label={`Set up Raya, ${props.setup.done} of ${props.setup.total} done`} title="Set up Raya">
        {props.setup.ring}
        <span data-ts-label="">Getting started</span>
        <span data-ts-setup-tag="">{props.setup.done} of {props.setup.total}</span>
      </button>}
      {props.userMenu}
    </div>
  </aside>

  return <RayaThemeScope data-thread-shell="" data-sidebar={expanded ? 'open' : 'closed'} data-narrow={narrow ? '' : undefined}>
    {sidebar}
    {narrow && drawer && <button type="button" data-ts-scrim="" aria-label="Close sidebar" onClick={() => setDrawer(false)} />}
    <div data-ts-body="">
      {narrow && <header data-ts-topbar="">
        <button type="button" data-ts-icon-button="" aria-label="Open sidebar" aria-expanded={drawer} onClick={() => setDrawer(true)}>
          <Menu aria-hidden="true" />
        </button>
        <span data-ts-wordmark=""><BrandMark size="sm" data-ts-mark="" />Raya</span>
        <button type="button" data-ts-icon-button="" aria-label="New thread" onClick={newThread}><SquarePen aria-hidden="true" /></button>
      </header>}
      {props.banner}
      <div data-ts-main="" data-shell-main="" ref={mainRef} data-ask-open={props.askOpen ? '' : undefined} data-canvas-open={props.canvas ? '' : undefined}
        style={{ '--ts-ask-w': askWidth + 'px' } as CSSProperties}>
        {/* Plan L: the chat column sits between the sidebar and the page; a splitter between them resizes it. */}
        {props.askPanel}
        {props.askOpen && !narrow && <div data-ts-splitter="" role="separator" aria-orientation="vertical" aria-label="Resize chat"
          aria-valuemin={ASK_MIN} aria-valuemax={ASK_MAX} aria-valuenow={askWidth} tabIndex={0} onPointerDown={startResize} onKeyDown={keyResize} />}
        {props.children}
        {props.canvas}
        <CanvasPanel path={props.path} />
      </div>
    </div>
  </RayaThemeScope>
}
