import { useEffect, useMemo, useState } from 'react'
import { OBJECTS, display, fieldOf, getPath, historyOf, primaryOf, recordOf, recordsOf, titleOf } from '../crm'
import { accountName } from '../model'
import { fmtDate, rel } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import AccountOverview from '../components/AccountOverview'
import RecordTable from '../components/RecordTable'
import { AiColumnModal, Board, BulkBar, EmailsTab, FilesTab, HistoryButton, MeetingsTab, MergeModal, NameModal, NewRecordModal, NotesTab, ProvMark, RecordTabs, RenewalBlock, StageGateModal, TasksTab, ViewControls, ViewTabs, exportCsv, nounOf } from '../components/RecordViews'
import { BOARD_FIELD, SEED_VIEWS, VIRTUAL, applyView, localRecord, patchLocal, provenanceOf, renewalOf, stageGate, trashIds, untrashIds, useLocal, withAiCol, withoutAiCol } from '../data/crmViews'
import Qualify from '../components/Qualify'
import { rowsOf as qualifyRows, summaryOf as qualifySummary } from '../qualify'
import { FieldInput, FieldValue } from '../components/CrmField'
import { SuggestionCard, recordPath, sourceLine, updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import { dealCycle, dayWord } from '../cycle'
import '../styles/crm.css'

/* Sales cycle columns on Deals (22 Oct 2026, cycle.js). Read-only, worked out per row: days open (estimated when the CRM gave no opened
   date) and days in the current stage against that stage's usual, marked when over. */
const CYCLE_COLS = [
  { key: '__daysOpen', label: 'Days open', type: 'number', ro: true, def: 'Days since the deal opened.',
    render: r => r.__cycle?.age == null ? '' : <span title={r.__cycle.estimated ? 'Counted from the first thing on record: the CRM gave no opened date' : undefined}>{r.__cycle.age}{r.__cycle.estimated ? '*' : ''}</span> },
  { key: '__inStage', label: 'Days in stage', type: 'number', ro: true, def: 'Days in the current stage, against the usual for that stage.',
    render: r => r.__cycle?.inStage == null ? '' : <span className={'cycle-stage' + (r.__cycle.over > 0 ? ' over' : '')} title={r.__cycle.usualStage != null ? `Usual for ${r.StageName}: ${dayWord(r.__cycle.usualStage)}` : 'No usual yet for this stage'}>
      {r.__cycle.inStage}{r.__cycle.usualStage != null && <small> / {r.__cycle.usualStage}</small>}</span> },
]

/* Agentic CRM surfaces (Proposed, 22 Oct 2026; Lightfield's core screens in Linear's style, demo data):
   #/today (Today, #/today?tab=tasks for Tasks; #/upnext redirects), #/crm/:objects (record table), #/crm/:objects/:id (record page), #/for-review (Approvals). */
import { OBJECT_OF } from '../crm'
const SLUG = { company: 'companies', person: 'people', deal: 'deals' }

function ObjectTabs({ object }) {
  const { go } = useStore()
  return (
    <div className="tabs crm-tabs" role="tablist" aria-label="Records">
      {Object.values(OBJECTS).map(o => <button key={o.id} role="tab" aria-selected={o.id === object} className={'tab' + (o.id === object ? ' on' : '')} onClick={() => go('/crm/' + SLUG[o.id])}><Icon name={o.icon} />{o.label}</button>)}
    </div>
  )
}

/* ---------- Stage gate (Proposed 22 Oct 2026; after Dreamhub's blocked move and Clarify's Loss reason on Lost) ----------
   Every stage move on a deal (board drag or Move to, a Stage cell, the Stage property) goes through guard(row, f, value). A move whose
   entry fields are empty, and every move to Closed Lost, opens StageGateModal instead and returns false (nothing written yet). Move
   writes the filled fields, then the loss reason (oppUpdate raya.lossReason and closeNote), then the stage. Cancel writes nothing. */
function useStageGate(object, write, isLocal) {
  const { dispatch, notify } = useStore()
  const [g, setG] = useState(null)
  const guard = (row, f, v) => {
    const need = object === 'deal' && f.key === 'StageName' ? stageGate(row, v) : null
    if (!need) { write(row, f, v); return true }
    setG({ row, f, v, need }); return false
  }
  const modal = g && <StageGateModal row={g.row} stage={g.v} gate={g.need} onClose={() => setG(null)} onMove={x => {
    x.fields.forEach(([f, val]) => write(g.row, f, val))
    if (g.need.loss) {
      if (isLocal(g.row.Id)) { patchLocal(object, g.row.Id, 'raya.lossReason', x.lossReason); patchLocal(object, g.row.Id, 'raya.closeNote', x.closeNote) }
      else dispatch({ type: 'oppUpdate', id: g.row.Id, patch: { raya: { lossReason: x.lossReason, closeNote: x.closeNote || undefined } } })
    }
    write(g.row, g.f, g.v); setG(null)
    notify(`Moved to ${g.v}.${x.fields.length ? ` ${x.fields.map(([f]) => f.label).join(', ')} saved.` : ''}${x.lossReason ? ` Loss reason: ${x.lossReason}.` : ''}`)
  }} />
  return { guard, modal }
}

/* ---------- Record table ---------- */
// Saved views (Lightfield and Twenty parity, 22 Oct 2026): tabs seeded from data/crmViews.js and kept in this page's state. A view is
// filters (and / or), sorts, group by and layout. Changing any of them makes a draft; Save view keeps it. Table or Board.
const pickView = v => JSON.stringify([v.filters, v.conj, v.sorts, v.groupBy, v.layout])
export function RecordIndex({ slug, title, head, defaultLayout }) {
  const { state, route, go, dispatch, notify } = useStore()
  const object = OBJECT_OF[slug] || 'deal', meta = OBJECTS[object]
  const local = useLocal()
  const [q, setQ] = useState('')
  // Views persist in state.crmViews (25 Oct 2026, roadmap 20, after Clarify): they survive a reload and open by link (?view=<id>),
  // so a starred view can sit under Favorites in the sidebar (Shell.jsx FavViews).
  const views = state.crmViews?.[object] || SEED_VIEWS[object]
  const setViews = fn => dispatch({ type: 'set', key: 'crmViews', value: { ...(state.crmViews || {}), [object]: typeof fn === 'function' ? fn(views) : fn } })
  const [vid, setVid] = useState(() => views.some(v => v.id === route.query.view) ? route.query.view : 'all')
  const saved = views.find(v => v.id === vid) || views[0]
  // layout: the view a page opens in (Pipeline opens on the board). Changing it still works as usual.
  const [view, setView] = useState(() => (defaultLayout ? { ...saved, layout: defaultLayout } : saved))
  const [sel, setSel] = useState(() => new Set())
  const [modal, setModal] = useState(null)
  const fieldsAll = useMemo(() => [...meta.fields, ...VIRTUAL[object]], [meta, object])
  const rows = useMemo(() => {
    const base = [...local.records[object], ...recordsOf(state, object)].filter(r => !local.trash.includes(r.Id))
      .map(r => { if (object !== 'deal') return r; const cy = r.IsClosed ? null : dealCycle(r); return { ...r, __renewalDate: renewalOf(r)?.date || null, __cycle: cy, __daysOpen: cy?.age ?? null, __inStage: cy?.inStage ?? null } })
    const t = q.trim().toLowerCase()
    const found = t ? base.filter(r => meta.fields.some(f => display(f, getPath(r, f.key)).toLowerCase().includes(t))) : base
    return applyView(found, view, fieldsAll)
  }, [state, local, object, q, meta, view, fieldsAll])
  const waiting = updatesOf(state, { object }).length
  const pick = id => { const v = views.find(x => x.id === id); setVid(id); setView(v); setSel(new Set()) }
  // A Favorites link to another view of this same page changes only ?view=, so the page does not remount: pick it here.
  useEffect(() => { const w = route.query.view; if (w && w !== vid && views.some(v => v.id === w)) pick(w) }, [route.query.view])
  const pins = state.favViews || [], pinned = pins.some(p => p.object === object && p.id === vid)
  const linkTo = id => route.path + '?' + new URLSearchParams({ ...route.query, view: id }).toString()
  const togglePin = () => dispatch({ type: 'set', key: 'favViews', value: pinned ? pins.filter(p => !(p.object === object && p.id === vid)) : [...pins, { object, id: vid, to: linkTo(vid) }] })
  const dirty = pickView(view) !== pickView(saved)
  const isLocal = id => local.records[object].some(r => r.Id === id)
  const write = (row, f, value) => isLocal(row.Id) ? patchLocal(object, row.Id, f.key, value) : dispatch({ type: 'crmEdit', object, id: row.Id, field: f.key, value })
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
  const boardField = fieldsAll.find(f => f.key === (view.groupBy || BOARD_FIELD[object])) || fieldsAll.find(f => f.key === BOARD_FIELD[object])
  const groupFields = meta.fields.filter(f => f.type === 'select' || f.type === 'owner' || f.type === 'relation')
  const onSort = key => { const cur = (view.sorts || [])[0]; setView({ ...view, sorts: cur?.key === key ? (cur.dir === 'asc' ? [{ key, dir: 'desc' }] : []) : [{ key, dir: 'asc' }] }) }
  return (
    <>
      <div className="page-hero row gap8">
        <h1 className="grow">{title || meta.label}</h1>
        {head === null && <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()}`} aria-label={`Search ${meta.label.toLowerCase()}`} /></label>}
        {object === 'deal' && <button className="btn lg" onClick={() => go('/cycle')}><Icon name="clock" />Sales cycle</button>}
        {waiting > 0 && <button className="btn lg" onClick={openApprovals}><Icon name="spark" />{waiting} {waiting === 1 ? 'suggestion' : 'suggestions'}</button>}
        <button className="btn lg" onClick={() => go('/import?object=' + object)}><Icon name="upload" />Import</button>
        <button className="btn primary lg" onClick={() => setModal({ kind: 'new' })}><Icon name="plus" />New {meta.one.toLowerCase()}</button>
      </div>
      {head !== null && <div className="crm-bar row gap8">
        {head !== undefined ? head : <ObjectTabs object={object} />}
        <span className="grow" />
        <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()}`} aria-label={`Search ${meta.label.toLowerCase()}`} /></label>
      </div>
      }
      <ViewTabs views={views} vid={vid} dirty={dirty} onPick={pick} layout={layout} onLayout={l => setView({ ...view, layout: l })} pinned={pinned} onPin={togglePin}
        onSave={() => { setViews(vs => vs.map(v => v.id === vid ? { ...view, id: vid, name: v.name } : v)); notify('View saved.') }}
        onSaveAs={() => setModal({ kind: 'saveAs' })} onRename={() => setModal({ kind: 'rename' })}
        onDelete={() => { const old = views, name = saved.name; setViews(vs => vs.filter(v => v.id !== vid)); if (pinned) togglePin(); pick('all'); notify(`${name} deleted.`, { label: 'Undo', onClick: () => setViews(old) }) }}
        onExport={() => exportCsv(object, meta.fields, rows)} onAddAi={object !== 'person' ? () => setModal({ kind: 'ai' }) : undefined} />
      {picked.length > 0
        ? <BulkBar object={object} rows={picked} fields={meta.fields} onClear={() => setSel(new Set())} onEdit={editMany} onTrash={() => trash(picked.map(r => r.Id))} onMerge={() => setModal({ kind: 'merge' })} />
        : <ViewControls fields={fieldsAll} view={view} setView={setView} layout={layout} groupFields={groupFields} />}
      <div className="crm-body">
        {saved.note && vid === view.id && <p className="crm-hint record-view-note"><Icon name="spark" />{saved.note}</p>}
        {!rows.length ? <div className="empty"><h3>No {meta.label.toLowerCase()} match</h3><p>Remove a filter or clear the search to see more.</p></div>
          : layout === 'board' ? <Board object={object} rows={rows} field={boardField} onOpen={id => go(recordPath(object, id))}
              onMove={(r, f, v) => { if (editOne(r, f, v)) notify(`Moved to ${display(f, v) || 'Empty'}.`) }} />
          : <RecordTable object={object} fields={object === 'deal' ? [...meta.fields, ...CYCLE_COLS] : meta.fields} rows={rows} onOpen={id => go(recordPath(object, id))} sort={view.sorts} onSort={onSort} onEdit={editOne}
              groupBy={view.groupBy ? fieldsAll.find(f => f.key === view.groupBy) : null} selected={sel} aiCols={aiCols} onAiRemove={removeAi}
              onSelect={(ids, on) => setSel(s => { const n = new Set(s); ids.forEach(id => on ? n.add(id) : n.delete(id)); return n })} />}
      </div>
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
// 22 Oct 2026: the value carries its provenance mark (ProvMark). History in the mark's popover opens this field's history (?hist=key).
function Property({ object, row, f, onEdit, hist }) {
  const { state, dispatch, notify, go } = useStore()
  const [edit, setEdit] = useState(false)
  const v = getPath(row, f.key)
  return (
    <div className="record-page-property record-view-property">
      <span className="record-page-label" title={f.def}>{f.label}</span>
      {edit ? <FieldInput f={f} value={v} onCommit={x => { setEdit(false); if (x !== (v ?? null) && onEdit(f, x) !== false) notify(`${f.label} saved.`) }} onCancel={() => setEdit(false)} />
        : <span className="provenance-cell record-page-value-cell"><button className="record-page-value" onClick={() => setEdit(true)} aria-label={`${f.label}: ${display(f, v) || 'empty'}. Edit`}><FieldValue f={f} v={v} /></button>
          {v != null && v !== '' && <ProvMark p={provenanceOf(state, object, row, f.key)} object={object} row={row} label={f.label} onHistory={() => go(recordPath(object, row.Id) + '?hist=' + encodeURIComponent(f.key))} />}</span>}
      <HistoryButton object={object} row={row} f={f} autoOpen={hist === f.key} onRestore={(field, old) => {
        // Restore never writes: it queues a suggestion in Approvals with the old value's source (origin 'restore').
        dispatch({ type: 'crmSuggest', object, recordId: row.Id, field: field.key, value: old.value, quote: old.quote || `${field.label} was ${display(field, old.value)}.`,
          source: { kind: 'restore', from: old.by, at: old.at }, why: 'Restore old value' + (old.source ? ' (first from ' + old.source + ')' : ''), origin: 'restore' })
        notify('Restore added to Approvals.', { label: 'Open', onClick: openApprovals })
      }} />
      <span className={'record-page-auto ' + f.autonomy} title={f.def}>{AUTONOMY[f.autonomy]}</span>
    </div>
  )
}
function Timeline({ object, row }) {
  const { state } = useStore()
  const changes = historyOf(state, object, row.Id).map(h => {
    const f = fieldOf(object, h.field)
    // A restore approved from Approvals reads as a restore, not as a fresh Raya change (checklist s4).
    if (h.source?.kind === 'restore') return { id: h.id, at: h.at, icon: 'undo', text: <><b>You</b> restored {f?.label || h.field} to <b>{display(f, h.to)}</b>{h.from != null && h.from !== '' ? <> (was <s>{display(f, h.from)}</s>)</> : ''}</>, sub: 'From field history' }
    return { id: h.id, at: h.at, icon: h.by === 'raya' ? 'spark' : h.by === 'import' ? 'upload' : 'edit', text: <><b>{h.by === 'raya' ? 'Raya' : h.by === 'import' ? 'Import' : 'You'}</b> changed {f?.label || h.field} {h.from != null && h.from !== '' ? <>from <s>{display(f, h.from)}</s> </> : ''}to <b>{display(f, h.to)}</b>{h.by === 'raya' ? ', approved by you' : ''}</>, sub: h.source ? sourceLine(h.source) : null }
  })
  // A deal's own activity (calls, emails, notes, stage moves) from the seed, newest first. crmEdit logs deal changes here too, so skip those.
  const acts = object === 'deal' ? (row.activity || []).filter(x => !x.raya?.text?.includes('changed by')).map(x => ({ id: x.Id, at: x.CreatedDate || x.StartDateTime || x.ActivityDate,
    icon: x.Field ? 'pipeline' : x.StartDateTime ? 'calendar' : x.TaskSubtype === 'Email' ? 'mail' : x.TaskSubtype === 'Call' ? 'call' : x.Status ? 'task' : 'notes',
    text: x.raya?.text || x.Subject || x.Title || 'Activity', sub: x.Status === 'Not Started' ? `Due ${fmtDate(x.ActivityDate)}` : null })) : []
  const items = [...changes, ...acts].filter(x => x.at).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  if (!items.length) return <p className="crm-none">No activity yet. Changes you and Raya make show here.</p>
  return (
    <ol className="timeline">
      {items.map(x => <li key={x.id}><span className="timeline-icon" aria-hidden="true"><Icon name={x.icon} /></span><div className="timeline-main"><div>{x.text}</div>{x.sub && <div className="timeline-subtitle">{x.sub}</div>}</div><time className="timeline-at" dateTime={x.at}>{rel(x.at)}</time></li>)}
    </ol>
  )
}
// Properties panel open or collapsed, kept per browser (22 Oct 2026). Storage can throw (private mode): the panel then just stays open.
const SIDE_KEY = 'raya_rp_props'
const readSide = () => { try { return localStorage.getItem(SIDE_KEY) !== 'closed' } catch { return true } }
export function RecordPage({ slug, id }) {
  const { state, go, route, dispatch } = useStore()
  const [side, setSideRaw] = useState(readSide)
  const setSide = on => { setSideRaw(on); try { localStorage.setItem(SIDE_KEY, on ? 'open' : 'closed') } catch { /* storage blocked: keep it for this page only */ } }
  // A History link in a provenance popover opens the Properties panel if it was collapsed.
  useEffect(() => { if (route?.query?.hist && !side) setSideRaw(true) }, [route?.query?.hist])
  const object = OBJECT_OF[slug] || 'deal', meta = OBJECTS[object]
  useLocal()
  const own = localRecord(object, id), row = own || recordOf(state, object, id)
  const tab = route?.query?.tab || 'overview'
  // Hooks before the not-found return, so their order never changes.
  const write = (r, f, x) => own ? patchLocal(object, id, f.key, x) : dispatch({ type: 'crmEdit', object, id, field: f.key, value: x })
  const gate = useStageGate(object, write, () => !!own)
  if (!row) return <><div className="page-hero"><h1>{meta.one} not found</h1></div><div className="crm-body"><button className="btn" onClick={() => go('/crm/' + slug)}>Back to {meta.label}</button></div></>
  const pending = updatesOf(state, { object, recordId: id }), title = getPath(row, primaryOf(object).key)
  const rel1 = object === 'person' ? row.AccountId : object === 'deal' ? row.AccountId : null
  const deals = object === 'company' ? recordsOf(state, 'deal').filter(d => d.AccountId === id) : []
  const people = object === 'company' ? recordsOf(state, 'person').filter(p => p.AccountId === id) : []
  const all = recordsOf(state, object), i = all.findIndex(r => r.Id === id)
  const renewal = object === 'deal' ? renewalOf(row) : null
  const editField = (f, x) => gate.guard(row, f, x)
  // Qualification tab (22 Oct 2026, moved from the old Opportunities page): the Qualify component for a deal in state; count = rows that need you.
  const qual = object === 'deal' && !own ? qualifySummary(qualifyRows(row, state.qualifyModes)) : null
  const toSuggestions = () => { if (tab !== 'overview') go(recordPath(object, id)); setTimeout(() => document.getElementById('rp-sug')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }
  return (
    <div className="record-page">
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/crm/' + slug)}>{meta.label}</button><Icon name="right" /><span aria-current="page">{title}</span></nav>
        {pending.length > 0 && <button className="btn record-page-pill" onClick={toSuggestions}><Icon name="spark" />{pending.length} {pending.length === 1 ? 'suggestion' : 'suggestions'}</button>}
        {i >= 0 && <span className="crm-count">{i + 1} / {all.length}</span>}
        <button className="icon-button" aria-label={`Previous ${meta.one.toLowerCase()}`} disabled={i <= 0} onClick={() => go(recordPath(object, all[i - 1].Id))}><Icon name="up" /></button>
        <button className="icon-button" aria-label={`Next ${meta.one.toLowerCase()}`} disabled={i >= all.length - 1} onClick={() => go(recordPath(object, all[i + 1].Id))}><Icon name="down" /></button>
        <button className="icon-button" aria-label={side ? 'Hide properties' : 'Show properties'} aria-pressed={side} title={side ? 'Hide properties' : 'Show properties'} onClick={() => setSide(!side)}><Icon name="column" /></button>
      </div>
      <div className={'record-page-cols' + (side ? '' : ' rp-noside')}>
        <div className="record-page-main">
          <h1 className="record-page-title">{title}</h1>
          {rel1 && <button className="record-page-subtitle link-button" onClick={() => go(recordPath('company', rel1))}><Icon name="accounts" />{accountName(rel1) || titleOf(state, 'company', rel1)}</button>}
          <RecordTabs object={object} row={row} tab={tab} onTab={t => go(recordPath(object, id) + (t === 'overview' ? '' : '?tab=' + t))} extra={qual ? [['qualification', 'Qualification', qual.need]] : []} />
          {tab === 'qualification' && qual && <div className="record-page-sec"><Qualify o={row} /></div>}
          {tab === 'emails' && <div className="record-page-sec"><EmailsTab object={object} row={row} open={route?.query?.thread} /></div>}
          {tab === 'meetings' && <div className="record-page-sec"><MeetingsTab object={object} row={row} /></div>}
          {tab === 'notes' && <div className="record-page-sec"><NotesTab object={object} row={row} /></div>}
          {tab === 'tasks' && <div className="record-page-sec"><TasksTab object={object} row={row} /></div>}
          {tab === 'files' && <div className="record-page-sec"><FilesTab object={object} row={row} /></div>}
          {tab === 'overview' && <>
          {object === 'company' && <AccountOverview account={row} />}
          {renewal && <RenewalBlock object={object} row={row} renewal={renewal} />}
          <section className="record-page-sec" aria-labelledby="rp-sug">
            <h2 id="rp-sug" className="record-page-heading">Suggested updates {pending.length > 0 && <span className="record-page-count">{pending.length}</span>}</h2>
            {pending.length ? <div className="suggestion-list">{pending.map(u => <SuggestionCard key={u.key} u={u} />)}</div>
              : <p className="crm-none">Nothing to review. Raya reads new emails and meetings and suggests changes here, each with the words it came from.</p>}
          </section>
          {object === 'company' && <section className="record-page-sec" aria-labelledby="rp-rel">
            <h2 id="rp-rel" className="record-page-heading">Deals and people</h2>
            <ul className="crm-list">
              {deals.map(d => <li key={d.Id}><button className="crm-row" onClick={() => go(recordPath('deal', d.Id))}><Icon name="opps" /><span className="grow truncate">{d.Name}</span><FieldValue f={fieldOf('deal', 'StageName')} v={d.StageName} /><span className="crm-meta">{display(fieldOf('deal', 'Amount'), d.Amount)}</span></button></li>)}
              {people.map(p => <li key={p.Id}><button className="crm-row" onClick={() => go(recordPath('person', p.Id))}><Icon name="user" /><span className="grow truncate">{p.Name}</span><span className="crm-meta">{p.Title}</span></button></li>)}
              {!deals.length && !people.length && <li className="crm-none">No deals or people yet.</li>}
            </ul>
          </section>}
          <section className="record-page-sec" aria-labelledby="rp-act">
            <h2 id="rp-act" className="record-page-heading">Activity</h2>
            <Timeline object={object} row={row} />
          </section>
          </>}
        </div>
        {side && <aside className="record-page-side" aria-label="Properties">
          <h2 className="record-page-heading">Properties</h2>
          {meta.fields.filter(f => !f.primary).map(f => <Property key={f.key} object={object} row={row} f={f} onEdit={editField} hist={route?.query?.hist} />)}
        </aside>}
      </div>
      {gate.modal}
    </div>
  )
}
