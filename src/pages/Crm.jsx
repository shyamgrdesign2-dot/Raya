import { locationWith } from '../app/router/surfaces'
import { Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/patterns/page-frames'
import { useUnsavedChanges } from '@/lib/unsaved'
import { DetailLink, liveRecords, RecordFrameHeader, RecordRailMenu, RecordRailTabs, useRecordPanel } from '@/features/record-details/record-frame'
import { RecordDetailsOverlay, meetingsForRecord } from '@/features/record-details/record-overlays'
import { DealOverlay } from '@/features/deal-record-pilot/deal-overlays'
import { PersonRead } from '../components/PersonRead'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ScorePanel } from '../features/lead-score/score-panel'
import { MQL_AT, leadScore } from '../leadScore'
import { DealBrief } from '@/features/deal-record-pilot/deal-brief'
import { OBJECTS, crmOf, display, fieldOf, fieldsAllOf, getPath, historyOf, primaryOf, recordOf, recordsOf, titleOf } from '../crm'
import { useCs } from '../data/crmSettings'
import { withFormulas } from '../schema'
import { ACCOUNTS, STAGES, USERS } from '../data'
import { accountName, isOpenOpp, roleOf } from '../model'
import OrgTree from '../components/OrgTree'
import { Modal, MoreMenu, SectionLabel, Select } from '../components/ui'
import { fmtDate, rel } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import AccountOverview from '../components/AccountOverview'
import RecordHero, { saveRecordDraft } from '../components/RecordHero'
import { homeOf, listPathOf, listTitle } from '../ia'
import RecordTable from '../components/RecordTable'
import { AiColumnModal, Board, BulkBar, FormView, EmailsTab, FilesTab, HistoryButton, MeetingsTab, MergeModal, NameModal, NewRecordModal, NotesTab, ProvMark, RecordTabs, RenewalBlock, StageGateModal, TasksTab, ViewControls, ViewTabs, exportCsv, nounOf } from '../components/RecordViews'
import { addNote, notesOf, patchTraced, setTags, tagsOf, tasksOf } from '../data/crmViews'
import { BOARD_FIELD, RETIRED_VIEWS, SEED_VIEWS, VIRTUAL, applyView, columnsOf, convertLead, newId, unconvertLead, localRecord, provenanceOf, renewalOf, stageGate, trashIds, untrashIds, useLocal, withAiCol, withoutAiCol } from '../data/crmViews'
import Qualify from '../components/Qualify'
import { rowsOf as qualifyRows, summaryOf as qualifySummary } from '../qualify'
import { FieldInput, FieldValue } from '../components/CrmField'
import { SuggestionCard, recordPath, sourceLine, updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import { dealCycle, dayWord } from '../cycle'
import { LogActivity, NewDealModal, StageApprovals, approvalTab, useApprovalHold } from '../components/DealWork'
import FoundInEmail, { FoundInEmailChip } from '../components/FoundInEmail'
import { DealRisks, DealRoles, RayaRead, StartedBy } from '../components/DealSignals'
import { openRisks } from '../deals'

/* Sales cycle columns on Deals (22 Oct 2026, cycle.js). Read-only, worked out per row: days open (estimated when the CRM gave no opened
   date) and days in the current stage against that stage's usual, marked when over. */
const CYCLE_COLS = [
  { key: '__daysOpen', label: 'Days open', type: 'number', ro: true, def: 'Days since the deal opened.',
    // Estimated reads "~16", not "16*" (8 Nov 2026): a bare asterisk explained only on hover read as a typo.
    render: r => r.__cycle?.age == null ? '' : <span title={r.__cycle.estimated ? 'About: counted from the first thing on record, the CRM gave no opened date' : undefined}>{r.__cycle.estimated && <span className="cycle-est">~</span>}{r.__cycle.age}</span> },
  { key: '__inStage', label: 'Days in stage', type: 'number', ro: true, def: 'Days in the current stage, against the usual for that stage.',
    render: r => r.__cycle?.inStage == null ? '' : <span className={'cycle-stage' + (r.__cycle.over > 0 ? ' over' : '')} title={r.__cycle.usualStage != null ? `Usual for ${r.StageName}: ${dayWord(r.__cycle.usualStage)}` : 'No usual yet for this stage'}>
      {r.__cycle.inStage}{r.__cycle.usualStage != null && <small> / {r.__cycle.usualStage}</small>}</span> },
]

/* Score column on Leads and People (8 Dec 2026, leadScore.js): the number and a tiny bar, MQL ready marked at 60. Read-only. */
const SCORE_COL = { key: '__score', label: 'Score', type: 'number', ro: true, def: 'Lead score, 0 to 100: fit plus engagement. MQL ready at 60.',
  render: r => r.__score == null ? '' : <span data-score-cell={r.__score >= MQL_AT ? 'mql' : ''} title={r.__score >= MQL_AT ? 'MQL ready' : `MQL at ${MQL_AT}`}>
    <span>{r.__score}</span><span data-score-cell-bar="" style={{ '--lead-score-fill': `${r.__score}%` }} aria-hidden="true" /></span> }

/* Agentic CRM surfaces (Proposed, 22 Oct 2026; Lightfield's core screens in Linear's style, demo data):
   #/today (Today, #/today?tab=tasks for Tasks; #/upnext redirects), #/crm/:objects (record table), #/crm/:objects/:id (record page), #/for-review (Approvals). */
import { OBJECT_OF } from '../crm'


/* ---------- Stage gate (Proposed 22 Oct 2026; after Dreamhub's blocked move and Clarify's Loss reason on Lost) ----------
   Every stage move on a deal (board drag or Move to, a Stage cell, the Stage property) goes through guard(row, f, value). A move whose
   entry fields are empty, and every move to Closed Lost, opens StageGateModal instead and returns false (nothing written yet). Move
   writes the filled fields, then the loss reason (oppUpdate raya.lossReason and closeNote), then the stage. Cancel writes nothing. */
/* Then approvals (approvals.js, moved from the old Opportunities page on 10 Nov 2026): a forward move that leaves a gated stage sends an
   approval request and the deal stays put. Entry fields come first, so a request never waits on a deal that could not move anyway. */
function useStageGate(object, write, isLocal) {
  const { dispatch, notify } = useStore()
  const hold = useApprovalHold()
  const [g, setG] = useState(null)
  const held = (row, f, v) => object === 'deal' && f.key === 'StageName' && !isLocal(row.Id) && hold(row, v)
  const guard = (row, f, v) => {
    const need = object === 'deal' && f.key === 'StageName' ? stageGate(row, v) : null
    if (!need) { if (held(row, f, v)) return false; write(row, f, v); return true }
    setG({ row, f, v, need }); return false
  }
  const modal = g && <StageGateModal row={g.row} stage={g.v} gate={g.need} onClose={() => setG(null)} onMove={x => {
    x.fields.forEach(([f, val]) => write(g.row, f, val))
    if (g.need.loss) {
      if (isLocal(g.row.Id)) { patchTraced(dispatch, object, g.row.Id, 'raya.lossReason', x.lossReason); patchTraced(dispatch, object, g.row.Id, 'raya.closeNote', x.closeNote) }
      else dispatch({ type: 'oppUpdate', id: g.row.Id, patch: { raya: { lossReason: x.lossReason, closeNote: x.closeNote || undefined } } })
    }
    setG(null)
    if (held(g.row, g.f, g.v)) return
    write(g.row, g.f, g.v)
    notify(`Moved to ${g.v}.${x.fields.length ? ` ${x.fields.map(([f]) => f.label).join(', ')} saved.` : ''}${x.lossReason ? ` Loss reason: ${x.lossReason}.` : ''}`)
  }} />
  return { guard, modal }
}

/* ---------- Record table ---------- */
// Saved views (Lightfield and Twenty parity, 22 Oct 2026): tabs seeded from data/crmViews.js and kept in this page's state. A view is
// filters (and / or), sorts, group by and layout. Changing any of them makes a draft; Save view keeps it. Table or Board.
const pickView = v => JSON.stringify([v.filters, v.conj, v.sorts, v.groupBy, v.layout, v.columns ?? null])
const hasStatusFlow = object => object === 'deal' || object === 'lead'
  || fieldsAllOf(object).some(f => f.type === 'select' && /(^|\.)(status|stage)/i.test(f.key))
const readLayout = layout => ['table', 'board', 'form'].includes(layout) ? layout : null
const viewLocationKey = ({ view, q, layout, conditions }) =>
  JSON.stringify([view || 'all', q || '', readLayout(layout), conditions || null])

function readViewDraft(query) {
  if (!query?.conditions || query.conditions.length > 5000) return {}
  try {
    const data = JSON.parse(query.conditions)
    if (!Array.isArray(data.filters) || data.filters.length > 24) return {}
    const filters = data.filters.filter(rule => rule && typeof rule.id === 'string' &&
      typeof rule.key === 'string' && typeof rule.op === 'string')
    const sorts = Array.isArray(data.sorts) ? data.sorts.filter(rule => rule && typeof rule.key === 'string' &&
      (rule.dir === 'asc' || rule.dir === 'desc')).slice(0, 8) : []
    return { filters, sorts, conj: data.conj === 'or' ? 'or' : 'and', groupBy: typeof data.groupBy === 'string' ? data.groupBy : null }
  } catch {
    return {}
  }
}

export function RecordIndex({ slug, title, head, defaultLayout, renderHeader, renderControls, renderRecordToolbar, onOpenRecord, initialQuery, BoardComponent = Board, EntrySheet, ViewTabsComponent = ViewTabs, resultsId, tabbedResults = false, hideFoundInEmail = false, onEmailNoticeDismiss }) {
  const { state, route, go, navigation, dispatch, notify } = useStore()
  const object = OBJECT_OF[slug] || 'deal', meta = OBJECTS[object], home = homeOf(object)
  const local = useLocal()
  const [q, setQ] = useState(() => initialQuery?.q || '')
  // Views persist in state.crmViews (25 Oct 2026, roadmap 20, after Clarify): they survive a reload and open by link (?view=<id>),
  // so a starred view can sit under Favorites in the sidebar (Shell.jsx FavViews).
  const views = (state.crmViews?.[object] || SEED_VIEWS[object] || [{ id: 'all', name: 'All', filters: [], conj: 'and', sorts: [], groupBy: null, layout: 'table' }]).filter(v => !(RETIRED_VIEWS[object] || []).includes(v.id))
  const setViews = fn => dispatch({ type: 'set', key: 'crmViews', value: { ...(state.crmViews || {}), [object]: typeof fn === 'function' ? fn(views) : fn } })
  const [vid, setVid] = useState(() => views.some(v => v.id === route.query.view) ? route.query.view : 'all')
  const original = views.find(v => v.id === vid) || views[0]
  // layout: the view a page opens in (Pipeline opens on the board). Changing it still works as usual.
  // ?layout=table|board in the address wins (10 Nov 2026): an old link to the deals table (#/crm/deals) opens Deals as a table.
  const askLayout = readLayout(route.query.layout)
  // Anything with a status flow (a stage or status picklist) opens on the board by default (user, 8 Dec 2026).
  if (!defaultLayout && hasStatusFlow(object)) defaultLayout = 'board'
  const entryLayout = askLayout || (!initialQuery || vid === 'all' ? defaultLayout : null)
  const firstView = useRef({ id: vid, layout: entryLayout })
  const saved = initialQuery && firstView.current.id === vid && firstView.current.layout
    ? { ...original, layout: firstView.current.layout } : original
  const [view, setView] = useState(() => ({
    ...original, ...(entryLayout ? { layout: entryLayout } : {}), ...readViewDraft(initialQuery),
  }))
  const queryKey = viewLocationKey(route.query)
  const lastQuery = useRef(queryKey)
  const writtenQuery = useRef(null)
  const [sel, setSel] = useState(() => new Set())
  const [modal, setModal] = useState(null)
  const hasEmailDiscovery = object === 'deal' && !hideFoundInEmail
  const openEmailDiscovery = hasEmailDiscovery ? () => setModal({ kind: 'email-discovery' }) : undefined
  // Fields are data (schema.js): built-in, plus custom and formula fields from Settings > Data model. useCs re-renders on a change there.
  const cs = useCs()
  const flds = useMemo(() => fieldsAllOf(object), [object, cs])
  const fieldsAll = useMemo(() => [...flds, ...(VIRTUAL[object] || [])], [flds, object])
  const searched = useMemo(() => {
    const base = withFormulas(flds, [...(local.records[object] || []), ...recordsOf(state, object)].filter(r => !local.trash.includes(r.Id)))
      .map(r => { if (object === 'lead' || object === 'person') return { ...r, __score: leadScore(state, r)?.score ?? null }; if (object !== 'deal') return r; const cy = r.IsClosed ? null : dealCycle(r); return { ...r, __renewalDate: renewalOf(r)?.date || null, __cycle: cy, __daysOpen: cy?.age ?? null, __inStage: cy?.inStage ?? null } })
    const t = q.trim().toLowerCase()
    return t ? base.filter(r => flds.some(f => display(f, getPath(r, f.key)).toLowerCase().includes(t))) : base
  }, [state, local, object, q, flds])
  const rows = useMemo(() => applyView(searched, view, fieldsAll), [searched, view, fieldsAll])
  // Per-view count tags on the saved-view tabs (fifteenth review): each saved view's own filters over the searched records.
  const viewCounts = useMemo(() => Object.fromEntries(views.map(v => [v.id, applyView(searched, v, fieldsAll).length])), [views, searched, fieldsAll])
  const waiting = updatesOf(state, { object }).length
  const pick = id => {
    const v = views.find(x => x.id === id)
    const next = initialQuery && id === firstView.current.id && firstView.current.layout
      ? { ...v, layout: firstView.current.layout } : v
    setVid(id); setView(next); setSel(new Set())
  }
  // Legacy favorites can be opened without remounting the list.
  useEffect(() => {
    if (!initialQuery && route.query.view && route.query.view !== vid && views.some(v => v.id === route.query.view)) pick(route.query.view)
  }, [route.query.view])
  const pins = state.favViews || [], pinned = pins.some(p => p.object === object && p.id === vid)
  const linkTo = id => route.path + '?' + new URLSearchParams({ ...route.query, view: id }).toString()
  const togglePin = () => dispatch({ type: 'set', key: 'favViews', value: pinned ? pins.filter(p => !(p.object === object && p.id === vid)) : [...pins, { object, id: vid, to: linkTo(vid) }] })
  const dirty = pickView(view) !== pickView(saved)
  useEffect(() => {
    if (!initialQuery || !navigation) return
    if (queryKey !== lastQuery.current) {
      lastQuery.current = queryKey
      const fromList = queryKey === writtenQuery.current
      writtenQuery.current = null
      if (!fromList) {
        const target = views.find(v => v.id === (route.query.view || 'all')) || views[0]
        const layout = readLayout(route.query.layout) || (target.id === 'all' ? defaultLayout : null)
        firstView.current = { id: target.id, layout }
        setVid(target.id)
        setView({ ...target, ...(layout ? { layout } : {}), ...readViewDraft(route.query) })
        setQ(route.query.q || '')
        setSel(new Set())
        return
      }
    }
    const conditions = dirty ? JSON.stringify({
      filters: view.filters, conj: view.conj, sorts: view.sorts, groupBy: view.groupBy,
    }) : null
    const params = { view: vid === 'all' ? null : vid, q: q || null, layout: view.layout || null, conditions }
    const nextKey = viewLocationKey(params)
    if (nextKey === queryKey || nextKey === writtenQuery.current) return
    writtenQuery.current = nextKey
    navigation.replace(locationWith(route.path, route.query, params))
  }, [q, view, vid, dirty, queryKey])
  const isLocal = id => (local.records[object] || []).some(r => r.Id === id)
  const write = (row, f, value) => isLocal(row.Id) ? patchTraced(dispatch, object, row.Id, f.key, value) : dispatch({ type: 'crmEdit', object, id: row.Id, field: f.key, value })
  const gate = useStageGate(object, write, isLocal)
  // Returns false when a stage gate holds the move (RecordTable then shows no "saved" toast).
  const editOne = (row, f, value) => gate.guard(row, f, value)
  // Bulk stage moves skip deals a gate would hold: each of those needs its own fields or loss reason.
  const editMany = (list, f, value) => {
    const go1 = object === 'deal' && f.key === 'StageName' ? list.filter(r => !stageGate(r, value)) : list, held = list.length - go1.length
    go1.forEach(r => write(r, f, value))
    notify(`${f.label} updated on ${nounOf(object, go1.length)}.${held ? ` ${nounOf(object, held)} need fields first. Move ${held === 1 ? 'it' : 'each'} on its own.` : ''}`)
  }
  // AI columns live in the view: added to the saved view and the draft at once, so switching views keeps them.
  const aiCols = view.aiCols || []
  const setAi = fn => { setView(v => fn(v)); setViews(vs => vs.map(v => v.id === vid ? fn(v) : v)) }
  const addAi = col => { setAi(v => withAiCol(v, col)); notify(`AI column added to ${saved.name}. It never changes a field.`) }
  const removeAi = id => { const col = aiCols.find(c => c.id === id); setAi(v => withoutAiCol(v, id)); notify('Column removed.', { label: 'Undo', onClick: () => setAi(v => withAiCol(v, col)) }) }
  const trash = ids => { trashIds(ids); setSel(new Set()); notify(`Moved ${nounOf(object, ids.length)} to trash.`, { label: 'Undo', onClick: () => untrashIds(ids) }) }
  const picked = rows.filter(r => sel.has(r.Id))
  const layout = view.layout || 'table'
  const boardKey = BOARD_FIELD[object] || flds.find(f => f.type === 'select' || f.type === 'owner')?.key
  const ungroupedBoard = renderRecordToolbar && object !== 'deal' && view.groupBy === ''
  const boardField = ungroupedBoard ? null : fieldsAll.find(f => f.key === (view.groupBy || boardKey)) || fieldsAll.find(f => f.key === boardKey)
  const lastListLayout = useRef(defaultLayout === 'board' ? 'board' : 'table')
  useEffect(() => { if (layout === 'table' || layout === 'board') lastListLayout.current = layout }, [layout])
  const groupFields = flds.filter(f => f.type === 'select' || f.type === 'owner' || f.type === 'relation' || f.type === 'yesno')
  // Every column the table can show, then the ones this view picked (Columns, ViewControls).
  const tableFields = object === 'deal' ? [...flds, ...CYCLE_COLS] : object === 'lead' || object === 'person' ? [flds[0], SCORE_COL, ...flds.slice(1)] : flds
  const inlineTitle = renderRecordToolbar && (object === 'person' || object === 'lead')
  const defaultColumns = inlineTitle ? tableFields.filter(f => f.key !== 'Title').map(f => f.key) : null
  const onSort = key => { const cur = (view.sorts || [])[0]; setView({ ...view, sorts: cur?.key === key ? (cur.dir === 'asc' ? [{ key, dir: 'desc' }] : []) : [{ key, dir: 'asc' }] }) }
  const fullRecord = id => go(recordPath(object, id))
  const openRecord = onOpenRecord || fullRecord
  const onNew = () => setModal({ kind: 'new' })
  const onImport = () => go('/import?object=' + object)
  const onCycle = () => go('/cycle')
  const onOpenForm = () => setView({ ...view, layout: 'form' })
  const onExitForm = () => setView({ ...view, layout: lastListLayout.current })
  const onExport = () => exportCsv(object, flds, rows)
  const controls = { fields: fieldsAll, view, setView, layout, groupFields, columns: tableFields, search: q, onSearch: setQ,
    onLayout: next => setView({ ...view, layout: next }) }
  const savedViews = { views, counts: viewCounts, vid, dirty, onPick: pick, layout, onLayout: controls.onLayout, pinned, onPin: togglePin,
    onSave: () => { setViews(vs => vs.map(v => v.id === vid ? { ...view, id: vid, name: v.name } : v)); notify('View saved.') },
    onSaveAs: () => setModal({ kind: 'saveAs' }), onRename: () => setModal({ kind: 'rename' }),
    onDelete: () => { const old = views, name = saved.name; setViews(vs => vs.filter(v => v.id !== vid)); if (pinned) togglePin(); pick('all'); notify(`${name} deleted.`, { label: 'Undo', onClick: () => setViews(old) }) },
    onExport, onAddAi: object === 'company' || object === 'deal' ? () => setModal({ kind: 'ai' }) : undefined }
  const bulk = picked.length > 0 ? <BulkBar object={object} rows={picked} fields={meta.fields} onClear={() => setSel(new Set())}
    onEdit={editMany} onTrash={() => trash(picked.map(r => r.Id))} onMerge={() => setModal({ kind: 'merge' })} /> : null
  return (
    <>
      {renderHeader ? renderHeader({ count: rows.length, waiting, onNew, onImport, onCycle, onExport, onOpenForm, onReview: openApprovals, openEmailDiscovery, search: q, onSearch: setQ }) : <div className="page-hero row gap8">
        {/* Opened from Records (#/crm/<slug>, no title given): say which module it belongs to, as the way back (src/ia.js). */}
        {!title && home.path !== '/crm/' + slug && <nav className="crm-breadcrumb crm-list-crumb" aria-label="Breadcrumb"><button className="link-button" onClick={() => go(home.path)}>{home.label}</button><Icon name="right" /></nav>}
        <h1 className="grow">{title || (home.path !== '/crm/' + slug ? listTitle(object, home) : meta.label)}</h1>
        {head === null && <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()}`} aria-label={`Search ${meta.label.toLowerCase()}`} /></label>}
        {object === 'deal' && <button className="btn lg hero-icon-btn" title="Sales cycle" onClick={() => go('/cycle')}><Icon name="clock" />Sales cycle</button>}
        {waiting > 0 && <button className="btn lg" onClick={openApprovals}><Icon name="spark" />{waiting} {waiting === 1 ? 'suggestion' : 'suggestions'}</button>}
        <button className="btn lg hero-icon-btn" title="Import" onClick={() => go('/import?object=' + object)}><Icon name="upload" />Import</button>
        <button className="btn primary lg" onClick={() => setModal({ kind: 'new' })}><Icon name="plus" />New {meta.one.toLowerCase()}</button>
      </div>}
      {(head != null || (!renderHeader && head !== null)) && <div className="crm-bar row gap8">
        {head || null}
        <span className="grow" />
        {!renderHeader && <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()}`} aria-label={`Search ${meta.label.toLowerCase()}`} /></label>}
      </div>
      }
      {!renderRecordToolbar && <>
        <ViewTabsComponent {...savedViews} />
        {bulk || (renderControls ? renderControls(controls) : <ViewControls {...controls} />)}
      </>}
      <div className="crm-body" id={resultsId} data-record-list-body={renderRecordToolbar ? '' : undefined}
        role={tabbedResults && layout !== 'form' ? 'tabpanel' : undefined} aria-label={tabbedResults && layout !== 'form' ? `${meta.label} results` : undefined}>
        {renderRecordToolbar && <>{renderRecordToolbar({ ...controls, savedViews, defaultColumns, boardFieldKey: boardField?.key ?? null, onExitForm, viewNote: saved.note && vid === view.id ? saved.note : undefined, aiChip: hasEmailDiscovery ? <FoundInEmailChip onOpen={openEmailDiscovery} /> : null })}</>}
        {!renderRecordToolbar && saved.note && vid === view.id && <p className="crm-hint record-view-note"><Icon name="spark" />{saved.note}</p>}
        {hasEmailDiscovery && <FoundInEmail modern={Boolean(renderRecordToolbar)} open={modal?.kind === 'email-discovery'}
          onOpen={openEmailDiscovery} onClose={() => setModal(null)} onDismiss={onEmailNoticeDismiss}
          onCreate={preset => setModal({ kind: 'deal', preset, back: 'email-discovery' })} />}
        {renderRecordToolbar && bulk}
        {!rows.length && layout === 'board' ? <div className="empty"><h3>No {meta.label.toLowerCase()} match</h3><p>Remove a filter or clear the search to see more.</p></div>
          : layout === 'form' ? <FormView object={object} view={view} onFields={keys => setView({ ...view, formFields: keys })}
              onCreated={row => notify(`${getPath(row, primaryOf(object).key)} added.`, { label: 'Open', onClick: () => go(recordPath(object, row.Id)) })} />
          : layout === 'board' ? <BoardComponent object={object} rows={rows} field={boardField} onOpen={openRecord} onOpenFull={onOpenRecord ? fullRecord : undefined}
              onAdd={stage => setModal({ kind: 'new', stage: boardField?.key === 'StageName' ? stage : undefined })} selected={sel}
              onSelect={id => setSel(current => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next })}
              onMove={(r, f, v) => {
                const wrote = editOne(r, f, v)
                if (wrote) notify(`Moved to ${display(f, v) || 'Empty'}.`)
                return wrote
              }} />
          : <RecordTable pilot={Boolean(renderHeader)} integrated={Boolean(renderRecordToolbar)} object={object} fields={columnsOf(tableFields, view.columns ?? defaultColumns)} rows={rows} onOpen={openRecord} onOpenFull={onOpenRecord ? fullRecord : undefined} sort={view.sorts} onSort={onSort} onEdit={editOne}
              groupBy={view.groupBy ? fieldsAll.find(f => f.key === view.groupBy) : null} selected={sel} aiCols={aiCols} onAiRemove={removeAi}
              onAdd={() => setModal({ kind: 'new' })} addLabel={`New ${meta.one.toLowerCase()}`}
              empty={(view.filters || []).length || q.trim() ? { icon: 'filter', title: `No ${meta.label.toLowerCase()} match.`, body: 'Remove a filter or clear the search to see more.' }
                : { icon: meta.icon || 'search', title: `No ${meta.label.toLowerCase()} yet.`, body: `${meta.label} you add or import show here.` }}
              onSelect={(ids, on) => setSel(s => { const n = new Set(s); ids.forEach(id => on ? n.add(id) : n.delete(id)); return n })} />}
      </div>
      {modal?.kind === 'deal' && <NewDealModal preset={modal.preset} onClose={() => setModal(modal.back ? { kind: modal.back } : null)} />}
      {modal?.kind === 'ai' && <AiColumnModal object={object} rows={rows} onAdd={addAi} onClose={() => setModal(null)} />}
      {gate.modal}
      {modal?.kind === 'new' && <NewRecordModal object={object} EntrySheet={renderRecordToolbar ? EntrySheet : undefined} initialStage={modal.stage} onClose={() => setModal(null)} onCreated={r => notify(`${getPath(r, primaryOf(object).key)} created.`, { label: 'Open', onClick: () => go(recordPath(object, r.Id)) })} />}
      {modal?.kind === 'saveAs' && <NameModal title="Save as new view" action="Save" onClose={() => setModal(null)} onDone={name => { const id = 'v_' + Date.now().toString(36); setViews(vs => [...vs, { ...view, id, name }]); setVid(id); setView({ ...view, id, name }); notify(`${name} saved.`) }} />}
      {modal?.kind === 'rename' && <NameModal title="Rename view" initial={saved.name} action="Rename" onClose={() => setModal(null)} onDone={name => setViews(vs => vs.map(v => v.id === vid ? { ...v, name } : v))} />}
      {modal?.kind === 'merge' && picked.length === 2 && <MergeModal object={object} fields={meta.fields} a={picked[0]} b={picked[1]} onClose={() => setModal(null)}
        onApply={(kept, other, changes) => { changes.forEach(c => editOne(kept, c.f, c.value)); trashIds([other.Id]); setSel(new Set()); notify(`Merged into ${getPath(kept, primaryOf(object).key)}.`, { label: 'Undo', onClick: () => untrashIds([other.Id]) }) }} />}
    </>
  )
}

/* ---------- Record page ---------- */
const AUTONOMY = { off: 'You only', suggest: 'Raya suggests', auto: 'Raya updates' }
// Compact rows (profile Details, 9 Nov 2026, Refactoring UI "emphasize by de-emphasizing"): who may change a field is 1 small mark by
// its label, named for screen readers and in a tooltip, explained once in the card's key. The same rule, without a line under every value.
const AUTONOMY_ICON = { off: 'lock', suggest: 'spark', auto: 'spark' }
const AutonomyMark = ({ a }) => <span className={'record-page-automark ' + a}><Icon name={AUTONOMY_ICON[a] || 'spark'} title={AUTONOMY[a] || AUTONOMY.suggest} /></span>
// 22 Oct 2026: the value carries its provenance mark (ProvMark). History in the mark's popover opens this field's history (?hist=key).
function Property({ object, row, f, onEdit, hist, compact, detail }) {
  const { state, dispatch, notify, go } = useStore()
  const [edit, setEdit] = useState(false)
  const v = getPath(row, f.key)
  const readOnly = detail && (detail.readOnly || f.ro || f.type === 'formula')
  const provenance = v != null && v !== '' ? provenanceOf(state, object, row, f.key) : null
  const restoreHistory = (field, old) => {
    // A restore queues a suggestion with the older value and its source.
    dispatch({ type: 'crmSuggest', object, recordId: row.Id, field: field.key, value: old.value, quote: old.quote || `${field.label} was ${display(field, old.value)}.`,
      source: { kind: 'restore', from: old.by, at: old.at }, why: 'Restore old value' + (old.source ? ' (first from ' + old.source + ')' : ''), origin: 'restore' })
    notify('Restore added to Approvals.', { label: 'Open', onClick: detail?.onReview ?? openApprovals })
  }
  return (
    <div className="record-page-property record-view-property" data-detail-property={detail ? '' : undefined}>
      <span className="record-page-label" title={f.def}>{f.label}{compact && <AutonomyMark a={f.autonomy} />}</span>
      {edit && !readOnly ? <FieldInput f={f} value={v} onCommit={x => { setEdit(false); if (x !== (v ?? null) && onEdit(f, x) !== false) notify(`${f.label} saved.`) }} onCancel={() => setEdit(false)} />
        : <span className="provenance-cell record-page-value-cell">
          {readOnly ? <span className="record-page-value"><FieldValue f={f} v={v} /></span>
            : <button className="record-page-value" onClick={() => setEdit(true)} aria-label={`${f.label}: ${display(f, v) || 'empty'}. Edit`}><FieldValue f={f} v={v} /></button>}
          {provenance && <ProvMark p={provenance} object={object} row={row} label={f.label} onOpenSource={detail?.onOpenSource} onHistory={() => detail ? detail.onHistory(f.key) : go(recordPath(object, row.Id) + '?hist=' + encodeURIComponent(f.key))} />}
          {detail?.pending && <Button type="button" variant="ghost" size="icon-xs" data-detail-ai="" title={`Suggested by Raya: ${display(f, detail.pending.value)}`}
            aria-label={`Review ${f.label.toLowerCase()} suggestion`} onClick={detail.onReview}><RayaIcon name="spark" size="sm" /></Button>}
        </span>}
      <HistoryButton object={object} row={row} f={f} autoOpen={hist === f.key} onRestore={readOnly ? undefined : restoreHistory} />
      {!compact && <span className={'record-page-auto ' + f.autonomy} title={f.def}>{AUTONOMY[f.autonomy]}</span>}
    </div>
  )
}
// Activity filter (9 Nov 2026, Intercom parity: "Their messages & conversations ▾"). Each item has 1 kind.
const ACT_FILTERS = [['all', 'All activity'], ['talk', 'Emails, calls and meetings'], ['note', 'Notes and tasks'], ['change', 'Changes']]
const kindOf = icon => ({ mail: 'talk', call: 'talk', calendar: 'talk', meet: 'talk', notes: 'note', task: 'note' }[icon] || 'change')
function Timeline({ object, row, filter = 'all', modern, readOnly }) {
  const { state, dispatch, notify } = useStore()
  const local = useLocal()
  const changes = historyOf(state, object, row.Id).map(h => {
    const f = fieldOf(object, h.field)
    const who = h.by === 'raya' ? 'Raya' : h.by === 'import' ? 'Import' : 'You'
    // A logged change said in words (crmLog: a tag, a draft saved here). 9 Nov 2026, the trace.
    if (h.text) return { id: h.id, at: h.at, icon: h.icon || 'edit', text: <><b>{who}</b> {h.text}</>, sub: h.source ? sourceLine(h.source) : null }
    // 9 Nov 2026 (happy-flow test): an edited approval is yours, and an undo says what it undid.
    if (h.source?.kind === 'undo') return { id: h.id, at: h.at, icon: 'undo', text: <><b>You</b> undid Raya's change to {f?.label || h.field}: back to <b>{display(f, h.to)}</b></>, sub: 'Undo' }
    if (h.edited) return { id: h.id, at: h.at, icon: 'edit', text: <><b>You</b> edited Raya's suggestion and set {f?.label || h.field} to <b>{display(f, h.to)}</b></>, sub: h.source ? sourceLine(h.source) : null }
    // A restore approved from Approvals reads as a restore, not as a fresh Raya change (checklist s4).
    if (h.source?.kind === 'restore') return { id: h.id, at: h.at, icon: 'undo', text: <><b>You</b> restored {f?.label || h.field} to <b>{display(f, h.to)}</b>{h.from != null && h.from !== '' ? <> (was <s>{display(f, h.from)}</s>)</> : ''}</>, sub: 'From field history' }
    return { id: h.id, at: h.at, icon: h.by === 'raya' ? 'spark' : h.by === 'import' ? 'upload' : 'edit', text: <><b>{h.by === 'raya' ? 'Raya' : h.by === 'import' ? 'Import' : 'You'}</b> changed {f?.label || h.field} {h.from != null && h.from !== '' ? <>from <s>{display(f, h.from)}</s> </> : ''}to <b>{display(f, h.to)}</b>{h.by === 'raya' ? `, approved by ${h.approvedBy && h.approvedBy !== state.user?.Id ? USERS.find(u => u.Id === h.approvedBy)?.Name || 'someone' : 'you'}` : ''}</>, sub: h.source ? sourceLine(h.source) : null }
  })
  // A deal's own activity (calls, emails, notes, stage moves) from the seed, newest first. crmEdit logs deal changes here too, so skip those.
  const actOf = (deal, label) => (deal.activity || []).filter(x => !x.raya?.text?.includes('changed by')).map(x => ({ id: deal.Id + x.Id, at: x.CreatedDate || x.StartDateTime || x.ActivityDate,
    icon: x.Field ? 'pipeline' : x.StartDateTime ? 'calendar' : x.TaskSubtype === 'Email' ? 'mail' : x.TaskSubtype === 'Call' ? 'call' : x.Status ? 'task' : 'notes',
    text: x.raya?.text || x.Subject || x.Title || 'Activity', sub: [label, x.Status === 'Not Started' ? `Due ${fmtDate(x.ActivityDate)}` : null].filter(Boolean).join(' · ') || null }))
  /* An account's activity is its deals' activity (8 Nov 2026, Mothi: "why am I unable to see activities that happened to that account"): a
     company shows every call, email, note and stage move on its deals, and their field changes, each named with its deal. A person shows the
     items on their company's deals that name them. Before, a company or person showed only edits to its own fields, so it read "No activity". */
  const company = object === 'company' ? row.Id : object === 'person' ? row.AccountId : null
  const deals = company ? (modern ? liveRecords(state, local, 'deal') : state.opps || []).filter(o => o.AccountId === company) : []
  const first = object === 'person' ? (row.FirstName || (row.Name || '').split(' ')[0] || '').toLowerCase() : ''
  const named = x => !first || String(x.text?.props ? '' : x.text).toLowerCase().includes(first)
  const dealChanges = object === 'company' ? deals.flatMap(o => historyOf(state, 'deal', o.Id).map(h => { const f = fieldOf('deal', h.field)
    return { id: 'h' + h.id, at: h.at, icon: h.by === 'raya' ? 'spark' : 'edit', text: <><b>{h.by === 'raya' ? 'Raya' : h.by === 'import' ? 'Import' : 'You'}</b> changed {f?.label || h.field} to <b>{display(f, h.to)}</b></>, sub: o.Name } })) : []
  const acts = object === 'deal' ? actOf(row) : [...deals.flatMap(o => actOf(o, o.Name)).filter(named), ...dealChanges]
  // A rejected suggestion leaves a trace where the record lives, with Bring back (9 Nov 2026, happy-flow test).
  const rejected = crmOf(state).suggestions.filter(x => x.object === object && x.recordId === row.Id && x.status === 'skipped' && x.decidedAt).map(x => {
    const f = fieldOf(object, x.field)
    return { id: 'rej' + x.id, at: x.decidedAt, icon: 'x', text: <><b>You</b> rejected Raya's suggestion to set {f?.label || x.field} to <b>{display(f, x.value)}</b>. The record is unchanged.</>,
      sub: !readOnly && <button className="link-button" onClick={() => { dispatch({ type: 'crmRestore', id: x.id }); notify('Back in Approvals.') }}>Bring back</button> }
  })
  // Rejections from the older review list (state.reviewItems: brief and email updates on deals) too.
  const rejectedReview = object === 'deal' ? (state.reviewItems || []).filter(u => u.whatId === row.Id && u.status === 'skipped' && u.decidedAt && u.field !== 'Role').map(u => {
    const f = fieldOf('deal', u.field)
    return { id: 'rejr' + u.id, at: u.decidedAt, icon: 'x', text: <><b>You</b> rejected Raya's suggestion to set {f?.label || u.field} to <b>{display(f, u.value)}</b>. The record is unchanged.</>,
      sub: <button className="link-button" onClick={() => { dispatch({ type: 'updateRestore', id: u.id }); notify('Back in Approvals.') }}>Bring back</button> }
  }) : []
  // Notes written on this record (the Notes tab or the Details card) are activity too.
  // Notes and tasks are activity too: this record's own, and its company's, each marked with where it lives (crmViews notesOf, tasksOf).
  const onWord = x => x.on ? `On ${titleOf(state, 'company', x.on) || 'the company'}` : null
  const notes = [...notesOf(object, row, local).map(n => ({ id: 'n' + n.id, at: n.at, icon: 'notes', text: <><b>{n.by}</b> added a note: {n.text}</>, sub: onWord(n) })),
    ...tasksOf(object, row, local).filter(t => t.due).map(t => ({ id: 't' + t.id, at: t.at || t.due, icon: 'task', text: <>{t.done ? 'Done' : 'Task due'}: {t.title}</>, sub: [onWord(t), `Due ${fmtDate(t.due)}`].filter(Boolean).join(' · ') }))]
  const all = [...changes, ...rejected, ...rejectedReview, ...acts, ...notes].filter(x => x.at).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const items = filter === 'all' ? all : all.filter(x => kindOf(x.icon) === filter)
  if (all.length && !items.length) return <p className="crm-none">Nothing of this kind yet. {ACT_FILTERS.find(f => f[0] === filter)?.[1]} show here.</p>
  if (!items.length) return <p className="crm-none">No activity yet. Calls, emails, notes and changes {object === 'deal' ? 'on this deal' : object === 'company' ? 'on this company and its deals' : object === 'person' ? 'with this person' : `on this ${(OBJECTS[object]?.one || 'record').toLowerCase()}`} show here.</p>
  return (
    <ol className="timeline">
      {items.map(x => <li key={x.id}><span className="timeline-icon" aria-hidden="true">{modern ? <RayaIcon name={x.icon} variant="bold" size="sm" /> : <Icon name={x.icon} />}</span><div className="timeline-main"><div>{x.text}</div>{x.sub && <div className="timeline-subtitle">{x.sub}</div>}</div><time className="timeline-at" dateTime={x.at}>{rel(x.at)}</time></li>)}
    </ol>
  )
}
/* Convert a lead to a deal (8 Nov 2026, Frappe CRM parity). Shows what it will do before it does it: link the company if one has the
   lead's company name, else make it; make the person unless one has the lead's email; make the deal in the first stage; mark the lead
   Converted. Undo takes all of it back. */
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
function ConvertLeadModal({ lead, onConvert, onClose, modern }) {
  const { state } = useStore()
  const local = useLocal()
  const companyOptions = modern ? liveRecords(state, local, 'company') : [...local.records.company, ...ACCOUNTS]
  const contactOptions = modern ? liveRecords(state, local, 'person') : [...local.records.person, ...recordsOf(state, 'person')]
  const company = lead.Company ? companyOptions.find(a => same(a.Name, lead.Company)) || null : null
  const person = lead.Email ? contactOptions.find(p => same(p.Email, lead.Email)) || null : null
  const initialName = `${lead.Company || lead.Name}: new deal`
  const [name, setName] = useState(initialName)
  const [amount, setAmount] = useState('')
  const [close, setClose] = useState('')
  const amt = amount.trim() === '' ? null : Number(amount.replace(/[$,\s]/g, ''))
  const ok = name.trim().length > 0 && (amt == null || Number.isFinite(amt) && (!modern || amt >= 0))
  const submitted = useRef(false)
  const form = useId()
  useUnsavedChanges(form, modern ? {
    scope: 'overlay:lead-convert', label: 'the lead conversion',
    dirty: () => !submitted.current && (name !== initialName || Boolean(amount || close)),
    discard: () => { submitted.current = true },
  } : null)
  const go1 = () => {
    if (!ok || submitted.current) return
    submitted.current = true
    onConvert({ name: name.trim(), amount: amt, close: close || null, company, person })
  }
  const title = `Convert ${lead.Name} to a deal`
  const InputControl = modern ? Input : 'input'
  const content = <>
        <label className="record-view-field"><span>Deal name (required)</span><InputControl className={modern ? undefined : 'input'} value={name} autoFocus onChange={e => setName(e.target.value)} /></label>
        <label className="record-view-field"><span>Amount (optional)</span><InputControl className={modern ? undefined : 'input'} inputMode="decimal" value={amount} aria-invalid={modern && amt != null && (!Number.isFinite(amt) || amt < 0) || undefined} onChange={e => setAmount(e.target.value)} /></label>
        <label className="record-view-field"><span>Close date (optional)</span><InputControl className={modern ? undefined : 'input'} type="date" value={close} onChange={e => setClose(e.target.value)} /></label>
        <SectionLabel as="h3" title="What happens" />
        <ul className="convert-summary">
          <li><Icon name="accounts" /><span>{company ? <>Links to <b>{company.Name}</b>, already in your companies.</> : lead.Company ? <>Creates the company <b>{lead.Company}</b>.</> : <>No company: the lead has none.</>}</span></li>
          <li><Icon name="people" /><span>{person ? <>Uses <b>{person.Name}</b>, already in your people.</> : <>Creates the person <b>{lead.Name}</b>{lead.Title ? `, ${lead.Title}` : ''}.</>}</span></li>
          <li><Icon name="opps" /><span>Creates the deal in <b>{STAGES[0]}</b>, owned by the lead's owner.</span></li>
          <li><Icon name="check" /><span>Marks the lead Converted. You can undo all of this.</span></li>
        </ul>
  </>
  if (modern) return <DealOverlay title={title} description="Review the records Raya will link or create." onClose={onClose} narrow
    footer={<><Button type="button" variant="tonal" theme="neutral" onClick={onClose}>Cancel</Button><Button type="submit" form={form} disabled={!ok}>Convert</Button></>}>
    <form id={form} className="record-view-form" onSubmit={event => { event.preventDefault(); go1() }}>{content}</form>
  </DealOverlay>
  return <Modal title={title} onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" disabled={!ok} onClick={go1}>Convert</button></>}>
    <div className="record-view-form">{content}</div>
  </Modal>
}

// Properties panel open or collapsed, kept per browser (22 Oct 2026). Storage can throw (private mode): the panel then just stays open.
const SIDE_KEY = 'raya_rp_props'
/* Related lists (9 Nov 2026, data model): every record of another object whose relation field points at this one. A person shows
   their Attendance at events, a company its Renewals, an event its sourced Deals. 1 section per relation, with the other object's
   icon and its first select as the status. AccountId links are left out: the company and deal pages show those already. */
function RelatedLists({ object, id, onOpen, modern }) {
  const { state, go } = useStore()
  const local = useLocal()
  const groups = Object.values(OBJECTS).flatMap(o => fieldsAllOf(o.id).filter(f => f.type === 'relation' && f.target === object && f.key !== 'AccountId').map(f => ({ o, f })))
    .map(({ o, f }) => { const st = fieldsAllOf(o.id).find(x => x.type === 'select'), prim = primaryOf(o.id)
      const rows = liveRecords(state, local, o.id).filter(r => getPath(r, f.key) === id)
      return { o, f, st, prim, rows } }).filter(g => g.rows.length)
  return groups.map(({ o, f, st, prim, rows }) => (
    <section key={o.id + f.key} className="record-page-sec" aria-labelledby={'rp-rel-' + o.id + f.key}>
      <SectionLabel id={'rp-rel-' + o.id + f.key} icon={o.icon} title={o.id === 'deal' && f.key === 'SourceEventId' ? 'Sourced deals' : o.label} count={rows.length} />
      <ul className="related-list">{rows.slice(0, 8).map(r => {
        const path = recordPath(o.id, r.Id)
        const content = <><span className="grow truncate">{String(getPath(r, prim.key) ?? '')}</span>
          {st && getPath(r, st.key) && <span className="chip related-chip">{display(st, getPath(r, st.key))}</span>}<Icon name="right" className="faint" /></>
        return <li key={r.Id}>{modern ? <DetailLink className="related-row" path={path} onOpen={event => onOpen(o.id, r.Id, event)}>{content}</DetailLink>
          : <button className="related-row" onClick={() => onOpen ? onOpen(o.id, r.Id) : go(path)}>{content}</button>}</li>
      })}</ul>
      {rows.length > 8 && <button className="link-button related-more" onClick={() => go(listPathOf(o.id))}>All {rows.length} {o.label.toLowerCase()}</button>}
    </section>))
}

/* Details column for a company or person (9 Nov 2026, Intercom parity). 3 cards: Details shows the first 6 fields, then See N more;
   Tags; and a Note box, so a note is 1 line away from the overview. A field opened from history stays shown. */
const FIRST_FIELDS = 6
function ProfileSide({ object, row, fields, editField, hist, detail }) {
  const { state, notify, dispatch } = useStore()
  const local = useLocal()
  const [all, setAll] = useState(false), [tag, setTag] = useState(null), [note, setNote] = useState('')
  const noteForm = useId()
  const more = fields.length - FIRST_FIELDS, open = all || more <= 0 || fields.slice(FIRST_FIELDS).some(f => f.key === hist)
  const tags = tagsOf(row.Id, local), last = notesOf(object, row, local)[0]
  // Each tag change is traced on the record (crmLog): who added or removed which tag, and when.
  const logTag = (text, from, to) => dispatch({ type: 'crmLog', object, id: row.Id, field: 'tags', from, to, text, icon: 'tag' })
  const addTag = () => { const t = tag?.trim(); if (t && !tags.includes(t)) { setTags(row.Id, [...tags, t]); logTag(`added the tag “${t}”`, tags.join(', '), [...tags, t].join(', ')) } setTag(null) }
  const removeTag = t => { setTags(row.Id, tags.filter(x => x !== t)); logTag(`removed the tag “${t}”`, tags.join(', '), tags.filter(x => x !== t).join(', ')) }
  const saveNote = () => {
    if (!note.trim() || detail?.readOnly) return false
    addNote(row.Id, { id: newId('n'), by: 'You', at: new Date().toISOString(), text: note.trim() })
    setNote(''); notify('Note added.')
    return true
  }
  useUnsavedChanges(noteForm, detail && !detail.readOnly ? {
    scope: 'page', label: 'the quick note', dirty: () => Boolean(note.trim()), discard: () => setNote(''), save: saveNote,
  } : null)
  return <>
    <section className="rp-side-card rp-details" aria-labelledby="rp-details-h">
      <h2 id="rp-details-h" className={detail ? 'sr-only' : 'record-page-heading'}>Details</h2>
      {(open ? fields : fields.slice(0, FIRST_FIELDS)).map(f => <Property key={f.key} object={object} row={row} f={f} onEdit={editField} hist={hist} compact
        detail={detail && { ...detail, pending: detail.pending.find(update => update.f?.key === f.key) }} />)}
      {more > 0 && <button className="link-button rp-more" aria-expanded={open} onClick={() => setAll(!open)}>{open ? 'Show less' : `See ${more} more`}</button>}
      <p className="rp-automark-key">{['suggest', 'auto', 'off'].map(a => <span key={a} className="rp-automark-item"><AutonomyMark a={a} />{AUTONOMY[a]}</span>)}</p>
    </section>
    {(!detail?.readOnly || tags.length > 0) && <section className="rp-side-card" aria-labelledby="rp-tags-h">
      <h3 id="rp-tags-h">Tags</h3>
      <div className="rp-tags">
        {tags.map(t => <span key={t} className="chip rp-tag">{t}{!detail?.readOnly && <button className="icon-button" aria-label={`Remove tag ${t}`} onClick={() => removeTag(t)}><Icon name="x" /></button>}</span>)}
        {!detail?.readOnly && (tag === null ? <button className="btn sm" onClick={() => setTag('')}><Icon name="plus" />Add tag</button>
          : <input className="input rp-tag-input" autoFocus aria-label="New tag" placeholder="Tag, then Enter" value={tag} onChange={e => setTag(e.target.value)} onBlur={addTag}
            onKeyDown={e => { if (e.key === 'Enter') addTag(); if (e.key === 'Escape') setTag(null) }} />)}
      </div>
    </section>}
    {(!detail?.readOnly || last) && <section className="rp-side-card" aria-labelledby="rp-note-h">
      <h3 id="rp-note-h">Notes</h3>
      {!detail?.readOnly && <><label className="sr-only" htmlFor="rp-note">Add a note</label>
      <textarea id="rp-note" className="input record-view-textarea" rows={2} placeholder="Add a note" value={note} onChange={e => setNote(e.target.value)} />
      {note.trim() && <div className="rp-note-actions"><button className="btn sm" onClick={() => setNote('')}>Cancel</button><button className="btn primary sm" onClick={saveNote}>Add note</button></div>}</>}
      {last && <div className="rp-note"><span className="crm-meta">{[`${last.by}, ${rel(last.at)}`, last.on && `on ${titleOf(state, 'company', last.on)}`].filter(Boolean).join(' · ')}</span><p>{last.text}</p></div>}
    </section>}
  </>
}

const readSide = () => { try { return localStorage.getItem(SIDE_KEY) !== 'closed' } catch { return true } }
export function RecordPage({ slug, id, embedded, detailPilot }) {
  const { state, go, route, dispatch, notify } = useStore()
  // Undo runs from a toast after state has moved on, so it reads the deal list as it is then.
  const live = useRef(state); live.current = state
  const getOpps = () => live.current.opps || []
  const [side, setSideRaw] = useState(readSide)
  const [converting, setConverting] = useState(false)
  const [actFilter, setActFilter] = useState('all')
  const setSide = on => { setSideRaw(on); try { localStorage.setItem(SIDE_KEY, on ? 'open' : 'closed') } catch { /* storage blocked: keep it for this page only */ } }
  // A History link in a provenance popover opens the Properties panel if it was collapsed.
  useEffect(() => { if (route?.query?.hist && !side) setSideRaw(true) }, [route?.query?.hist])
  const object = OBJECT_OF[slug] || 'deal', meta = OBJECTS[object], home = homeOf(object)
  const local = useLocal()
  useCs() // custom and formula fields (Settings > Data model) re-render the page
  const own = localRecord(object, id), raw = own || recordOf(state, object, id), row = raw && withFormulas(fieldsAllOf(object), [raw])[0]
  const requestedTab = embedded?.tab || route?.query?.tab || 'overview'
  const tab = detailPilot && !['overview', 'emails', 'meetings', 'notes', 'tasks', 'files'].includes(requestedTab) ? 'overview' : requestedTab
  const panel = useRecordPanel(detailPilot, route, go)
  // Hooks before the not-found return, so their order never changes.
  const write = (r, f, x) => own ? patchTraced(dispatch, object, id, f.key, x) : dispatch({ type: 'crmEdit', object, id, field: f.key, value: x })
  const gate = useStageGate(object, write, () => !!own)
  if (!row && detailPilot) return <section data-record-detail="" data-detail-missing="">
    <PageHeader title={`${meta.one} not found`} icon={meta.icon} />
    <Button asChild variant="outline"><DetailLink path={listPathOf(object)}><RayaIcon name="left" size="sm" />Back to {meta.label}</DetailLink></Button>
  </section>
  if (!row) return <><div className="page-hero"><h1>{meta.one} not found</h1></div><div className="crm-body"><button className="btn" onClick={() => go(listPathOf(object))}>Back to {meta.label}</button></div></>
  const pending = updatesOf(state, { object, recordId: id }), title = getPath(row, primaryOf(object).key)
  const rel1 = object === 'person' ? row.AccountId : object === 'deal' ? row.AccountId : null
  // Person's org tree: the company, then the role held now, with their roles on deals (open ones first).
  const rolesOfPerson = pid => (detailPilot ? liveRecords(state, local, 'deal') : recordsOf(state, 'deal')).flatMap(d => (d.contactRoles || []).filter(r => r.ContactId === pid).map(r => ({ deal: d, role: roleOf(r) })))
  const roleLine = rs => rs.map(({ deal, role }) => `${role || 'Contact'} on ${deal.Name}`).join(', ')
  const personTree = object === 'person' && row.AccountId ? (() => { const rs = rolesOfPerson(id), open = rs.filter(r => isOpenOpp(r.deal)); return [{ id: 'now', title: row.Title || 'Role not set', live: true, badge: 'Now', meta: roleLine(open.length ? open : rs) }] })() : null
  const all = recordsOf(state, object), i = all.findIndex(r => r.Id === id)
  const renewal = object === 'deal' ? renewalOf(row) : null
  const editField = (f, x) => gate.guard(row, f, x)
  // Qualification tab (22 Oct 2026, moved from the old Opportunities page): the Qualify component for a deal in state; count = rows that need you.
  const qual = object === 'deal' && !own ? qualifySummary(qualifyRows(row, state.qualifyModes)) : null
  const apv = object === 'deal' && !own ? approvalTab(state, row) : null
  /* A deal in the deal list also gets Approvals as a tab, and Roles and Risks as Overview sections (moved from the old Opportunities
     page, 10 Nov 2026). Sections, not tabs: 10 tabs overflowed the row at 1440px. */
  const inOpps = object === 'deal' && !own
  const extraTabs = [...(qual ? [['qualification', 'Qualification', qual.need]] : []), ...(apv ? [apv] : [])]
  // Delete from the record page (8 Nov 2026, Frappe CRM parity): the same trash as the list, with Undo; back to the list.
  const trashed = local.trash.includes(id)
  const trashOne = () => { trashIds([id]); notify(`${title} moved to trash.`, { label: 'Undo', onClick: () => untrashIds([id]) }); go(listPathOf(object)) }
  const dealOf = object === 'lead' ? (local.converted || {})[id] : null
  const convert = x => {
    if (detailPilot && (trashed || dealOf)) return
    const statusF = fieldOf('lead', 'Status'), was = row.Status
    const co = x.company || (row.Company ? { Id: newId('company'), Name: row.Company, raya: {} } : null)
    const pe = x.person || { Id: newId('person'), Name: row.Name, FirstName: (row.Name || '').split(' ')[0], Title: row.Title || '', Email: row.Email || '', AccountId: co?.Id || null, raya: { stance: 'Neutral' } }
    const deal = { Id: newId('deal'), Name: x.name, AccountId: co?.Id || null, StageName: STAGES[0], ...(x.amount != null ? { Amount: x.amount } : {}), ...(x.close ? { CloseDate: x.close } : {}),
      LeadSource: row.LeadSource || null, ...(row.SourceEventId ? { SourceEventId: row.SourceEventId } : {}), OwnerId: row.OwnerId || null, IsClosed: false, activity: [], roles: [], risks: [], contactRoles: [{ ContactId: pe.Id, Role: 'Contact' }], raya: { fromLead: id } }
    // The deal goes to the deal list like every deal (P0-1); the company and person made here stay in the Records store.
    const made = { ...(x.company || !co ? {} : { company: co }), ...(x.person ? {} : { person: pe }) }
    dispatch({ type: 'oppCreate', opp: deal }); dispatch({ type: 'crmLog', object: 'deal', id: deal.Id, text: `created this deal by converting the lead ${row.Name}`, icon: 'plus' })
    convertLead(id, made, deal.Id); write(row, statusF, 'Converted'); setConverting(false)
    const dealPath = recordPath('deal', deal.Id)
    notify(`${row.Name} converted. ${deal.Name} created.`, { label: 'Undo', onClick: () => {
      unconvertLead(id, Object.values(made).map(r => r.Id))
      dispatch({ type: 'oppsSet', opps: getOpps().filter(o => o.Id !== deal.Id) })
      write({ ...row, Status: 'Converted' }, statusF, was)
      if (detailPilot && window.location.hash.split('?')[0] === '#' + dealPath) {
        detailPilot.navigation?.replace(recordPath('lead', id))
      }
    } })
    if (detailPilot?.navigation) detailPilot.navigation.replace(dealPath)
    else go(dealPath)
  }
  // Company and person pages read like a profile (9 Nov 2026, Intercom as the reference): a header with who, facts and 4 numbers.
  const profile = object === 'company' || object === 'person'
  const toSuggestions = () => { if (tab !== 'overview') go(recordPath(object, id)); setTimeout(() => document.getElementById('rp-sug')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }
  const restore = () => { untrashIds([id]); notify(`${title} restored.`) }
  const summary = route?.query ?? {}
  const rail = summary.hist || summary.rail === 'details' ? 'details' : summary.rail === 'none' ? 'none' : 'activity'
  const rightRail = detailPilot ? rail !== 'none' : embedded ? embedded.rail !== 'none' : side
  const selectRail = next => {
    if (next !== rail || !summary.rail) go(panel.update({ rail: next, hist: next === 'details' ? summary.hist ?? null : null }))
  }
  const tabHref = next => panel.update({ tab: next === 'overview' ? null : next, thread: next === 'emails' ? summary.thread ?? null : null, recordPanel: null })
  const openRecord = (type, recordId, event) => {
    if (detailPilot?.onOpenRecord) detailPilot.onOpenRecord(type, recordId, event)
    else go(recordPath(type, recordId))
  }
  const openReview = event => detailPilot?.onReviewRecord ? detailPilot.onReviewRecord(object, id, event) : toSuggestions()
  const meetingPath = key => panel.update({ recordPanel: 'meeting:' + key })
  const openMeeting = (key, source) => panel.open('meeting:' + key, source)
  const meetingItems = detailPilot ? meetingsForRecord(state, local, object, row) : null
  const detailFields = detailPilot ? {
    readOnly: trashed, pending: trashed ? [] : pending, onReview: openReview,
    onHistory: key => go(panel.update({ hist: key, rail: 'details' })),
    onOpenSource: (source, anchor) => {
      if (source.meeting) panel.open('meeting:' + source.meeting, anchor)
      else if (source.thread) panel.open('email:' + source.thread, anchor)
      else go(tabHref(source.tab))
    },
  } : undefined
  const activityFilter = <Select aria-label="Filter activity" value={actFilter} align="right" onChange={e => setActFilter(e.target.value)}>
    {ACT_FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </Select>
  const activity = <section className="record-page-sec" aria-label={detailPilot ? 'Activity' : undefined} aria-labelledby={detailPilot ? undefined : 'rp-act'}>
    {detailPilot ? <div data-detail-activity-filter="">{activityFilter}</div> : <SectionLabel id="rp-act" icon="history" title="Activity" action={activityFilter} />}
    {object === 'deal' && !own && !trashed && <LogActivity o={row} />}
    <Timeline object={object} row={row} filter={actFilter} modern={Boolean(detailPilot)} readOnly={detailPilot && trashed} />
  </section>
  const detailRail = detailPilot && <ProfileSide object={object} row={row} fields={fieldsAllOf(object).filter(f => !f.primary)}
    editField={editField} hist={summary.hist} detail={detailFields} />
  const relatedCompany = detailPilot && row.AccountId && liveRecords(state, local, 'company').find(company => company.Id === row.AccountId)
  const showPersonTree = personTree && (!detailPilot || relatedCompany)
  const customFields = detailPilot && meta.custom ? fieldsAllOf(object).filter(field => !field.primary) : null
  const customLinks = customFields?.flatMap(field => {
    const target = field.type === 'relation' && field.target
    if (!target || !OBJECTS[target]) return []
    const targetId = getPath(row, field.key)
    const record = targetId && liveRecords(state, local, target).find(item => item.Id === targetId)
    return record ? [{ field, target, record, label: titleOf(state, target, record.Id) || getPath(record, primaryOf(target).key) }] : []
  })
  const saveDraft = draft => {
    if (!trashed) {
      saveRecordDraft(dispatch, object, row, draft)
      notify(`Draft to ${draft.person.Name} waits in Approvals.`, { label: 'Open', onClick: openApprovals })
    }
  }
  return (
    <div className={'record-page' + (profile && !detailPilot ? ' rp-profile' : '')}
      data-record-detail={detailPilot ? '' : undefined} data-detail-rail={detailPilot ? rail : undefined}
      data-detail-rail-placed={detailPilot && summary.rail === 'activity' ? '' : undefined}>
      {!embedded && !detailPilot && <div className="page-hero row gap8">
        {/* Module, then the list when it has its own name, then the record (src/ia.js): Events › Attendance › Kai at Austin. */}
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go(home.path)}>{home.label}</button><Icon name="right" />
          {home.label !== meta.label && <><button className="link-button" onClick={() => go(listPathOf(object))}>{meta.label}</button><Icon name="right" /></>}<span aria-current="page">{title}</span></nav>
        {object === 'lead' && !trashed && (dealOf ? <button className="btn lg" onClick={() => go(recordPath('deal', dealOf))}><Icon name="opps" />Open deal</button>
          : <button className="btn primary lg" onClick={() => setConverting(true)}><Icon name="opps" />Convert to deal</button>)}
        {pending.length > 0 && <button className="btn record-page-pill" onClick={toSuggestions}><Icon name="spark" />{pending.length} {pending.length === 1 ? 'suggestion' : 'suggestions'}</button>}
        {i >= 0 && <span className="crm-count">{i + 1} / {all.length}</span>}
        <button className="icon-button" aria-label={`Previous ${meta.one.toLowerCase()}`} disabled={i <= 0} onClick={() => go(recordPath(object, all[i - 1].Id))}><Icon name="up" /></button>
        <button className="icon-button" aria-label={`Next ${meta.one.toLowerCase()}`} disabled={i >= all.length - 1} onClick={() => go(recordPath(object, all[i + 1].Id))}><Icon name="down" /></button>
        <button className="icon-button" aria-label={side ? 'Hide properties' : 'Show properties'} aria-pressed={side} title={side ? 'Hide properties' : 'Show properties'} onClick={() => setSide(!side)}><Icon name="column" /></button>
        {!trashed && <MoreMenu label={`${meta.one} actions`} items={[{ label: 'Move to trash', icon: 'trash', danger: true, onClick: trashOne }]} />}
      </div>}
      {detailPilot && <RecordFrameHeader object={object} row={row} title={title} meta={meta} state={state} local={local} pending={trashed ? [] : pending}
        go={go} listPath={listPathOf(object)} toPath={recordId => recordPath(object, recordId)} openRecord={openRecord} onReview={openReview}
        editField={trashed ? undefined : editField} onRename={trashed ? undefined : value => value !== title && write(row, primaryOf(object), value)}
        onCompose={!trashed && profile ? event => panel.open('compose', event?.currentTarget) : undefined}
        onConvert={!trashed && object === 'lead' && !dealOf ? event => panel.open('convert', event?.currentTarget) : undefined}
        onOpenDeal={!trashed && dealOf ? () => go(recordPath('deal', dealOf)) : undefined} onTrash={trashed ? undefined : trashOne} />}
      {trashed && <div className="record-page-trashed" role="status"><Icon name="trash" /><span>This {meta.one.toLowerCase()} is in the trash. It is hidden from lists and search.</span><button className="btn lg" onClick={restore}>Restore</button></div>}
      {embedded?.renderHeader?.({ editField, trashed, trashOne, restore })}
      {!embedded && !detailPilot && profile && <RecordHero object={object} row={row} title={title} one={meta.one} onRename={!trashed ? x => write(row, primaryOf(object), x) : null} />}
      {detailPilot && <div data-detail-tab-band="">
        <RecordTabs object={object} row={row} tab={tab} hrefFor={tabHref} onTab={next => next !== tab && go(tabHref(next))} meetingItems={meetingItems} />
        <RecordRailMenu value={rail} onChange={selectRail} />
      </div>}
      <div className={'record-page-cols' + (rightRail ? '' : ' rp-noside')}>
        <div className="record-page-main">
          {embedded?.renderTab?.()}
          {!embedded && !detailPilot && !profile && <h1 className="record-page-title">{title}</h1>}
          {!embedded && !detailPilot && !profile && rel1 && <button className="record-page-subtitle link-button" onClick={() => go(recordPath('company', rel1))}><Icon name="accounts" />{accountName(rel1) || titleOf(state, 'company', rel1)}</button>}
          {!embedded && !detailPilot && <RecordTabs object={object} row={row} tab={tab} onTab={t => go(recordPath(object, id) + (t === 'overview' ? '' : '?tab=' + t))} extra={extraTabs} />}
          {tab === 'qualification' && qual && <div className="record-page-sec"><Qualify o={row} /></div>}
          {tab === 'approvals' && apv && <div className="record-page-sec"><StageApprovals o={row} /></div>}
          {!embedded && tab === 'emails' && <div className="record-page-sec"><EmailsTab object={object} row={row} open={summary.thread}
            hrefFor={detailPilot ? key => panel.update({ recordPanel: 'email:' + key }) : undefined}
            onOpen={detailPilot ? (key, source) => panel.open('email:' + key, source) : undefined} /></div>}
          {tab === 'meetings' && <div className="record-page-sec"><MeetingsTab object={object} row={row}
            items={meetingItems ?? undefined} hrefFor={detailPilot ? meetingPath : undefined} onOpen={detailPilot ? openMeeting : embedded?.onOpenMeeting} /></div>}
          {tab === 'notes' && <div className="record-page-sec"><NotesTab object={object} row={row} guardDraft={Boolean(detailPilot)} readOnly={detailPilot && trashed} /></div>}
          {tab === 'tasks' && <div className="record-page-sec"><TasksTab object={object} row={row} modern={Boolean(detailPilot)} readOnly={detailPilot && trashed} /></div>}
          {!embedded && tab === 'files' && <div className="record-page-sec"><FilesTab object={object} row={row} readOnly={detailPilot && trashed} /></div>}
          {tab === 'overview' && <>
          {customFields && <section className="record-page-sec" aria-labelledby="custom-record-overview">
            <SectionLabel id="custom-record-overview" icon={customLinks.length ? 'link' : 'record'} title={customLinks.length ? 'Linked records' : 'Record details'} />
            {customLinks.length ? <div data-custom-record-links="">
              {customLinks.map(({ field, target, record, label }) => <DetailLink key={field.key} className="crm-row"
                path={recordPath(target, record.Id)} onOpen={event => openRecord(target, record.Id, event)}>
                <span data-detail-row-tile=""><RayaIcon name={target === 'company' ? 'building' : target === 'person' ? 'user' : 'record'} size="sm" variant="bulk" /></span>
                <span data-detail-person-copy="" className="grow"><strong>{label}</strong><span>{field.label}</span></span>
                <RayaIcon name="right" size="sm" />
              </DetailLink>)}
            </div> : customFields.length ? <ProfileSide object={object} row={row} fields={customFields}
              editField={editField} hist={summary.hist} detail={detailFields} /> : <p className="crm-none">This record only has a name.</p>}
          </section>}
          {object === 'company' && <AccountOverview account={row} onOpenRecord={detailPilot ? openRecord : undefined} meetingPath={meetingPath} onOpenMeeting={openMeeting} />}
          {(object === 'person' || object === 'lead') && (detailPilot ? <div data-detail-ai-read=""><ScorePanel p={row} object={object} editField={editField} readOnly={trashed} /><PersonRead p={row} object={object} modern readOnly={trashed} /></div> : <PersonRead p={row} />)}
          {showPersonTree && <section className="record-page-sec" aria-labelledby="rp-org">
            <SectionLabel id="rp-org" icon="accounts" title="Role" />
            {detailPilot ? <DetailLink className="crm-row" path={recordPath('company', relatedCompany.Id)}
              onOpen={event => openRecord('company', relatedCompany.Id, event)}>
              <span data-detail-row-tile=""><RayaIcon name="building" size="sm" variant="bold" /></span>
              <span data-detail-person-copy="" className="grow"><strong>{relatedCompany.Name}</strong>
                <span>{[personTree[0].title, personTree[0].meta].filter(Boolean).join(' · ')}</span>
              </span><RayaIcon name="right" size="sm" />
            </DetailLink> : <OrgTree org={accountName(row.AccountId) || titleOf(state, 'company', row.AccountId)} onOrg={() => go(recordPath('company', row.AccountId))} label="Role and company" items={personTree} />}
          </section>}
          {inOpps && (embedded ? <section className="record-page-sec"><DealBrief o={row} onSetNextStep={trashed ? undefined : step => editField(fieldOf('deal', 'NextStep'), step)} /></section>
            : <section className="record-page-sec deal-read" aria-label="Where this deal came from and Raya's read"><StartedBy o={row} /><RayaRead o={row} /></section>)}
          {renewal && <RenewalBlock object={object} row={row} renewal={renewal} />}
          {((embedded || detailPilot) && !pending.length) || (detailPilot && trashed) ? null : profile && !pending.length ? <p className="crm-none rp-empty-line">Nothing to review. Raya suggests changes here, each with the words it came from.</p> : <section className="record-page-sec" aria-labelledby="rp-sug">
            <SectionLabel id="rp-sug" icon="spark" title="Suggested updates" count={pending.length || null} />
            {pending.length ? <div className="suggestion-list">{pending.map(u => <SuggestionCard key={u.key} u={u} />)}</div>
              : <p className="crm-none">Nothing to review. Raya reads new emails and meetings and suggests changes here, each with the words it came from.</p>}
          </section>}
          {inOpps && <section className="record-page-sec" aria-labelledby="rp-roles">
            <SectionLabel id="rp-roles" icon="accounts" title="Roles" count={(row.contactRoles || []).length || null} />
            <DealRoles o={row} onOpenPerson={embedded?.onOpenPerson} />
          </section>}
          {inOpps && (row.raya?.risks || []).length > 0 && <section className="record-page-sec" aria-labelledby="rp-risks">
            <SectionLabel id="rp-risks" icon="flag" title="Risks" count={openRisks(row).length || null} />
            <DealRisks o={row} />
          </section>}
          <RelatedLists object={object} id={id} modern={Boolean(detailPilot)} onOpen={detailPilot ? openRecord : embedded?.onOpenRelated} />
          {!embedded && !detailPilot && activity}
          </>}
        </div>
        {rightRail && detailPilot && <aside className="record-page-side" id="record-sidebar" aria-label="Record sidebar">
          <RecordRailTabs value={rail} onChange={selectRail} activity={activity} details={detailRail} />
        </aside>}
        {rightRail && !detailPilot && <aside className="record-page-side" aria-label={embedded?.rail === 'activity' ? 'Activity' : 'Properties'}>
          {embedded?.rail === 'activity' ? activity : <>
          {!profile && <h2 className="record-page-heading">Properties</h2>}
          {profile ? <ProfileSide object={object} row={row} fields={fieldsAllOf(object).filter(f => !f.primary)} editField={editField} hist={route?.query?.hist} />
            : fieldsAllOf(object).filter(f => !f.primary).map(f => <Property key={f.key} object={object} row={row} f={f} onEdit={editField} hist={route?.query?.hist} />)}
          </>}
        </aside>}
      </div>
      {gate.modal}
      {detailPilot && panel.panel !== 'convert' && <RecordDetailsOverlay
        type={trashed && panel.panel === 'compose' ? null : panel.panel} object={object} row={row} local={local} state={state}
        close={panel.close} saveDraft={saveDraft} />}
      {detailPilot && object === 'lead' && !trashed && !dealOf && panel.panel === 'convert' && <ConvertLeadModal lead={row} onConvert={convert} onClose={panel.close} modern />}
      {!detailPilot && converting && <ConvertLeadModal lead={row} onConvert={convert} onClose={() => setConverting(false)} />}
    </div>
  )
}
