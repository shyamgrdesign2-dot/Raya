import { useState } from 'react'
import { Icon } from '@/components/icons'
import type { IconName } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { RayaLoader } from '@/components/ui/raya-loader'
import type { RayaLoaderState } from '@/components/ui/raya-loader'
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface EmptyExample {
  id: string
  name: string
  icon: IconName
  title: string
  detail: string
  action?: { label: string; href: string }
}

const emptyExamples: EmptyExample[] = [
  { id: 'new', name: 'First run', icon: 'deal', title: 'No deals yet', detail: 'Connect your CRM to bring in every open deal and its history.', action: { label: 'Connect CRM', href: '#/connectors' } },
  { id: 'clear', name: 'Cleared', icon: 'inbox', title: 'Nothing waiting on you', detail: 'You handled 13 decisions today. New ones will appear here.', action: { label: 'See approved decisions', href: '#/inbox?tab=approved' } },
  { id: 'filter', name: 'Filtered', icon: 'filter', title: 'No deals match 2 filters', detail: 'Ben has no lost deals this quarter.' },
  { id: 'error', name: 'Error', icon: 'warn', title: 'Deals did not load', detail: 'You can still open the inbox and review earlier decisions.' },
  { id: 'permission', name: 'View only', icon: 'lock', title: 'Only admins can see billing', detail: 'Priya Natarajan manages billing for Northwind Sales.', action: { label: 'View workspace roles', href: '#/settings/team' } },
  { id: 'offline', name: 'Offline', icon: 'connector', title: 'You are offline', detail: 'Deals you opened today are still available. Changes will sync when you reconnect.' },
]

const skeletonTypes = [
  { id: 'table', name: 'Table', leaders: ['Deal', 'Stage', 'Amount'], rows: 3 },
  { id: 'record', name: 'Record', leaders: ['Stage', 'Close date', 'Owner'], rows: 2 },
  { id: 'board', name: 'Board', leaders: ['Evaluation', 'Proposal', 'Negotiation'], rows: 2 },
  { id: 'settings', name: 'Settings', leaders: ['Workspace name', 'Region', 'Default currency'], rows: 1 },
] as const

const loaders: { state: RayaLoaderState; label: string }[] = [
  { state: 'working', label: 'Reviewing the pipeline' },
  { state: 'waiting', label: 'Waiting for approval' },
  { state: 'paused', label: 'Paused' },
  { state: 'stopped', label: 'Stopped' },
  { state: 'error', label: 'Review failed' },
  { state: 'done', label: 'Review complete' },
]

function EmptyStates() {
  const [filtered, setFiltered] = useState(true)
  const [loaded, setLoaded] = useState(false)

  return (
    <section data-gallery-section="" aria-labelledby="gallery-empty">
      <h3 id="gallery-empty">Empty states</h3>
      <Tabs defaultValue="new" onValueChange={value => {
        if (value === 'filter') setFiltered(true)
        if (value === 'error') setLoaded(false)
      }}>
        <TabsList aria-label="Empty state examples" data-gallery-tabs="empty" style={{ height: 'auto', display: 'var(--gallery-tabs-display)' }}>
          {emptyExamples.map(example => <TabsTrigger key={example.id} value={example.id}>{example.name}</TabsTrigger>)}
        </TabsList>
        {emptyExamples.map(example => (
          <TabsContent key={example.id} value={example.id}>
            {(example.id === 'filter' && !filtered) || (example.id === 'error' && loaded) ? (
              <Alert role="status" variant="success" icon={<Icon name="checkCircle" variant="bold" size="sm" />}>
                <AlertTitle>{example.id === 'filter' ? 'Filters cleared' : 'Deals loaded'}</AlertTitle>
                <AlertDescription><a href="#/pipeline">Open the pipeline</a></AlertDescription>
              </Alert>
            ) : (
              <div data-gallery-empty-example={example.id}>
                {example.id === 'filter' && <div data-gallery-chips=""><Badge variant="outline">Ben Carter</Badge><Badge variant="outline">Lost this quarter</Badge></div>}
                <Empty data-gallery-empty="" className="items-start border-none p-4 text-left md:p-4">
                  <EmptyHeader className="items-start text-left">
                    <EmptyMedia variant="icon"><Icon name={example.icon} variant="bold" size="md" /></EmptyMedia>
                    <EmptyTitle><h4>{example.title}</h4></EmptyTitle>
                    <EmptyDescription>{example.detail}</EmptyDescription>
                  </EmptyHeader>
                  {(example.action || ['filter', 'error', 'offline'].includes(example.id)) && <EmptyContent className="items-start">
                    {example.action && <Button asChild variant={example.id === 'new' ? 'tonal' : 'outline'}><a href={example.action.href}>{example.action.label}</a></Button>}
                    {example.id === 'filter' && <Button variant="outline" onClick={() => setFiltered(false)}>Clear filters</Button>}
                    {example.id === 'error' && <Button variant="outline" onClick={() => setLoaded(true)}>Try again</Button>}
                    {example.id === 'offline' && <Badge variant="outline">3 changes waiting</Badge>}
                  </EmptyContent>}
                </Empty>
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  )
}

function SkeletonStates() {
  return (
    <section data-gallery-section="" aria-labelledby="gallery-skeletons">
      <h3 id="gallery-skeletons">Loading placeholders</h3>
      <Tabs defaultValue="table">
        <TabsList aria-label="Loading layout examples" data-gallery-tabs="skeleton" style={{ height: 'auto' }}>
          {skeletonTypes.map(example => <TabsTrigger key={example.id} value={example.id}>{example.name}</TabsTrigger>)}
        </TabsList>
        {skeletonTypes.map(example => (
          <TabsContent key={example.id} value={example.id}>
            <figure data-gallery-skeleton-layout={example.id} aria-label={example.name + ' loading preview'}>
              <div data-gallery-skeleton-labels="" aria-hidden="true">
                {example.leaders.map(label => <span key={label}>{label}</span>)}
              </div>
              <div data-gallery-skeleton-rows="" aria-hidden="true">
                {Array.from({ length: example.rows }, (_, index) => (
                  <div data-gallery-skeleton-row="" key={index}>
                    {example.leaders.map(label => <Skeleton key={label} data-gallery-skeleton="" style={{ backgroundColor: 'var(--gallery-skeleton-fill)' }} />)}
                  </div>
                ))}
              </div>
            </figure>
          </TabsContent>
        ))}
      </Tabs>
    </section>
  )
}

function SyncStates() {
  const [syncState, setSyncState] = useState<'stale' | 'cleared'>('stale')
  return (
    <section data-gallery-section="" aria-labelledby="gallery-banners">
      <h3 id="gallery-banners">Status banners</h3>
      <div data-gallery-banners="">
        <Alert variant="info" role="status" icon={<Icon name="info" variant="bold" size="sm" />}>
          <AlertTitle>Sample data</AlertTitle>
          <AlertDescription>These deals are examples until you connect a CRM.</AlertDescription>
        </Alert>
        {syncState === 'stale' ? (
          <Alert variant="warning" role="status" icon={<Icon name="clock" variant="bold" size="sm" />}>
            <AlertTitle>HubSpot stopped syncing at 09:42</AlertTitle>
            <AlertDescription>Deal amounts show the last saved data.</AlertDescription>
            <div data-gallery-banner-action="">
              <Dialog>
                <DialogTrigger asChild><Button variant="outline">Reconnect</Button></DialogTrigger>
                <DialogContent data-size="sm">
                  <DialogHeader>
                    <DialogTitle>Reconnect HubSpot</DialogTitle>
                    <DialogDescription>Refresh deal amounts using the last saved connection.</DialogDescription>
                  </DialogHeader>
                  <DialogBody>Raya will reload the existing deals and keep changes made in this workspace.</DialogBody>
                  <DialogFooter>
                    <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                    <DialogClose asChild><Button variant="tonal" onClick={() => setSyncState('cleared')}>Reconnect</Button></DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </Alert>
        ) : (
          <Alert variant="success" role="status" icon={<Icon name="checkCircle" variant="bold" size="sm" />}>
            <AlertTitle>Connection restored</AlertTitle>
            <AlertDescription>All 7 deals are up to date.</AlertDescription>
          </Alert>
        )}
        <Alert variant="error" icon={<Icon name="warn" variant="bold" size="sm" />}>
          <AlertTitle>Forecast could not load</AlertTitle>
          <AlertDescription>Current deals and recent decisions are still available.</AlertDescription>
        </Alert>
      </div>
    </section>
  )
}

function OverlayExamples() {
  return (
    <section data-gallery-section="" aria-labelledby="gallery-overlays">
      <h3 id="gallery-overlays">Overlays</h3>
      <div data-gallery-overlay-actions="">
        <Dialog>
          <DialogTrigger asChild><Button variant="outline"><Icon name="inbox" />Review changes</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review 3 changes</DialogTitle>
              <DialogDescription>Suggested close dates for open deals.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <dl data-gallery-details="">
                <dt>Northstar Bio</dt><dd>7 January 2027</dd>
                <dt>Acme Corp</dt><dd>14 January 2027</dd>
                <dt>Brightline Health</dt><dd>18 January 2027</dd>
              </dl>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Close</Button></DialogClose>
              <Button variant="tonal" asChild><a href="#/inbox">Open inbox</a></Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Sheet>
          <TooltipProvider delayDuration={250}>
            <Tooltip>
              <TooltipTrigger asChild>
                <SheetTrigger asChild><Button variant="outline"><Icon name="history" />Sync history</Button></SheetTrigger>
              </TooltipTrigger>
              <TooltipContent>See the most recent HubSpot connection.</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>HubSpot sync history</SheetTitle>
              <SheetDescription>Pipeline activity for 7 December 2026.</SheetDescription>
            </SheetHeader>
            <SheetBody>
              <dl data-gallery-details="">
                <dt>10:06</dt><dd>Connection restored. 7 deals synced.</dd>
                <dt>09:42</dt><dd>Connection paused. 3 changes queued.</dd>
                <dt>09:15</dt><dd>Latest deal amounts saved.</dd>
              </dl>
            </SheetBody>
            <SheetFooter>
              <SheetClose asChild><Button variant="outline">Close</Button></SheetClose>
              <Button variant="tonal" asChild><a href="#/connectors">Open connectors</a></Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </section>
  )
}

export function StateGallery() {
  return (
    <section aria-labelledby="gallery-states" data-state-gallery="">
      <h2 id="gallery-states">States and overlays</h2>
      <div data-gallery-grid="">
        <EmptyStates />
        <SkeletonStates />
      </div>
      <SyncStates />
      <section data-gallery-section="" aria-labelledby="gallery-loader">
        <h3 id="gallery-loader">Raya work states</h3>
        <ul data-gallery-loader-states="">
          {loaders.map(({ state, label }) => <li key={state} data-gallery-loader-state={state}><RayaLoader state={state} size={20} /><span>{label}</span></li>)}
        </ul>
      </section>
      <OverlayExamples />
    </section>
  )
}

export default StateGallery
