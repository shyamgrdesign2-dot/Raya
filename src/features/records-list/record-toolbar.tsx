import { useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Check, Icon, SquareKanban, Table2 } from '@/components/icons'
import { threadShell } from '@/app/flags'
import type { IconName } from '@/components/icons'
import { RecordChip, RecordFilter } from '@/components/patterns/record-controls'
import type { RecordFilterClause, RecordFilterField, RecordFilterOperator } from '@/components/patterns/record-controls'
import { ColumnPicker } from '@/components/RecordViews'
import type { ViewControls, ViewTabs } from '@/components/RecordViews'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useIsMobile } from '@/hooks/use-mobile'
import { SegmentedControl } from '@/components/patterns/section-toolbar'
import { SearchField } from '@/components/patterns/search-field'
import { FilterBar } from '@/components/patterns/filter-bar'
import { optionsOf } from '@/crm'
import { opsOf } from '@/data/crmViews'

export type RecordLayout = 'table' | 'board' | 'form'
type RecordControls = Omit<ComponentProps<typeof ViewControls>, 'filterControl' | 'layoutControl'>
type SavedViews = ComponentProps<typeof ViewTabs> & { counts?: Record<string, number> }

export type RecordToolbarControls = RecordControls & {
  aiChip?: ReactNode
  search: string
  onSearch: (value: string) => void
  savedViews: SavedViews
  defaultColumns: string[] | null
  boardFieldKey: string | null
  onExitForm: () => void
  viewNote?: string
}

interface SortCondition { key: string; dir: 'asc' | 'desc' }
interface RecordView {
  filters?: RecordFilterClause[]
  sorts?: SortCondition[]
  conj?: 'and' | 'or'
  groupBy?: string | null
  columns?: string[] | null
}
interface ListField { key: string; label: string; type: string }
interface LegacyOperator { id: string; label: string; value?: boolean; unit?: string }

const layouts: ReadonlyArray<{ id: RecordLayout; label: string; icon: IconName }> = [
  { id: 'board', label: 'Board', icon: 'pipeline' },
  { id: 'table', label: 'Table', icon: 'column' },
]

function filterFields(fields: ListField[]): RecordFilterField[] {
  return fields.map(field => {
    const options = optionsOf(field).map((option: { value: unknown; label: string }) => ({
      value: String(option.value), label: option.label,
    }))
    const input: RecordFilterOperator['input'] = options.length ? 'choice'
      : field.type === 'currency' || field.type === 'number' ? 'number'
      : field.type === 'date' ? 'date' : 'text'
    const operators: LegacyOperator[] = opsOf(field)
    return {
      key: field.key, label: field.label, options,
      operators: operators.filter(operator => operator.id !== 'in' || options.length > 0).map(operator => ({
        id: operator.id, label: operator.label, unit: operator.unit,
        input: !operator.value ? undefined : operator.id === 'in' ? 'multiple' : operator.unit ? 'number' : input,
      })),
    }
  })
}

function conditionLabel(fields: readonly RecordFilterField[], clause: RecordFilterClause) {
  const field = fields.find(item => item.key === clause.key)
  const operator = field?.operators.find(item => item.id === clause.op)
  const values = Array.isArray(clause.value) ? clause.value : clause.value == null ? [] : [clause.value]
  const value = values.map(item => field?.options?.find(option => option.value === item)?.label ?? String(item)).join(', ')
  return [field?.label ?? clause.key, operator?.label ?? clause.op, value, value && operator?.unit].filter(Boolean).join(' ')
}

const viewIcons: Record<string, IconName> = {
  all: 'column', v_tier1: 'tag', v_look: 'spark', v_champ: 'star', v_acme: 'building',
  v_open: 'pipeline', v_30: 'calendar', v_renew: 'history',
}

function SavedViewPicker({ views, counts, vid, onPick, pinned, onPin, dirty, onSave, onSaveAs, onRename, onDelete, onAddAi, onExport, deal, resultsId, quiet = false }: SavedViews & { deal: boolean; resultsId: string; quiet?: boolean }) {
  // Thread shell (plan E): saved views are one pill select, not a tab row; their actions live in the ⋮ view menu.
  const mobile = useIsMobile() || quiet
  const items = (views as Array<{ id: string; name: string; aiCols?: unknown[] }>).map(item =>
    deal && item.id === 'all' ? { ...item, name: 'All deals' } : item,
  )
  const selected = items.find(item => item.id === vid)
  const isAiView = (item: typeof items[number]) => item.id === 'v_look' || Boolean(item.aiCols?.length)
  const viewIcon = (item: typeof items[number]) => <span data-record-view-glyph="" data-record-ai-glyph={isAiView(item) ? '' : undefined}>
    <Icon name={isAiView(item) ? 'spark' : viewIcons[item.id] ?? 'file'} size="xs" variant={item.id === vid ? 'bulk' : 'linear'} />
  </span>
  // A lone "All" view is not a choice (user, 8 Dec 2026): hide the strip and keep only the view actions; filters do the narrowing.
  const single = items.length < 2
  return <div data-record-toolbar-views="" data-record-views="" data-single-view={single ? '' : undefined}>
    {single ? null : mobile ? <Select value={vid} onValueChange={onPick}>
      <SelectTrigger aria-label={dirty ? 'Saved view, unsaved changes' : 'Saved view'} title={selected?.name}
        data-record-ai={selected && isAiView(selected) ? '' : undefined}>
        <SelectValue />
        {dirty && <span data-record-view-dirty="" aria-hidden="true" />}
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {items.map(item => <SelectItem key={item.id} value={item.id}>{viewIcon(item)}{item.name}</SelectItem>)}
      </SelectContent>
    </Select> : <Tabs value={vid} onValueChange={onPick} activationMode="manual" data-record-toolbar-tabs="">
      <TabsList variant="line" aria-label="Saved views" className="p-0">
        {items.map(item => <TabsTrigger key={item.id} value={item.id} title={item.name} aria-label={item.name}
          aria-controls={resultsId} data-record-ai={isAiView(item) ? '' : undefined} className="after:hidden">
          {viewIcon(item)}<span data-record-view-label="">{item.name}</span>
          {counts?.[item.id] != null && <span data-record-view-count="" aria-label={`${counts[item.id]} records`}>{counts[item.id]}</span>}
          {dirty && item.id === vid && <span data-record-view-dirty="" title="Unsaved changes" />}
        </TabsTrigger>)}
      </TabsList>
    </Tabs>}
    {!quiet && <DropdownMenu>
      <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon-sm" aria-label="More view actions">
        <Icon name="more" size="sm" variant="bold" />
      </Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" collisionPadding={8}>
        {vid !== 'all' && <DropdownMenuItem onSelect={onSave}><Icon name="check" size="sm" variant="bulk" />Save view</DropdownMenuItem>}
        <DropdownMenuItem onSelect={onSaveAs}><Icon name="plus" size="sm" variant="bulk" />Save as new view</DropdownMenuItem>
        {vid !== 'all' && <DropdownMenuItem onSelect={onRename}><Icon name="edit" size="sm" variant="bulk" />Rename view</DropdownMenuItem>}
        {onPin && <DropdownMenuItem onSelect={onPin}><Icon name="star" size="sm" variant="bulk" />{pinned ? 'Unpin view from the sidebar' : 'Pin view to the sidebar'}</DropdownMenuItem>}
        {onAddAi && <DropdownMenuItem data-record-ai="" onSelect={onAddAi}><Icon name="spark" size="sm" variant="bulk" />Add AI column</DropdownMenuItem>}
        <DropdownMenuItem onSelect={onExport}><Icon name="download" size="sm" variant="bulk" />Export CSV</DropdownMenuItem>
        {vid !== 'all' && <><DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}><Icon name="trash" size="sm" variant="bulk" />Delete view</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>}
  </div>
}

/* Table or Board (Dec 2026 review): the same segmented control as the Inbox filters, so every control in the bar is 1 height. */
function LayoutPicker({ value, onChange }: { value: RecordLayout; onChange: (value: RecordLayout) => void; deal: boolean }) {
  return <span data-record-layout="">
    <SegmentedControl label="View layout" value={value} onChange={next => onChange(next as RecordLayout)}
      options={layouts.map(layout => ({ value: layout.id, label: layout.label, icon: layout.icon }))} />
  </span>
}

function SortSettings({ fields, sorts, onChange }: { fields: ListField[]; sorts: SortCondition[]; onChange: (sorts: SortCondition[]) => void }) {
  const [field, setField] = useState(sorts[0]?.key ?? fields[0]?.key ?? '')
  const key = fields.some(item => item.key === field) ? field : fields[0]?.key ?? ''
  function apply(dir: SortCondition['dir']) {
    onChange([...sorts.filter(sort => sort.key !== key), { key, dir }])
  }
  return <div data-record-sort-settings="">
    <Select value={key} onValueChange={setField}>
      <SelectTrigger aria-label="Sort by"><SelectValue placeholder="Sort by" /></SelectTrigger>
      <SelectContent position="popper">{fields.map(item => <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>)}</SelectContent>
    </Select>
    <div data-record-sort-actions="">
      <Button type="button" variant="tonal" size="sm" disabled={!key} onClick={() => apply('asc')}><Icon name="up" size="xs" />Ascending</Button>
      <Button type="button" variant="tonal" size="sm" disabled={!key} onClick={() => apply('desc')}><Icon name="down" size="xs" />Descending</Button>
    </div>
  </div>
}

function Customize({ columns, defaultColumns, groupFields, boardFieldKey, layout, deal, view, update }: {
  columns: ListField[]; defaultColumns: string[] | null; groupFields: ListField[]; boardFieldKey: string | null;
  layout: RecordLayout; deal: boolean; view: RecordView; update: (value: Partial<RecordView>) => void
}) {
  const noGroup = '_no_group'
  const currentGroup = layout === 'board' ? boardFieldKey : view.groupBy
  const canUngroup = layout === 'table' || !deal
  const [open, setOpen] = useState(false)
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><Button type="button" size="md" variant="tonal" theme="neutral" aria-label="Customize" title="Customize">
      <Icon name="settings" size="sm" variant={open ? 'bulk' : 'linear'} /><span data-record-toolbar-caption="">Customize</span>
    </Button></PopoverTrigger>
    <CustomizeContent columns={columns} defaultColumns={defaultColumns} groupFields={groupFields} boardFieldKey={boardFieldKey}
      layout={layout} deal={deal} view={view} update={update} />
  </Popover>
}

function CustomizeContent({ columns, defaultColumns, groupFields, boardFieldKey, layout, deal, view, update }: {
  columns: ListField[]; defaultColumns: string[] | null; groupFields: ListField[]; boardFieldKey: string | null;
  layout: RecordLayout; deal: boolean; view: RecordView; update: (value: Partial<RecordView>) => void
}) {
  const noGroup = '_no_group'
  const currentGroup = layout === 'board' ? boardFieldKey : view.groupBy
  const canUngroup = layout === 'table' || !deal
  return <PopoverContent data-record-tools-popover="" data-record-display-popover="" align="end" aria-label="Customize view">
      <header data-popover-header=""><Icon name="settings" size="sm" variant="bulk" />Customize view</header>
      <label data-record-display-label="" htmlFor="record-table-group">Group by</label>
      <Select value={currentGroup || noGroup} onValueChange={groupBy => update({ groupBy: groupBy === noGroup ? (layout === 'board' ? '' : null) : groupBy })}>
        <SelectTrigger id="record-table-group"><SelectValue /></SelectTrigger>
        <SelectContent position="popper">
          {canUngroup && <SelectItem value={noGroup}>No grouping</SelectItem>}
          {groupFields.map(field => <SelectItem key={field.key} value={field.key}>{field.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <details data-record-customize-section="">
        <summary>Sorting</summary>
        <SortSettings fields={columns} sorts={view.sorts ?? []} onChange={sorts => update({ sorts })} />
      </details>
      {layout === 'table' && <details data-record-customize-section="" open>
        <summary>Columns</summary>
        <ColumnPicker fields={columns} columns={view.columns ?? null} defaultColumns={defaultColumns}
          onChange={(value: string[] | null) => update({ columns: value })} />
      </details>}
    </PopoverContent>
}

/* Thread shell view menu (plan E, Shyam 9 Dec 2026): the only control besides search and Filter. One vertical ⋮ at the far right
   holds the Table / Board switch, Customize (opens the same panel, anchored here) and the saved view's actions. */
function ViewMenu({ layout, onLayout, customize, savedViews }: {
  layout: RecordLayout; onLayout: (value: RecordLayout) => void
  customize: Omit<ComponentProps<typeof CustomizeContent>, 'layout'>; savedViews: SavedViews
}) {
  const [customizing, setCustomizing] = useState(false)
  const { vid, pinned, onPin, onSave, onSaveAs, onRename, onDelete, onAddAi, onExport } = savedViews
  const layouts: ReadonlyArray<{ id: RecordLayout; label: string; icon: typeof Table2 }> = [
    { id: 'table', label: 'Table', icon: Table2 }, { id: 'board', label: 'Board', icon: SquareKanban },
  ]
  return <Popover open={customizing} onOpenChange={setCustomizing}>
    <DropdownMenu>
      <PopoverAnchor asChild>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" data-record-view-menu="" aria-label="View options" title="View options">
            <Icon name="more" size="sm" variant="bold" />
          </Button>
        </DropdownMenuTrigger>
      </PopoverAnchor>
      <DropdownMenuContent align="end" collisionPadding={8} data-record-view-menu-content=""
        onCloseAutoFocus={event => { if (customizing) event.preventDefault() }}>
        <div data-record-view-layouts="" role="group" aria-label="Layout">
          {layouts.map(item => <DropdownMenuItem key={item.id} role="menuitemradio" aria-checked={layout === item.id}
            data-on={layout === item.id ? '' : undefined} onSelect={() => onLayout(item.id)}>
            <item.icon aria-hidden="true" />{item.label}
          </DropdownMenuItem>)}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setTimeout(() => setCustomizing(true), 0)}><Icon name="settings" size="sm" />Customize</DropdownMenuItem>
        {onAddAi && <DropdownMenuItem onSelect={onAddAi}><Icon name="spark" size="sm" />Add AI column</DropdownMenuItem>}
        <DropdownMenuItem onSelect={onExport}><Icon name="download" size="sm" />Export CSV</DropdownMenuItem>
        <DropdownMenuSeparator />
        {vid !== 'all' && <DropdownMenuItem onSelect={onSave}><Icon name="check" size="sm" />Save view</DropdownMenuItem>}
        <DropdownMenuItem onSelect={onSaveAs}><Icon name="plus" size="sm" />Save as new view</DropdownMenuItem>
        {vid !== 'all' && <DropdownMenuItem onSelect={onRename}><Icon name="edit" size="sm" />Rename view</DropdownMenuItem>}
        {onPin && <DropdownMenuItem onSelect={onPin}><Icon name="star" size="sm" />{pinned ? 'Unpin view from the sidebar' : 'Pin view to the sidebar'}</DropdownMenuItem>}
        {vid !== 'all' && <><DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}><Icon name="trash" size="sm" />Delete view</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
    {customizing && <CustomizeContent {...customize} layout={layout} />}
  </Popover>
}

export function RecordToolbar({ controls, searchLabel, deal, resultsId }: { controls: RecordToolbarControls; searchLabel: string; deal: boolean; resultsId: string }) {
  const { search, onSearch, fields, columns, groupFields, layout, onLayout, savedViews, defaultColumns, boardFieldKey, onExitForm, viewNote } = controls
  const view = controls.view as RecordView
  const update = (patch: Partial<RecordView>) => controls.setView({ ...view, ...patch })
  const filters = view.filters ?? []
  const sorts = view.sorts ?? []
  const available = filterFields(fields)
  const hasConditions = Boolean(filters.length || sorts.length || view.groupBy)
  // With one view there is no strip; its actions menu sits with Filter and Customize instead of on a row of its own.
  const singleView = ((savedViews as { views?: unknown[] }).views?.length ?? 0) < 2
  const labelOf = (key: string) => available.find(field => field.key === key)?.label ?? key
  if (layout === 'form') return <div data-record-intake-toolbar="">
    <Button type="button" variant="ghost" size="sm" onClick={onExitForm}><Icon name="left" size="sm" />Back to records</Button>
    <span>Intake form</span>
  </div>
  const customize = { columns, groupFields, defaultColumns, boardFieldKey, deal, view, update }
  const quietBar = threadShell && <div data-record-table-toolbar="" data-quiet="" role="group" aria-label="Record view controls">
    <SearchField className="record-search-field" data-record-search="" data-deals-search={deal ? '' : undefined} label={searchLabel}
      value={search} onChange={onSearch} />
    <div data-record-toolbar-actions="">
      {controls.aiChip}
      {!singleView && <SavedViewPicker {...savedViews} deal={deal} resultsId={resultsId} quiet />}
      <RecordFilter fields={available} value={filters} onChange={next => update({ filters: next })} />
      <ViewMenu layout={layout as RecordLayout} onLayout={onLayout} customize={customize} savedViews={savedViews as SavedViews} />
    </div>
  </div>
  return <div data-record-table-tools="">
    {quietBar}
    {!threadShell && !singleView && <SavedViewPicker {...savedViews} deal={deal} resultsId={resultsId} />}
    {!threadShell && <div data-record-table-toolbar="" role="group" aria-label="Record view controls">
      <SearchField className="record-search-field" data-record-search="" data-deals-search={deal ? '' : undefined} label={searchLabel}
        value={search} onChange={onSearch} shortcut="/" />
      <div data-record-toolbar-actions="">
        {controls.aiChip}
        <RecordFilter fields={available} value={filters} onChange={next => update({ filters: next })} />
        <Customize columns={columns} groupFields={groupFields} defaultColumns={defaultColumns} boardFieldKey={boardFieldKey}
          layout={layout as RecordLayout} deal={deal} view={view} update={update} />
        {singleView && <SavedViewPicker {...savedViews} deal={deal} resultsId={resultsId} />}
      </div>
      <LayoutPicker value={layout as RecordLayout} onChange={onLayout} deal={deal} />
    </div>}
    {hasConditions && <FilterBar label="Active filters and sorting" note={viewNote} onClearAll={() => update({ filters: [], sorts: [], groupBy: null })}
      extra={filters.length > 1 && <Button type="button" size="sm" variant="ghost" onClick={() => update({ conj: view.conj === 'or' ? 'and' : 'or' })}>
        {view.conj === 'or' ? 'Match any' : 'Match all'}
      </Button>}>
      {filters.map(clause => <RecordChip key={clause.id} tone="info" label={conditionLabel(available, clause)}
        onRemove={() => update({ filters: filters.filter(item => item.id !== clause.id) })} />)}
      {sorts.map(sort => <RecordChip key={sort.key} label={`${labelOf(sort.key)} ${sort.dir === 'asc' ? 'ascending' : 'descending'}`}
        icon={<Icon name={sort.dir === 'asc' ? 'up' : 'down'} size="xs" />} onRemove={() => update({ sorts: sorts.filter(item => item.key !== sort.key) })} />)}
      {view.groupBy && <RecordChip label={`Grouped by ${labelOf(view.groupBy)}`} onRemove={() => update({ groupBy: null })} />}
    </FilterBar>}
  </div>
}
