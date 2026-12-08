import { StagePath } from '@/components/patterns/stage-path'
import { useEffect, useRef, useState } from 'react'
import { locationWith } from '@/app/router/surfaces'
import { Icon } from '@/components/icons'
import { FieldInput } from '@/components/CrmField'
import { PageHeader } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { display, fieldOf, fieldsAllOf, getPath, OBJECTS, recordOf, recordsOf } from '@/crm'
import { emailsOf, meetingsOf } from '@/data/crmViews'
import { isOpenOpp, userName } from '@/model'
import { rel } from '@/time'

const detailIcons = { company: 'building', person: 'user', lead: 'lead' }
const statusTones = { Champion: 'success', Supporter: 'success', Blocker: 'error', 'Changed role': 'warning',
  New: 'info', Contacted: 'info', Qualified: 'success', Unqualified: 'warning', Converted: 'success',
  'Tier 1': 'success', 'Tier 2': 'info' }

export function liveRecords(state, local, object) {
  return [...(local.records[object] || []), ...recordsOf(state, object)].filter(row => !local.trash.includes(row.Id))
}

export function normalClick(event) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
}

export function DetailLink({ path, onOpen, children, ...props }) {
  return <a {...props} href={'#' + path} onClick={event => {
    if (onOpen && normalClick(event)) {
      event.preventDefault()
      onOpen(event)
    }
  }}>{children}</a>
}

function readField(object, row, key) {
  const field = fieldOf(object, key)
  return field ? display(field, getPath(row, key)) : ''
}

function lastTouch(object, row) {
  const now = Date.now()
  const latest = [...emailsOf(object, row), ...meetingsOf(object, row)].map(item => item.at).filter(at => Date.parse(at) <= now).sort().at(-1)
  return latest ? rel(latest) : 'None yet'
}

function detailModel(state, local, object, row) {
  const value = key => readField(object, row, key)
  const source = row.LeadSource
  const owner = row.OwnerId && (userName(row.OwnerId) || row.OwnerId === state.user?.Id && state.user.Name)
  if (object === 'company') {
    const open = liveRecords(state, local, 'deal').filter(deal => deal.AccountId === row.Id && isOpenOpp(deal))
    const amount = open.reduce((sum, deal) => sum + (Number(deal.Amount) || 0), 0)
    const pipeline = open.length ? display(fieldOf('deal', 'Amount'), amount) : 'None'
    return {
      status: value('raya.tier'),
      facts: [['domain', value('Website')], ['industry', value('Industry')], ['owner', owner]],
      keys: [
        { label: 'Open pipeline', value: pipeline, numeric: true, note: open.length ? `${open.length} open ${open.length === 1 ? 'deal' : 'deals'}` : null },
        { label: 'People', value: liveRecords(state, local, 'person').filter(person => person.AccountId === row.Id).length, numeric: true },
        { label: 'Last touch', value: lastTouch(object, row) },
        // Tier is the chip beside the name, so it is not repeated here (user, 8 Dec 2026). It stays editable in Details.
        { field: 'raya.health' }, { field: 'raya.fitScore' },
      ],
    }
  }
  if (object === 'person') {
    const company = row.AccountId && !local.trash.includes(row.AccountId) && recordOf(state, 'company', row.AccountId)
    return {
      status: value('raya.stance'),
      facts: [['email', row.Email], ['city', value('MailingCity')]],
      company,
      keys: [
        { label: 'Company', value: company?.Name }, { field: 'Title' }, { field: 'raya.stance' },
        { label: 'Last contacted', value: lastTouch(object, row) },
      ],
    }
  }
  if (OBJECTS[object]?.custom) {
    const fields = fieldsAllOf(object).filter(field => !field.primary && field.key !== 'OwnerId')
    return {
      facts: [['owner', owner]],
      keys: fields.slice(0, 4).map(field => ({ field: field.key })),
    }
  }
  return {
    status: value('Status'),
    facts: [['email', row.Email], ['source', source], ['owner', owner]],
    keys: [{ field: 'Company' }, { field: 'Title' }, { field: 'LeadSource' }, { field: 'OwnerId' }, { field: 'SourceEventId' }],
  }
}

export function RecordKeyStrip({ model, object, row, editField, pending, onReview, renderCompany }) {
  return <dl data-detail-strip="" aria-label="Key fields">
    {model.keys.map(key => <KeyField key={key.field ?? key.label} item={key} object={object} row={row} editField={editField}
      pending={key.field && pending.find(update => update.f?.key === key.field)} onReview={onReview}
      related={key.label === 'Company' && model.company ? renderCompany(model.company) : null} />)}
  </dl>
}

function KeyField({ item, object, row, editField, pending, onReview, related }) {
  const [editing, setEditing] = useState(false)
  const trigger = useRef(null)
  const field = item.field ? fieldOf(object, item.field) : null
  if (!field && !item.label) return null
  const value = field ? getPath(row, field.key) : null
  const label = field?.label ?? item.label
  const shown = (field ? display(field, value) : item.value) ?? ''
  const text = shown === '' ? 'Not set' : shown
  const finish = () => {
    setEditing(false)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }
  return <div data-detail-key="" data-numeric={item.numeric || undefined}>
    <dt>{label}</dt>
    <dd>
      {editing ? <FieldInput f={field} value={value} label={label} onCommit={next => { editField(field, next); finish() }} onCancel={finish} />
        : related || (field && editField && !field.ro && field.type !== 'formula'
          ? <button ref={trigger} type="button" data-detail-key-edit="" aria-label={`Edit ${label.toLowerCase()}: ${text}`} onClick={() => setEditing(true)}>{text}</button>
          : <span data-detail-key-value="">{text}</span>)}
      {!editing && pending && <Tooltip>
        <TooltipTrigger asChild><Button type="button" size="icon-xs" variant="ghost" aria-label={`Review ${label.toLowerCase()} suggestion`} data-detail-ai="" onClick={onReview}>
          <Icon name="spark" size="sm" />
        </Button></TooltipTrigger>
        <TooltipContent>Suggested by Raya: {display(field, pending.value)}</TooltipContent>
      </Tooltip>}
    </dd>
    {item.note && <dd data-detail-key-note="">{item.note}</dd>}
  </div>
}

function Pager({ label, items, index, toPath, go }) {
  if (index < 0 || items.length < 2) return null
  const directions = [[-1, 'Previous', 'left'], [1, 'Next', 'right']]
  return <div data-detail-pager="" aria-label="Record navigation">
    {directions.map(([offset, action, icon]) => {
      const target = items[index + offset]
      return <Button key={action} type="button" aria-label={`${action} ${label}`} variant="ghost" size="icon-sm"
        disabled={!target} onClick={() => target && go(toPath(target.Id))}><Icon name={icon} size="sm" /></Button>
    })}
    <span aria-label={`Record ${index + 1} of ${items.length}`}>{index + 1} / {items.length}</span>
  </div>
}

/* Lead status as a path (user, 8 Dec 2026), the same StagePath as deals: New, Contacted, Qualified, Converted. Converted is reached
   by converting (it makes the deal), so that step runs Convert to deal. Unqualified sits off the path, shown on the right. */
const LEAD_PATH = ['New', 'Contacted', 'Qualified', 'Converted']
function LeadPath({ row, editField, onConvert }) {
  const field = fieldOf('lead', 'Status')
  const value = getPath(row, 'Status') || 'New'
  const off = value === 'Unqualified'
  const move = step => step === 'Converted' ? onConvert?.() : editField(field, step)
  return <StagePath steps={LEAD_PATH} current={value} label="Lead status"
    outcome={off ? { label: 'Unqualified', tone: 'lost' } : value === 'Converted' ? { label: 'Converted to a deal', tone: 'won' } : null}
    onMove={editField && field && value !== 'Converted' ? move : undefined} />
}

export function RecordFrameHeader({ object, row, title, meta, state, local, pending, go, listPath, toPath, openRecord,
  editField, onReview, onRename, onCompose, onConvert, onOpenDeal, onTrash }) {
  const [renaming, setRenaming] = useState(false)
  const editName = useRef(null)
  const stopRename = () => {
    setRenaming(false)
    requestAnimationFrame(() => editName.current?.focus({ preventScroll: true }))
  }
  const model = detailModel(state, local, object, row)
  const items = liveRecords(state, local, object)
  const index = items.findIndex(item => item.Id === row.Id)
  const companyLink = company => <DetailLink path={company.path ?? `/crm/companies/${company.Id}`} onOpen={event => openRecord('company', company.Id, event)}>{company.Name}</DetailLink>
  const facts = model.facts.filter(([, text]) => text).map(([key, text]) => ({ key, text: key === 'email' ? <a href={'mailto:' + text}>{text}</a> : text }))
  const primary = onConvert ? { id: 'convert', label: 'Convert to deal', icon: 'opps', variant: 'solid', onSelect: onConvert }
    : onOpenDeal ? { id: 'open-deal', label: 'Open deal', icon: 'right', variant: 'outline', theme: 'neutral', onSelect: onOpenDeal }
    : onCompose ? { id: 'compose', label: object === 'company' ? 'Message company' : 'Send a message', icon: 'mail', onSelect: onCompose }
    : undefined
  const review = pending.length ? [{ id: 'review', label: 'Review', icon: 'spark', count: pending.length, theme: 'ai', onSelect: onReview }] : []
  const more = [
    ...(onTrash ? [{ id: 'trash', label: 'Move to trash', icon: 'trash', separate: true, theme: 'error', onSelect: onTrash }] : []),
  ]
  return <TooltipProvider delayDuration={250}>
    <div data-detail-head="">
      <nav data-detail-crumb="" aria-label="Breadcrumb">
        <Tooltip><TooltipTrigger asChild><Button asChild type="button" variant="ghost" size="icon-sm" theme="neutral">
          <DetailLink path={listPath} onOpen={() => go(listPath)} aria-label={`Back to ${meta.label}`}><Icon name="left" size="sm" /></DetailLink>
        </Button></TooltipTrigger><TooltipContent>Back to {meta.label}</TooltipContent></Tooltip>
      </nav>
      <Pager label={meta.one.toLowerCase()} items={items} index={index} toPath={toPath} go={go} />
      <PageHeader title={renaming ? <span data-detail-rename=""><span className="sr-only">{title}</span>
        <FieldInput f={fieldOf(object, 'Name')} value={title} label="Name" onCommit={value => { if (value?.trim()) onRename(value.trim()); stopRename() }} onCancel={stopRename} />
      </span> : <span data-detail-title="">{title}{onRename && <Button ref={editName} type="button" variant="ghost" size="icon-sm"
        aria-label="Edit name" onClick={() => setRenaming(true)}><Icon name="edit" size="sm" /></Button>}</span>}
        titleId="record-title" icon={(detailIcons[object] || 'record')} facts={facts}
        status={model.status ? { label: model.status, tone: statusTones[model.status] } : undefined}
        primary={primary} actions={review} more={more} moreLabel={`More ${meta.one.toLowerCase()} actions`} />
    </div>
    {object === 'lead' && <LeadPath row={row} editField={editField} onConvert={onConvert} />}
    <div data-detail-profile="">
      <RecordKeyStrip model={model} object={object} row={row} editField={editField} pending={pending} onReview={onReview} renderCompany={companyLink} />
    </div>
  </TooltipProvider>
}

export function RecordRailMenu({ value, onChange }) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button type="button" size="sm" variant="ghost" theme="neutral" aria-label="Record sidebar controls" data-detail-rail-toggle="">
        <Icon name="sidebar" size="sm" /><span>Sidebar</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup value={value}>
        <DropdownMenuRadioItem value="activity" onSelect={() => onChange('activity')}>Activity</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="details" onSelect={() => onChange('details')}>Details</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="none" onSelect={() => onChange('none')}>Hide sidebar</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
}

export function RecordRailTabs({ value, onChange, activity, details }) {
  return <Tabs value={value} onValueChange={onChange} activationMode="manual">
    <TabsList variant="line" data-detail-rail-tabs="" data-workspace-tabs="" aria-label="Record sidebar">
      <TabsTrigger value="activity"><Icon name="history" size="sm" variant={value === 'activity' ? 'bold' : 'linear'} />Activity</TabsTrigger>
      <TabsTrigger value="details"><Icon name="sidebar" size="sm" variant={value === 'details' ? 'bold' : 'linear'} />Details</TabsTrigger>
    </TabsList>
    <TabsContent value="activity">{activity}</TabsContent>
    <TabsContent value="details">{details}</TabsContent>
  </Tabs>
}

export function useRecordPanel(detailPilot, route, go) {
  const openedHere = useRef(null)
  const from = useRef(null)
  const query = route?.query ?? {}
  const path = route?.path ?? '/'
  const panel = detailPilot ? query.recordPanel : null
  const update = changes => locationWith(path, query, changes)
  useEffect(() => {
    if (panel || !from.current) return
    const trigger = from.current
    from.current = null
    requestAnimationFrame(() => trigger.isConnected && trigger.focus({ preventScroll: true }))
  }, [panel])
  function open(next, source = document.activeElement) {
    if (!panel) {
      from.current = source instanceof HTMLElement ? source : document.activeElement
      openedHere.current = update({ recordPanel: null })
    }
    const href = update({ recordPanel: next })
    if (panel && detailPilot.navigation) detailPilot.navigation.replace(href)
    else go(href)
  }
  function close() {
    const href = update({ recordPanel: null })
    const pushed = openedHere.current === href
    openedHere.current = null
    if (pushed && detailPilot.navigation) detailPilot.navigation.back(href)
    else if (detailPilot.navigation) detailPilot.navigation.replace(href)
    else go(href)
  }
  return { panel, open, close, update }
}
