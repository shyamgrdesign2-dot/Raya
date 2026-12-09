/* Thread shell (9 Dec 2026, docs/chat-first-shell-plan.md): the chat-first shell that replaces app-shell.tsx.
   Claude / Codex anatomy: a quiet sidebar (New thread, Search, places, Running, Threads by day, profile), the thread or object in
   the middle, the side chat docked right when an object is open. The old shell stays behind ?shell=legacy until this covers it. */
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import {
  Blocks, Database, FolderClosed, Inbox, LayoutGrid, Loader2, Menu, MoreHorizontal, PanelLeft, Pencil, Search, SquarePen, Trash2, X,
} from '@/components/icons'
import type { LineIcon as LucideIcon } from '@/components/icons'
import { RayaThemeScope } from '@/app/providers/raya-theme-provider'
import { BrandMark } from '@/components/icons'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
  userMenu?: ReactNode
  banner?: ReactNode
  askPanel?: ReactNode
  children: ReactNode
}

interface Place { id: string; label: string; icon: LucideIcon; href: string; match: readonly string[] }

// The places a thread reads from or writes to. Records opens on Deals; its tabs hold Companies, People, Leads and Meetings.
const PLACES: readonly Place[] = [
  { id: 'projects', label: 'Projects', icon: FolderClosed, href: '/projects', match: ['/projects'] },
  { id: 'artifacts', label: 'Artifacts', icon: LayoutGrid, href: '/apps', match: ['/apps', '/artifacts', '/reports', '/dashboards'] },
  { id: 'plugins', label: 'Plugins', icon: Blocks, href: '/connectors', match: ['/connectors', '/agents', '/automations', '/knowledge', '/skills'] },
  { id: 'records', label: 'Records', icon: Database, href: '/pipeline',
    match: ['/pipeline', '/deals', '/accounts', '/companies', '/people', '/crm', '/events', '/meetings', '/customers'] },
]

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

function ThreadRow({ thread, active, onGo, onRename, onDelete }: {
  thread: ShellThread; active: boolean; onGo: () => void; onRename?: (title: string) => void; onDelete?: () => void
}) {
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
    {(onRename || onDelete) && <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-ts-more="" aria-label={`More for ${title}`}><MoreHorizontal aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="right">
        {onRename && <DropdownMenuItem onSelect={() => setEditing(true)}><Pencil aria-hidden="true" />Rename</DropdownMenuItem>}
        {onRename && onDelete && <DropdownMenuSeparator />}
        {onDelete && <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 aria-hidden="true" />Delete</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>}
  </div>
}

export function ThreadShell(props: ThreadShellProps) {
  const { path, onNavigate, onSearch, onInbox, inboxCount = 0, threads, onRenameThread, onDeleteThread } = props
  const [open, setOpenRaw] = useState(readOpen)
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 47.99rem)').matches)
  const [drawer, setDrawer] = useState(false)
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
  const pinned = threads.filter(thread => thread.kind === 'onboarding')
  const rest = threads.filter(thread => thread.kind !== 'onboarding')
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
      </div>
      {expanded && <div data-ts-scroll="">
        {/* Plan A: the Getting started thread stays pinned on top, with its setup ring, until the user deletes it. */}
        {pinned.length > 0 && <section data-ts-section="" data-ts-pinned="" aria-label="Pinned">
          {pinned.map(thread => <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThread}
            onGo={() => go('/chat/' + thread.id)}
            onDelete={onDeleteThread ? () => onDeleteThread(thread.id) : undefined} />)}
        </section>}
        {running.length > 0 && <section data-ts-section="" aria-label="Running">
          <h2 data-ts-heading="">Running</h2>
          {running.map(thread => <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThread}
            onGo={() => go('/chat/' + thread.id)} />)}
        </section>}
        {groups.map(([label, items]) => <section key={label} data-ts-section="" aria-label={label}>
          <h2 data-ts-heading="">{label}</h2>
          {items.map(thread => <ThreadRow key={thread.id} thread={thread} active={thread.id === activeThread}
            onGo={() => go('/chat/' + thread.id)}
            onRename={onRenameThread ? title => onRenameThread(thread.id, title) : undefined}
            onDelete={onDeleteThread ? () => onDeleteThread(thread.id) : undefined} />)}
        </section>)}
        {!threads.length && <p data-ts-empty="">Your threads show up here.</p>}
      </div>}
    </nav>
    <div data-ts-foot="">{props.userMenu}</div>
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
      <div data-ts-main="" data-shell-main="">
        {props.children}
        {props.askPanel}
      </div>
    </div>
  </RayaThemeScope>
}
