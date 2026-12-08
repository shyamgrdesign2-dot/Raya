import { useRef } from 'react'
import { useStore } from '../../store'
import { display, recordOf } from '../../crm'
import { filterVisible } from '../../access'
import { typeOf, runById, outboundRuns } from '../../model'
import { restoreHeld } from '../../outbound'
import { readRecordScope, locationWith } from '../../app/router/surfaces'
import { peekSummary } from '../../layouts/shell/record-summary'
import { FieldValue } from '../../components/CrmField'
import { sourceLine, updatesOf, useDecide } from '../../components/Suggestion'
import { Icon } from '../../components/icons'
import { HeaderStatusTag, HeadingFacts } from '../../components/patterns/card-shell'
import { PageHeader } from '../../components/patterns/page-frames'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../components/ui/collapsible'
import { rememberWorkListRow, useWorkListReturn } from '../tasks/work-list'
import { ActivityEmpty, ActivityTime, ActivityToolbar, groupActivityByDay, useActivityFilters } from './activity-filters'

const STATUS_FILTERS = [['all', 'All'], ['approved', 'Approved'], ['rejected', 'Rejected']]
const RECORD_TYPES = { Account: 'company', Opportunity: 'deal', Contact: 'person', Lead: 'lead' }

function decisionSubject(state, object, id) {
  const record = recordOf(state, object, id)
  if (['company', 'deal', 'event'].includes(object) && (!record || !filterVisible(state, [record]).length)) return null
  if (object === 'person' && record?.AccountId) {
    const company = recordOf(state, 'company', record.AccountId)
    if (company && !filterVisible(state, [company]).length) return null
  }
  return peekSummary(state, { object, id })
}

function decisionRows(state, scope, actions) {
  const record = readRecordScope(scope)
  const job = scope?.startsWith('batch:') ? scope.slice(6) : null
  if (record && !decisionSubject(state, record.object, record.id)) return []
  const changes = job ? [] : updatesOf(state, { status: 'done', object: record?.object, recordId: record?.id }).flatMap(update => {
    const summary = decisionSubject(state, update.object, update.recordId)
    if (!summary || !update.f) return []
    const approved = update.status === 'applied'
    const appliedValue = update.appliedValue ?? update.value
    return [{
      id: update.key, at: update.decidedAt, filter: approved ? 'approved' : 'rejected',
      title: update.f.label, status: update.undoneAt ? 'Undone' : approved ? 'Approved' : 'Rejected',
      tone: approved && !update.undoneAt ? 'success' : 'neutral', icon: approved ? 'checkCircle' : 'close-square',
      href: summary.href, record: summary.title, source: sourceLine(update.source), update, approved, appliedValue,
      evidence: update.quote || update.note, searchable: [display(update.f, appliedValue), display(update.f, update.current)],
      action: !approved ? { label: 'Bring back', icon: 'undo', onSelect: () => actions.restore(update) }
        : !update.undoneAt && update.kind === 'crm' && update.canUndo ? { label: 'Undo', icon: 'undo', onSelect: () => actions.undo(update) } : null,
    }]
  })
  const drafts = (state.drafts || []).flatMap(draft => {
    if (!['sent', 'skipped'].includes(draft.status) || (job && job !== draft.agentId)) return []
    if (record && record.id !== draft.whatId && record.id !== draft.whoId) return []
    const kind = RECORD_TYPES[typeOf(draft.whatId)]
    const linked = kind === 'deal' ? (state.opps || []).some(deal => deal.Id === draft.whatId) : kind && recordOf(state, kind, draft.whatId)
    if (linked && !decisionSubject(state, kind, draft.whatId)) return []
    // The skipped batch owns its decision and its restore action. Individual removals remain separate.
    const run = draft.runId ? runById(state, draft.runId) : null
    if (run?.status === 'skipped') return []
    const sent = draft.status === 'sent'
    return [{ id: draft.id, at: sent ? draft.sentAt || draft.decidedAt : draft.decidedAt,
      filter: sent ? 'approved' : 'rejected', title: draft.subject || 'Email draft',
      status: sent ? 'Sent' : 'Rejected', tone: sent ? 'info' : 'neutral', icon: sent ? 'send' : 'mail',
      recipient: draft.toAddress, source: draft.source?.title || '',
      action: !sent && (!draft.runId || run?.status === 'awaiting') && !restoreHeld(state, draft)
        ? { label: 'Bring back', icon: 'undo', onSelect: () => actions.restoreDraft(draft) } : null,
    }]
  })
  const batches = record ? [] : outboundRuns(state).filter(run => run.status === 'skipped' && (!job || job === run.agentId)).map(run => ({
    id: run.id, at: run.decidedAt || run.readyAt, filter: 'rejected', title: run.sequenceName || 'Outbound draft batch',
    status: 'Rejected', tone: 'neutral', icon: 'mail',
    href: run.chatId && state.chats.some(chat => chat.id === run.chatId) ? `/chat/${run.chatId}` : null,
    record: 'Open thread', source: 'Draft batch', action: { label: 'Bring back', icon: 'undo', onSelect: () => actions.restoreBatch(run.id) },
  }))
  return [...changes, ...drafts, ...batches].filter(row => Number.isFinite(Date.parse(row.at)))
    .sort((left, right) => Date.parse(right.at) - Date.parse(left.at))
}

function DecisionValue({ row }) {
  if (!row.update) return null
  const { f, current, value } = row.update
  return <div data-activity-values="" data-approved={row.approved || undefined}>
    {row.approved ? <span data-activity-value=""><span>Approved value</span><FieldValue f={f} v={row.appliedValue} /></span>
      : <>
        {current != null && current !== '' && <span data-activity-value=""><span>Kept</span><FieldValue f={f} v={current} /></span>}
        <span data-activity-value=""><span>Suggested</span><FieldValue f={f} v={value} /></span>
      </>}
  </div>
}

function DecisionRow({ row, path, onAction }) {
  const facts = [
    row.record && { key: 'record', text: row.href ? <a id={`activity-decision-${row.id}`} href={'#' + row.href}
      onClick={event => rememberWorkListRow(event, path)}>{row.record}</a> : row.record },
    row.recipient && { key: 'recipient', text: `To ${row.recipient}` },
    row.source && { key: 'source', text: row.source },
  ].filter(Boolean)
  return <li data-activity-decision="">
    <span data-activity-status-icon={row.tone}><Icon name={row.icon} variant="bulk" size="sm" /></span>
    <div data-activity-decision-text="">
      <div data-activity-decision-title=""><h3>{row.title}</h3><HeaderStatusTag label={row.status} tone={row.tone} /></div>
      {facts.length > 0 && <div data-activity-decision-meta=""><HeadingFacts facts={facts} /></div>}
      <DecisionValue row={row} />
      {row.evidence && <Collapsible data-activity-evidence="">
        <CollapsibleTrigger asChild><Button type="button" size="sm" variant="ghost"><Icon name="form" size="sm" />Source evidence<Icon name="chev" size="xs" /></Button></CollapsibleTrigger>
        <CollapsibleContent><blockquote>{row.update.quote ? `“${row.evidence}”` : row.evidence}</blockquote>
          {row.update.why && <p>{row.update.why}</p>}
        </CollapsibleContent>
      </Collapsible>}
    </div>
    <div data-activity-decision-actions="">
      <ActivityTime at={row.at} />
      {row.action && <Button type="button" variant="ghost" size="sm" data-decision-action="" onClick={event => onAction(row.action, event.currentTarget)}>
        <Icon name={row.action.icon} size="sm" />{row.action.label}
      </Button>}
    </div>
  </li>
}

export function DecisionActivity({ embedded = false, filter, onApprovals }) {
  const { state, dispatch, notify, restoreBatch, route } = useStore()
  const { restore, undo } = useDecide()
  const root = useRef(null)
  const path = locationWith(route.path, route.query, {})
  useWorkListReturn(path, root)
  const filters = useActivityFilters()
  const requested = filters.query.f || filter
  const selected = STATUS_FILTERS.some(([id]) => id === requested) ? requested : 'all'
  const rows = decisionRows(state, filters.query.scope, { restore, undo, restoreBatch, restoreDraft: draft => {
    dispatch({ type: 'draftRestore', id: draft.id })
    notify('Draft returned to Needs you.')
  } })
  const available = rows.filter(row => filters.inRange(row.at) && filters.matches(row.title, row.record, row.recipient,
    row.source, row.evidence, row.status, ...(row.searchable || [])))
  const shown = available.filter(row => selected === 'all' || row.filter === selected)
  const clear = () => filters.update({ f: null, q: null, from: null, to: null, range: null }, true)

  function act(action, trigger) {
    const controls = [...root.current.querySelectorAll('[data-decision-action]')]
    const index = controls.indexOf(trigger)
    const next = controls[index + 1] || controls[index - 1]
    action.onSelect()
    requestAnimationFrame(() => {
      if (trigger.isConnected) return
      if (next?.isConnected) next.focus({ preventScroll: true })
      else root.current?.querySelector('[data-slot="toggle-group-item"][data-state="on"]')?.focus({ preventScroll: true })
    })
  }

  return <section ref={root} data-raya-activity="decisions" data-activity-standalone={!embedded || undefined} aria-label={embedded ? 'Decided activity' : undefined}>
    {!embedded && <PageHeader title="Activity" icon="history" variant="section" actions={onApprovals ? [{ id: 'approvals', label: 'Approvals', icon: 'inbox', onSelect: onApprovals }] : []} />}
    <ActivityToolbar searchLabel="Search decisions" filters={filters} segments={{ label: 'Decision status', value: selected,
      onChange: value => filters.update({ f: value === 'all' ? null : value }, true),
      options: STATUS_FILTERS.map(([id, label]) => ({ value: id, label })) }} />
    {shown.length ? <div data-activity-decision-groups="">{groupActivityByDay(shown).map(group => <section key={group.key} aria-label={group.label}>
      <h2 data-activity-decision-day="">{group.label}<Badge variant="count">{group.rows.length}</Badge></h2>
      <ul data-activity-frame="">{group.rows.map(row => <DecisionRow key={row.id} row={row} path={path} onAction={act} />)}</ul>
    </section>)}</div> : <ActivityEmpty icon="checkCircle" title={rows.length ? 'No matching decisions' : 'No decisions yet'}
      description={rows.length ? 'Try another status, search, or date range.' : 'Approved changes, rejected drafts, and sent emails appear here.'}
      action={rows.length ? { label: 'Clear filters', onSelect: clear } : { label: 'Open Needs you', href: '#/inbox' }} />}
  </section>
}
