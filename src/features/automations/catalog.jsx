import { useLayoutEffect, useRef, useState } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { Icon } from '@/components/icons'
import { CardAction, CardShell, HeaderStatusTag } from '@/components/patterns/card-shell'
import { PageHeader, StateBanner } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FilterBar } from '@/components/patterns/filter-bar'
import { RecordChip } from '@/components/patterns/record-controls'
import { SectionToolbar, SegmentMenu, SegmentedControl } from '@/components/patterns/section-toolbar'
import { rememberWorkListRow, useWorkListReturn, WorkListEmpty } from '@/features/tasks/work-list'
import { creditsPerRun, liveDef, TRIGGERS, triggerSummary } from '@/data/automations'
import { fmtDate, rel } from '@/time'
import { flatten } from '@/data/journey'

const sections = [
  { id: 'list', label: 'Automations', icon: 'flow' },
  { id: 'templates', label: 'Templates', icon: 'lightbulb' },
  { id: 'signals', label: 'Signals', icon: 'signals' },
]
const status = [
  { id: 'all', label: 'All' },
  { id: 'attention', label: 'Needs you' },
  { id: 'live', label: 'Running' },
  { id: 'paused', label: 'Paused' },
]
const tones = { attention: 'warning', live: 'success', paused: 'neutral', draft: 'info' }
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const numeric = new Intl.NumberFormat('en-US')

export function SectionLink({ href, children, onTrack, ...props }) {
  return <a {...props} href={'#' + href} onClick={onTrack}>{children}</a>
}

export function AutomationMenu({ label, items, triggerRef }) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button ref={triggerRef} variant="ghost" size="icon-sm" type="button" aria-label={label}><Icon name="more" size="sm" /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {items.map(item => item === '-' ? <DropdownMenuSeparator key="separator" /> :
        <DropdownMenuItem key={item.label} disabled={item.disabled} onSelect={item.onSelect}>
          <Icon name={item.icon} variant="bulk" size="sm" />{item.label}
        </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
}

function NewAutomationSplit({ onNew, onBlank, onTemplates, anchor, alternateAnchor }) {
  return <ButtonGroup data-auto-split="" aria-label="Create automation">
    <Button ref={anchor} variant="solid" type="button" onClick={onNew}><Icon name="plus" size="sm" />New automation</Button>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={alternateAnchor} variant="solid" size="icon" type="button" aria-label="More ways to create an automation"><Icon name="chev" size="sm" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onNew} data-page-ai=""><Icon name="spark" variant="bulk" size="sm" />Describe it</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onBlank}><Icon name="edit" variant="bulk" size="sm" />Start blank</DropdownMenuItem>
        <DropdownMenuItem onSelect={onTemplates}><Icon name="lightbulb" variant="bulk" size="sm" />From a template</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </ButtonGroup>
}

export function AutomationFrame({ section, counts, facts, canPause, pausedAll, onPause, onNew, onBlank, onTemplates, onSection, children, newAnchor, alternateAnchor, menuAnchor }) {
  return <div data-automation-module={section}>
    <div data-auto-header="" data-page-masthead="">
      <PageHeader title="Automations" icon="flow" variant="section" facts={facts} />
      <div data-auto-actions="">
        <NewAutomationSplit anchor={newAnchor} alternateAnchor={alternateAnchor} onNew={onNew} onBlank={onBlank} onTemplates={onTemplates} />
        {/* Pause all (user, 8 Dec 2026): a rare, workspace-wide switch, so it lives in the ⋯ menu, not up front. It still confirms first. */}
        {canPause && <AutomationMenu label="More automation actions" triggerRef={menuAnchor} items={[
          { label: pausedAll ? 'Resume all automations' : 'Pause all automations', icon: pausedAll ? 'play' : 'pause', onSelect: onPause },
        ]} />}
      </div>
    </div>
    <TabsPrimitive.Root value={section} onValueChange={onSection} activationMode="manual">
      <TabsPrimitive.List data-workspace-tabs="" data-auto-sections="" aria-label="Automation sections">
        {sections.map(item => <TabsPrimitive.Trigger key={item.id} value={item.id} aria-label={item.label}>
          <Icon name={item.icon} variant={section === item.id ? 'bulk' : 'linear'} size="sm" />
          <span>{item.label}</span>
          {counts[item.id] != null && <span data-auto-count="" aria-hidden="true">{counts[item.id]}</span>}
        </TabsPrimitive.Trigger>)}
      </TabsPrimitive.List>
      {children}
    </TabsPrimitive.Root>
  </div>
}

export function AutomationPauseNotice({ onResume, triggerRef }) {
  return <StateBanner tone="warning" title="All automations are paused" description="Scheduled runs resume at their next planned time."
    icon="pause" action={{ id: 'resume', label: 'Resume all', icon: 'play', onSelect: onResume, variant: 'outline' }} ref={triggerRef} />
}

function useTableDensity(root) {
  const [width, setWidth] = useState(() => window.innerWidth)
  useLayoutEffect(() => {
    const node = root.current
    if (!node) return
    const measure = () => setWidth(node.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [root])
  return width < 640 ? 'compact' : width < 990 ? 'regular' : 'wide'
}

const layouts = [{ value: 'cards', label: 'Cards', icon: 'customObject' }, { value: 'table', label: 'Table', icon: 'column' }]

export function AutomationTable({ rows, statuses, statusId, triggerId, setStatus, setTrigger, search, setSearch, reset, onResume, onDelete, onNavigate, path, allPaused, owners, metrics, layout = 'cards', setLayout }) {
  const tableRoot = useRef(null)
  const density = useTableDensity(tableRoot)
  const compact = density === 'compact'
  const showMetrics = density === 'wide'
  useWorkListReturn(path, tableRoot)
  const triggers = [...new Set(statuses.map(({ automation }) => (automation.draft || liveDef(automation))?.trigger?.kind))].filter(kind => TRIGGERS[kind])
  const filtered = search.trim() || statusId !== 'all' || triggerId !== 'all'
  const counts = Object.fromEntries(status.map(item => [item.id, item.id === 'all' ? statuses.length : statuses.filter(row => row.state.id === item.id).length]))
  const triggerOptions = [{ value: 'all', label: 'All triggers' }, ...triggers.map(kind => ({ value: kind, label: TRIGGERS[kind].label, icon: TRIGGERS[kind].icon }))]
  /* Toolbar (Inbox frame): search left, status segments and the trigger filter right. A picked trigger shows in the filter bar. */
  return <>
    <SectionToolbar search={{ label: 'Search automations', value: search, onChange: setSearch }}
      segments={{ label: 'Filter by status', value: statusId, onChange: setStatus,
        options: status.map(item => ({ value: item.id, label: item.label, count: counts[item.id] })) }}
      actions={<>
        <SegmentMenu label="Filter by trigger" value={triggerId} onChange={setTrigger} options={triggerOptions} />
        {setLayout && <span data-auto-layout=""><SegmentedControl label="View layout" value={layout} onChange={setLayout} options={layouts} /></span>}
      </>} />
    {triggerId !== 'all' && <FilterBar label="Active filters" onClearAll={reset}>
      <RecordChip tone="info" label={`Trigger: ${TRIGGERS[triggerId]?.label ?? triggerId}`} onRemove={() => setTrigger('all')} />
    </FilterBar>}
    {layout === 'cards' && rows.length > 0 ? <div ref={tableRoot} data-auto-templates="" data-auto-cards="">
      {rows.map(row => <AutomationCard key={row.automation.id} {...row} allPaused={allPaused} owners={owners} metrics={metrics} path={path}
        onResume={onResume} onDelete={onDelete} onNavigate={onNavigate} />)}
    </div> : <div ref={tableRoot} data-auto-table="" data-auto-density={density}>
      {rows.length === 0 ? <WorkListEmpty icon={filtered ? 'filter' : 'flow'} title={filtered ? 'No automations match' : 'No automations yet'}
        description={filtered ? 'Change the search or clear the filters.' : 'Describe what should happen or start from a template.'} />
        : <Table aria-label="Automations">
          <TableHeader><TableRow>
            <TableHead scope="col">Name</TableHead>
            {!compact && <TableHead scope="col">Trigger</TableHead>}
            <TableHead scope="col">Status</TableHead>
            {!compact && <TableHead scope="col">Last run</TableHead>}
            {showMetrics && <><TableHead scope="col" data-auto-number="" title="Recorded workspace runs within the last 30 days">Recorded runs · 30d</TableHead>
              <TableHead scope="col" data-auto-number="" title="Credits from recorded, completed runs within the last 30 days">Credits · 30d</TableHead>
              <TableHead scope="col">Runs as</TableHead></>}
            <TableHead scope="col" data-auto-row-actions=""><span className="sr-only">Actions</span></TableHead>
          </TableRow></TableHeader>
          <TableBody>{rows.map(({ automation, state }) => {
            const def = automation.draft || liveDef(automation)
            const trig = def?.trigger
            const type = TRIGGERS[trig?.kind]
            const label = automation.status === 'draft' ? 'Draft' : state.label
            const action = automation.status === 'draft' ? 'Finish setup' : state.id === 'attention' ? 'Review' : state.id === 'paused' && !allPaused ? 'Resume' : null
            const href = '/automations/' + automation.id
            const actionPath = action === 'Review' ? href + '/runs' : href
            const { count, credits } = metrics[automation.id] || { count: 0, credits: 0 }
            const track = event => rememberWorkListRow(event, path)
            return <TableRow key={automation.id}>
              <TableCell>
                <SectionLink href={href} id={`automation-row-${automation.id}`} onTrack={track} data-auto-name="">
                  <span data-auto-tile=""><Icon name={type?.icon || 'flow'} variant="bold" size="sm" /></span>
                  <span data-auto-row-name=""><strong>{automation.name}</strong>{compact && <span>{[trig && triggerSummary(trig), automation.lastRunAt ? `Ran ${rel(automation.lastRunAt)}` : 'Never run'].filter(Boolean).join(' · ')}</span>}</span>
                </SectionLink>
              </TableCell>
              {!compact && <TableCell><span className="truncate" title={trig && triggerSummary(trig)} data-auto-trigger="">{type?.label || 'Trigger'}</span></TableCell>}
              <TableCell><HeaderStatusTag label={label} tone={tones[automation.status === 'draft' ? 'draft' : state.id]} /></TableCell>
              {!compact && <TableCell>{automation.lastRunAt ? <time dateTime={automation.lastRunAt} title={fmtDate(automation.lastRunAt.slice(0, 10))}>{rel(automation.lastRunAt)}</time> : 'Never'}</TableCell>}
              {showMetrics && <><TableCell data-auto-number="">{numeric.format(count)}</TableCell>
                <TableCell data-auto-number="">{credits == null ? <span title="An earlier run does not have a credit total">Unavailable</span> : numeric.format(credits)}</TableCell>
                <TableCell>{owners(automation.runAs)}</TableCell>
              </>}
              <TableCell data-auto-row-actions="">
                <div>
                  {!compact && (action === 'Resume'
                    ? <Button variant="tonal" theme="neutral" size="sm" type="button" onClick={() => onResume(automation)}><Icon name="play" size="sm" />Resume</Button>
                    : <Button asChild variant="tonal" theme="neutral" size="sm"><SectionLink href={action ? actionPath : href} aria-label={`${action || 'Open'} ${automation.name}`}>{action || 'Open'}</SectionLink></Button>)}
                  <AutomationMenu label={`${automation.name} options`} items={[
                    ...(compact && action ? [{ label: action, icon: action === 'Resume' ? 'play' : 'right', onSelect: () => action === 'Resume' ? onResume(automation) : onNavigate(actionPath) }] : []),
                    { label: 'Run history', icon: 'history', onSelect: () => onNavigate(href + '/runs') },
                    '-', { label: 'Delete automation', icon: 'trash', onSelect: () => onDelete(automation) },
                  ]} />
                </div>
              </TableCell>
            </TableRow>
          })}</TableBody>
        </Table>}
    </div>}
  </>
}

/* Automation card (user, 8 Dec 2026: "card views along with the table", like the template cards). The same CardShell as Templates:
   trigger icon and type, status, what starts it, last run and who it runs as, then 30-day runs and credits, and 1 next action. */
function AutomationCard({ automation, state, allPaused, owners, metrics, path, onResume, onDelete, onNavigate }) {
  const def = automation.draft || liveDef(automation)
  const trig = def?.trigger
  const type = TRIGGERS[trig?.kind] || TRIGGERS.manual
  const draft = automation.status === 'draft'
  const action = draft ? 'Finish setup' : state.id === 'attention' ? 'Review' : state.id === 'paused' && !allPaused ? 'Resume' : null
  const href = '/automations/' + automation.id
  const actionPath = action === 'Review' ? href + '/runs' : href
  const { count, credits } = metrics[automation.id] || { count: 0, credits: 0 }
  const steps = def ? flatten(def.steps || []).length : 0
  const track = event => rememberWorkListRow(event, path)
  return <CardShell title={<SectionLink href={href} onTrack={track} id={`automation-row-${automation.id}`} data-auto-card-link="">{automation.name}</SectionLink>}
    titleElement="h2" icon={type.icon} facts={[{ key: 'trigger', text: type.label }]}
    status={{ label: draft ? 'Draft' : state.label, tone: tones[draft ? 'draft' : state.id] }}
    headerActions={<AutomationMenu label={`${automation.name} options`} items={[
      { label: 'Open', icon: 'right', onSelect: () => onNavigate(href) },
      { label: 'Run history', icon: 'history', onSelect: () => onNavigate(href + '/runs') },
      '-', { label: 'Delete automation', icon: 'trash', onSelect: () => onDelete(automation) },
    ]} />}
    footerMeta={`${plural(count, 'run')} · ${credits == null ? 'credits unavailable' : `${numeric.format(credits)} cr`} in 30 days`}
    primaryAction={action === 'Resume' ? <CardAction label="Resume" roleInFooter="primary" icon="play" onClick={() => onResume(automation)} />
      : <CardAction label={action || 'Open'} roleInFooter={action ? 'primary' : undefined} kind={action ? 'standard' : 'open-record'} href={'#' + (action ? actionPath : href)} />}>
    <dl data-auto-card-facts="">
      <div><dt>Starts when</dt><dd title={trig ? triggerSummary(trig) : undefined}>{trig ? triggerSummary(trig) : 'Not set yet'}</dd></div>
      <div><dt>Steps</dt><dd>{plural(steps, 'step')}</dd></div>
      <div><dt>Last run</dt><dd>{automation.lastRunAt ? <time dateTime={automation.lastRunAt} title={fmtDate(automation.lastRunAt.slice(0, 10))}>{rel(automation.lastRunAt)}</time> : 'Never'}</dd></div>
      <div><dt>Runs as</dt><dd>{owners(automation.runAs)}</dd></div>
    </dl>
    {automation.waiting > 0 && <p data-auto-card-waiting=""><Icon name="inbox" size="sm" variant="bulk" />{plural(automation.waiting, 'change')} waiting for your review</p>}
  </CardShell>
}

export function AutomationTemplates({ templates, options, group, setGroup, onUse, inUse, path, search, setSearch }) {
  const root = useRef(null)
  useWorkListReturn(path, root)
  const query = search.trim().toLowerCase()
  const matched = templates.filter(item => !query || [item.name, item.why, item.groupLabel].some(text => text.toLowerCase().includes(query)))
  const list = matched.filter(item => group === 'all' || item.group === group)
  return <div ref={root}>
    <SectionToolbar search={{ label: 'Search templates', value: search, onChange: setSearch }}
      segments={{ label: 'Template category', value: group, onChange: setGroup, options: options.map(option => ({ value: option.id,
        label: option.id === 'all' ? 'All categories' : option.label,
        count: option.id === 'all' ? matched.length : matched.filter(item => item.group === option.id).length })) }} />
    {list.length ? <div data-auto-templates="">
      {list.map(template => {
        const definition = template.def()
        const active = inUse(template.name)
        const trigger = TRIGGERS[definition.trigger.kind] || TRIGGERS.manual
        return <CardShell key={template.key} title={template.name} titleElement="h2" icon={trigger.icon}
          facts={[{ key: 'trigger', text: trigger.label }]}
          status={active ? { label: 'In use', tone: 'success' } : undefined}
          footerMeta={`${plural(flatten(definition.steps).length, 'step')} · about ${creditsPerRun(definition)} cr a run`}
          primaryAction={active ? <CardAction label="Open" kind="open-record" href={'#/automations/' + active.id} /> : <CardAction label="Use template" roleInFooter="primary" onClick={() => onUse(template)} />}>
          <p>{template.why}</p>
        </CardShell>
      })}
    </div> : <div data-auto-table=""><WorkListEmpty icon="lightbulb" title="No templates match" description="Search by another name or choose a different category." /></div>}
  </div>
}
