import { PersonRead } from '../components/PersonRead'
import { useEffect, useMemo, useRef, useState } from 'react'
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
import RecordHero from '../components/RecordHero'
import { homeOf, listPathOf, listTitle } from '../ia'
import RecordTable from '../components/RecordTable'
import { AiColumnModal, Board, BulkBar, FormView, EmailsTab, FilesTab, HistoryButton, MeetingsTab, MergeModal, NameModal, NewRecordModal, NotesTab, ProvMark, RecordTabs, RenewalBlock, StageGateModal, TasksTab, ViewControls, ViewTabs, exportCsv, nounOf } from '../components/RecordViews'
import { addNote, notesOf, patchTraced, setTags, tagsOf, tasksOf } from '../data/crmViews'
import { BOARD_FIELD, SEED_VIEWS, VIRTUAL, applyView, columnsOf, convertLead, newId, unconvertLead, localRecord, provenanceOf, renewalOf, stageGate, trashIds, untrashIds, useLocal, withAiCol, withoutAiCol } from '../data/crmViews'
import Qualify from '../components/Qualify'
import { rowsOf as qualifyRows, summaryOf as qualifySummary } from '../qualify'
import { FieldInput, FieldValue } from '../components/CrmField'
import { SuggestionCard, recordPath, sourceLine, updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import { dealCycle, dayWord } from '../cycle'
import { LogActivity, NewDealModal, StageApprovals, approvalTab, useApprovalHold } from '../components/DealWork'
import FoundInEmail from '../components/FoundInEmail'
import { DealRisks, DealRoles, RayaRead, StartedBy } from '../components/DealSignals'
import { openRisks } from '../deals'
import '../styles/crm.css'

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
export function RecordIndex({ slug, title, head, defaultLayout }) {
  const { state, route, go, dispatch, notify } = useStore()
  const object = OBJECT_OF[slug] || 'deal', meta = OBJECTS[object], home = homeOf(object)
  const local = useLocal()
  const [q, setQ] = useState('')
  // Views persist in state.crmViews (25 Oct 2026, roadmap 20, after Clarify): they survive a reload and open by link (?view=<id>),
  // so a starred view can sit under Favorites in the sidebar (Shell.jsx FavViews).
  const views = state.crmViews?.[object] || SEED_VIEWS[object] || [{ id: 'all', name: 'All', filters: [], conj: 'and', sorts: [], groupBy: null, layout: 'table' }]
  const setViews = fn => dispatch({ type: 'set', key: 'crmViews', value: { ...(state.crmViews || {}), [object]: typeof fn === 'function' ? fn(views) : fn } })
  const [vid, setVid] = useState(() => views.some(v => v.id === route.query.view) ? route.query.view : 'all')
  const saved = views.find(v => v.id === vid) || views[0]
  // layout: the view a page opens in (Pipeline opens on the board). Changing it still works as usual.
  // ?layout=table|board in the address wins (10 Nov 2026): an old link to the deals table (#/crm/deals) opens Deals as a table.
  const askLayout = ['table', 'board', 'form'].includes(route?.query?.layout) ? route.query.layout : null
  const [view, setView] = useState(() => (askLayout || defaultLayout ? { ...saved, layout: askLayout || defaultLayout } : saved))
  const [sel, setSel] = useState(() => new Set())
  const [modal, setModal] = useState(null)
  // Fields are data (schema.js): built-in, plus custom and formula fields from Settings > Data model. useCs re-renders on a change there.
  const cs = useCs()
  const flds = useMemo(() => fieldsAllOf(object), [object, cs])
  const fieldsAll = useMemo(() => [...flds, ...(VIRTUAL[object] || [])], [flds, object])
  const rows = useMemo(() => {
    const base = withFormulas(flds, [...(local.records[object] || []), ...recordsOf(state, object)].filter(r => !local.trash.includes(r.Id)))
      .map(r => { if (object !== 'deal') return r; const cy = r.IsClosed ? null : dealCycle(r); return { ...r, __renewalDate: renewalOf(r)?.date || null, __cycle: cy, __daysOpen: cy?.age ?? null, __inStage: cy?.inStage ?? null } })
    const t = q.trim().toLowerCase()
    const found = t ? base.filter(r => flds.some(f => display(f, getPath(r, f.key)).toLowerCase().includes(t))) : base
    return applyView(found, view, fieldsAll)
  }, [state, local, object, q, flds, view, fieldsAll])
  const waiting = updatesOf(state, { object }).length
  const pick = id => { const v = views.find(x => x.id === id); setVid(id); setView(v); setSel(new Set()) }
  // A Favorites link to another view of this same page changes only ?view=, so the page does not remount: pick it here.
  useEffect(() => { const w = route.query.view; if (w && w !== vid && views.some(v => v.id === w)) pick(w) }, [route.query.view])
  const pins = state.favViews || [], pinned = pins.some(p => p.object === object && p.id === vid)
  const linkTo = id => route.path + '?' + new URLSearchParams({ ...route.query, view: id }).toString()
  const togglePin = () => dispatch({ type: 'set', key: 'favViews', value: pinned ? pins.filter(p => !(p.object === object && p.id === vid)) : [...pins, { object, id: vid, to: linkTo(vid) }] })
  const dirty = pickView(view) !== pickView(saved)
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
  const boardField = fieldsAll.find(f => f.key === (view.groupBy || boardKey)) || fieldsAll.find(f => f.key === boardKey)
  const groupFields = flds.filter(f => f.type === 'select' || f.type === 'owner' || f.type === 'relation' || f.type === 'yesno')
  // Every column the table can show, then the ones this view picked (Columns, ViewControls).
  const tableFields = object === 'deal' ? [...flds, ...CYCLE_COLS] : flds
  const onSort = key => { const cur = (view.sorts || [])[0]; setView({ ...view, sorts: cur?.key === key ? (cur.dir === 'asc' ? [{ key, dir: 'desc' }] : []) : [{ key, dir: 'asc' }] }) }
  return (
    <>
      <div className="page-hero row gap8">
        {/* Opened from Records (#/crm/<slug>, no title given): say which module it belongs to, as the way back (src/ia.js). */}
        {!title && home.path !== '/crm/' + slug && <nav className="crm-breadcrumb crm-list-crumb" aria-label="Breadcrumb"><button className="link-button" onClick={() => go(home.path)}>{home.label}</button><Icon name="right" /></nav>}
        <h1 className="grow">{title || (home.path !== '/crm/' + slug ? listTitle(object, home) : meta.label)}</h1>
        {head === null && <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()}`} aria-label={`Search ${meta.label.toLowerCase()}`} /></label>}
        {object === 'deal' && <button className="btn lg hero-icon-btn" title="Sales cycle" onClick={() => go('/cycle')}><Icon name="clock" />Sales cycle</button>}
        {waiting > 0 && <button className="btn lg" onClick={openApprovals}><Icon name="spark" />{waiting} {waiting === 1 ? 'suggestion' : 'suggestions'}</button>}
        <button className="btn lg hero-icon-btn" title="Import" onClick={() => go('/import?object=' + object)}><Icon name="upload" />Import</button>
        <button className="btn primary lg" onClick={() => setModal({ kind: 'new' })}><Icon name="plus" />New {meta.one.toLowerCase()}</button>
      </div>
      {head !== null && <div className="crm-bar row gap8">
        {head || null}
        <span className="grow" />
        <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()}`} aria-label={`Search ${meta.label.toLowerCase()}`} /></label>
      </div>
      }
      <ViewTabs views={views} vid={vid} dirty={dirty} onPick={pick} layout={layout} onLayout={l => setView({ ...view, layout: l })} pinned={pinned} onPin={togglePin}
        onSave={() => { setViews(vs => vs.map(v => v.id === vid ? { ...view, id: vid, name: v.name } : v)); notify('View saved.') }}
        onSaveAs={() => setModal({ kind: 'saveAs' })} onRename={() => setModal({ kind: 'rename' })}
        onDelete={() => { const old = views, name = saved.name; setViews(vs => vs.filter(v => v.id !== vid)); if (pinned) togglePin(); pick('all'); notify(`${name} deleted.`, { label: 'Undo', onClick: () => setViews(old) }) }}
        onExport={() => exportCsv(object, flds, rows)} onAddAi={object === 'company' || object === 'deal' ? () => setModal({ kind: 'ai' }) : undefined} />
      {picked.length > 0
        ? <BulkBar object={object} rows={picked} fields={meta.fields} onClear={() => setSel(new Set())} onEdit={editMany} onTrash={() => trash(picked.map(r => r.Id))} onMerge={() => setModal({ kind: 'merge' })} />
        : <ViewControls fields={fieldsAll} view={view} setView={setView} layout={layout} groupFields={groupFields} columns={tableFields} onLayout={l => setView({ ...view, layout: l })} />}
      <div className="crm-body">
        {saved.note && vid === view.id && <p className="crm-hint record-view-note"><Icon name="spark" />{saved.note}</p>}
        {/* Deals Raya found in email (moved from the old Opportunities page, 10 Nov 2026): 1 quiet line, a review dialog behind it. */}
        {object === 'deal' && <FoundInEmail onCreate={preset => setModal({ kind: 'deal', preset })} />}
        {!rows.length && layout === 'board' ? <div className="empty"><h3>No {meta.label.toLowerCase()} match</h3><p>Remove a filter or clear the search to see more.</p></div>
          : layout === 'form' ? <FormView object={object} view={view} onFields={keys => setView({ ...view, formFields: keys })}
              onCreated={row => notify(`${getPath(row, primaryOf(object).key)} added.`, { label: 'Open', onClick: () => go(recordPath(object, row.Id)) })} />
          : layout === 'board' ? <Board object={object} rows={rows} field={boardField} onOpen={id => go(recordPath(object, id))}
              onMove={(r, f, v) => { if (editOne(r, f, v)) notify(`Moved to ${display(f, v) || 'Empty'}.`) }} />
          : <RecordTable object={object} fields={columnsOf(tableFields, view.columns)} rows={rows} onOpen={id => go(recordPath(object, id))} sort={view.sorts} onSort={onSort} onEdit={editOne}
              groupBy={view.groupBy ? fieldsAll.find(f => f.key === view.groupBy) : null} selected={sel} aiCols={aiCols} onAiRemove={removeAi}
              onAdd={() => setModal({ kind: 'new' })} addLabel={`New ${meta.one.toLowerCase()}`}
              empty={(view.filters || []).length || q.trim() ? { icon: 'filter', title: `No ${meta.label.toLowerCase()} match.`, body: 'Remove a filter or clear the search to see more.' }
                : { icon: meta.icon || 'search', title: `No ${meta.label.toLowerCase()} yet.`, body: `${meta.label} you add or import show here.` }}
              onSelect={(ids, on) => setSel(s => { const n = new Set(s); ids.forEach(id => on ? n.add(id) : n.delete(id)); return n })} />}
      </div>
      {modal?.kind === 'deal' && <NewDealModal preset={modal.preset} onClose={() => setModal(null)} />}
      {modal?.kind === 'ai' && <AiColumnModal object={object} rows={rows} onAdd={addAi} onClose={() => setModal(null)} />}
      {gate.modal}
      {modal?.kind === 'new' && <NewRecordModal object={object} onClose={() => setModal(null)} onCreated={r => notify(`${getPath(r, primaryOf(object).key)} created.`, { label: 'Open', onClick: () => go(recordPath(object, r.Id)) })} />}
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
function Property({ object, row, f, onEdit, hist, compact }) {
  const { state, dispatch, notify, go } = useStore()
  const [edit, setEdit] = useState(false)
  const v = getPath(row, f.key)
  return (
    <div className="record-page-property record-view-property">
      <span className="record-page-label" title={f.def}>{f.label}{compact && <AutonomyMark a={f.autonomy} />}</span>
      {edit ? <FieldInput f={f} value={v} onCommit={x => { setEdit(false); if (x !== (v ?? null) && onEdit(f, x) !== false) notify(`${f.label} saved.`) }} onCancel={() => setEdit(false)} />
        : <span className="provenance-cell record-page-value-cell"><button className="record-page-value" onClick={() => setEdit(true)} aria-label={`${f.label}: ${display(f, v) || 'empty'}. Edit`}><FieldValue f={f} v={v} /></button>
          {v != null && v !== '' && <ProvMark p={provenanceOf(state, object, row, f.key)} object={object} row={row} label={f.label} onHistory={() => go(recordPath(object, row.Id) + '?hist=' + encodeURIComponent(f.key))} />}</span>}
      <HistoryButton object={object} row={row} f={f} autoOpen={hist === f.key} onRestore={(field, old) => {
        // Restore never writes: it queues a suggestion in Approvals with the old value's source (origin 'restore').
        dispatch({ type: 'crmSuggest', object, recordId: row.Id, field: field.key, value: old.value, quote: old.quote || `${field.label} was ${display(field, old.value)}.`,
          source: { kind: 'restore', from: old.by, at: old.at }, why: 'Restore old value' + (old.source ? ' (first from ' + old.source + ')' : ''), origin: 'restore' })
        notify('Restore added to Approvals.', { label: 'Open', onClick: openApprovals })
      }} />
      {!compact && <span className={'record-page-auto ' + f.autonomy} title={f.def}>{AUTONOMY[f.autonomy]}</span>}
    </div>
  )
}
// Activity filter (9 Nov 2026, Intercom parity: "Their messages & conversations ▾"). Each item has 1 kind.
const ACT_FILTERS = [['all', 'All activity'], ['talk', 'Emails, calls and meetings'], ['note', 'Notes and tasks'], ['change', 'Changes']]
const kindOf = icon => ({ mail: 'talk', call: 'talk', calendar: 'talk', meet: 'talk', notes: 'note', task: 'note' }[icon] || 'change')
function Timeline({ object, row, filter = 'all' }) {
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
  const deals = company ? (state.opps || []).filter(o => o.AccountId === company) : []
  const first = object === 'person' ? (row.FirstName || (row.Name || '').split(' ')[0] || '').toLowerCase() : ''
  const named = x => !first || String(x.text?.props ? '' : x.text).toLowerCase().includes(first)
  const dealChanges = object === 'company' ? deals.flatMap(o => historyOf(state, 'deal', o.Id).map(h => { const f = fieldOf('deal', h.field)
    return { id: 'h' + h.id, at: h.at, icon: h.by === 'raya' ? 'spark' : 'edit', text: <><b>{h.by === 'raya' ? 'Raya' : h.by === 'import' ? 'Import' : 'You'}</b> changed {f?.label || h.field} to <b>{display(f, h.to)}</b></>, sub: o.Name } })) : []
  const acts = object === 'deal' ? actOf(row) : [...deals.flatMap(o => actOf(o, o.Name)).filter(named), ...dealChanges]
  // A rejected suggestion leaves a trace where the record lives, with Bring back (9 Nov 2026, happy-flow test).
  const rejected = crmOf(state).suggestions.filter(x => x.object === object && x.recordId === row.Id && x.status === 'skipped' && x.decidedAt).map(x => {
    const f = fieldOf(object, x.field)
    return { id: 'rej' + x.id, at: x.decidedAt, icon: 'x', text: <><b>You</b> rejected Raya's suggestion to set {f?.label || x.field} to <b>{display(f, x.value)}</b>. The record is unchanged.</>,
      sub: <button className="link-button" onClick={() => { dispatch({ type: 'crmRestore', id: x.id }); notify('Back in Approvals.') }}>Bring back</button> }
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
      {items.map(x => <li key={x.id}><span className="timeline-icon" aria-hidden="true"><Icon name={x.icon} /></span><div className="timeline-main"><div>{x.text}</div>{x.sub && <div className="timeline-subtitle">{x.sub}</div>}</div><time className="timeline-at" dateTime={x.at}>{rel(x.at)}</time></li>)}
    </ol>
  )
}
/* Convert a lead to a deal (8 Nov 2026, Frappe CRM parity). Shows what it will do before it does it: link the company if one has the
   lead's company name, else make it; make the person unless one has the lead's email; make the deal in the first stage; mark the lead
   Converted. Undo takes all of it back. */
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
function ConvertLeadModal({ lead, onConvert, onClose }) {
  const { state } = useStore()
  const local = useLocal()
  const company = lead.Company ? [...local.records.company, ...ACCOUNTS].find(a => same(a.Name, lead.Company)) || null : null
  const person = lead.Email ? [...local.records.person, ...recordsOf(state, 'person')].find(p => same(p.Email, lead.Email)) || null : null
  const [name, setName] = useState(`${lead.Company || lead.Name}: new deal`)
  const [amount, setAmount] = useState('')
  const [close, setClose] = useState('')
  const amt = amount.trim() === '' ? null : Number(amount.replace(/[$,\s]/g, ''))
  const ok = name.trim().length > 0 && (amt == null || Number.isFinite(amt))
  const go1 = () => onConvert({ name: name.trim(), amount: amt, close: close || null, company, person })
  return (
    <Modal title={`Convert ${lead.Name} to a deal`} onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" disabled={!ok} onClick={go1}>Convert</button></>}>
      <div className="record-view-form">
        <label className="record-view-field"><span>Deal name (required)</span><input className="input" value={name} autoFocus onChange={e => setName(e.target.value)} /></label>
        <label className="record-view-field"><span>Amount (optional)</span><input className="input" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} /></label>
        <label className="record-view-field"><span>Close date (optional)</span><input className="input" type="date" value={close} onChange={e => setClose(e.target.value)} /></label>
        <SectionLabel as="h4" title="What happens" />
        <ul className="convert-summary">
          <li><Icon name="accounts" /><span>{company ? <>Links to <b>{company.Name}</b>, already in your companies.</> : lead.Company ? <>Creates the company <b>{lead.Company}</b>.</> : <>No company: the lead has none.</>}</span></li>
          <li><Icon name="people" /><span>{person ? <>Uses <b>{person.Name}</b>, already in your people.</> : <>Creates the person <b>{lead.Name}</b>{lead.Title ? `, ${lead.Title}` : ''}.</>}</span></li>
          <li><Icon name="opps" /><span>Creates the deal in <b>{STAGES[0]}</b>, owned by the lead's owner.</span></li>
          <li><Icon name="check" /><span>Marks the lead Converted. You can undo all of this.</span></li>
        </ul>
      </div>
    </Modal>
  )
}

// Properties panel open or collapsed, kept per browser (22 Oct 2026). Storage can throw (private mode): the panel then just stays open.
const SIDE_KEY = 'raya_rp_props'
/* Related lists (9 Nov 2026, data model): every record of another object whose relation field points at this one. A person shows
   their Attendance at events, a company its Renewals, an event its sourced Deals. 1 section per relation, with the other object's
   icon and its first select as the status. AccountId links are left out: the company and deal pages show those already. */
function RelatedLists({ object, id }) {
  const { state, go } = useStore()
  const local = useLocal()
  const groups = Object.values(OBJECTS).flatMap(o => fieldsAllOf(o.id).filter(f => f.type === 'relation' && f.target === object && f.key !== 'AccountId').map(f => ({ o, f })))
    .map(({ o, f }) => { const st = fieldsAllOf(o.id).find(x => x.type === 'select'), prim = primaryOf(o.id)
      const rows = [...(local.records[o.id] || []), ...recordsOf(state, o.id)].filter(r => !local.trash.includes(r.Id) && getPath(r, f.key) === id)
      return { o, f, st, prim, rows } }).filter(g => g.rows.length)
  return groups.map(({ o, f, st, prim, rows }) => (
    <section key={o.id + f.key} className="record-page-sec" aria-labelledby={'rp-rel-' + o.id + f.key}>
      <SectionLabel id={'rp-rel-' + o.id + f.key} icon={o.icon} title={o.id === 'deal' && f.key === 'SourceEventId' ? 'Sourced deals' : o.label} count={rows.length} />
      <ul className="related-list">{rows.slice(0, 8).map(r => (
        <li key={r.Id}><button className="related-row" onClick={() => go(recordPath(o.id, r.Id))}>
          <span className="grow truncate">{String(getPath(r, prim.key) ?? '')}</span>{st && getPath(r, st.key) && <span className="chip related-chip">{display(st, getPath(r, st.key))}</span>}<Icon name="right" className="faint" />
        </button></li>))}</ul>
      {rows.length > 8 && <button className="link-button related-more" onClick={() => go(listPathOf(o.id))}>All {rows.length} {o.label.toLowerCase()}</button>}
    </section>))
}

/* Details column for a company or person (9 Nov 2026, Intercom parity). 3 cards: Details shows the first 6 fields, then See N more;
   Tags; and a Note box, so a note is 1 line away from the overview. A field opened from history stays shown. */
const FIRST_FIELDS = 6
function ProfileSide({ object, row, fields, editField, hist }) {
  const { state, notify, dispatch } = useStore()
  const local = useLocal()
  const [all, setAll] = useState(false), [tag, setTag] = useState(null), [note, setNote] = useState('')
  const more = fields.length - FIRST_FIELDS, open = all || more <= 0 || fields.slice(FIRST_FIELDS).some(f => f.key === hist)
  const tags = tagsOf(row.Id, local), last = notesOf(object, row, local)[0]
  // Each tag change is traced on the record (crmLog): who added or removed which tag, and when.
  const logTag = (text, from, to) => dispatch({ type: 'crmLog', object, id: row.Id, field: 'tags', from, to, text, icon: 'tag' })
  const addTag = () => { const t = tag?.trim(); if (t && !tags.includes(t)) { setTags(row.Id, [...tags, t]); logTag(`added the tag “${t}”`, tags.join(', '), [...tags, t].join(', ')) } setTag(null) }
  const removeTag = t => { setTags(row.Id, tags.filter(x => x !== t)); logTag(`removed the tag “${t}”`, tags.join(', '), tags.filter(x => x !== t).join(', ')) }
  const saveNote = () => { addNote(row.Id, { id: newId('n'), by: 'You', at: new Date().toISOString(), text: note.trim() }); setNote(''); notify('Note added.') }
  return <>
    <section className="rp-side-card rp-details" aria-labelledby="rp-details-h">
      <h2 id="rp-details-h" className="record-page-heading">Details</h2>
      {(open ? fields : fields.slice(0, FIRST_FIELDS)).map(f => <Property key={f.key} object={object} row={row} f={f} onEdit={editField} hist={hist} compact />)}
      {more > 0 && <button className="link-button rp-more" aria-expanded={open} onClick={() => setAll(!open)}>{open ? 'Show less' : `See ${more} more`}</button>}
      <p className="rp-automark-key">{['suggest', 'auto', 'off'].map(a => <span key={a} className="rp-automark-item"><AutonomyMark a={a} />{AUTONOMY[a]}</span>)}</p>
    </section>
    <section className="rp-side-card" aria-labelledby="rp-tags-h">
      <h3 id="rp-tags-h">Tags</h3>
      <div className="rp-tags">
        {tags.map(t => <span key={t} className="chip rp-tag">{t}<button className="icon-button" aria-label={`Remove tag ${t}`} onClick={() => removeTag(t)}><Icon name="x" /></button></span>)}
        {tag === null ? <button className="btn sm" onClick={() => setTag('')}><Icon name="plus" />Add tag</button>
          : <input className="input rp-tag-input" autoFocus aria-label="New tag" placeholder="Tag, then Enter" value={tag} onChange={e => setTag(e.target.value)} onBlur={addTag}
            onKeyDown={e => { if (e.key === 'Enter') addTag(); if (e.key === 'Escape') setTag(null) }} />}
      </div>
    </section>
    <section className="rp-side-card" aria-labelledby="rp-note-h">
      <h3 id="rp-note-h">Notes</h3>
      <label className="sr-only" htmlFor="rp-note">Add a note</label>
      <textarea id="rp-note" className="input record-view-textarea" rows={2} placeholder="Add a note" value={note} onChange={e => setNote(e.target.value)} />
      {note.trim() && <div className="rp-note-actions"><button className="btn sm" onClick={() => setNote('')}>Cancel</button><button className="btn primary sm" onClick={saveNote}>Add note</button></div>}
      {last && <div className="rp-note"><span className="crm-meta">{[`${last.by}, ${rel(last.at)}`, last.on && `on ${titleOf(state, 'company', last.on)}`].filter(Boolean).join(' · ')}</span><p>{last.text}</p></div>}
    </section>
  </>
}

const readSide = () => { try { return localStorage.getItem(SIDE_KEY) !== 'closed' } catch { return true } }
export function RecordPage({ slug, id }) {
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
  const tab = route?.query?.tab || 'overview'
  // Hooks before the not-found return, so their order never changes.
  const write = (r, f, x) => own ? patchTraced(dispatch, object, id, f.key, x) : dispatch({ type: 'crmEdit', object, id, field: f.key, value: x })
  const gate = useStageGate(object, write, () => !!own)
  if (!row) return <><div className="page-hero"><h1>{meta.one} not found</h1></div><div className="crm-body"><button className="btn" onClick={() => go(listPathOf(object))}>Back to {meta.label}</button></div></>
  const pending = updatesOf(state, { object, recordId: id }), title = getPath(row, primaryOf(object).key)
  const rel1 = object === 'person' ? row.AccountId : object === 'deal' ? row.AccountId : null
  // Person's org tree: the company, then the role held now, with their roles on deals (open ones first).
  const rolesOfPerson = pid => recordsOf(state, 'deal').flatMap(d => (d.contactRoles || []).filter(r => r.ContactId === pid).map(r => ({ deal: d, role: roleOf(r) })))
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
    const statusF = fieldOf('lead', 'Status'), was = row.Status
    const co = x.company || (row.Company ? { Id: newId('company'), Name: row.Company, raya: {} } : null)
    const pe = x.person || { Id: newId('person'), Name: row.Name, FirstName: (row.Name || '').split(' ')[0], Title: row.Title || '', Email: row.Email || '', AccountId: co?.Id || null, raya: { stance: 'Neutral' } }
    const deal = { Id: newId('deal'), Name: x.name, AccountId: co?.Id || null, StageName: STAGES[0], ...(x.amount != null ? { Amount: x.amount } : {}), ...(x.close ? { CloseDate: x.close } : {}),
      LeadSource: row.LeadSource || null, ...(row.SourceEventId ? { SourceEventId: row.SourceEventId } : {}), OwnerId: row.OwnerId || null, IsClosed: false, activity: [], roles: [], risks: [], contactRoles: [{ ContactId: pe.Id, Role: 'Contact' }], raya: { fromLead: id } }
    // The deal goes to the deal list like every deal (P0-1); the company and person made here stay in the Records store.
    const made = { ...(x.company || !co ? {} : { company: co }), ...(x.person ? {} : { person: pe }) }
    dispatch({ type: 'oppCreate', opp: deal }); dispatch({ type: 'crmLog', object: 'deal', id: deal.Id, text: `created this deal by converting the lead ${row.Name}`, icon: 'plus' })
    convertLead(id, made, deal.Id); write(row, statusF, 'Converted'); setConverting(false)
    notify(`${row.Name} converted. ${deal.Name} created.`, { label: 'Undo', onClick: () => { unconvertLead(id, Object.values(made).map(r => r.Id)); dispatch({ type: 'oppsSet', opps: getOpps().filter(o => o.Id !== deal.Id) }); write({ ...row, Status: 'Converted' }, statusF, was) } })
    go(recordPath('deal', deal.Id))
  }
  // Company and person pages read like a profile (9 Nov 2026, Intercom as the reference): a header with who, facts and 4 numbers.
  const profile = object === 'company' || object === 'person'
  const toSuggestions = () => { if (tab !== 'overview') go(recordPath(object, id)); setTimeout(() => document.getElementById('rp-sug')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }
  return (
    <div className={'record-page' + (profile ? ' rp-profile' : '')}>
      <div className="page-hero row gap8">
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
      </div>
      {trashed && <p className="record-page-trashed" role="status"><Icon name="trash" /><span>This {meta.one.toLowerCase()} is in the trash. It is hidden from lists and search.</span><button className="btn lg" onClick={() => { untrashIds([id]); notify(`${title} restored.`) }}>Restore</button></p>}
      {profile && <RecordHero object={object} row={row} title={title} one={meta.one} onRename={!trashed ? x => write(row, primaryOf(object), x) : null} />}
      <div className={'record-page-cols' + (side ? '' : ' rp-noside')}>
        <div className="record-page-main">
          {!profile && <h1 className="record-page-title">{title}</h1>}
          {!profile && rel1 && <button className="record-page-subtitle link-button" onClick={() => go(recordPath('company', rel1))}><Icon name="accounts" />{accountName(rel1) || titleOf(state, 'company', rel1)}</button>}
          <RecordTabs object={object} row={row} tab={tab} onTab={t => go(recordPath(object, id) + (t === 'overview' ? '' : '?tab=' + t))} extra={extraTabs} />
          {tab === 'qualification' && qual && <div className="record-page-sec"><Qualify o={row} /></div>}
          {tab === 'approvals' && apv && <div className="record-page-sec"><StageApprovals o={row} /></div>}
          {tab === 'emails' && <div className="record-page-sec"><EmailsTab object={object} row={row} open={route?.query?.thread} /></div>}
          {tab === 'meetings' && <div className="record-page-sec"><MeetingsTab object={object} row={row} /></div>}
          {tab === 'notes' && <div className="record-page-sec"><NotesTab object={object} row={row} /></div>}
          {tab === 'tasks' && <div className="record-page-sec"><TasksTab object={object} row={row} /></div>}
          {tab === 'files' && <div className="record-page-sec"><FilesTab object={object} row={row} /></div>}
          {tab === 'overview' && <>
          {object === 'company' && <AccountOverview account={row} />}
          {(object === 'person' || object === 'lead') && <PersonRead p={row} />}
          {personTree && <section className="record-page-sec" aria-labelledby="rp-org">
            <SectionLabel id="rp-org" icon="accounts" title="Role" />
            <OrgTree org={accountName(row.AccountId) || titleOf(state, 'company', row.AccountId)} onOrg={() => go(recordPath('company', row.AccountId))} label="Role and company" items={personTree} />
          </section>}
          {inOpps && <section className="record-page-sec deal-read" aria-label="Where this deal came from and Raya's read"><StartedBy o={row} /><RayaRead o={row} /></section>}
          {renewal && <RenewalBlock object={object} row={row} renewal={renewal} />}
          {profile && !pending.length ? <p className="crm-none rp-empty-line">Nothing to review. Raya suggests changes here, each with the words it came from.</p> : <section className="record-page-sec" aria-labelledby="rp-sug">
            <SectionLabel id="rp-sug" icon="spark" title="Suggested updates" count={pending.length || null} />
            {pending.length ? <div className="suggestion-list">{pending.map(u => <SuggestionCard key={u.key} u={u} />)}</div>
              : <p className="crm-none">Nothing to review. Raya reads new emails and meetings and suggests changes here, each with the words it came from.</p>}
          </section>}
          {inOpps && <section className="record-page-sec" aria-labelledby="rp-roles">
            <SectionLabel id="rp-roles" icon="accounts" title="Roles" count={(row.contactRoles || []).length || null} />
            <DealRoles o={row} />
          </section>}
          {inOpps && (row.raya?.risks || []).length > 0 && <section className="record-page-sec" aria-labelledby="rp-risks">
            <SectionLabel id="rp-risks" icon="flag" title="Risks" count={openRisks(row).length || null} />
            <DealRisks o={row} />
          </section>}
          <RelatedLists object={object} id={id} />
          <section className="record-page-sec" aria-labelledby="rp-act">
            <SectionLabel id="rp-act" icon="history" title="Activity" action={<Select aria-label="Filter activity" value={actFilter} align="right" onChange={e => setActFilter(e.target.value)}>{ACT_FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>} />
            {object === 'deal' && !own && !trashed && <LogActivity o={row} />}
            <Timeline object={object} row={row} filter={actFilter} />
          </section>
          </>}
        </div>
        {side && <aside className="record-page-side" aria-label="Properties">
          {!profile && <h2 className="record-page-heading">Properties</h2>}
          {profile ? <ProfileSide object={object} row={row} fields={fieldsAllOf(object).filter(f => !f.primary)} editField={editField} hist={route?.query?.hist} />
            : fieldsAllOf(object).filter(f => !f.primary).map(f => <Property key={f.key} object={object} row={row} f={f} onEdit={editField} hist={route?.query?.hist} />)}
        </aside>}
      </div>
      {gate.modal}
      {converting && <ConvertLeadModal lead={row} onConvert={convert} onClose={() => setConverting(false)} />}
    </div>
  )
}
