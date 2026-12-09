import { Fragment, useState } from 'react'
import { Icon } from '@/components/icons'
import { CardShell, HeadingFacts } from '@/components/patterns/card-shell'
import { FilterBar } from '@/components/patterns/filter-bar'
import { PageHeader } from '@/components/patterns/page-frames'
import { RecordChip } from '@/components/patterns/record-controls'
import { SectionToolbar, SegmentMenu, SegmentedControl } from '@/components/patterns/section-toolbar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { threadShell } from '@/app/flags'
import { useStore } from '../../store'
import { TabsContent } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { accessLabel, typeOf } from '@/artifacts'
import { userName } from '@/admin'
import { rel } from '@/time'
import { CollectionEmpty, CollectionTabs, CollectionTabSet } from '@/features/collections/collection-controls'
import { ArtifactPreview, artifactFacts, artifactStatus, artifactTone } from './artifact-poster'

const tabsOf = (total, owned, shared, templates) => [
  { id: 'all', text: 'All', icon: 'customObject', count: total },
  { id: 'mine', text: 'Created by me', icon: 'user', count: owned },
  { id: 'shared', text: 'Shared with me', icon: 'people', count: shared },
  { id: 'templates', text: 'Templates', icon: 'apps', count: templates },
]
const layouts = [
  { value: 'grid', label: 'Grid' },
  { value: 'list', label: 'List' },
]
const sorts = [
  { value: 'updated', label: 'Last updated' },
  { value: 'title', label: 'Name A to Z' },
]

const updatedAt = artifact => artifact.refresh?.lastAt || artifact.at || ''
const updated = artifact => updatedAt(artifact) ? `Updated ${rel(updatedAt(artifact))}` : 'Update time unavailable'
function artifactHref(artifact) { return '#/artifacts/' + encodeURIComponent(artifact.id) }

function NewArtifact({ items }) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant="solid">
        <Icon name="add" size="sm" />New app<Icon name="chev" size="sm" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent data-artifact-create-menu="" align="end">
      {items.map((item, index) => item === '-' ? <DropdownMenuSeparator key={index} /> :
        <DropdownMenuItem key={item.label} onSelect={item.onClick} data-artifact-ai={item.label !== 'Pipeline scorecard' || undefined}>
          <Icon name={item.icon} size="sm" variant="bulk" />
          <span>{item.label}</span>
        </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
}

/* The artifact card (8 Dec 2026 review: "the older version used to have a preview, a visual analytical preview"). Built like the
   Agents cards so the sections read as 1 family: a tile, the title with who can open it as a status tag, the kind and owner, a faint
   wash in the card's own tone, then the artifact itself small (its KPI tiles and first chart), then a footer with the time and Open.
   The whole card is the link (the title's ::after covers it); Open is the visible affordance, not a second tab stop. */
/* Card actions (user, 8 Dec 2026): Open is a real button at the right of the heading (an arrow), with ⋯ beside it for Open, Download,
   Copy link and Delete, so an app can be worked on from the list. Who can open it moves to the footer, bottom right. */
function CardMenu({ artifact, actionsOf }) {
  const actions = actionsOf ? actionsOf(artifact) : []
  return <span data-artifact-card-actions="">
    {actions.length > 0 && <DropdownMenu>
      <DropdownMenuTrigger asChild><Button type="button" size="icon-sm" variant="ghost" aria-label={`More for ${artifact.title}`}><Icon name="more" size="sm" variant="bold" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map(action => <Fragment key={action.id}>
          {action.separate && <DropdownMenuSeparator />}
          <DropdownMenuItem onSelect={action.onSelect} variant={action.theme === 'error' ? 'destructive' : undefined}><Icon name={action.icon} size="sm" />{action.label}</DropdownMenuItem>
        </Fragment>)}
      </DropdownMenuContent>
    </DropdownMenu>}
    <Tooltip><TooltipTrigger asChild><Button asChild size="icon-sm" variant="tonal" theme="neutral">
      <a href={artifactHref(artifact)} aria-label={`Open ${artifact.title}`} data-artifact-open-icon=""><Icon name="right" size="sm" /></a>
    </Button></TooltipTrigger><TooltipContent>Open</TooltipContent></Tooltip>
  </span>
}

function ArtifactCard({ artifact, state, actionsOf }) {
  const facts = artifactFacts(state, artifact).filter(fact => fact.key !== 'access')
  const status = artifactStatus(artifact)
  return <article data-artifact-card="" data-tone={artifactTone(artifact)}>
    <CardShell titleElement="h2" icon={typeOf(artifact).icon} facts={facts}
      title={<a href={artifactHref(artifact)} data-artifact-card-link="">{artifact.title}</a>}
      headerActions={<CardMenu artifact={artifact} actionsOf={actionsOf} />}
      footerMeta={<time dateTime={updatedAt(artifact) || undefined}>{updated(artifact)}</time>}
      secondaryAction={status ? <span data-artifact-access="">{status.label}</span> : null}>
      <ArtifactPreview artifact={artifact} />
    </CardShell>
  </article>
}

/* Templates (user, 8 Dec 2026): what Raya can build, as its own tab instead of being made for you on first visit. Using one asks Raya
   in the side chat (or, for the scorecard, makes it at once at no AI cost); the result lands under Created by me. */
function TemplateGrid({ templates }) {
  return <div data-collection-grid="" data-app-templates="">
    {templates.map(t => <article key={t.label} data-app-template="">
      <span data-app-template-icon=""><Icon name={t.icon} size="md" variant="bulk" /></span>
      <div data-app-template-copy=""><h2>{t.label}</h2><p>{t.sub}</p></div>
      <Button type="button" size="sm" variant="tonal" theme="neutral" onClick={t.onClick}>Use template<Icon name="right" size="xs" /></Button>
    </article>)}
  </div>
}

function ArtifactGrid({ artifacts, state, actionsOf }) {
  return <div data-collection-grid="" data-artifact-grid="">
    {artifacts.map(artifact => <ArtifactCard key={artifact.id} artifact={artifact} state={state} actionsOf={actionsOf} />)}
  </div>
}

function ArtifactList({ artifacts, state }) {
  return <ul data-artifact-list="">
    {artifacts.map(artifact => <li key={artifact.id}>
      <span data-artifact-list-icon=""><Icon name={typeOf(artifact).icon} size="md" variant="bold" /></span>
      <div data-artifact-list-title="">
        <a href={artifactHref(artifact)}>{artifact.title}</a>
        <HeadingFacts facts={artifactFacts(state, artifact)} />
      </div>
      <span data-artifact-list-time="">{updated(artifact)}</span>
      <Button asChild variant="ghost" size="icon-sm">
        <a href={artifactHref(artifact)} aria-label={`Open ${artifact.title}`}><Icon name="right" size="sm" /></a>
      </Button>
    </li>)}
  </ul>
}

export function ArtifactsCollection({ state, artifacts, items, templates = [], actionsOf }) {
  const [view, setView] = useState('all')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [sort, setSort] = useState('updated')
  const [layout, setLayout] = useState('grid')
  const owned = artifact => artifact.byId === state.user?.Id
  const mine = artifacts.filter(owned)
  const shared = artifacts.filter(artifact => !owned(artifact))
  const types = [...new Set(artifacts.map(a => typeOf(a).label))].sort()
  const term = search.toLowerCase().trim()
  const rows = (view === 'mine' ? mine : view === 'shared' ? shared : artifacts).filter(artifact => {
    const label = typeOf(artifact).label
    return (!type || label === type) && (!term || `${artifact.title} ${label}`.toLowerCase().includes(term))
  }).sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : updatedAt(b).localeCompare(updatedAt(a)) || a.title.localeCompare(b.title))

  const shownTemplates = templates.filter(t => !term || `${t.label} ${t.sub}`.toLowerCase().includes(term))
  const empty = () => {
    if (term || type) return <CollectionEmpty title="No matching apps" detail="Try another search or type.">
      <Button type="button" variant="tonal" onClick={() => { setSearch(''); setType('') }}>Clear filters</Button>
    </CollectionEmpty>
    if (view === 'shared') return <CollectionEmpty title="Nothing shared with you yet" detail="Apps your teammates share with you will appear here." icon="people" />
    return <CollectionEmpty title="No apps yet" detail="Start from a template, or ask Raya for a dashboard, a report or a brief." icon="apps">
      <NewArtifact items={items} />
      {templates.length > 0 && <Button type="button" variant="tonal" theme="neutral" onClick={() => setView('templates')}>Browse templates</Button>}
    </CollectionEmpty>
  }

  /* Thread shell (9 Dec 2026, client): a quiet list. Title and New on one line; search only once there is something to search; the
     rarely used controls (which apps, sort, layout, templates) sit in one ⋯ menu. With no apps, the page is the template gallery. */
  if (threadShell) {
    const nothing = artifacts.length === 0
    const showTemplates = nothing || view === 'templates'
    return <section data-collection="artifacts" data-artifacts-quiet="" aria-labelledby="artifacts-heading">
      <header data-artifacts-quiet-head="">
        <h1 id="artifacts-heading">{showTemplates && !nothing ? 'Templates' : 'Artifacts'}</h1>
        <span data-artifacts-quiet-spacer="" />
        {!nothing && <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" theme="neutral" aria-label="View options"><Icon name="more" size="sm" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" data-artifacts-view-menu="">
            <DropdownMenuLabel>Show</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={view} onValueChange={setView}>
              <DropdownMenuRadioItem value="all">All artifacts</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="mine">Created by me</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="shared">Shared with me</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="templates">Templates</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Sort</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
              {sorts.map(o => <DropdownMenuRadioItem key={o.value} value={o.value}>{o.label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Layout</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={layout} onValueChange={setLayout}>
              {layouts.map(o => <DropdownMenuRadioItem key={o.value} value={o.value}>{o.label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>}
        <NewArtifact items={items} />
      </header>
      {nothing && <p data-artifacts-quiet-lede="">Start from a template, or ask Raya in any thread for a dashboard, a report or a brief.</p>}
      {!nothing && <SectionToolbar search={{ label: showTemplates ? 'Search templates' : 'Search artifacts', value: search, onChange: setSearch }} />}
      <div data-collection-body="">
        {showTemplates
          ? (shownTemplates.length ? <TemplateGrid templates={shownTemplates} /> : <CollectionEmpty title="No matching templates" detail="Try another search." />)
          : rows.length ? (layout === 'grid' ? <ArtifactGrid artifacts={rows} state={state} actionsOf={actionsOf} /> : <ArtifactList artifacts={rows} state={state} />) : empty()}
      </div>
    </section>
  }

  return <section data-collection="artifacts" aria-labelledby="artifacts-heading">
    <CollectionTabSet value={view} onValueChange={setView} activationMode="manual">
      {/* Tabs and toolbar stay pinned under the top bar while the list scrolls (user, 8 Dec 2026). */}
      <div data-apps-sticky="">
        <div data-artifact-header="" data-page-masthead="">
          <PageHeader title="Apps" titleId="artifacts-heading" icon="apps" variant="section" />
          <NewArtifact items={items} />
        </div>
        <CollectionTabs items={tabsOf(artifacts.length, mine.length, shared.length, templates.length)} value={view} label="App sections" />
        <div data-artifact-tools="">
          <SectionToolbar search={{ label: view === 'templates' ? 'Search templates' : 'Search apps', value: search, onChange: setSearch }}>
            {view !== 'templates' && types.length > 1 && <SegmentMenu label="Type" value={type || 'all'} onChange={value => setType(value === 'all' ? '' : value)}
              options={[{ value: 'all', label: 'All types' }, ...types.map(label => ({ value: label, label }))]} />}
            {view !== 'templates' && <SegmentMenu label="Sort" value={sort} onChange={setSort} options={sorts.map(option => ({ ...option, icon: 'sort' }))} />}
            {view !== 'templates' && <SegmentedControl label="Layout" value={layout} onChange={setLayout} options={layouts} />}
          </SectionToolbar>
          {view !== 'templates' && (type || sort !== 'updated') && <FilterBar label="Active filters and sorting" onClearAll={() => { setType(''); setSort('updated') }}>
            {type && <RecordChip tone="info" label={`Type: ${type}`} onRemove={() => setType('')} />}
            {sort !== 'updated' && <RecordChip label="Name A to Z" icon={<Icon name="sortUp" size="xs" />} onRemove={() => setSort('updated')} />}
          </FilterBar>}
        </div>
      </div>
      {['all', 'mine', 'shared', 'templates'].map(id => <TabsContent key={id} value={id} data-collection-body="">
        {id === view && (id === 'templates'
          ? (shownTemplates.length ? <TemplateGrid templates={shownTemplates} /> : <CollectionEmpty title="No matching templates" detail="Try another search." />)
          : rows.length ? (layout === 'grid' ? <ArtifactGrid artifacts={rows} state={state} actionsOf={actionsOf} /> : <ArtifactList artifacts={rows} state={state} />) : empty())}
      </TabsContent>)}
    </CollectionTabSet>
  </section>
}

function ViewerBreadcrumb() {
  return <nav aria-label="Breadcrumb" data-artifact-crumb="">
    <a href="#/apps"><Icon name="left" size="sm" />Apps</a>
  </nav>
}

/* The open app's header (user, 8 Dec 2026): 1 row like the record pages. Back is an icon beside the title; Refresh and Download are
   visible buttons next to Share; Copy link, Details and Delete stay in ⋯. */
/* Thread shell (9 Dec 2026, client: "I opened only this artifact, so close it, don't go back"): × closes the artifact. Opened from a
   thread (chat column open), it returns to that thread full width; otherwise to the Artifacts list. */
function CloseArtifact() {
  const { state, dispatch, go } = useStore()
  const thread = state.sideChat && state.sideChat !== 'new' ? state.sideChat : null
  const close = () => { if (thread) { dispatch({ type: 'set', key: 'sideChat', value: null }); go('/chat/' + thread) } else go('/apps') }
  // Beside a thread the × is solid (docs/side-panel-headers.md): it closes this panel, and must not read like the chat's controls.
  return <Tooltip><TooltipTrigger asChild><Button variant={thread ? 'tonal' : 'ghost'} size="icon-sm" theme="neutral" aria-label="Close" data-artifact-back="" data-solid-close={thread ? '' : undefined} onClick={close}>
    <Icon name="x" size="sm" />
  </Button></TooltipTrigger><TooltipContent>{thread ? 'Close and return to the thread' : 'Close'}</TooltipContent></Tooltip>
}
const VISIBLE = ['refresh', 'download']
export function ArtifactDetailHeader({ artifact, state, actions, onShare }) {
  const owner = userName(state, artifact.byId)
  // Thread shell header rule: Refresh and Download are quiet icon buttons, Share is the one tonal action, the rest live in ⋮.
  const shown = actions.filter(action => VISIBLE.includes(action.id)).map(({ separate, ...action }) => ({ ...action, label: action.id === 'download' ? 'Download' : action.label, ...(threadShell ? { iconOnly: true } : {}) }))
  const more = actions.filter(action => !VISIBLE.includes(action.id))
  return <div data-collection="artifact-detail" data-artifact-detail-top="" data-artifact-detail-row="">
    {threadShell ? <CloseArtifact /> : <Tooltip><TooltipTrigger asChild><Button asChild variant="ghost" size="icon-sm" theme="neutral">
      <a href="#/apps" aria-label="Back to Apps" data-artifact-back=""><Icon name="left" size="sm" /></a>
    </Button></TooltipTrigger><TooltipContent>Back to Apps</TooltipContent></Tooltip>}
    <PageHeader title={artifact.title} icon={typeOf(artifact).icon}
      facts={[
        { key: 'type', text: typeOf(artifact).label },
        { key: 'owner', text: owner === state.user?.Name ? 'You' : owner },
        { key: 'update', text: updated(artifact) },
      ]}
      status={{ label: accessLabel(artifact), tone: 'neutral', icon: accessLabel(artifact) === 'Only you' ? 'lock' : 'people' }}
      primary={onShare ? { id: 'share', label: 'Share', icon: 'people', variant: threadShell ? 'tonal' : 'solid', onSelect: onShare } : undefined}
      actions={shown} more={more} moreLabel="More app actions" />
  </div>
}

export function ArtifactUnavailable({ reason }) {
  return <section data-collection="artifact-detail" data-artifact-detail-top="">
    <ViewerBreadcrumb />
    <PageHeader title="No access" />
    <div data-collection-body="">
      <CollectionEmpty icon="lock" title="You cannot open this" detail={reason}>
        <Button asChild variant="outline"><a href="#/apps">Back to Apps</a></Button>
      </CollectionEmpty>
    </div>
  </section>
}
