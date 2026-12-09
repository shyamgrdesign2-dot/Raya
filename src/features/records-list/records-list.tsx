import { useEffect, useRef } from 'react'
import type { ComponentProps, ComponentType, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { PageHeader } from '@/components/patterns/page-frames'
import type { FrameAction } from '@/components/patterns/page-frames'
import type { Board } from '@/components/RecordViews'
import { OBJECTS, SLUG_OF } from '@/crm'
import { threadShell } from '@/app/flags'
import { useIsMobile } from '@/hooks/use-mobile'
import { useStore } from '@/store'
import { NewRecordSheet } from '@/features/record-entry/new-record-sheet'
import { RecordToolbar } from './record-toolbar'
import type { RecordLayout, RecordToolbarControls } from './record-toolbar'

type RecordQuery = Record<string, string | undefined>

export type ListObject = string
export type RecordOpenEvent = KeyboardEvent<HTMLElement> | MouseEvent<HTMLElement>

type BoardRenderer = ComponentType<ComponentProps<typeof Board> & {
  onAdd: (value: string | null) => void
  selected: ReadonlySet<string>
  onSelect: (id: string) => void
}>

export interface RecordsListProps {
  object: ListObject
  query: RecordQuery
  Records: ComponentType<RecordsRendererProps>
  BoardComponent?: BoardRenderer
  moduleTabs?: ReactNode
  moduleActions?: readonly FrameAction[]
  onPeek?: (target: { object: ListObject; id: string }, event?: RecordOpenEvent) => void
  onInbox?: (scope: ListObject) => void
}

interface RecordsHeaderProps {
  count: number
  waiting: number
  onNew: () => void
  onImport: () => void
  onCycle: () => void
  onOpenForm: () => void
  onExport: () => void
  onReview: () => void
  openEmailDiscovery?: () => void
}

interface RecordsRendererProps {
  slug: string
  title: string
  head: null
  defaultLayout: RecordLayout | undefined
  initialQuery: RecordQuery
  resultsId: string
  tabbedResults: boolean
  renderHeader: (context: RecordsHeaderProps) => ReactNode
  renderRecordToolbar: (context: RecordToolbarControls) => ReactNode
  onOpenRecord: ((id: string, event?: RecordOpenEvent) => void) | undefined
  onEmailNoticeDismiss?: () => void
  BoardComponent?: BoardRenderer
  EntrySheet: typeof NewRecordSheet
}

export function RecordsListPilot({ object, query, Records, BoardComponent, moduleTabs, moduleActions = [], onPeek, onInbox }: RecordsListProps) {
  const { go } = useStore() as unknown as { go: (path: string) => void }
  const mobile = useIsMobile()
  const page = useRef<HTMLDivElement>(null)
  const deal = object === 'deal'
  const meta = OBJECTS[object]
  const titleId = `${object}-list-title`
  const resultsId = `${object}-list-results`

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (!(event.target instanceof HTMLElement) || event.target.closest('input,textarea,select,[contenteditable="true"],[role="menu"]')) return
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      const key = event.key.toLowerCase()
      if (key === 'f' || key === '/') {
        const element = page.current?.querySelector<HTMLElement>(key === 'f' ? '[data-record-filter] > button' : '[data-record-search]')
        if (!element) return
        event.preventDefault()
        element.focus()
        if (key === 'f') element.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const moreLabel = deal ? 'More deal actions' : undefined
  function focusDealActions() {
    const button = page.current?.querySelector<HTMLButtonElement>('button[aria-label="More deal actions"]')
    button?.focus({ preventScroll: true })
  }

  function renderHeader({ count, waiting, onNew, onImport, onCycle, onExport, onOpenForm, onReview, openEmailDiscovery }: RecordsHeaderProps) {
    const more: FrameAction[] = [
      { id: 'import', label: 'Import', icon: 'upload', onSelect: onImport },
      { id: 'export', label: 'Export CSV', icon: 'download', onSelect: onExport },
      ...(openEmailDiscovery ? [{ id: 'email-discovery', label: 'Review deals found in email', icon: 'mail' as const, onSelect: () => {
        requestAnimationFrame(() => {
          focusDealActions()
          openEmailDiscovery()
        })
      } }] : []),
      { id: 'form', label: 'Intake form', icon: 'form', onSelect: onOpenForm, separate: true },
      { id: 'settings', label: 'Object settings', icon: 'gear', onSelect: () => go('/settings/data-model?object=' + object) },
      ...moduleActions,
    ]
    return <div data-record-list-chrome="">
      <PageHeader title={meta.label} titleId={titleId} icon={meta.icon} variant="section" count={count}
        primary={{ id: 'new', label: `New ${meta.one.toLowerCase()}`, icon: 'plus', variant: 'solid', theme: 'primary', onSelect: onNew }}
        actions={[
          ...(deal ? [{ id: 'cycle', label: 'Sales cycle', icon: 'clock' as const, onSelect: onCycle }] : []),
          ...(waiting > 0 ? [{ id: 'review', label: 'Review', icon: 'inbox' as const, count: waiting, onSelect: onInbox ? () => onInbox(object) : onReview }] : []),
        ]}
        more={more} moreLabel={moreLabel} />
      {moduleTabs}
    </div>
  }

  function renderRecordToolbar(controls: RecordToolbarControls) {
    return <RecordToolbar controls={controls} searchLabel={`Search ${meta.label.toLowerCase()}`} deal={deal} resultsId={resultsId} />
  }

  // Board is the primary layout for every record list on desktop (8 Dec 2026, sixteenth review); Table is the secondary view.
  // The thread shell opens every record list as a table (plan E, review call 9 Dec 2026); Board stays one click away in the view menu.
  const defaultLayout = threadShell || mobile ? 'table' : 'board'
  return <div ref={page} data-record-list={object} data-deals-pilot={deal ? '' : undefined} aria-labelledby={titleId}>
    <Records slug={SLUG_OF[object as keyof typeof SLUG_OF] ?? object} title={meta.label} head={null} defaultLayout={defaultLayout} initialQuery={query}
      BoardComponent={BoardComponent} EntrySheet={NewRecordSheet} renderHeader={renderHeader} renderRecordToolbar={renderRecordToolbar}
      onOpenRecord={onPeek ? (id, event) => onPeek({ object, id }, event) : undefined} onEmailNoticeDismiss={deal ? focusDealActions : undefined}
      resultsId={resultsId} tabbedResults={!mobile} />
  </div>
}
