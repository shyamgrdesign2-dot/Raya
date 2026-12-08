import React, { useEffect, useRef, useState } from 'react'
import { Keycaps } from '@/components/ui/keycaps'
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode, RefObject } from 'react'
import { RayaThemeScope } from '@/app/providers/raya-theme-provider'
import { resolveActiveNav } from '@/app/nav/nav.config'
import type { NavItem } from '@/app/nav/nav.config'
import { BrandMark, Icon } from '@/components/icons'
import { flags } from '@/app/flags'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, useSidebar,
} from '@/components/ui/sidebar'

const groupLabels = { records: 'Records', raya: 'Raya', threads: 'Threads' } as const
const storageKey = 'raya:sidebar:v1'

function initialSidebar() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const settings = JSON.parse(saved) as { open?: boolean }
      if (typeof settings.open === 'boolean') return settings.open
    }
    return localStorage.getItem('raya_side_mini') !== '1'
  } catch {
    return true
  }
}

function focusNext(event: KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const origin = event.target
  if (!(origin instanceof HTMLElement) || !origin.matches('a, button')) return
  const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
    .filter(element => element.getClientRects().length > 0)
  const at = stops.indexOf(origin)
  if (at < 0 || !stops.length) return
  const last = stops.length - 1
  const to = event.key === 'Home' ? 0 : event.key === 'End' ? last
    : event.key === 'ArrowDown' ? Math.min(last, at + 1) : Math.max(0, at - 1)
  event.preventDefault()
  stops[to]?.focus()
}

function routeClick(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate()
}

function NavRow({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: (path: string) => void }) {
  const { setOpenMobile } = useSidebar()
  const label = item.badge ? `${item.label}, ${item.badge}` : item.attention ? `${item.label}, setup needed` : item.label
  return <SidebarMenuItem>
    <SidebarMenuButton asChild railLabel isActive={active} tooltip={item.keys ? { children: <>{label}<Keycaps keys={item.keys} /></> } : label}>
      <a href={'#' + item.href} aria-label={label} aria-current={active ? 'page' : undefined} onClick={event => routeClick(event, () => {
        onNavigate(item.href)
        setOpenMobile(false)
      })}>
        <span data-nav-icon=""><Icon name={item.icon} size="md" variant={active ? 'bulk' : 'linear'} /></span>
        <span data-rail-label="">{item.label}</span>
        {item.attention && <span data-nav-attention="" aria-hidden="true" />}
        {!!item.badge && <span data-raya-nav-count="" aria-hidden="true">{item.badge > 99 ? '99+' : item.badge}</span>}
      </a>
    </SidebarMenuButton>
  </SidebarMenuItem>
}

function ExtraRecords({ items, active, onNavigate }: { items: NavItem[]; active?: string; onNavigate: (path: string) => void }) {
  const { setOpenMobile } = useSidebar()
  if (!items.length) return null
  const current = items.some(item => item.id === active)
  return <SidebarMenuItem>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton railLabel tooltip="More records" isActive={current}>
          <span data-nav-icon=""><Icon name="record" size="md" variant={current ? 'bulk' : 'linear'} /></span>
          <span data-rail-label="">More records</span>
          <span data-nav-more="" aria-hidden="true"><Icon name="right" size="xs" /></span>
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="right">
        <DropdownMenuGroup>
          {items.map(item => <DropdownMenuItem asChild key={item.id}>
            <a href={'#' + item.href} aria-current={item.id === active ? 'page' : undefined} onClick={event => routeClick(event, () => { onNavigate(item.href); setOpenMobile(false) })}><Icon name={item.icon} size="sm" variant={item.id === active ? 'bulk' : 'linear'} />{item.label}</a>
          </DropdownMenuItem>)}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </SidebarMenuItem>
}

type WorkspaceUtility = 'connectors' | 'settings'

interface SettingsNavigation {
  back: NavItem
  groups: readonly { label: string; items: NavItem[] }[]
}

interface AppShellProps {
  settingsNavigation?: SettingsNavigation
  nav: readonly NavItem[]
  path: string
  workspace: string
  onSearch: () => void
  onNavigate: (path: string) => void
  onAsk?: () => void
  onInbox?: (trigger: HTMLButtonElement) => void
  onUtility?: (id: WorkspaceUtility, trigger: HTMLButtonElement) => void
  activeUtility?: WorkspaceUtility | null
  activeAsk?: boolean
  activeInbox?: boolean
  userMenu?: ReactNode
  banner?: ReactNode
  askPanel?: ReactNode
  children: ReactNode
}

function AppSidebar({ nav, path, onNavigate, mobileTriggerRef, settingsNavigation, pinned, onPin }: Pick<AppShellProps, 'nav' | 'path' | 'onNavigate' | 'settingsNavigation'> & {
  mobileTriggerRef: RefObject<HTMLButtonElement | null>
  pinned: boolean
  onPin: () => void
  onPeek: (peek: boolean) => void
}) {
  const { toggleSidebar, open, isMobile, openMobile } = useSidebar()
  const pinLabel = pinned ? 'Close sidebar' : 'Open sidebar'
  const sidebarItems = settingsNavigation ? settingsNavigation.groups.flatMap(group => group.items) : nav
  const active = resolveActiveNav(path, sidebarItems)?.id
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroll.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, Boolean(settingsNavigation)])
  useEffect(() => {
    // The rail hides its scrollbar, so soft edge fades tell people more rows sit above or below.
    const list = scroll.current
    if (!list) return
    const measure = () => {
      const more = list.scrollHeight - list.clientHeight
      list.toggleAttribute('data-fade-start', more > 1 && list.scrollTop > 1)
      list.toggleAttribute('data-fade-end', more > 1 && list.scrollTop < more - 1)
    }
    measure()
    list.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    if (list.firstElementChild) observer.observe(list.firstElementChild)
    return () => {
      list.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [open, isMobile, openMobile, Boolean(settingsNavigation)])
  // Inbox lives in the top bar (8 Dec 2026: one entry point, a 90% drawer like HMS), so the rail leaves it out.
  const rows = (group: NavItem['group']) => nav.filter(item => item.group === group && item.id !== 'inbox')
  const records = rows('records')
  const render = (items: NavItem[]) => items.map(item => <NavRow key={item.id} item={item} active={item.id === active} onNavigate={onNavigate} />)

  /* Fifteenth review (8 Dec 2026): the rail never opens on its own. A resting cursor, a click on empty rail space and focus
     returning to a nav item (a drawer closing with Esc) all used to peek it open by surprise. It now opens only on purpose: the
     pin at the rail's foot, a double-click on the rail, or the sidebar shortcut. */
  const peekProps = isMobile ? {} : {
    onDoubleClick: (event: React.MouseEvent) => { if (!(event.target as HTMLElement).closest('a, button')) onPin() },
  }
  return <Sidebar collapsible="icon" belowTopBar mobileTriggerRef={mobileTriggerRef} data-raya-sidebar="" data-settings-navigation={settingsNavigation ? '' : undefined} {...peekProps}>
    {(isMobile || settingsNavigation) && <SidebarHeader data-sidebar-controls="" onKeyDown={focusNext}>
      {isMobile ? <SidebarMenuButton type="button" aria-label="Close navigation" data-sidebar-toggle="" onClick={toggleSidebar}>
        <Icon name="x" size="md" /><span data-rail-label="">Close navigation</span>
      </SidebarMenuButton>
        : null}
      {settingsNavigation && <SidebarMenu data-settings-back=""><NavRow item={settingsNavigation.back} active={false} onNavigate={onNavigate} /></SidebarMenu>}
    </SidebarHeader>}
    <SidebarContent id="workspace-navigation" ref={scroll}>
      <nav aria-label={settingsNavigation ? 'Settings' : 'Main'} onKeyDown={focusNext}>
        {settingsNavigation ? <>
          {settingsNavigation.groups.map(group => <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>{render(group.items)}</SidebarMenu>
          </SidebarGroup>)}
        </> : <>
        <SidebarGroup><SidebarMenu>{render(rows('workspace'))}</SidebarMenu></SidebarGroup>
        {(['records', 'raya', 'threads'] as const).map(group => <SidebarGroup key={group}>
          <SidebarGroupLabel>{groupLabels[group]}</SidebarGroupLabel>
          <SidebarMenu>
            {render(group === 'records' ? records.slice(0, 6) : rows(group))}
            {group === 'records' && <ExtraRecords items={records.slice(6)} active={active} onNavigate={onNavigate} />}
          </SidebarMenu>
        </SidebarGroup>)}
        </>}
      </nav>
    </SidebarContent>
    {/* The pin lives at the foot of the open sidebar, so the rail starts with Home and keeps no empty band at the top. */}
    {!isMobile && <SidebarFooter data-sidebar-pin-row="">
      <Button type="button" variant="ghost" size="sm" data-sidebar-pin="" aria-pressed={pinned} aria-label={pinLabel} title={pinLabel} onClick={onPin}>
        {/* 8 Dec 2026 (user): an open and close sidebar toggle, not a pin. */}
        <Icon name={pinned ? 'sidebar' : 'sidebarOpen'} size="sm" />
        <span>{pinned ? 'Close sidebar' : 'Keep open'}</span>
      </Button>
    </SidebarFooter>}
  </Sidebar>
}

function TopBar({ nav, workspace, path, onSearch, onAsk, onInbox, activeAsk, activeInbox, onUtility, activeUtility, onNavigate, userMenu }: AppShellProps) {
  const mac = /mac/i.test(navigator.platform)
  const current = path.split(/[/?]/).filter(Boolean)[0]
  // Connectors moved to the sidebar (8 Dec 2026); Settings stays here and opens its 90% drawer.
  const utilities = [
    { id: 'settings', label: 'Settings', icon: 'gear' },
  ] as const
  const inboxCount = nav?.find(item => item.id === 'inbox')?.badge ?? 0
  return <header data-raya-topbar="">
    <a href="#/home" aria-label={`${workspace}, home`} data-workspace-link=""
      onClick={event => routeClick(event, () => onNavigate('/home'))}>
      <span data-topbar-wordmark="">Raya</span>
    </a>
    <div data-topbar-actions="">
      <Button type="button" variant="ghost" aria-label="Search" data-topbar-search="" onClick={onSearch}>
        <Icon name="search" size="sm" /><SearchHint /><Keycaps keys={mac ? '⌘K' : 'Ctrl K'} joined />
      </Button>
      {/* Ask Raya moved out of the top bar into the bottom ask box (user, 8 Dec 2026); onAsk stays for chat pages' own use. */}
      {false && onAsk && <Button type="button" variant="tonal" theme="ai" size="sm" data-topbar-ask=""
        aria-label="Ask Raya" title="Ask Raya" aria-pressed={activeAsk} onClick={onAsk}>
        {flags.pages.agents ? <WorkspaceCharacter size={19} state={activeAsk ? 'wide' : 'idle'} animated /> : <BrandMark size="sm" />}
        <span data-topbar-ask-label="">Ask Raya</span>
      </Button>}
      {/* Inbox (8 Dec 2026): the only entry point; it opens the Inbox as a 90% drawer over the page. */}
      {onInbox && <Button type="button" variant="tonal" size="icon" theme="neutral" aria-label={inboxCount ? `Inbox, ${inboxCount} waiting` : 'Inbox'}
        title="Inbox" aria-haspopup="dialog" aria-expanded={activeInbox} data-topbar-inbox="" onClick={event => onInbox(event.currentTarget)}>
        <Icon name="bell" size="sm" variant={activeInbox ? 'bulk' : 'linear'} />
        {inboxCount > 0 && <span data-topbar-badge="" aria-hidden="true">{inboxCount > 99 ? '99+' : inboxCount}</span>}
      </Button>}
      {utilities.map(utility => <Button key={utility.id} type="button" variant="tonal" size="icon" theme="neutral"
        data-topbar-utility={utility.id} aria-label={utility.label} title={utility.label}
        aria-haspopup="dialog" aria-expanded={activeUtility === utility.id}
        aria-controls={activeUtility === utility.id ? 'workspace-utility-drawer' : undefined}
        aria-current={current === utility.id ? 'page' : undefined}
        onClick={event => onUtility ? onUtility(utility.id, event.currentTarget) : onNavigate('/' + utility.id)}>
        <Icon name={utility.icon} size="sm" />
      </Button>)}
      {userMenu}
    </div>
  </header>
}

function MobileNavigation({ triggerRef }: { triggerRef: RefObject<HTMLButtonElement | null> }) {
  const { isMobile, openMobile, toggleSidebar } = useSidebar()
  if (!isMobile) return null
  return <div data-mobile-navigation="">
    <Button ref={triggerRef} type="button" variant="ghost" size="sm" aria-haspopup="dialog" aria-expanded={openMobile}
      aria-label="Open navigation" onClick={toggleSidebar}><Icon name="sidebar" size="sm" />Menu</Button>
  </div>
}

/* Top-bar search hint (8 Dec 2026, user): like the agent composer, the placeholder rotates through what search can do, as a vertical
   carousel (each hint rises in, the last one moves up and out). Static (first hint) under reduced motion. */
// Each hint teaches something the palette really does (user: hints should help, not just describe): the scopes > @ #.
const SEARCH_HINTS = ['Search workspace', 'Type > to run a command', 'Type @ to find a person', 'Type # to open a record']
function SearchHint() {
  const [at, setAt] = useState(0)
  const prev = useRef<number | null>(null)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setAt(i => { prev.current = i; return (i + 1) % SEARCH_HINTS.length }), 3200)
    return () => window.clearInterval(timer)
  }, [])
  // A vertical carousel: the old hint moves up and out while the next one rises in under it.
  return <span data-topbar-search-hint="">
    {prev.current != null && <span key={'out' + at} data-topbar-search-text="" data-leaving="" aria-hidden="true">{SEARCH_HINTS[prev.current]}</span>}
    <span key={at} data-topbar-search-text="">{SEARCH_HINTS[at]}</span>
  </span>
}

export function AppShell(props: AppShellProps) {
  const mobileTriggerRef = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(initialSidebar)
  const [tabletPeek, setTabletPeek] = useState(false)
  const [offline, setOffline] = useState(() => !navigator.onLine)
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  const [wide, setWide] = useState(() => matchMedia('(min-width: 64rem)').matches)
  useEffect(() => {
    const media = matchMedia('(min-width: 64rem)')
    const handle = () => setWide(media.matches)
    media.addEventListener('change', handle)
    return () => media.removeEventListener('change', handle)
  }, [])

  // Pinned (wide screens only) pushes the page; a peek floats over it. The sidebar's own shortcut toggles the pin.
  const [peek, setPeek] = useState(false)
  const pinned = wide && expanded
  function setOpen(open: boolean) {
    if (!wide) {
      setTabletPeek(open)
      return
    }
    setExpanded(open)
    if (!open) setPeek(false)
    try { localStorage.setItem(storageKey, JSON.stringify({ open })) } catch { /* The current view remains usable. */ }
  }
  // Search shortcuts: ⌘K (Ctrl K) searches everything (GlobalSearch); / searches the page you are on, and falls back to the
  // global search on pages without their own search box.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
      if (!(event.target instanceof HTMLElement) || event.target.closest('input,textarea,select,[contenteditable="true"],[role="menu"]')) return
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      event.preventDefault()
      const own = document.querySelector<HTMLElement>('[data-shell-main] :is([data-record-search],[data-page-search],input[type="search"])')
      if (own) own.focus(); else props.onSearch()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [props.onSearch])
  const togglePin = () => { if (wide) setOpen(!expanded); else setTabletPeek(false) }
  const peeking = !pinned && (wide ? peek : tabletPeek)

  return <RayaThemeScope data-raya-shell="" data-utility-open={props.activeUtility || undefined} data-tablet-peek={!wide && tabletPeek ? '' : undefined} data-sidebar-peek={peeking ? '' : undefined}>
    <SidebarProvider style={{ "--sidebar-width": "var(--workspace-sidebar-width)", "--sidebar-width-icon": "var(--workspace-rail-width)" } as CSSProperties}
      open={wide ? expanded || peek : tabletPeek} onOpenChange={setOpen}>
      <TopBar {...props} />
      <div data-workspace-body="" onKeyDown={event => {
        if (!wide && tabletPeek && event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          setTabletPeek(false)
        }
      }}>
        <AppSidebar {...props} mobileTriggerRef={mobileTriggerRef} pinned={pinned} onPin={togglePin}
          onPeek={next => { if (wide) setPeek(next); else setTabletPeek(next) }}
          onNavigate={path => {
            props.onNavigate(path)
            if (!wide) setTabletPeek(false)
            setPeek(false)
          }} />
        <SidebarInset>
          <MobileNavigation triggerRef={mobileTriggerRef} />
          {offline && <div data-shell-offline="" role="status"><Icon name="warn" variant="bold" size="sm" />Offline. You can still view the last loaded data.</div>}
          {props.banner}
          <div data-shell-main="">
            {props.children}
            {props.askPanel}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  </RayaThemeScope>
}
