import { useState } from 'react'
import { Icon } from '@/components/icons'
import { CardShell, HeadingFacts } from '@/components/patterns/card-shell'
import { FilterBar } from '@/components/patterns/filter-bar'
import { PageHeader } from '@/components/patterns/page-frames'
import { RecordChip } from '@/components/patterns/record-controls'
import { SectionToolbar, SegmentMenu, SegmentedControl } from '@/components/patterns/section-toolbar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { TabsContent } from '@/components/ui/tabs'
import { accessLabel, typeOf } from '@/artifacts'
import { userName } from '@/admin'
import { rel } from '@/time'
import { CollectionEmpty, CollectionTabs, CollectionTabSet } from '@/features/collections/collection-controls'
import { ArtifactPreview, artifactFacts, artifactStatus, artifactTone } from './artifact-poster'

const tabsOf = (total, owned, shared) => [
  { id: 'all', text: 'All', icon: 'customObject', count: total },
  { id: 'mine', text: 'Created by me', icon: 'user', count: owned },
  { id: 'shared', text: 'Shared with me', icon: 'people', count: shared },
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
function ArtifactCard({ artifact, state }) {
  const facts = artifactFacts(state, artifact).filter(fact => fact.key !== 'access')
  return <article data-artifact-card="" data-tone={artifactTone(artifact)}>
    <CardShell titleElement="h2" icon={typeOf(artifact).icon} status={artifactStatus(artifact)} facts={facts}
      title={<a href={artifactHref(artifact)} data-artifact-card-link="">{artifact.title}</a>}
      footerMeta={<time dateTime={updatedAt(artifact) || undefined}>{updated(artifact)}</time>}
      secondaryAction={<span data-artifact-open="" aria-hidden="true">Open<Icon name="right" size="sm" /></span>}>
      <ArtifactPreview artifact={artifact} />
    </CardShell>
  </article>
}

function ArtifactGrid({ artifacts, state }) {
  return <div data-collection-grid="" data-artifact-grid="">
    {artifacts.map(artifact => <ArtifactCard key={artifact.id} artifact={artifact} state={state} />)}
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

export function ArtifactsCollection({ state, artifacts, items, starters = [] }) {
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

  const empty = () => {
    if (term || type) return <CollectionEmpty title="No matching apps" detail="Try another search or type.">
      <Button type="button" variant="tonal" onClick={() => { setSearch(''); setType('') }}>Clear filters</Button>
    </CollectionEmpty>
    if (view === 'shared') return <CollectionEmpty title="Nothing shared with you yet" detail="Apps your teammates share with you will appear here." icon="people" />
    return <CollectionEmpty title="No apps yet" detail="Ask Raya for a dashboard or a brief, or make a scorecard." icon="apps"><NewArtifact items={items} /></CollectionEmpty>
  }

  return <section data-collection="artifacts" aria-labelledby="artifacts-heading">
    <div data-artifact-header="" data-page-masthead="">
      <PageHeader title="Apps" titleId="artifacts-heading" icon="apps" variant="section" />
      <NewArtifact items={items} />
    </div>
    {starters.length > 0 && <section data-app-starters="" aria-labelledby="app-starters-heading">
      <h2 id="app-starters-heading" data-app-starters-heading="">Make something new</h2>
      <div data-app-starters-row="">
        {starters.map(s => <button key={s.kind} type="button" data-app-starter="" onClick={s.onClick}>
          <span data-app-starter-icon=""><Icon name={s.icon} size="md" variant="bulk" /></span>
          <span data-app-starter-copy=""><strong>{s.kind}</strong><span>{s.label}</span><small>{s.sub}</small></span>
        </button>)}
      </div>
    </section>}
    <CollectionTabSet value={view} onValueChange={setView} activationMode="manual">
      <CollectionTabs items={tabsOf(artifacts.length, mine.length, shared.length)} value={view} label="App sections" />
      {['all', 'mine', 'shared'].map(id => <TabsContent key={id} value={id} data-collection-body="">
        {id === view && <>
          <div data-artifact-tools="">
            <SectionToolbar search={{ label: 'Search apps', value: search, onChange: setSearch }}>
              {types.length > 1 && <SegmentMenu label="Type" value={type || 'all'} onChange={value => setType(value === 'all' ? '' : value)}
                options={[{ value: 'all', label: 'All types' }, ...types.map(label => ({ value: label, label }))]} />}
              <SegmentMenu label="Sort" value={sort} onChange={setSort} options={sorts.map(option => ({ ...option, icon: 'sort' }))} />
              <SegmentedControl label="Layout" value={layout} onChange={setLayout} options={layouts} />
            </SectionToolbar>
            {(type || sort !== 'updated') && <FilterBar label="Active filters and sorting" onClearAll={() => { setType(''); setSort('updated') }}>
              {type && <RecordChip tone="info" label={`Type: ${type}`} onRemove={() => setType('')} />}
              {sort !== 'updated' && <RecordChip label="Name A to Z" icon={<Icon name="sortUp" size="xs" />} onRemove={() => setSort('updated')} />}
            </FilterBar>}
          </div>
          {rows.length ? (layout === 'grid' ? <ArtifactGrid artifacts={rows} state={state} /> : <ArtifactList artifacts={rows} state={state} />) : empty()}
        </>}
      </TabsContent>)}
    </CollectionTabSet>
  </section>
}

function ViewerBreadcrumb() {
  return <nav aria-label="Breadcrumb" data-artifact-crumb="">
    <a href="#/apps"><Icon name="left" size="sm" />Apps</a>
  </nav>
}

export function ArtifactDetailHeader({ artifact, state, actions, onShare }) {
  const owner = userName(state, artifact.byId)
  return <div data-collection="artifact-detail" data-artifact-detail-top="">
    <ViewerBreadcrumb />
    <PageHeader title={artifact.title} icon={typeOf(artifact).icon}
      facts={[
        { key: 'type', text: typeOf(artifact).label },
        { key: 'owner', text: owner === state.user?.Name ? 'You' : owner },
        { key: 'update', text: updated(artifact) },
      ]}
      status={{ label: accessLabel(artifact), tone: 'neutral' }}
      primary={onShare ? { id: 'share', label: 'Share', icon: 'people', variant: 'solid', onSelect: onShare } : undefined}
      more={actions} moreLabel="More app actions" />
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
