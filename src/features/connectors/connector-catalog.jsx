import { Children, useRef, useState } from 'react'
import { CardShell, HeaderStatusTag } from '@/components/patterns/card-shell'
import { Icon } from '@/components/icons'
import { SearchField } from '@/components/patterns/search-field'
import { SegmentMenu, SegmentedControl, useStickyToolbar } from '@/components/patterns/section-toolbar'
import { PageHeader } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { CollectionEmpty } from '@/features/collections/collection-controls'
import { Logo } from '@/components/ui'
import { rel } from '@/time'
import { threadShell } from '@/app/flags'

const closePage = () => { if (window.history.length > 1) window.history.back(); else window.location.hash = '#/home' }

export const CONNECTED_GROUPS = [
  { id: 'team', title: 'Team', detail: 'Shared across your workspace. Set up once for everyone.', icon: 'people' },
  { id: 'personal', title: 'Personal', detail: 'Connected with your own account. Each teammate connects their own.', icon: 'user' },
]

export const GROUP_ICON = { crm: 'record', email: 'mail', calls: 'call', chat: 'chat', social: 'globe', data: 'sheet', payments: 'wallet', support: 'help', engagement: 'send', prospects: 'search', signals: 'signals' }

const shortDay = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/* 1 state per app, shared by the card, the filters and the counts. connected: green. attention: stopped syncing or waiting on an
   admin (amber, or info while an admin request is pending). available: not connected (included apps count here too). */
export function connectorState(connection, included) {
  const status = connection?.status
  if (status === 'connected') return { filter: 'connected', tone: 'success', label: 'Connected' }
  if (status === 'expired') return { filter: 'attention', tone: 'warning', label: connection.failedAt ? `Stopped syncing ${shortDay(connection.failedAt)}` : 'Stopped syncing' }
  if (status === 'admin') return { filter: 'attention', tone: 'info', label: 'Waiting on admin' }
  if (included) return { filter: 'available', tone: 'success', label: 'Included' }
  return { filter: 'available', tone: 'neutral' }
}

/* The 1 connector card (Dec 2026 restructure): every section, every state, both the page and the drawer use it.
   Header: logo tile, name, 1 meta line (the account email once connected, else the category). Body: what it does, 2 lines.
   Footer: the status tag and 1 tonal action. Connect is primary, Reconnect warning, Manage and the rest neutral.
   8 Dec 2026 (user): Connect and Reconnect are solid buttons, so they never blend with the status tags; Connected is a subtle green
   tag with a softly pulsing dot; other statuses stay tonal tags. The logo is drawn at the tile's own size (32), not cropped. */
export function ConnectorCard({ app, connection, included, category, managedByAdmin, onOpen, onManage, onReconnect }) {
  const state = connectorState(connection, included)
  const status = connection?.status
  const meta = !connection ? category?.label
    : managedByAdmin ? 'Connected by your admin'
    : status === 'admin' ? `Requested ${rel(connection.requestedAt)}`
    : connection.accountEmail || 'Workspace account'
  const [label, theme, run] = status === 'expired' ? ['Reconnect', 'warning', onReconnect]
    : status === 'admin' ? ['View request', 'neutral', onManage]
    : connection ? ['Manage', 'neutral', onManage]
    : included ? ['Details', 'neutral', onOpen]
    : ['Connect', 'primary', onOpen]
  return <div data-connector-card="" data-connector-state={state.filter}>
    <CardShell
      title={<button type="button" data-connector-name="" onClick={event => (connection ? onManage : onOpen)(event.currentTarget)}
        aria-label={`${connection ? 'Manage' : 'About'} ${app.name}`}>{app.name}</button>}
      tone={state.tone}
      lead={<Logo name={app.name} size={32} />}
      facts={meta ? [{ key: 'meta', text: <span data-connector-meta="" title={meta}>{meta}</span> }] : undefined}
      footerMeta={!state.label ? undefined : state.filter === 'connected'
        ? <span data-connector-status="" data-tone="success"><span data-connector-dot="" aria-hidden="true" />{state.label}</span>
        : <HeaderStatusTag label={state.label} tone={state.tone} />}
      primaryAction={<Button type="button" variant={label === 'Connect' || label === 'Reconnect' ? 'solid' : 'tonal'} theme={theme} size="sm" onClick={event => run(event.currentTarget)} aria-label={`${label} ${app.name}`}>
        {label}
      </Button>}
    >
      <p data-connector-description="">{app.desc || app.line}</p>
    </CardShell>
  </div>
}

/* A cluster (Dec 2026, after the board lanes and HMS section cards): every top section is a rounded, softly washed panel with its
   heading row inside (icon tile, label, count, a muted line) and its card grid in the panel's padding. tone: info (Recommended),
   warning (Needs attention), success (Connected), neutral (the app groups). level h3: a sub-heading inside a cluster (Team,
   Personal), no panel of its own. */
export function ConnectorSection({ id, title, icon, count, detail, level = 'h2', tone = 'neutral', children, ...rest }) {
  const Heading = level
  return <section data-connector-section="" data-connector-level={level} data-connector-tone={level === 'h2' ? tone : undefined} aria-labelledby={id} {...rest}>
    <div data-connector-heading="">
      {icon && <span data-connector-heading-icon="" aria-hidden="true"><Icon name={icon} size="sm" variant={level === 'h2' ? 'bulk' : 'linear'} /></span>}
      <Heading id={id}>{title}</Heading>
      {count != null && <span data-connector-count="">{count}</span>}
      {detail && <p data-connector-section-description="">{detail}</p>}
    </div>
    {children}
  </section>
}

export function ConnectorGrid({ label, children }) {
  return <div data-connector-grid="" role="list" aria-label={label}>{Children.map(children, child => child && <div role="listitem">{child}</div>)}</div>
}

/* The filter bar: the Inbox's section toolbar (search left, filters right). segments: status filters with counts, folded into
   1 menu when the bar is narrow (the drawer). children: extra facets (the goal or category select). */
export function ConnectorToolbar({ search, onSearch, searchLabel = 'Search tools', segments, children }) {
  const bar = useRef(null)
  const [stuck, setStuck] = useState(false)
  useStickyToolbar(bar, setStuck)
  return <div ref={bar} data-section-toolbar="" data-connector-toolbar="" data-stuck={stuck || undefined} role="search" aria-label="Find apps">
    <SearchField data-section-search="" label={searchLabel} placeholder="Search apps" value={search} onChange={onSearch} />
    <div data-section-facets="">
      {children}
      {segments && <>
        <span data-segment-wide=""><SegmentedControl {...segments} /></span>
        <span data-segment-narrow=""><SegmentMenu {...segments} /></span>
      </>}
    </div>
  </div>
}

/* The catalog (Dec 2026): 1 filter bar (search, category, status with counts), then clusters: Needs attention (when any), Recommended
   for you, Connected (Team, Personal) and 1 per app group. A filter hides the clusters it empties. embedded: no page header. */
export function ConnectorCatalog({
  apps, categories, connections, view, category, included, recommended, groupOf, isPersonal, managedByAdmin, onView, onCategory, onOpen, onManage, onReconnect,
  embedded = false, categoryLabel = 'Category', categoryAll = 'All categories', categoryOptions = categories,
}) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const selected = categories.find(group => group.id === category)
  const matches = app => (!query || [app.name, app.line, app.desc, groupOf(app.name)?.label].some(value => value?.toLowerCase().includes(query)))
    && (!selected || selected.apps.some(each => each.name === app.name))
  const stateOf = app => connectorState(connections[app.name], included.has(app.name)).filter
  const inStatus = (app, id) => id === 'all' || (id === 'connected' ? !!connections[app.name] : stateOf(app) === id)
  const pool = apps.filter(matches)
  const count = id => pool.filter(app => inStatus(app, id)).length
  const status = ['connected', 'attention', 'available'].includes(view) ? view : 'all'
  const shown = pool.filter(app => inStatus(app, status))
  const attention = shown.filter(app => stateOf(app) === 'attention')
  const healthy = shown.filter(app => connections[app.name] && stateOf(app) !== 'attention')
  const open = shown.filter(app => !connections[app.name])
  const recs = !query && !selected && (status === 'all' || status === 'available') ? recommended : []
  const groups = categories.map(group => ({ ...group, apps: group.apps.filter(app => open.some(each => each.name === app.name)) })).filter(group => group.apps.length)

  const card = (app, group = groupOf(app.name)) => <ConnectorCard
    key={app.name} app={app} connection={connections[app.name]} included={included.has(app.name)} category={group}
    managedByAdmin={managedByAdmin(app.name)}
    onOpen={opener => onOpen(app.name, opener)} onManage={opener => onManage(app.name, opener)} onReconnect={opener => onReconnect(app.name, opener)}
  />
  const segments = { label: 'Status', value: status, onChange: next => onView(next), options: [
    { value: 'all', label: 'All', count: count('all') }, { value: 'connected', label: 'Connected', count: count('connected') },
    { value: 'attention', label: 'Needs attention', count: count('attention') }, { value: 'available', label: 'Not connected', count: count('available') },
  ] }

  return <section data-collection="connectors" aria-labelledby={embedded ? undefined : 'connectors-heading'} aria-label={embedded ? 'Connectors' : undefined}>
    {/* Thread shell (client): a close × that returns to where you came from (home if Connectors was opened directly). */}
    {!embedded && <PageHeader title="Connectors" titleId="connectors-heading" icon="connector" variant="section"
      onClose={threadShell ? closePage : undefined} />}
    <div data-collection-body="" data-connector-catalog="">
      <ConnectorToolbar search={search} onSearch={setSearch} segments={segments}>
        <NativeSelect size="sm" value={category || ''} aria-label={categoryLabel} data-connector-select="" onChange={event => onCategory(event.target.value)}>
          <NativeSelectOption value="">{categoryAll}</NativeSelectOption>
          {categoryOptions.map(group => <NativeSelectOption key={group.id} value={group.id}>{group.label}</NativeSelectOption>)}
        </NativeSelect>
      </ConnectorToolbar>
      {!!attention.length && <ConnectorSection id="connectors-attention" title="Needs attention" icon="warn" tone="warning" count={attention.length}
        detail="These stopped syncing or wait on your admin.">
        <ConnectorGrid label="Needs attention">{attention.map(app => card(app))}</ConnectorGrid>
      </ConnectorSection>}
      {!!recs.length && <ConnectorSection id="connector-recommendations" title="Recommended for you" icon="star" tone="info" count={recs.length}
        detail="Key tools Raya works best with.">
        <ConnectorGrid label="Recommended for you">{recs.map(app => card(app))}</ConnectorGrid>
      </ConnectorSection>}
      {/* 8 Dec 2026 (user): Connected is 1 grid, not split into Team and Personal; the card's meta line already says whose account. */}
      {!!healthy.length && <ConnectorSection id="cx-connected-h" title="Connected" icon="connector" tone="success" count={healthy.length}>
        <ConnectorGrid label="Connected">{healthy.map(app => card(app))}</ConnectorGrid>
      </ConnectorSection>}
      {groups.map(group => <ConnectorSection key={group.id} id={`connector-group-${group.id}`} title={group.label} icon={GROUP_ICON[group.id] || 'apps'}
        count={group.apps.length} detail={group.pick1 ? 'Raya uses 1 connection here at a time.' : undefined}>
        <ConnectorGrid label={group.label}>{group.apps.map(app => card(app, group))}</ConnectorGrid>
      </ConnectorSection>)}
      {!shown.length && (query
        ? <CollectionEmpty title="No matching apps" detail="Try a different app or category name." />
        : status === 'attention' ? <CollectionEmpty title="You're all caught up" detail="Connections that need attention will appear here." icon="checkCircle" />
        : <CollectionEmpty title="No apps here" detail="Choose All to see every app." icon="connector">
          <Button type="button" variant="tonal" theme="neutral" onClick={() => { onView('all'); onCategory('') }}>Show all apps</Button>
        </CollectionEmpty>)}
    </div>
  </section>
}
