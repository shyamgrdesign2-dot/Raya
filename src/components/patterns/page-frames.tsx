import { Fragment, useId, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, KeyboardEvent, ReactElement, ReactNode, RefObject } from 'react'
import { Icon } from '@/components/icons'
import type { IconName } from '@/components/icons'
import { HeadingFacts, HeaderStatusTag } from '@/components/patterns/card-shell'
import type { CardTone, HeaderStatus } from '@/components/patterns/card-shell'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { ButtonProps, ButtonTheme } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item'
import { RayaLoader } from '@/components/ui/raya-loader'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export interface FrameAction {
  id: string
  label: string
  icon?: IconName
  count?: number | string
  href?: string
  onSelect?: () => void
  disabled?: boolean
  separate?: boolean
  variant?: ButtonProps['variant']
  theme?: ButtonTheme
  /** Icon-only ghost button (side-panel headers, docs/side-panel-headers.md); the label becomes its accessible name and tooltip. */
  iconOnly?: boolean
}

function ActionLabel({ action, menu = false }: { action: FrameAction; menu?: boolean }) {
  return <>
    {action.icon && <Icon name={action.icon} size="sm" variant={menu ? 'bulk' : undefined} />}
    <span>{action.label}</span>
    {action.count != null && <span data-frame-action-count="">{action.count}</span>}
  </>
}

function FrameButton({ action, variant = 'tonal', theme, size }: {
  action: FrameAction
  variant?: ButtonProps['variant']
  theme?: ButtonTheme
  size?: ButtonProps['size']
}) {
  const style = { variant: action.variant ?? variant, theme: action.theme ?? theme, size }
  if (action.iconOnly && action.icon) {
    // Tonal icon buttons (client, 9 Dec 2026: "download and refresh as tonal icons, so users can see them").
    return <Button variant="tonal" theme="neutral" size="icon-sm" type="button" disabled={action.disabled} onClick={action.onSelect}
      aria-label={action.label} title={action.label} data-frame-icon-action="">
      <Icon name={action.icon} size="sm" />
    </Button>
  }
  if (action.href && !action.disabled) {
    return <Button {...style} asChild>
      <a href={action.href} onClick={action.onSelect}><ActionLabel action={action} /></a>
    </Button>
  }
  return <Button {...style} type="button" disabled={action.disabled} onClick={action.onSelect}>
    <ActionLabel action={action} />
  </Button>
}

export function MoreActions({ actions, label }: { actions: readonly FrameAction[]; label: string }) {
  if (!actions.length) return null
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={label}>
        <Icon name="more" size="sm" variant="bold" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" data-page-overflow="">
      {actions.map((action, index) => <Fragment key={action.id}>
        {index > 0 && action.separate && <DropdownMenuSeparator />}
        {action.href && !action.disabled
          ? <DropdownMenuItem asChild data-page-ai={action.theme === 'ai' || undefined} onSelect={action.onSelect}>
            <a href={action.href}><ActionLabel action={action} menu /></a>
          </DropdownMenuItem>
          : <DropdownMenuItem disabled={action.disabled} data-page-ai={action.theme === 'ai' || undefined} onSelect={action.onSelect}>
            <ActionLabel action={action} menu />
          </DropdownMenuItem>}
      </Fragment>)}
    </DropdownMenuContent>
  </DropdownMenu>
}

function FrameHint({ label, children }: { label: string; children: ReactElement }) {
  return <TooltipProvider delayDuration={250}>
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
}

export interface PageHeaderProps extends Omit<ComponentProps<'header'>, 'title' | 'children' | 'ref'> {
  title: ReactNode
  titleId?: string
  titleElement?: 'h1' | 'h2'
  count?: number | string
  meta?: ReactNode
  facts?: ComponentProps<typeof HeadingFacts>['facts']
  status?: HeaderStatus
  icon?: IconName
  primary?: FrameAction
  actions?: readonly FrameAction[]
  more?: readonly FrameAction[]
  moreLabel?: string
  /** A close × at the end of the header, always visible (never folded into ⋯). */
  onClose?: () => void
  /* section: the landing page of a sidebar section (Inbox, Agents, Deals...). A compact masthead band with the section's icon,
     pinned to the top of the page while the content scrolls; tabs right after it pin under it. Detail pages keep the plain header. */
  variant?: 'page' | 'section'
}

export function PageHeader({
  title, titleId, titleElement: Title = 'h1', count, meta, facts, status, icon,
  primary, actions = [], more = [], moreLabel = 'More page actions', variant = 'page', onClose, ...header
}: PageHeaderProps) {
  const ref = useRef<HTMLElement>(null)
  const [compact, setCompact] = useState(false)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    // The masthead's height, for the tabs that pin under it (page-frames.css).
    const update = () => {
      setCompact(element.clientWidth < 768)
      // A page can wrap the header with its own actions in [data-page-masthead]; the band is then that wrapper.
      const band = variant === 'section' ? (element.closest('[data-page-masthead]') as HTMLElement | null) ?? element : null
      // Set on the page root (the child of #main), so siblings of a wrapper (Deals' chrome) can pin under the band too.
      const host = (band?.closest('#main > *') as HTMLElement | null) ?? band?.parentElement
      if (band) host?.style.setProperty('--page-masthead-h', `${band.getBoundingClientRect().height}px`)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [variant])

  // Section mastheads open roomy and condense once the page scrolls, giving the space back to content. Hysteresis (condense past
  // 48px, expand only back near the top) stops the band's own height change from flickering it at the threshold.
  const [condensed, setCondensed] = useState(false)
  useEffect(() => {
    if (variant !== 'section') return
    const scroller = ref.current?.closest('#main') as HTMLElement | null
    if (!scroller) return
    const onScroll = () => setCondensed(was => was ? scroller.scrollTop > 4 : scroller.scrollTop > 48)
    onScroll()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [variant])

  const visible = compact ? [] : actions.slice(0, 2)
  const rest = [...actions.slice(visible.length), ...more]
  // Overflow rule (8 Dec 2026, sixteenth review: "if there are only one or two options, don't hide them in the three dots"). One or
  // two leftover actions show as tonal buttons before the primary; three or more go in the ⋯ menu. Destructive actions always stay
  // in the menu, and a narrow header keeps everything there.
  const risky = rest.some(action => action.theme === 'error' || action.theme === 'destructive' as ButtonTheme)
  const spill = !compact && !risky && rest.length > 0 && rest.length <= 2
  const inline = spill ? rest : []
  const overflow = spill ? [] : rest
  const section = variant === 'section'
  return <header {...header} ref={ref} data-page-frame="header" data-page-frame-variant={section ? 'section' : undefined} data-condensed={section && condensed ? '' : undefined}>
    <div data-page-frame="identity">
      {icon && <span data-page-frame="title-tile"><Icon name={icon} variant={section ? 'bulk' : 'bold'} size="md" /></span>}
      <div data-page-frame="heading">
        <div data-page-frame="title-line">
          <Title id={titleId} data-page-frame="title">{title}</Title>
          {count != null && <span data-page-frame="count">{count}</span>}
          {status && <HeaderStatusTag {...status} />}
        </div>
        {(meta != null || !!facts?.length) && <div data-page-frame="meta">
          {facts?.length ? <HeadingFacts facts={facts} /> : meta}
        </div>}
      </div>
    </div>
    {(visible.length > 0 || inline.length > 0 || primary || overflow.length > 0 || onClose) && <div data-page-frame="header-actions">
      {visible.map(action => <FrameButton key={action.id} action={action} theme="neutral" />)}
      {inline.map(action => <FrameButton key={action.id} action={action} variant="tonal" theme="neutral" />)}
      {primary && <FrameButton action={primary} variant="tonal" theme="primary" />}
      <MoreActions actions={overflow} label={moreLabel} />
      {onClose && <Button variant="ghost" theme="neutral" size="icon-sm" type="button" onClick={onClose} aria-label="Close" title="Close" data-page-close="">
        <Icon name="x" size="md" />
      </Button>}
    </div>}
  </header>
}

export interface SidebarEntry {
  id: string
  label: string
  icon?: IconName
  href?: string
  count?: number | string
  disabled?: boolean
}

export interface SidebarGroup {
  id: string
  label?: string
  action?: FrameAction
  items: readonly SidebarEntry[]
}

export interface SecondarySidebarProps extends Omit<ComponentProps<'nav'>, 'children' | 'onSelect'> {
  label: string
  groups: readonly SidebarGroup[]
  activeId?: string
  collapsed?: boolean
  defaultCollapsed?: boolean
  showCollapseToggle?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  onSelect?: (id: string) => void
  footer?: ReactNode
}

function SidebarLink({ item, active, collapsed, onSelect }: {
  item: SidebarEntry
  active: boolean
  collapsed: boolean
  onSelect?: (id: string) => void
}) {
  const iconOnly = collapsed && !!item.icon
  const contents = <>
    {item.icon && <Icon name={item.icon} active={active} size="sm" />}
    <span data-page-frame="nav-label">{item.label}</span>
    {item.count != null && <span data-page-frame="nav-count">{item.count}</span>}
  </>
  const common = {
    'data-page-frame': 'nav-item',
    'data-icon-only': iconOnly || undefined,
    'aria-current': active ? 'page' as const : undefined,
    'aria-label': iconOnly ? item.label : undefined,
    onClick: () => onSelect?.(item.id),
  }
  const control = item.href && !item.disabled
    ? <a {...common} href={item.href}>{contents}</a>
    : <button {...common} type="button" disabled={item.disabled}>{contents}</button>
  return iconOnly && !item.disabled ? <FrameHint label={item.label}>{control}</FrameHint> : control
}

export function SecondarySidebar({
  label, groups, activeId, collapsed, defaultCollapsed = false, showCollapseToggle = true,
  onCollapsedChange, onSelect, footer, ...nav
}: SecondarySidebarProps) {
  const [localCollapsed, setLocalCollapsed] = useState(defaultCollapsed)
  const isCollapsed = collapsed ?? localCollapsed
  const entriesId = useId()
  function toggle() {
    const next = !isCollapsed
    if (collapsed === undefined) setLocalCollapsed(next)
    onCollapsedChange?.(next)
  }
  return <nav {...nav} data-page-frame="secondary-sidebar" data-collapsed={isCollapsed} aria-label={label}>
    <div data-page-frame="sidebar-header">
      <span data-page-frame="sidebar-name">{label}</span>
      {showCollapseToggle && <Button type="button" variant="ghost" size="icon-sm" aria-controls={entriesId}
        aria-expanded={!isCollapsed} aria-label={isCollapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={toggle}>
        <Icon name="sidebar" size="sm" active={isCollapsed} />
      </Button>}
    </div>
    <div id={entriesId} data-page-frame="sidebar-entries">
      {groups.map(group => <div key={group.id} data-page-frame="nav-group">
        {(group.label || group.action) && <div data-page-frame="nav-group-header">
          {group.label && <span>{group.label}</span>}
          {group.action && <FrameButton action={group.action} variant="ghost" size="xs" />}
        </div>}
        <ul data-page-frame="nav-list">
          {group.items.map(item => <li key={item.id}>
            <SidebarLink item={item} active={item.id === activeId} collapsed={isCollapsed} onSelect={onSelect} />
          </li>)}
        </ul>
      </div>)}
    </div>
    {footer && <div data-page-frame="sidebar-footer">{footer}</div>}
  </nav>
}

const toneIcon = {
  neutral: 'info', info: 'info', success: 'checkCircle',
  warning: 'warn', error: 'warn', ai: 'spark',
} as const satisfies Record<CardTone, IconName>

export interface ConfirmAction extends Omit<FrameAction, 'id' | 'href' | 'onSelect' | 'count'> {
  onSelect?: () => void | Promise<void>
  closeOnSelect?: boolean
  workingLabel?: string
  errorMessage?: string
}

type ConfirmSlot = 'primary' | 'secondary' | 'tertiary'

export interface ConfirmDialogProps {
  title: string
  description: ReactNode
  trigger?: ReactElement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  tone?: CardTone
  icon?: IconName
  primary: ConfirmAction
  secondary?: ConfirmAction
  tertiary?: ConfirmAction
  initialFocus?: ConfirmSlot
  returnFocusRef?: RefObject<HTMLElement | null>
  children?: ReactNode
}

export function ConfirmDialog({
  title, description, trigger, open, defaultOpen = false, onOpenChange, tone = 'warning',
  icon, primary, secondary = { label: 'Cancel' }, tertiary, initialFocus,
  returnFocusRef, children,
}: ConfirmDialogProps) {
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const [pending, setPending] = useState<ConfirmSlot | null>(null)
  const [error, setError] = useState('')
  const running = useRef(false)
  const content = useRef<HTMLDivElement>(null)
  const active = open ?? localOpen
  const focusSlot = initialFocus ?? (tone === 'error' || tone === 'warning' || primary.variant === 'destructive'
    ? 'secondary' : 'primary')

  function setOpen(next: boolean) {
    if (open === undefined) setLocalOpen(next)
    if (next) setError('')
    onOpenChange?.(next)
  }

  async function select(slot: ConfirmSlot, action: ConfirmAction) {
    if (running.current || action.disabled) return
    setError('')
    if (!action.onSelect) {
      if (action.closeOnSelect !== false) setOpen(false)
      return
    }
    running.current = true
    setPending(slot)
    try {
      await action.onSelect()
      if (action.closeOnSelect !== false) setOpen(false)
    } catch {
      setError(action.errorMessage ?? 'This action could not be completed. Try again.')
    } finally {
      running.current = false
      setPending(null)
    }
  }

  function actionButton(slot: ConfirmSlot, action: ConfirmAction, variant: ButtonProps['variant']) {
    return <AlertDialogAction type="button" variant={action.variant ?? variant}
      data-tone={action.theme ?? (action.variant === 'destructive' || (slot === 'primary' && tone === 'error') ? 'error'
        : slot === 'primary' ? 'primary' : 'neutral')}
      data-confirm-slot={slot} aria-disabled={Boolean(action.disabled || pending)}
      aria-busy={pending === slot || undefined}
      aria-label={pending === slot ? action.workingLabel ?? action.label : undefined}
      onClick={event => { event.preventDefault(); void select(slot, action) }}>
      {action.icon && <Icon name={action.icon} size="sm" />}
      <span data-page-frame="confirm-action-label" data-working={pending === slot}>
        <span>{action.label}</span>
        {pending === slot && <span data-page-frame="confirm-working">
          <RayaLoader size={16} tone="current" />{action.workingLabel && <span>{action.workingLabel}</span>}
        </span>}
      </span>
    </AlertDialogAction>
  }

  return <AlertDialog open={active} onOpenChange={next => { if (!running.current) setOpen(next) }}>
    {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
    <AlertDialogContent ref={content} size="sm" data-page-frame="confirm" data-frame-tone={tone}
      onEscapeKeyDown={event => { if (running.current) event.preventDefault() }}
      onOpenAutoFocus={event => {
        const target = content.current?.querySelector<HTMLElement>(`[data-confirm-slot="${focusSlot}"]:not([aria-disabled="true"])`)
          ?? content.current?.querySelector<HTMLElement>('[data-confirm-slot="secondary"]:not([aria-disabled="true"])')
          ?? content.current?.querySelector<HTMLElement>('[data-slot="alert-dialog-close"]')
        if (target) { event.preventDefault(); target.focus() }
      }}
      onCloseAutoFocus={event => {
        if (returnFocusRef?.current) {
          event.preventDefault()
          returnFocusRef.current.focus()
        }
      }}>
      <AlertDialogHeader>
        <AlertDialogMedia data-page-frame="confirm-tile">
          <Icon name={icon ?? (tone === 'error' ? 'trash' : toneIcon[tone])} variant="bold" size="md" />
        </AlertDialogMedia>
        <AlertDialogTitle>{title}</AlertDialogTitle>
      </AlertDialogHeader>
      <div data-page-frame="confirm-body">
        <AlertDialogDescription>{description}</AlertDialogDescription>
        {children}
        {error && <StateBanner title={error} tone="error" />}
      </div>
      <AlertDialogFooter>
        {tertiary && actionButton('tertiary', tertiary, 'ghost')}
        <div data-page-frame="confirm-actions">
          {actionButton('secondary', secondary, 'outline')}
          {actionButton('primary', primary, tone === 'error' ? 'destructive' : 'solid')}
        </div>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
}

export type StateBannerTone = CardTone | 'offline' | 'partial' | 'stale' | 'sample' | 'view-only' | 'resolved'

const bannerStyle: Record<StateBannerTone, { tone: CardTone; icon: IconName }> = {
  neutral: { tone: 'neutral', icon: 'info' },
  info: { tone: 'info', icon: 'info' },
  success: { tone: 'success', icon: 'checkCircle' },
  warning: { tone: 'warning', icon: 'warn' },
  error: { tone: 'error', icon: 'warn' },
  ai: { tone: 'ai', icon: 'spark' },
  offline: { tone: 'warning', icon: 'connector' },
  partial: { tone: 'warning', icon: 'warn' },
  stale: { tone: 'warning', icon: 'clock' },
  sample: { tone: 'info', icon: 'info' },
  'view-only': { tone: 'neutral', icon: 'lock' },
  resolved: { tone: 'success', icon: 'checkCircle' },
}

export interface StateBannerProps extends Omit<ComponentProps<typeof Alert>, 'title' | 'children' | 'variant' | 'icon'> {
  title: ReactNode
  description?: ReactNode
  tone?: StateBannerTone
  icon?: IconName
  action?: FrameAction
  onDismiss?: () => void
  dismissLabel?: string
}

export function StateBanner({
  title, description, tone = 'info', icon, action, onDismiss, dismissLabel = 'Dismiss message', ...alert
}: StateBannerProps) {
  const style = bannerStyle[tone]
  return <Alert role={style.tone === 'error' ? 'alert' : 'status'} {...alert}
    variant={style.tone === 'neutral' ? 'info' : style.tone}
    data-page-frame="banner" data-frame-tone={style.tone}
    icon={<Icon name={icon ?? style.icon} variant="bold" size="sm" />}>
    <div data-page-frame="banner-copy">
      <AlertTitle>{title}</AlertTitle>
      {description && <AlertDescription>{description}</AlertDescription>}
    </div>
    {(action || onDismiss) && <div data-page-frame="banner-actions">
      {action && <FrameButton action={action} variant="ghost" size="sm" />}
      {onDismiss && <FrameHint label={dismissLabel}>
        <Button type="button" variant="ghost" theme="neutral" size="icon-sm"
          aria-label={dismissLabel} onClick={onDismiss}><Icon name="x" size="sm" /></Button>
      </FrameHint>}
    </div>}
  </Alert>
}

export interface NotificationRowProps extends Omit<ComponentProps<typeof Item>, 'children' | 'asChild' | 'variant' | 'size'> {
  actor?: string
  message: string
  source?: ReactNode
  time?: string
  dateTime?: string
  unread?: boolean
  tone?: CardTone
  icon?: IconName
  avatar?: ReactNode
  href?: string
  onOpen?: () => void
  onMarkRead?: () => void
  onDismiss?: () => void
  action?: FrameAction
}

export function NotificationRow({
  actor, message, source, time, dateTime, unread = false, tone = 'neutral',
  icon, avatar, href, onOpen, onMarkRead, onDismiss, action, className, onKeyDown, ...item
}: NotificationRowProps) {
  const label = actor ? `${actor} ${message}` : message
  const title = <>
    {unread && <span className="sr-only">Unread. </span>}
    {actor && <strong>{actor} </strong>}{message}
  </>
  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
        || !(event.target instanceof HTMLElement) || !event.target.closest('[data-notification-open]')) return
    if (event.key.toLowerCase() === 'e' && onMarkRead) { event.preventDefault(); onMarkRead() }
    if (event.key === 'Backspace' && onDismiss) { event.preventDefault(); onDismiss() }
  }
  return <Item role="listitem" {...item} data-page-frame="notification" data-frame-tone={tone}
    data-unread={unread || undefined} className={cn("border-0 p-0", className)} onKeyDown={handleKeys} size="sm">
    <div data-page-frame="notification-grid">
      <ItemMedia>
        <span data-page-frame="notification-tile">{avatar ?? <Icon name={icon ?? 'notification'} variant="bold" size="md" />}</span>
      </ItemMedia>
      <ItemContent data-page-frame="notification-content">
        <ItemTitle>
          {href ? <a href={href} data-notification-open="" onClick={onOpen}>{title}</a>
            : onOpen ? <button type="button" data-notification-open="" onClick={onOpen}>{title}</button> : title}
        </ItemTitle>
        {source != null && <ItemDescription>{source}</ItemDescription>}
      </ItemContent>
      {(time || action || onMarkRead || onDismiss) && <div data-page-frame="notification-trail"
        data-has-utilities={Boolean(onMarkRead || onDismiss)}>
        {time && !action && (dateTime ? <time data-page-frame="notification-time" dateTime={dateTime}>{time}</time>
          : <span data-page-frame="notification-time">{time}</span>)}
        {(action || onMarkRead || onDismiss) && <ItemActions data-page-frame="notification-actions">
          {action && <FrameButton action={action} variant="outline" size="sm" />}
          {(onMarkRead || onDismiss) && <div data-page-frame="notification-utilities">
            {onMarkRead && <FrameHint label={unread ? 'Mark read (E)' : 'Mark unread (E)'}>
              <Button type="button" variant="ghost" size="icon-sm" onClick={onMarkRead}
                aria-label={`Mark ${label} ${unread ? 'read' : 'unread'}`}>
                <Icon name={unread ? 'check' : 'unread'} size="sm" />
              </Button>
            </FrameHint>}
            {onDismiss && <FrameHint label="Dismiss (Backspace)">
              <Button type="button" variant="ghost" size="icon-sm" onClick={onDismiss}
                aria-label={`Dismiss ${label}`}><Icon name="x" size="sm" /></Button>
            </FrameHint>}
          </div>}
        </ItemActions>}
      </div>}
    </div>
  </Item>
}

export function NotificationList({ onKeyDown, ...props }: ComponentProps<typeof ItemGroup>) {
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
      || !(event.target instanceof HTMLElement)) return
    const current = event.target.closest<HTMLElement>('[data-notification-open]')
    if (!current) return
    const direction = ['j', 'ArrowDown'].includes(event.key) ? 1 : ['k', 'ArrowUp'].includes(event.key) ? -1 : 0
    if (direction === 0) return
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-notification-open]')]
    const next = items[items.indexOf(current) + direction]
    if (next) { event.preventDefault(); next.focus() }
  }
  return <ItemGroup {...props} data-page-frame="notification-list" onKeyDown={navigate} />
}
