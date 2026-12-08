import { useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { fieldOf, display, getPath, recordOf, recordsOf } from '@/crm'
import { STAGES } from '@/data'
import { emailsOf, addFile, localRecord, meetingsOf, newId, notesOf, tasksOf, useLocal } from '@/data/crmViews'
import { listPathOf } from '@/ia'
import { accountName } from '@/model'
import { rowsOf as qualificationRows, summaryOf as qualificationSummary } from '@/qualify'
import { approvalTab } from '@/components/DealWork'
import { openApprovals } from '@/components/ReviewTable'
import { FieldInput } from '@/components/CrmField'
import { recordPath, updatesOf } from '@/components/Suggestion'
import { PageHeader } from '@/components/patterns/page-frames'
import type { FrameAction } from '@/components/patterns/page-frames'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { locationWith } from '@/app/router/surfaces'
import RecordPeek from '@/layouts/shell/record-peek'
import { useStore } from '@/store'
import { fmtDate } from '@/time'
import { DealCompose, DealOverlay, EmailThread, FilePreview, formatSize, MeetingPreview } from './deal-overlays'
import type { DealDraft } from './deal-overlays'
import { dealEmails, dealFiles, fieldEvidence, lookupDeal, parseDealPeek } from './model'
import type { DealFile, DealMail, DealMeeting, DealPerson, DealRecord, DealRecordPilotProps, EditField, EmbeddedHeaderActions, PilotState } from './model'

type Action = { type: string; [key: string]: unknown }
type ShellStore = {
  state: PilotState
  route: { path: string; query: Record<string, string> }
  go: (path: string) => void
  dispatch: (action: Action) => void
  notify: (message: string, action?: { label: string; onClick: () => void }) => void
}

type Rail = 'activity' | 'details' | 'none'
type Tab = { id: string; label: string; count?: number }
const keyFields = ['Amount', 'CloseDate', 'NextStep', 'OwnerId']
const basicTabs: Tab[] = [
  { id: 'emails', label: 'Emails' }, { id: 'meetings', label: 'Meetings' }, { id: 'notes', label: 'Notes' },
  { id: 'tasks', label: 'Tasks' }, { id: 'files', label: 'Files' },
]
const tabLimits = [[760, Infinity], [650, 6], [486, 4], [398, 3], [280, 2]] as const

function normalClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
}

function KeyField({ deal, state, keyName, editField }: {
  deal: DealRecord; state: PilotState; keyName: string; editField?: EditField
}) {
  const field = fieldOf('deal', keyName)
  const [editing, setEditing] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  if (!field) return null
  const value = getPath(deal, keyName)
  const label = display(field, value) || 'Empty'
  const evidence = fieldEvidence(state, deal, keyName)
  const stage = STAGES.indexOf(value)
  const stageTone = keyName === 'StageName' ? stage >= 0 ? stage + 1 : value === 'Closed Won' ? 'won'
    : value === 'Closed Lost' ? 'lost' : 'hold' : undefined
  const valueNode = <>
    {stageTone != null && <span data-deal-key-stage={stageTone} aria-hidden="true" />}
    <span data-deal-part="field-value">{label}</span>
    {evidence.pending && <span data-deal-part="pending-icon" aria-hidden="true"><Icon name="spark" size="xs" /></span>}
  </>
  function finish(restore: boolean) {
    setEditing(false)
    if (restore) requestAnimationFrame(() => anchor.current?.focus())
  }
  const provenance = evidence.pending ? <><strong>Suggested by Raya</strong><br />{display(field, evidence.pending.value)}</>
    : evidence.applied ? 'Updated by Raya' : evidence.history ? `Updated ${fmtDate(evidence.history.at.slice(0, 10))}` : null
  const trigger = <button type="button" ref={anchor} data-deal-part="key-edit"
    aria-label={`Edit ${field.label.toLowerCase()}: ${label}${evidence.pending ? ', suggestion available' : ''}`}
    onClick={() => setEditing(true)}>{valueNode}</button>
  return <div data-deal-part="key-cell" data-ai-applied={Boolean(evidence.applied) || undefined}>
    <dt>{field.label}</dt>
    <dd>
      {editing ? <FieldInput f={field} value={value} label={field.label}
        onCancel={() => finish(true)} onCommit={(next: string | number | null) => finish(editField?.(field, next) !== false)} />
        : editField ? provenance ? <TooltipProvider delayDuration={250}>
          <Tooltip>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent>{provenance}</TooltipContent>
          </Tooltip>
        </TooltipProvider> : trigger : valueNode}
    </dd>
  </div>
}

/* Stage path (user, 8 Dec 2026, "minimal and better"): the pipeline as 1 row of steps, so where the deal is and what is next reads at
   a glance. Done steps are filled, the current one is labelled and coloured, later ones are quiet. Clicking a step moves the deal there
   through the same edit as the stage field, so stage gates still ask for what they need. A closed deal shows its outcome instead. */
function StagePath({ deal, editField }: { deal: DealRecord; editField?: EditField }) {
  const field = fieldOf('deal', 'StageName')
  const value = getPath(deal, 'StageName')
  const at = STAGES.indexOf(value)
  const closed = value === 'Closed Won' ? 'won' : value === 'Closed Lost' ? 'lost' : null
  const days = deal.CloseDate ? Math.round((Date.parse(deal.CloseDate) - Date.now()) / 864e5) : null
  return <div data-deal-part="stage-path">
    <ol aria-label="Deal stage">
      {STAGES.map((stage: string, index: number) => {
        const state = closed ? 'done' : index < at ? 'done' : index === at ? 'current' : 'next'
        const move = editField && field && index !== at && !closed ? () => editField(field, stage) : undefined
        return <li key={stage} data-step={state}>
          {move ? <button type="button" onClick={move} aria-label={`Move to ${stage}`}><span data-deal-part="step-bar" /><span data-deal-part="step-label">{stage}</span></button>
            : <span aria-current={state === 'current' ? 'step' : undefined}><span data-deal-part="step-bar" /><span data-deal-part="step-label">{stage}</span></span>}
        </li>
      })}
    </ol>
    <span data-deal-part="stage-meta">
      {closed ? <strong data-outcome={closed}>{value}</strong>
        : <><strong>{at >= 0 ? `Step ${at + 1} of ${STAGES.length}` : value}</strong>
          {days != null && <span data-late={days < 0 || undefined}>{days >= 0 ? `Closes in ${days} ${days === 1 ? 'day' : 'days'}` : `Close date passed ${-days} ${days === -1 ? 'day' : 'days'} ago`}</span>}</>}
    </span>
  </div>
}

function RecordTabs({ tabs, current, hrefFor, activate }: {
  tabs: readonly Tab[]; current: string; hrefFor: (id: string) => string; activate: (id: string) => void
}) {
  const nav = useRef<HTMLElement>(null)
  const [limit, setLimit] = useState(1)
  useLayoutEffect(() => {
    const element = nav.current
    if (!element) return
    const measure = () => {
      const width = element.clientWidth
      setLimit(tabLimits.find(([minWidth]) => width >= minWidth)?.[1] ?? 1)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const active = tabs.find(tab => tab.id === current)
  const visible = tabs.slice(0, limit)
  if (active && !visible.includes(active)) visible[visible.length - 1] = active
  const rest = tabs.filter(tab => !visible.includes(tab))

  return <nav ref={nav} data-deal-tabs="" data-workspace-tabs="" aria-label="Deal sections">
    {visible.map(tab => <a key={tab.id} href={'#' + hrefFor(tab.id)} aria-current={current === tab.id ? 'page' : undefined}
      onClick={event => { if (normalClick(event)) { event.preventDefault(); activate(tab.id) } }}>
      {tab.label}{tab.count != null && <span data-deal-part="tab-count">{tab.count}</span>}
    </a>)}
    {!!rest.length && <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm">More<Icon name="chev" size="xs" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {rest.map(tab => <DropdownMenuItem key={tab.id} variant="action" data-deal-tab-target={tab.id}
          onSelect={() => activate(tab.id)}>
          {tab.label}{tab.count != null && <span data-deal-part="tab-count">{tab.count}</span>}
        </DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>}
  </nav>
}

function RailSwitch({ rail, setRail }: { rail: Rail; setRail: (rail: Rail) => void }) {
  return <div data-deal-part="rail-switch">
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" theme="neutral" aria-label="Deal sidebar" data-deal-part="rail-trigger">
          <span data-deal-part="rail-icon"><Icon name="sidebar" size="sm" /></span>
          <span data-deal-part="rail-label">Sidebar</span>
          <span data-deal-part="rail-label"><Icon name="chev" size="xs" /></span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={rail}>
          <DropdownMenuRadioItem value="activity" onSelect={() => setRail('activity')}>Activity</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="details" onSelect={() => setRail('details')}>Details</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="none" onSelect={() => setRail('none')}>Hide sidebar</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
}

function EmailsPanel({ list, emailLink, openMail }: {
  list: readonly DealMail[]; emailLink: (id: string) => string; openMail: (id: string) => void
}) {
  return <section aria-label="Emails" data-deal-part="panel">
    {list.length ? <ul data-deal-part="list">{list.map(mail => <li key={mail.id}>
      <a href={'#' + emailLink(mail.id)} data-deal-part="list-link"
        onClick={event => { if (normalClick(event)) { event.preventDefault(); openMail(mail.id) } }}>
        <span data-deal-part="list-tile"><Icon name="mail" variant="bold" size="sm" /></span>
        <span data-deal-part="list-copy"><strong>{mail.subject}</strong><span>{mail.from} · {mail.snippet}</span></span>
        <time dateTime={mail.at}>{fmtDate(mail.at.slice(0, 10))}</time>
        <Icon name="right" size="sm" />
      </a>
    </li>)}</ul> : <p data-deal-part="empty">No emails for this deal yet.</p>}
  </section>
}

function FilesPanel({ list, fileLink, openFile, onUpload }: {
  list: readonly DealFile[]; fileLink: (id: string) => string; openFile: (id: string) => void; onUpload: (file: File) => void
}) {
  const upload = useRef<HTMLInputElement>(null)
  return <section aria-label="Files" data-deal-part="panel">
    <div data-deal-part="panel-actions">
      <span>{list.length} {list.length === 1 ? 'file' : 'files'}</span>
      <input ref={upload} type="file" hidden onChange={event => {
        const file = event.target.files?.[0]
        if (file) onUpload(file)
        event.target.value = ''
      }} />
      <Button type="button" variant="tonal" onClick={() => upload.current?.click()}><Icon name="upload" size="sm" />Upload</Button>
    </div>
    {list.length ? <ul data-deal-part="list">{list.map(file => <li key={file.id}>
      <a href={'#' + fileLink(file.id)} data-deal-part="list-link"
        onClick={event => { if (normalClick(event)) { event.preventDefault(); openFile(file.id) } }}>
        <span data-deal-part="list-tile"><Icon name="file" variant="bold" size="sm" /></span>
        <span data-deal-part="list-copy"><strong>{file.name}</strong>
          <span>{[file.kind, file.by, file.size != null && formatSize(file.size)].filter(Boolean).join(' · ')}</span>
        </span>
        <time dateTime={file.at}>{fmtDate(file.at.slice(0, 10))}</time>
        <Icon name="right" size="sm" />
      </a>
    </li>)}</ul> : <p data-deal-part="empty">No files for this deal yet.</p>}
  </section>
}

export function DealRecordPilot({ id, tab, navigation, legacy: Legacy }: DealRecordPilotProps) {
  const { state, route, go, dispatch, notify } = useStore() as unknown as ShellStore
  const local = useLocal()
  const deal = lookupDeal(state, id)
  const uploads = useRef(new Map<string, File>())
  const firstFocus = useRef<HTMLElement | null>(null)
  const pilotRoot = useRef<HTMLDivElement>(null)
  const opened = useRef(new Map<string, string>())
  const [rail, setRail] = useState<Rail>('activity')
  if (!deal) return <Legacy slug="deals" id={id} embedded={{
    tab: 'overview', rail: 'none', renderHeader: () => null, onOpenPerson: () => {},
    onOpenRelated: () => {}, onOpenMeeting: () => {},
  }} />

  const row = deal
  const pendingFilter = { object: 'deal', recordId: id, status: 'pending' }
  const pending = updatesOf(state, pendingFilter)
  const mail = dealEmails(row)
  const files = dealFiles(state, row, local)
  const meetings = meetingsOf('deal', row).filter((meeting): meeting is DealMeeting => Boolean(meeting))
  const qualification = !localRecord('deal', id) ? qualificationSummary(qualificationRows(row, state.qualifyModes)) : null
  const approvals = !localRecord('deal', id) ? approvalTab(state, row) : null
  const legacyTasks = (row.activity ?? []).filter(activity => activity.TaskSubtype === 'Task' && !activity.IsClosed && !local.done.includes(activity.Id))
  const taskIds = new Set(legacyTasks.map(activity => activity.Id))
  const counts: Record<string, number> = {
    emails: emailsOf('deal', row).length, files: files.length, meetings: meetings.length,
    notes: notesOf('deal', row, local).length,
    tasks: legacyTasks.length + tasksOf('deal', row, local).filter(task => !task.done && !taskIds.has(task.id)).length,
  }
  const tabs: Tab[] = [
    { id: 'overview', label: 'Overview' },
    ...(qualification ? [{ id: 'qualification', label: 'Qualification', count: qualification.need }] : []),
    ...(approvals ? [{ id: 'approvals', label: 'Approvals', count: Number(approvals[2]) || 0 }] : []),
    ...basicTabs.map(item => ({ ...item, count: counts[item.id] })),
  ]
  const current = tabs.some(item => item.id === tab) ? tab as string : 'overview'
  const dealsPath = listPathOf('deal')
  const peekValue = route.query.inbox ? undefined
    : route.query.peek || (current === 'emails' && route.query.thread ? 'email:' + route.query.thread : undefined)
  const peek = parseDealPeek(peekValue)
  const path = recordPath('deal', id)
  const selectedMail = peek?.kind === 'email' ? mail.find(email => email.id === peek.id) : undefined
  const selectedFile = peek?.kind === 'file' ? files.find(file => file.id === peek.id) : undefined
  const selectedMeeting = peek?.kind === 'meeting' ? meetings.find(meeting => meeting.id === peek.id) : undefined
  const records = recordsOf(state, 'deal') as DealRecord[]
  const recordIndex = records.findIndex(item => item.Id === id)
  const persons = (recordsOf(state, 'person') as DealPerson[]).filter(person =>
    ((row.AccountId && person.AccountId === row.AccountId) || row.contactRoles?.some(role => role.ContactId === person.Id)) && Boolean(person.Email))
  const replyPerson = selectedMail && !selectedMail.system && (persons.find(person => person.Email === selectedMail.email)
    || persons.find(person => selectedMail.people.includes(person.Id)))
  const company = row.AccountId ? accountName(row.AccountId) || recordOf(state, 'company', row.AccountId)?.Name : null
  const ownerField = fieldOf('deal', 'OwnerId')
  const owner = ownerField ? display(ownerField, row.OwnerId) : ''
  const nextHref = (changes: Record<string, string | null>) => locationWith(path, route.query, changes)
  const tabHref = (value: string) => nextHref({ tab: value === 'overview' ? null : value, peek: null, thread: null, related: null })
  const peekHref = (value: string) => nextHref({ peek: value, thread: null, related: null })

  function present(value: string) {
    if (!peek) firstFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    opened.current.set(value, nextHref({}))
    go(peekHref(value))
  }

  function close() {
    const fallback = nextHref({
      peek: peek?.kind === 'email' && peek.reply ? 'email:' + peek.id : null,
      related: null, thread: null,
    })
    if (peekValue && opened.current.has(peekValue) && navigation) {
      opened.current.delete(peekValue)
      navigation.back(fallback)
    } else if (navigation) navigation.replace(fallback)
    else go(fallback)
  }

  function restoreFocus() {
    requestAnimationFrame(() => {
      if (firstFocus.current?.isConnected) firstFocus.current.focus()
    })
  }

  function saveDraft(draft: DealDraft) {
    dispatch({ type: 'draftCreate', draft: {
      id: draft.id, origin: 'record', status: 'pending', whoId: draft.person.Id,
      whatId: draft.person.AccountId ?? row.AccountId ?? null, toAddress: draft.person.Email,
      subject: draft.subject, body: draft.body,
      ...(selectedMail?.id ? { replyTo: selectedMail.id } : {}),
    } })
    dispatch({ type: 'crmLog', object: 'deal', id, text: `drafted an email “${draft.subject}” to ${draft.person.Name}. It waits in Approvals.`,
      icon: 'mail', source: { kind: 'draft', from: 'You', at: new Date().toISOString() } })
    notify('Draft waiting in Inbox.', { label: 'Open', onClick: openApprovals })
  }

  function upload(file: File) {
    const fileId = newId('fl')
    uploads.current.set(fileId, file)
    addFile(id, { id: fileId, name: file.name, size: file.size, by: state.user?.Name || 'You', at: new Date().toISOString() })
    notify(`${file.name} added.`)
  }

  function selectRail(value: Rail) {
    setRail(value)
    if (value !== 'none' && window.matchMedia('(width < 1050px)').matches) {
      requestAnimationFrame(() => {
        pilotRoot.current?.querySelector('.record-page-side')?.scrollIntoView({ block: 'start' })
      })
    }
  }

  function renderHeader(operation: EmbeddedHeaderActions): ReactNode {
    const facts = [
      ...(company && row.AccountId ? [{ key: 'company', text: <a href={'#' + peekHref('company:' + row.AccountId)}
        onClick={event => { if (normalClick(event)) { event.preventDefault(); present('company:' + row.AccountId) } }}>{company}</a> }] : []),
      ...(owner ? [{ key: 'owner', text: `Owner ${owner}` }] : []),
    ]
    const more: FrameAction[] = [
      { id: 'previous', label: 'Previous deal', icon: 'prev', disabled: recordIndex <= 0,
        onSelect: () => { const previous = records[recordIndex - 1]; if (previous) go(recordPath('deal', previous.Id)) } },
      { id: 'next', label: 'Next deal', icon: 'right', disabled: recordIndex < 0 || recordIndex >= records.length - 1,
        onSelect: () => { const next = records[recordIndex + 1]; if (next) go(recordPath('deal', next.Id)) } },
      ...(operation.trashed ? [{ id: 'restore', label: 'Restore deal', icon: 'undo' as const, onSelect: operation.restore }]
        : [{ id: 'trash', label: 'Move to trash', icon: 'trash' as const, onSelect: operation.trashOne }]),
    ]
    return <>
      <div data-deal-part="header">
        <TooltipProvider delayDuration={250}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild variant="ghost" size="icon-sm" data-deal-part="back">
                <a href={'#' + dealsPath} aria-label="Back to Deals" onClick={event => {
                  if (normalClick(event)) { event.preventDefault(); go(dealsPath) }
                }}><Icon name="left" size="sm" /></a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Back to Deals</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <PageHeader title={row.Name} facts={facts} more={more} moreLabel="More deal actions"
          primary={operation.trashed ? undefined : { id: 'email', label: 'Email', icon: 'mail', onSelect: () => present('compose') }}
          actions={pending.length ? [{ id: 'review', label: 'Review', icon: 'checklist', count: pending.length, onSelect: openApprovals }] : []} />
      </div>
      <StagePath deal={row} editField={operation.trashed ? undefined : operation.editField} />
      <dl data-deal-part="key-strip" aria-label="Key deal fields">
        {keyFields.map(key => <KeyField key={key} keyName={key} deal={row} state={state}
          editField={operation.trashed ? undefined : operation.editField} />)}
      </dl>
      <div data-deal-part="tab-band">
        <RecordTabs tabs={tabs} current={current} hrefFor={tabHref} activate={value => {
          if (navigation) navigation.replace(tabHref(value))
          else go(tabHref(value))
        }} />
        <RailSwitch rail={rail} setRail={selectRail} />
      </div>
    </>
  }

  let overlay: ReactNode = null
  if (peek?.kind === 'compose' || selectedMail && peek?.kind === 'email' && peek.reply && replyPerson) {
    overlay = <DealCompose key={selectedMail?.id ?? 'new'} people={replyPerson && selectedMail ? [replyPerson] : persons}
      personId={replyPerson ? replyPerson.Id : row.contactRoles?.find(role => persons.some(person => person.Id === role.ContactId))?.ContactId}
      reply={selectedMail} onSave={saveDraft} onClose={close} onRestore={restoreFocus} />
  } else if (selectedMail) {
    overlay = <EmailThread thread={selectedMail} canReply={Boolean(replyPerson)}
      onReply={() => present('email:' + selectedMail.id + '~reply')} onClose={close} onRestore={restoreFocus} />
  } else if (selectedFile) {
    overlay = <FilePreview key={selectedFile.id} file={selectedFile} local={uploads.current.get(selectedFile.id)}
      onClose={close} onRestore={restoreFocus} />
  } else if (selectedMeeting) {
    overlay = <MeetingPreview meeting={selectedMeeting} onClose={close} onRestore={restoreFocus} />
  } else if (peek?.kind === 'person' || peek?.kind === 'company') {
    overlay = <RecordPeek target={{ object: peek.kind, id: peek.id }} onClose={() => { close(); restoreFocus() }}
      onNavigate={navigation?.replace ?? go} onOpenRelated={related => present(related.object + ':' + related.id)} />
  } else if (peek) {
    overlay = <DealOverlay title="Preview unavailable" description="The linked item is no longer available on this deal."
      onClose={close} onRestore={restoreFocus}><p>Open another item from the record.</p></DealOverlay>
  }

  return <div ref={pilotRoot} data-deal-record-pilot="" data-deal-rail={rail}>
    <Legacy slug="deals" id={id} embedded={{
      tab: current, rail, renderHeader,
      renderTab: () => current === 'emails'
        ? <EmailsPanel list={mail} emailLink={mailId => peekHref('email:' + mailId)} openMail={mailId => present('email:' + mailId)} />
        : current === 'files'
          ? <FilesPanel list={files} fileLink={fileId => peekHref('file:' + fileId)}
            openFile={fileId => present('file:' + fileId)} onUpload={upload} />
          : null,
      onOpenPerson: personId => present('person:' + personId),
      onOpenMeeting: meetingId => present('meeting:' + meetingId),
      onOpenRelated: (object, targetId) => {
        if (object === 'person' || object === 'company') present(object + ':' + targetId)
        else go(recordPath(object, targetId))
      },
    }} />
    {overlay}
  </div>
}

export default DealRecordPilot
