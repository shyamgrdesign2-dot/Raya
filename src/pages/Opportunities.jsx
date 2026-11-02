import { useEffect, useRef, useState } from 'react'
import { sourceOf } from '../attribution'
import Icon from '../icons'
import { filterVisible } from '../access'
import { ACCOUNTS, CLOSED_LOST, CLOSED_WON, CONTACTS, CONTACT_ROLES, LOSS_REASONS, NEED_LABEL, OPPORTUNITIES, STAGES, USERS } from '../data'
import { accountById, accountName, activityBy, activityDate, activityId, activityKind, activityText, currentUserId, displayName, isClosedStage, isOpenTask, newContactRole, oppStatus, openStageOf, personById, roleOf, stageMeta, userName, withRole } from '../model'
import { appFor, crmText, evidenceText, has } from '../connect'
import { dayDiff, fmtDate, now, rel, ymd } from '../time'
import { reviewSource } from '../model'
import { seedOpps, useStore } from '../store'
import { Avatar, BlastConfirm, Empty, Menu, Modal, MoreMenu, money, Select } from '../components/ui'
import { PageHead } from '../components/PageHead'
import DataTable from '../components/DataTable'
import { editToast, writeBackGate, writeNote } from '../admin'
import { STATUS_LABEL, approvalsOf, canAct, decide, nameOf, namesOf, newRequest, pendingOf, phasesFor, ruleText, statusOf } from '../approvals'
import '../styles/approvals.css'
// Deal selectors live in deals.js (23 Oct 2026) so the shell can use them without loading this page. Re-exported for the pages.
import { missing, openRisks, probOf } from '../deals'
export { probOf }
import Qualify, { FieldHistory } from '../components/Qualify'
import FoundInEmail from '../components/FoundInEmail'

/* Opportunities loop (Proposed). UI after Twenty CRM (view bar, tag-headed board, side panel, field list,
   timeline). Loop after Salesforce (Path with key fields, contact roles, close won or lost with a reason).
   Deals are Opportunity records (DATA_MODEL): Salesforce field names, contactRoles and activity as child records, Raya-only data under raya. */

// Today's local date, worked out when used, so a tab left open past midnight moves on and India never reads yesterday.
const today = () => ymd(now())
const COLOR = { 'Lead Staging': 'gray', 'Discovery': 'blue', 'Evaluation': 'purple', 'Proposal': 'teal', 'Negotiation': 'orange', 'Closed Won': 'green', 'Closed Lost': 'red' }
const COLS = [...STAGES, CLOSED_WON, CLOSED_LOST]
const KIND = { call: ['call', 'Call logged'], email: ['mail', 'Email'], note: ['notes', 'Note'], task: ['task', 'Task'], event: ['meet', 'Meeting'], system: ['history', 'Update'] }

const stageOf = o => o.StageName
const forecastOf = o => stageMeta(o.StageName)?.ForecastCategoryName || ''
const fmt = fmtDate
const overdue = o => !o.IsClosed && o.CloseDate && o.CloseDate < today()
const roles = o => o.contactRoles || []
// raya.closedAt is ISO. Migration turns an older build's 'YYYY-MM-DD' into local noon; a bare date still reads as itself.
const dayOf = v => v && String(v).includes('T') ? ymd(v) : v

/* Raya's read of a deal next to the CRM stage (Proposed, 18 Oct 2026, after Rox's weekly review: "S1 in CRM, should be S2",
   QcB8AyMTFzg @ 21.8s). Rule-based, from evidence Raya already holds, never a model score:
   ahead: a pending stage move a buyer stated (the CRM update waiting in Review); stalled: no activity in STALL_DAYS;
   risk: an open risk flag; gaps: key fields missing to leave the stage; match: none of these. { tone, label, why, to? }. */
const STALL_DAYS = 14
const READ_RANK = { ahead: 0, stalled: 1, risk: 2, gaps: 3, match: 4 }
function rayaRead(state, o) {
  if (o.IsClosed) return { tone: 'match', label: 'Closed', why: 'This deal is closed.' }
  const move = (state.reviewItems || []).find(u => u.status === 'pending' && u.field === 'StageName' && u.whatId === o.Id && STAGES.indexOf(u.value) > STAGES.indexOf(o.StageName))
  if (move) { const src = reviewSource(move); return { tone: 'ahead', label: `Should be ${move.value}`, why: `${src.who || 'The buyer'} said so in ${src.kind === 'email' ? 'an email' : 'a meeting'}${src.quote ? `: "${src.quote}"` : '.'}`, to: move.value } }
  const last = (o.activity || []).map(x => activityDate(x) || '').sort().pop(), days = last ? dayDiff(last) : null
  if (days != null && days >= STALL_DAYS) return { tone: 'stalled', label: 'Stalled', why: `No activity in ${days} days. The CRM still says ${o.StageName}.` }
  const r = openRisks(o)[0]
  if (r) return { tone: 'risk', label: 'At risk', why: r.title + (r.why ? `. ${r.why}` : '') }
  const miss = missing(o, state.qualifyModes)
  if (miss.length) return { tone: 'gaps', label: 'Not ready to move', why: `Missing ${miss.map(k => NEED_LABEL[k].toLowerCase()).join(', ')} before the next stage.` }
  return { tone: 'match', label: 'Matches CRM', why: 'Recent activity, no open risks, key fields in.' }
}
function ReadChip({ r }) {
  return <span className={'read-chip read-' + r.tone} title={r.why}><span className="read-dot" aria-hidden="true" />{r.label}</span>
}


/* Stage moves through the gates (Proposed, 18 Oct 2026, after Rox's live gate, OMPhKYQD3lw @ 4:28 to 5:06). 1 rule for the board,
   the Path and bulk moves: key fields first (missing, checked by the caller), then approval phases (approvals.js). A gated move opens an
   approval request and the deal stays in its stage, so totals change only after the last approval. Returns 'moved', 'sent' or 'waiting'. */
const waitWord = (s, ph) => ph.length === 1 ? `once ${namesOf(s, ph[0].approvers)} approves` : `once ${ph.length} approval phases pass`
function useStageMove() {
  const { getState, dispatch, notify } = useStore()
  return (o, to) => {
    const s = getState(), open = pendingOf(s, o), ph = o.IsClosed ? [] : phasesFor(o.StageName, to)
    if (open) { notify(`Already waiting approval to move to ${open.to}`); return 'waiting' }
    if (ph.length) {
      dispatch({ type: 'set', key: 'stageApprovals', value: [newRequest(s, o, to), ...approvalsOf(s)] })
      notify(`Sent for approval. It moves to ${to} ${waitWord(s, ph)}.`); return 'sent'
    }
    dispatch({ type: 'oppUpdate', id: o.Id, patch: { StageName: to }, log: { text: `Stage changed from ${o.StageName} to ${to}` } })
    notify(editToast(s, `Moved to ${to}`, 'Opportunity', 'StageName')); return 'moved'
  }
}
// The pending marker on a card and the Stage field (Rox's orange pending icon, OMPhKYQD3lw @ 4:55).
function PendingMark({ r }) {
  return <span className="stage-approval-mark" role="img" title={`Waiting approval to move to ${r.to}`} aria-label={`Waiting approval to move to ${r.to}`}><Icon name="hourglass" /></span>
}

function StageTag({ stage }) { return <span className={'stage-tag ' + COLOR[stage]}>{stage}</span> }

/* ---------- index: KPIs, view bar, board or table, side panel ---------- */
export function Opportunities({ id }) {
  const { state, route, go, dispatch, notify, openConnect } = useStore()
  const [view, setView] = useState('board')
  // #/opportunities?q=... (global search 'Show all') prefills the search over every deal, closed ones too, as search counted them.
  // It matches the fields search scores: name, stage, amount, account and owner.
  const [filter, setFilter] = useState(route.query.q ? 'all' : 'open')
  // Owner filter: User ids.
  const [owner, setOwner] = useState([])
  const [q, setQ] = useState(route.query.q || '')
  useEffect(() => { if (route.query.q != null) { setQ(route.query.q); setFilter('all') } }, [route.query.q])
  const [creating, setCreating] = useState(null)
  const [closing, setClosing] = useState(null)
  const [drag, setDrag] = useState(null)
  const stageMove = useStageMove()
  if (id) return <OppPage id={id} />

  // Record privacy (Proposed, 18 Oct 2026, after Rox governance, SECfT2o7ixY): only records the signed-in user can see (access.js).
  const opps = filterVisible(state, state.opps)
  const open = opps.filter(o => !o.IsClosed)
  // The header names the connected CRM. With none connected, Sync is disabled and the visible line offers the connect.
  const crm = appFor(state, 'crm'), synced = has(state, 'crm'), lastSync = state.conn[crm]?.lastSyncAt, expired = state.conn[crm]?.status === 'expired'
  const sync = () => { dispatch({ type: 'syncNow', name: crm }); notify(`Synced ${open.length} open ${open.length === 1 ? 'deal' : 'deals'} from ${crm}`) }
  const sum = list => list.reduce((t, o) => t + (o.Amount || 0), 0)
  const won = opps.filter(o => oppStatus(o) === 'won')
  const kpis = [
    ['Open pipeline', money(sum(open)), `${open.length} deals`],
    ['Weighted', money(open.reduce((t, o) => t + o.Amount * probOf(o) / 100, 0)), 'Amount x probability'],
    ['Commit', money(sum(open.filter(o => forecastOf(o) === 'Commit'))), 'Negotiation stage'],
    ['Closed won', money(sum(won)), `${won.length} deals`],
    ['At risk', open.filter(o => openRisks(o).length).length, 'Open risk flags'],
  ]
  const FILTERS = [['open', 'All open'], ['risk', 'At risk'], ['read', 'Raya disagrees'], ['month', 'Closing this month'], ['all', 'All']]
  const list = opps.filter(o =>
    (filter === 'all' || (filter === 'open' && !o.IsClosed) || (filter === 'risk' && openRisks(o).length) || (filter === 'read' && rayaRead(state, o).tone !== 'match') || (filter === 'month' && !o.IsClosed && o.CloseDate?.slice(0, 7) === today().slice(0, 7)))
    && (!owner.length || owner.includes(o.OwnerId)) && (!q || [o.Name, stageOf(o), money(o.Amount), accountName(o.AccountId), userName(o.OwnerId)].some(f => (f || '').toLowerCase().includes(q.toLowerCase()))))
  const cols = view === 'board' && filter !== 'all' ? STAGES : COLS
  const sel = opps.find(o => o.Id === route.query.o)

  const moveTo = (o, col) => {
    if (stageOf(o) === col) return
    if (isClosedStage(col)) return setClosing({ id: o.Id, won: col === CLOSED_WON })
    const fwd = STAGES.indexOf(col) > STAGES.indexOf(openStageOf(o))
    const miss = !o.IsClosed && fwd ? missing(o) : []
    if (miss.length) { notify(`Add ${NEED_LABEL[miss[0]].toLowerCase()} first`); go('/opportunities?o=' + o.Id); return }
    stageMove(o, col) === 'sent' && go('/opportunities?o=' + o.Id + '&tab=approvals')
  }

  // A team new to CRM (setup path s1, 21 Oct 2026) has no CRM to sync from: deals start from the ones Raya found in email.
  const fromInbox = state.setup?.path === 's1'
  if (!opps.length) return (
    <>
      <PageHead title="Opportunities" hero />
      {fromInbox && <div className="toolbar"><FoundInEmail onCreate={setCreating} /></div>}
      <Empty icon="opps" title="No deals yet" body={fromInbox ? 'Review the deals Raya found in email, or add one by hand.' : has(state, 'crm') ? `Pull open deals from ${appFor(state, 'crm')}, or add one by hand.` : 'Connect your CRM to pull open deals, or add one by hand.'}>
        {fromInbox ? null : has(state, 'crm')
          ? <button className="btn primary" onClick={() => { dispatch({ type: 'oppsSet', opps: seedOpps() }); dispatch({ type: 'syncNow', name: appFor(state, 'crm') }); notify(`Imported ${OPPORTUNITIES.length} open deals from ${appFor(state, 'crm')}`) }}><Icon name="sync" />Sync from CRM</button>
          : <button className="btn primary" onClick={() => openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can import your open deals.', doneLabel: 'Show my deals', onDone: app => notify(`Imported ${OPPORTUNITIES.length} open deals from ${app}`) })}>Connect CRM</button>}
        <button className="btn" onClick={() => setCreating({})}><Icon name="plus" />New opportunity</button>
      </Empty>
      {creating && <NewOpp preset={creating} onClose={() => setCreating(null)} />}
    </>
  )

  return (
    <>
      <PageHead title="Opportunities" hero>
        {/* 1 visible action, New record. Sync, Reconnect and Connect sit behind ⋯; the sync state stays as a quiet line. */}
        <span className="muted small nowrap">{synced ? lastSync && `${crm} synced ${rel(lastSync)}` : expired ? `${crm} needs reconnecting` : 'No CRM connected'}</span>
        {/* With a record open, its Mark stage as complete is the 1 primary, so New record steps down to secondary. */}
        <button className={'btn ' + (sel ? 'secondary' : 'primary')} onClick={() => setCreating({})}><Icon name="plus" />New record</button>
        <MoreMenu label="Opportunities: more actions" width={240} items={synced ? [{ label: `Sync ${crm} now`, icon: 'sync', onClick: sync }]
          : expired ? [{ label: `Reconnect ${crm}`, icon: 'sync', onClick: () => openConnect({ need: 'crm', app: crm, mode: 'reconnect', reason: `Sign in to ${crm} again so these deals stay in sync.` }) }]
          : [{ label: 'Connect a CRM', icon: 'connectors', onClick: () => openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can keep these deals in sync.' }) }]} />
      </PageHead>
      <div className="toolbar stack16">
        <div className="kpis">{kpis.map(([l, v, s]) => <div key={l} title={s}><small>{l}</small><b>{v}</b>{/\d+ deals?$/.test(s) && <small className="faint">{s}</small>}</div>)}</div>
        <div className="viewbar row gap8 wrap">
          <div className="seg" role="tablist">{[['board', 'Board', 'pipeline'], ['table', 'Table', 'column']].map(([v, l, ic]) => <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}><Icon name={ic} />{l}</button>)}</div>
          <span className="vertical-separator" />
          {FILTERS.map(([v, l]) => <button key={v} className={'fchip' + (filter === v ? ' on' : '')} onClick={() => setFilter(v)}>{l}</button>)}
          <span className="grow" />
          <OwnerFilter value={owner} onChange={setOwner} opps={opps} />
          <div className="search"><Icon name="search" /><input value={q} placeholder="Search deals" onChange={e => setQ(e.target.value)} /></div>
        </div>
        <FoundInEmail onCreate={setCreating} />
      </div>
      <div className="page-body opp-wrap">
        {view === 'board' ? (
          <div className="board">{cols.map(col => { const items = list.filter(o => stageOf(o) === col); return (
            <div key={col} className={'board-column' + (drag && drag !== col ? ' drop' : '')} onDragOver={e => e.preventDefault()} onDrop={() => { const o = opps.find(x => x.Id === drag?.id); setDrag(null); o && moveTo(o, col) }}>
              <div className="bhead row gap8"><StageTag stage={col} /><span className="faint small">{items.length}</span><span className="grow" /><span className="small muted">{money(sum(items))}</span></div>
              {items.map(o => { const pend = pendingOf(state, o); return (
                <div key={o.Id} className={'bcard' + (sel?.Id === o.Id ? ' on' : '') + (pend ? ' stage-approval-wait' : '')} draggable onDragStart={() => setDrag({ id: o.Id })} onDragEnd={() => setDrag(null)} onClick={() => go('/opportunities?o=' + o.Id)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && go('/opportunities?o=' + o.Id)}>
                  <span className="row gap6 top"><b className="clamp2 grow min-width-0">{o.Name}</b>{pend && <PendingMark r={pend} />}</span>
                  {pend && <small className="stage-approval-line truncate">Waiting approval to move to {pend.to}</small>}
                  <div className="bfield"><Icon name="amount" /><span>{money(o.Amount)}</span></div>
                  <div className={'bfield' + (overdue(o) ? ' late' : '')}><Icon name="clock" /><span>{fmt(o.CloseDate)}{overdue(o) ? ', overdue' : ''}</span></div>
                  <div className="bfield"><span className="favicon">{accountName(o.AccountId)[0]}</span><span className="truncate">{accountName(o.AccountId)}</span></div>
                  <div className="bfield"><Avatar name={userName(o.OwnerId)} /><span className="truncate">{userName(o.OwnerId)}</span></div>
                  {openRisks(o).length > 0 && <RiskPeek risks={openRisks(o)} />}
                </div>
              ) })}
              {!isClosedStage(col) && <button className="board-new-card" aria-label={`New deal in ${col}`} title={`New deal in ${col}`} onClick={() => setCreating({ stage: col })}><Icon name="plus" /></button>}
            </div>
          ) })}</div>
        ) : (
          <DealTable list={list} sel={sel} />
        )}
        {sel && <aside className="opp-side" aria-label="Opportunity"><OppRecord key={sel.Id} o={sel} panel onClose={() => go('/opportunities')} /></aside>}
      </div>
      {creating && <NewOpp preset={creating} onClose={() => setCreating(null)} />}
      {closing && <CloseDeal o={opps.find(x => x.Id === closing.id)} won={closing.won} onClose={() => setClosing(null)} />}
    </>
  )
}

function OppPage({ id }) {
  const { state } = useStore()
  const o = state.opps.find(x => x.Id === id)
  if (!o) return <><PageHead back="/opportunities" title="Opportunity not found" /><Empty icon="opps" title="This opportunity was deleted" /></>
  return <><PageHead back="/opportunities" title="Opportunities"></PageHead><div className="page-body"><OppRecord o={o} /></div></>
}

/* ---------- record: header, Path, fields, tabs ---------- */
function OppRecord({ o, panel, onClose }) {
  const { state, go, route } = useStore()
  const deep = ['approvals', 'qualify'].includes(route.query.tab) ? route.query.tab : null
  const [tab, setTab] = useState(deep || 'timeline')
  useEffect(() => { if (deep) setTab(deep) }, [route.query.tab, route.query.o])
  const [closing, setClosing] = useState(false)
  const a = accountById(o.AccountId)
  const tasks = (o.activity || []).filter(isOpenTask).length
  const waiting = pendingOf(state, o) ? 1 : 0
  const TABS = [['timeline', 'Timeline'], ['qualify', 'Qualification'], ['tasks', 'Tasks' + (tasks ? ` ${tasks}` : '')], ['roles', 'Contact roles'], ['risks', 'Risks' + (openRisks(o).length ? ` ${openRisks(o).length}` : '')], ['approvals', 'Approvals' + (waiting ? ' 1' : '')]]
  return (
    <div className={'rec' + (panel ? ' panel' : '')}>
      <div className="rec-head row gap12">
        <span className="rec-icon">{a?.Name[0]}</span>
        <div className="grow min-width-0"><small className="faint">Opportunity</small><h2 className="clamp2">{o.Name}</h2></div>
        <MoreMenu label={`${o.Name}: more actions`} width={220} items={[
          ...(panel ? [{ label: 'Open full page', icon: 'link', onClick: () => go('/opportunities/' + o.Id) }] : []),
          ...(o.IsClosed ? [] : [{ label: 'Close as won or lost', icon: 'checkCircle', onClick: () => setClosing(true) }]),
        ]} />
        {panel && <button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="x" /></button>}
      </div>
      <div className="highlights">
        <div><small>Amount</small><b>{money(o.Amount)}</b></div>
        <div><small>Close date</small><b className={overdue(o) ? 'bad' : ''}>{fmt(o.CloseDate)}</b></div>
        <div><small>Probability</small><b>{probOf(o)}%</b></div>
        <div><small>Forecast</small><b>{forecastOf(o)}</b></div>
      </div>
      <StartedBy o={o} />
      <ReadLine o={o} />
      <Path o={o} onQualify={() => setTab('qualify')} />
      <div className="rec-body">
        <Fields o={o} />
        <div className="rec-main">
          <div className="utabs" role="tablist">{TABS.map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'on' : ''} onClick={() => setTab(v)}>{l}</button>)}</div>
          {tab === 'timeline' && <Timeline o={o} />}
          {tab === 'qualify' && <Qualify o={o} />}
          {tab === 'tasks' && <Timeline o={o} only="task" />}
          {tab === 'roles' && <Roles o={o} />}
          {tab === 'risks' && <Risks o={o} />}
          {tab === 'approvals' && <Approvals o={o} />}
        </div>
      </div>
      {closing && <CloseDeal o={o} won={false} onClose={() => setClosing(false)} />}
    </div>
  )
}

/* Risks on a board card (Proposed, 18 Oct 2026, after Rox's "Risks (4)" popover on hover, OMPhKYQD3lw @ 5:55). The first risk shows on the
   card; hover or focus lists every open risk with its reason and how much evidence backs it. No severity: Raya's risks carry none. */
function RiskPeek({ risks }) {
  return (
    <div className="risk-peek" tabIndex={0} aria-label={'Risks: ' + risks.map(r => r.title).join('. ')}>
      <div className="risk row gap6"><Icon name="flag" fill /><span className="truncate">{risks[0].title}</span>{risks.length > 1 && <small className="risk-more">+{risks.length - 1}</small>}</div>
      <div className="risk-popover" role="tooltip"><b className="small">Risks ({risks.length})</b>
        {risks.map(r => <div key={r.id} className="risk-popover-item"><span className="row gap6"><Icon name="flag" fill className="bad" /><b>{r.title}</b></span>{r.why && <p className="small muted">{r.why}</p>}{r.evidence?.length > 0 && <small className="faint">{r.evidence.length} {r.evidence.length === 1 ? 'source' : 'sources'}</small>}</div>)}
      </div>
    </div>
  )
}

/* Raya's read on the deal record: the verdict, its evidence, and Review when it is a stage move waiting there. */
function ReadLine({ o }) {
  const { state, go } = useStore()
  const r = rayaRead(state, o)
  if (o.IsClosed) return null
  return <div className={'read-line small read-' + r.tone}><div className="row gap8 wrap"><span className="muted">Raya's read</span><ReadChip r={r} /><span className="grow" />{r.tone === 'ahead' && <button className="link-button" onClick={() => go('/review')}>Review the update</button>}</div><p className="mt8">{r.why}</p></div>
}

/* Salesforce Path: chevrons, guidance, key fields, one action button. */
function Path({ o, onQualify }) {
  const { state, dispatch, notify } = useStore()
  const cur = !o.IsClosed ? STAGES.indexOf(o.StageName) : STAGES.length
  const [picked, setPicked] = useState(null)
  const [closing, setClosing] = useState(false)
  const [err, setErr] = useState('')
  const sel = picked ?? Math.min(cur, STAGES.length)
  const steps = [...STAGES, o.IsClosed ? o.StageName : 'Closed']
  const miss = !o.IsClosed ? missing(o, state.qualifyModes) : []
  const meta = stageMeta(STAGES[sel])?.raya
  const advance = to => {
    if (to >= STAGES.length) { setErr(''); setPicked(null); return setClosing(true) }
    if (to > cur && miss.length) return setErr('To move on, add: ' + miss.map(k => NEED_LABEL[k].toLowerCase()).join(', ') + '.')
    setErr(''); setPicked(null)
    if (to >= STAGES.length) return setClosing(true)
    stageMove(o, STAGES[to])
  }
  const stageMove = useStageMove()
  const pend = pendingOf(state, o)
  if (o.IsClosed) {
    const status = oppStatus(o), back = openStageOf(o) || STAGES[0], at = fmt(dayOf(o.raya?.closedAt))
    return (
      <div className={'closed-bar ' + status}>
        <Icon name={status === 'won' ? 'checkCircle' : 'flag'} />
        <span className="grow">{status === 'won' ? `Closed won on ${at}` : `Closed lost on ${at}. Reason: ${o.raya?.lossReason}`}</span>
        <button className="btn sm" onClick={() => { dispatch({ type: 'oppUpdate', id: o.Id, patch: { StageName: back }, log: { text: `Reopened at ${back}` } }); notify(editToast(state, `Reopened at ${back}`, 'Opportunity', 'StageName')) }}>Reopen</button>
      </div>
    )
  }
  return (
    <div className="path-wrap">
      <div className="row gap8 path-row">
        <div className="path" role="list">{steps.map((s, i) => (
          <button key={s} role="listitem" className={'pstep' + (i < cur ? ' done' : i === cur ? ' cur' : '') + (i === sel ? ' sel' : '')} onClick={() => { setPicked(i); setErr('') }} aria-current={i === cur ? 'step' : undefined} title={s} aria-label={s}>
            {i < cur ? <Icon name="check" /> : null}<span className="truncate">{s}</span>
          </button>
        ))}</div>
        <button className="btn primary path-go" onClick={() => advance(sel === cur ? cur + 1 : sel)}>
          {sel === cur ? <><Icon name="check" />Mark stage as complete</> : sel >= STAGES.length ? 'Select closed stage' : sel < cur ? 'Move back to this stage' : 'Mark as current stage'}
        </button>
      </div>
      {err && <p className="path-err row gap6"><Icon name="info" />{err}</p>}
      {pend && <p className="stage-approval-banner row gap6 small"><Icon name="hourglass" /><span className="grow min-width-0">Waiting approval to move to {pend.to}. Phase {pend.phase + 1} of {pend.phases.length}: {namesOf(state, pend.phases[pend.phase].approvers)}.</span></p>}
      {meta && <div className="guide">
        <div><small className="faint">{STAGES[sel]}</small><p className="small">{meta.guidance}</p></div>
        <div><small className="faint">To move on</small>{meta.need.map(k => { const ok = sel !== cur || !miss.includes(k); return <p key={k} className={'small row gap6 ' + (ok ? 'ok' : 'muted')}><Icon name={ok ? 'checkCircle' : 'right'} />{k.startsWith('q_') && !ok && onQualify ? <button className="link-button" onClick={onQualify}>{NEED_LABEL[k]}, from conversations</button> : NEED_LABEL[k]}</p> })}
          {ruleText(state, STAGES[sel]) && <p className="small row top gap6 muted" title="Proposed setting. Sample data."><Icon name="hourglass" />{ruleText(state, STAGES[sel])}</p>}</div>
      </div>}
      {closing && <CloseDeal o={o} onClose={() => setClosing(false)} />}
    </div>
  )
}

/* Twenty-style field list: icon, label, value. Click to edit, Enter or blur saves, Escape cancels.
   k is the Opportunity field the row edits. Owner is a User id, shown and picked by name. */
function Fields({ o }) {
  const { state, dispatch, go, notify } = useStore()
  const [edit, setEdit] = useState(null)
  const [v, setV] = useState('')
  const F = [
    { k: 'Amount', label: 'Amount', icon: 'amount', type: 'number', show: money(o.Amount) },
    { k: 'CloseDate', label: 'Close date', icon: 'calendar', type: 'date', show: fmt(o.CloseDate) },
    { k: 'OwnerId', label: 'Owner', icon: 'user', type: 'select', opts: USERS, show: userName(o.OwnerId) },
    { k: 'NextStep', label: 'Next step', icon: 'arrowR', type: 'text', show: o.NextStep || 'Empty' },
    { k: 'Description', label: 'Description', icon: 'notes', type: 'area', show: o.Description || 'Empty' },
  ]
  const save = f => {
    const val = f.type === 'number' ? Math.max(0, Number(v) || 0) : v
    if (String(val) !== String(o[f.k] ?? '')) { dispatch({ type: 'oppUpdate', id: o.Id, patch: { [f.k]: val }, log: { text: `${f.label} changed to ${f.type === 'number' ? money(val) : f.type === 'date' ? fmt(val) : f.type === 'select' ? userName(val) : val || 'empty'}` } }); notify(editToast(state, `${f.label} saved`, 'Opportunity', f.k)) }
    setEdit(null)
  }
  const a = accountById(o.AccountId)
  return (
    <div className="fields">
      <div className="filter-row"><Icon name="accounts" /><span className="flabel">Account</span><button className="filter-value link-button" onClick={() => go('/accounts/' + o.AccountId)}>{a?.Name}</button></div>
      <div className="filter-row"><Icon name="pipeline" /><span className="flabel">Stage</span><span className="filter-value row gap6"><StageTag stage={stageOf(o)} />{pendingOf(state, o) && <PendingMark r={pendingOf(state, o)} />}</span><FieldHistory o={o} field="StageName" label="Stage" /></div>
      {F.map(f => (
        <div key={f.k} className="filter-row">
          <Icon name={f.icon} /><span className="flabel">{f.label}</span>
          {edit === f.k ? (
            f.type === 'select' ? <Select autoFocus className="finput" value={v} onChange={e => setV(e.target.value)} onBlur={() => save(f)}>{f.opts.map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}</Select>
            : f.type === 'area' ? <textarea autoFocus className="finput" rows={3} value={v} onChange={e => setV(e.target.value)} onBlur={() => save(f)} onKeyDown={e => e.key === 'Escape' && setEdit(null)} />
            : <input autoFocus className="finput" type={f.type} value={v} onChange={e => setV(e.target.value)} onBlur={() => save(f)} onKeyDown={e => { if (e.key === 'Enter') save(f); if (e.key === 'Escape') setEdit(null) }} />
          ) : <button className={'filter-value' + ((f.show === 'Empty' || f.show === 'Not set') ? ' faint' : '')} onClick={() => { setEdit(f.k); setV(o[f.k] ?? '') }} aria-label={'Edit ' + f.label}>{f.show}</button>}
          {edit !== f.k && <FieldHistory o={o} field={f.k} label={f.label} />}
        </div>
      ))}
    </div>
  )
}

/* Timeline (Twenty) with a Salesforce activity composer: Call, Email, Note, Task.
   Activity items are Task, Event and Note records, the CRM's OpportunityFieldHistory rows and Raya's own Changes, read through the
   model.js activity helpers. */
function Timeline({ o, only }) {
  const { state, dispatch, notify } = useStore()
  const [kind, setKind] = useState(only || 'call')
  const [text, setText] = useState('')
  const [due, setDue] = useState('')
  const add = () => {
    if (!text.trim()) return
    dispatch({ type: 'oppActivity', id: o.Id, item: kind === 'task' ? { kind, text: text.trim(), due: due || today() } : { kind, text: text.trim() } })
    notify(['task', 'call', 'email'].includes(kind) ? editToast(state, KIND[kind][1] + ' saved', 'Task', 'Subject') : KIND[kind][1] + ' saved'); setText(''); setDue('')
  }
  const acts = o.activity || []
  const open = acts.filter(isOpenTask).sort((a, b) => (a.ActivityDate || '').localeCompare(b.ActivityDate || ''))
  const past = acts.filter(x => !isOpenTask(x) && (!only || activityKind(x) === only)).sort((a, b) => (activityDate(b) || '').localeCompare(activityDate(a) || ''))
  return (
    <div className="stack16">
      <div className="composer-card">
        {!only && <div className="seg sm">{['call', 'email', 'note', 'task'].map(k => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}><Icon name={KIND[k][0]} />{{ call: 'Log a call', email: 'Email', note: 'Note', task: 'Task' }[k]}</button>)}</div>}
        <textarea className="input mt8" rows={2} value={text} placeholder={{ call: 'What was discussed?', email: 'Summary of the email', note: 'Write a note', task: 'What needs doing?' }[kind]} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add() }} />
        <div className="row gap8 mt8">{kind === 'task' && <><small className="muted">Due</small><input className="input date" type="date" value={due} onChange={e => setDue(e.target.value)} /></>}<span className="grow" /><button className="btn secondary sm" disabled={!text.trim()} onClick={add}>Save</button></div>
      </div>
      {open.length > 0 && <section><h4 className="sub">Upcoming and overdue</h4>{open.map(x => (
        <div key={x.Id} className="timeline-item row top gap8">
          <input type="checkbox" className="timeline-check" aria-label={'Complete ' + activityText(x)} onChange={() => { dispatch({ type: 'oppTask', id: o.Id, task: x.Id }); notify(editToast(state, 'Task done', 'Task', 'Status')) }} />
          <span className="grow">{activityText(x)}<small className={x.ActivityDate < today() ? 'bad' : 'faint'}>Due {fmt(x.ActivityDate)}{x.ActivityDate < today() ? ', overdue' : ''}</small></span>
        </div>
      ))}</section>}
      <section><h4 className="sub">{only ? 'Done' : 'History'}</h4>{past.length ? past.map(x => { const k = activityKind(x); return (
        <div key={activityId(x)} className="timeline-item row top gap8">
          <span className={'timeline-icon ' + k}><Icon name={KIND[k][0]} /></span>
          <span className="grow">{k === 'task' ? <s className="faint">{activityText(x)}</s> : crmText(state, activityText(x))}<small className="faint">{KIND[k][1]} · {userName(activityBy(x)) || userName(currentUserId(state))} · {fmt(activityDate(x))}</small></span>
        </div>
      ) }) : <p className="muted small">Nothing yet.</p>}</section>
    </div>
  )
}

/* Contact roles: OpportunityContactRole records. 'Champion' is Raya-only (raya.role), so roles are read with roleOf and set with withRole. */
function Roles({ o }) {
  const { state, dispatch, notify } = useStore()
  const list = roles(o)
  const pool = CONTACTS.filter(p => p.AccountId === o.AccountId && !list.some(r => r.ContactId === p.Id))
  const set = (contactRoles, text) => dispatch({ type: 'oppUpdate', id: o.Id, patch: { contactRoles }, log: text && { text } })
  return (
    <div className="stack16">
      {list.length ? <div className="table">{list.map(r => { const p = personById(r.ContactId), name = displayName(p); return (
        <div key={r.Id} className="tr">
          <Avatar name={name} /><span className="grow min-width-0"><b className="truncate">{name}</b><small className="muted">{p?.Title}</small></span>
          <Select className="pill-select" value={roleOf(r) || ''} aria-label={'Role for ' + name} onChange={e => set(list.map(x => x.Id === r.Id ? withRole(x, e.target.value) : x), `${name} set as ${e.target.value}`)}>{CONTACT_ROLES.map(x => <option key={x}>{x}</option>)}</Select>
          <button className={'icon-button sm' + (r.IsPrimary ? ' star' : '')} aria-label="Make primary" title={r.IsPrimary ? 'Primary contact' : 'Make primary'} onClick={() => set(list.map(x => ({ ...x, IsPrimary: x.Id === r.Id })))}><Icon name={r.IsPrimary ? 'verified' : 'user'} /></button>
          <button className="icon-button sm" aria-label={'Remove ' + name} onClick={() => set(list.filter(x => x.Id !== r.Id), `${name} removed`)}><Icon name="x" /></button>
        </div>
      ) })}</div> : <p className="muted small">No contact roles yet. Stages from Discovery on need at least 1.</p>}
      {pool.length > 0 && <div className="row gap8 wrap"><small className="muted">Add from {accountName(o.AccountId)}:</small>{pool.map(p => <button key={p.Id} className="btn sm" onClick={() => { set([...list, newContactRole(o.Id, p.Id, 'Influencer', !list.length)], `${p.Name} added as Influencer`); notify(editToast(state, p.Name + ' added', 'OpportunityContactRole', 'Role')) }}><Icon name="plus" />{p.Name}</button>)}</div>}
    </div>
  )
}

/* Raya's own layer: AI risk flags with evidence, turned into tasks or resolved. Risks live in o.raya.risks. */
function Risks({ o }) {
  const { state, getState, dispatch, notify, openConnect, track } = useStore()
  const [asking, setAsking] = useState(false)
  const ic = { mail: 'mail', meet: 'meet', record: 'record' }
  const risks = o.raya?.risks || []
  // CRM access is read only until the user allows write-back, here once or in the App drawer.
  const crm = appFor(state, 'crm')
  /* Gated like every write (admin.js writeBackGate): Access, write rules, the kill switch and the role. Blocked: nothing is written and
     the toast says why. A Member's write waits in the Team queue. Read after a write-back turn-on, so getState. */
  const writeBack = (s = getState()) => {
    const g = writeBackGate(s, crm)
    if (g.mode !== 'blocked') dispatch({ type: 'oppWriteBack', id: o.Id, text: `Raya notes: ${risks.filter(r => !r.resolved).map(r => r.title).join('; ') || 'no open risks'}` })
    notify(g.toast)
  }
  const onWrite = () => !has(state, 'crm') ? openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can write notes and risks back to it.' }) : state.conn[crm].writeBack ? writeBack() : setAsking(true)
  const allow = () => { dispatch({ type: 'writeBack', name: crm, on: true }); track('write_back', { app: crm, on: true }); setAsking(false); const st = getState(); writeBack({ ...st, conn: { ...st.conn, [crm]: { ...st.conn[crm], writeBack: true } } }) }
  const upd = (id, patch, text) => dispatch({ type: 'oppUpdate', id: o.Id, patch: { raya: { risks: risks.map(r => r.id === id ? { ...r, ...patch } : r) } }, log: { text } })
  // Same touches the morning brief counts as activity (brief.js lastTouch).
  const touched = (o.activity || []).some(x => { const k = activityKind(x); return ['call', 'email', 'note', 'event'].includes(k) || (k === 'task' && x.IsClosed) })
  if (!risks.length) return <p className="muted small">No risk flags on this deal.{touched ? '' : ' No activity logged yet.'} </p>
  return (
    <div className="stack16">
      {risks.map(r => (
        <div key={r.id} className={'risk-card' + (r.resolved ? ' resolved' : '')}>
          <b className="row gap6"><Icon name={r.resolved ? 'checkCircle' : 'flag'} />{r.title}</b>
          <p className="small mt8">{r.why}</p>
          <small className="faint block mt8">Evidence</small>{(r.evidence || []).map((e, i) => <div key={e.id || i} className="evidence-line row gap6 small"><Icon name={ic[e.kind]} />{evidenceText(state, e)}</div>)}
          {!r.resolved && !o.IsClosed && <div className="row gap8 mt12 wrap">
            <button className="btn sm" onClick={() => { dispatch({ type: 'oppActivity', id: o.Id, item: { kind: 'task', text: 'Act on risk: ' + r.title, due: today() } }); notify('Task created') }}><Icon name="task" />Create task</button>
            <button className="btn sm" onClick={() => { upd(r.id, { resolved: true }, 'Risk resolved: ' + r.title); notify('Risk resolved') }}><Icon name="check" />Mark resolved</button>
          </div>}
        </div>
      ))}
      <button className="btn full-width" onClick={onWrite}><Icon name="sync" />Write back to CRM</button>
      {asking && <Modal title={`Allow write-back to ${crm}?`} onClose={() => setAsking(false)} size="small"
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setAsking(false)}>Cancel</button><button className="btn primary" onClick={allow}>Allow write-back</button></span></>}>
        <p>Raya writes notes, tasks and the updates you approve to {crm}. Turn it off any time in Apps.</p>
      </Modal>}
    </div>
  )
}

/* Approvals tab (Proposed, 18 Oct 2026, after Rox's drawer Approvals tab, OMPhKYQD3lw @ 4:59 to 5:06): every request on this deal,
   newest first, with its move, phases and named approvers, who sent it, each decision with its comment, and a status pill
   (Waiting approval, Approved, Rejected; Withdrawn when the deal moved some other way). A named approver of the open phase decides
   inline. The last approval moves the deal, through the same write gate as any stage edit (admin.js editToast says where it lands). */
const fday = iso => fmt(ymd(iso))
function Approvals({ o }) {
  const { state, getState, dispatch, notify } = useStore()
  const [note, setNote] = useState({})
  const list = approvalsOf(state).filter(r => r.oppId === o.Id).sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
  const rule = ruleText(state, openStageOf(o))
  const act = (r, verdict) => {
    const s = getState(), { list: next, done } = decide(s, r.id, verdict, note[r.id] || '')
    dispatch({ type: 'set', key: 'stageApprovals', value: next }); setNote(x => ({ ...x, [r.id]: '' }))
    if (done === 'moved') { dispatch({ type: 'oppUpdate', id: o.Id, patch: { StageName: r.to }, log: { text: `Stage changed from ${r.from} to ${r.to} after approval` } }); notify(editToast(s, `Approved. Moved to ${r.to}`, 'Opportunity', 'StageName')) }
    else notify(done === 'rejected' ? `Rejected. It stays in ${r.from}.` : done === 'next' ? `Approved. Phase ${r.phase + 2} goes to ${namesOf(s, r.phases[r.phase + 1].approvers)}.` : 'Approval counted')
  }
  return (
    <div className="stack16">
      <p className="small muted">{rule || `Leaving ${openStageOf(o) || 'this stage'} needs no approval.`} Sample data.</p>
      {!list.length && <p className="muted small">No approval requests on this deal.</p>}
      {list.map(r => { const st = statusOf(r, o), can = canAct(state, r, o); return (
        <div key={r.id} className={'stage-approval-card stage-approval-' + st}>
          <div className="row gap8 wrap"><b className="grow min-width-0">{r.from} <Icon name="arrowR" /> {r.to}</b><span className={'stage-approval-pill ' + st}>{STATUS_LABEL[st]}</span></div>
          <small className="muted block approval-card-meta">Sent by {nameOf(state, r.submittedBy)} · {fday(r.submittedAt)}{r.decidedAt ? ` · Decided ${fday(r.decidedAt)}` : ''}</small>
          <div className="stage-approval-phases mt8">{r.phases.map((p, k) => { const ds = r.decisions.filter(d => d.phase === k), yes = ds.filter(d => d.verdict === 'approved').length
            const ph = ds.some(d => d.verdict === 'rejected') ? 'rejected' : yes >= p.required ? 'approved' : st === 'waiting' && k === r.phase ? 'waiting' : 'later'
            return (
              <div key={k} className={'stage-approval-phase ' + ph}>
                <small className="row gap6"><b>Phase {k + 1}</b><span className="faint">{yes} of {p.required} · {namesOf(state, p.approvers)}</span></small>
                {ds.map(d => <div key={d.id} className="stage-approval-decision small"><span className={d.verdict === 'approved' ? 'ok' : 'bad'}>{d.verdict === 'approved' ? 'Approved' : 'Rejected'}</span> by {nameOf(state, d.by)} · {fday(d.at)}{d.comment && <p className="muted">{d.comment}</p>}</div>)}
              </div>
            ) })}</div>
          {st === 'waiting' && (can.ok ? <div className="mt12 stack8">
            <input className="input" value={note[r.id] || ''} placeholder="Comment (optional)" aria-label="Comment on this approval" onChange={e => setNote(x => ({ ...x, [r.id]: e.target.value }))} />
            <div className="row gap8"><span className="grow" /><button className="btn sm apv-reject" onClick={() => act(r, 'rejected')}><Icon name="x" />Reject</button><button className="btn sm primary" onClick={() => act(r, 'approved')}><Icon name="check" />Approve</button></div>
          </div> : <p className="small muted mt8">{can.why}</p>)}
        </div>
      ) })}
    </div>
  )
}

/* Table view built to scale (Twenty style): fixed column widths with horizontal scroll, sticky header and
   name column, sort on any column, column picker, row selection with bulk actions, totals footer,
   rows rendered 50 at a time. Column keys (k) are the saved Fields picks: they never change. */
const lastActivity = o => (o.activity || []).map(x => activityDate(x) || '').sort().pop() || ''
const COLUMNS = [
  { k: 'account', label: 'Account', icon: 'accounts', w: 180, sort: o => accountName(o.AccountId), cell: o => <span className="row gap6 min-width-0"><span className="favicon">{accountName(o.AccountId)[0]}</span><span className="truncate">{accountName(o.AccountId)}</span></span> },
  { k: 'stage', label: 'Stage', icon: 'opps', w: 130, sort: o => COLS.indexOf(stageOf(o)), cell: o => <StageTag stage={stageOf(o)} /> },
  { k: 'read', label: "Raya's read", icon: 'spark', w: 180, sort: o => READ_RANK[o._read?.tone] ?? 9, csv: o => o._read ? `${o._read.label}: ${o._read.why}` : '', cell: o => o._read ? <ReadChip r={o._read} /> : null },
  { k: 'amount', label: 'Amount', icon: 'amount', w: 104, num: true, sort: o => o.Amount, cell: o => money(o.Amount) },
  { k: 'close', label: 'Close date', icon: 'calendar', w: 124, sort: o => o.CloseDate || '9999', cell: o => <span className={overdue(o) ? 'bad' : ''}>{fmt(o.CloseDate)}</span> },
  { k: 'prob', label: 'Probability', icon: 'signal', w: 104, num: true, sort: probOf, cell: o => probOf(o) + '%' },
  { k: 'weighted', label: 'Weighted', icon: 'amount', w: 104, num: true, sort: o => o.Amount * probOf(o), cell: o => money(o.Amount * probOf(o) / 100) },
  { k: 'forecast', label: 'Forecast', icon: 'flag', w: 110, sort: forecastOf, cell: forecastOf },
  { k: 'owner', label: 'Owner', icon: 'user', w: 150, sort: o => userName(o.OwnerId), cell: o => <span className="row gap6 min-width-0"><Avatar name={userName(o.OwnerId)} /><span className="truncate">{userName(o.OwnerId)}</span></span> },
  { k: 'next', label: 'Next step', icon: 'arrowR', w: 220, sort: o => o.NextStep || '', cell: o => <span className={'truncate' + (o.NextStep ? '' : ' faint')}>{o.NextStep || 'Not set'}</span> },
  { k: 'risk', label: 'Risks', icon: 'flag', w: 84, num: true, sort: o => openRisks(o).length, cell: o => openRisks(o).length ? <span className="bad">{openRisks(o).length}</span> : <span className="faint">0</span> },
  { k: 'activity', label: 'Last activity', icon: 'history', w: 130, sort: lastActivity, cell: o => fmt(lastActivity(o) || undefined) },
]
const DEFAULT_COLS = ['account', 'stage', 'read', 'amount', 'close', 'prob', 'owner', 'next', 'risk']
const sumOf = (rs, f) => money(rs.reduce((t, o) => t + f(o), 0))
COLUMNS.find(c => c.k === 'amount').foot = rs => 'Sum ' + sumOf(rs, o => o.Amount)
COLUMNS.find(c => c.k === 'weighted').foot = rs => 'Sum ' + sumOf(rs, o => o.Amount * probOf(o) / 100)
COLUMNS.find(c => c.k === 'prob').foot = rs => 'Avg ' + Math.round(rs.reduce((t, o) => t + probOf(o), 0) / rs.length) + '%'
const FIRST = { k: 'name', label: 'Name', icon: 'opps', sort: o => o.Name, cell: o => <b className="truncate">{o.Name}</b> }

function DealTable({ list, sel }) {
  const { state, go, dispatch, notify } = useStore()
  const [ask, setAsk] = useState(null) // the blast-radius dialog: { title, lines, label, run }
  const names = rs => rs.slice(0, 3).map(o => o.Name).join(' · ') + (rs.length > 3 ? ` and ${rs.length - 3} more` : '')
  // Where the edit goes: Salesforce, or Raya only with the reason (admin.js writeNote, the rule the toast uses).
  const where = field => { const w = writeNote(state, 'Opportunity', field); return w ? { text: 'Changes in Raya only', sub: w, tone: 'warn' } : { text: `Writes to ${appFor(state, 'crm') || 'your CRM'}`, sub: 'Logged in the audit log.' } }
  const askStage = (rs, done, st) => {
    const open = rs.filter(o => !o.IsClosed && o.StageName !== st)
    const blocked = open.filter(o => STAGES.indexOf(st) > STAGES.indexOf(o.StageName) && missing(o).length), move = open.filter(o => !blocked.includes(o))
    const rest = rs.length - open.length
    const gated = move.filter(o => pendingOf(state, o) || phasesFor(o.StageName, st).length)
    setAsk({ title: `Move ${rs.length === 1 ? '1 deal' : rs.length + ' deals'} to ${st}?`, label: move.length ? `Move ${move.length === 1 ? '1 deal' : move.length + ' deals'}` : 'Close', run: () => move.length && bulkStage(rs, done, st),
      lines: [move.length ? { text: `Moves ${move.length === 1 ? '1 deal' : move.length + ' deals'} to ${st}`, sub: names(move) } : { text: 'No deal can move', tone: 'skip' },
        blocked.length && { text: `Skips ${blocked.length}: key fields missing`, sub: names(blocked), tone: 'skip' },
        rest && { text: `Skips ${rest}: closed or already at ${st}`, tone: 'skip' },
        gated.length && { text: `${gated.length === 1 ? '1 deal needs' : gated.length + ' deals need'} approval first, so ${gated.length === 1 ? 'it waits' : 'they wait'} in its stage`, sub: names(gated), tone: 'warn' },
        move.length && where('StageName')] })
  }
  const askOwner = (rs, done, id) => setAsk({ title: `Assign ${rs.length === 1 ? '1 deal' : rs.length + ' deals'} to ${userName(id)}?`, label: 'Assign', run: () => bulkOwner(rs, done, id),
    lines: [{ text: `Changes the owner on ${rs.length === 1 ? '1 deal' : rs.length + ' deals'}`, sub: names(rs) }, { text: `${money(rs.reduce((t, o) => t + (o.Amount || 0), 0))} of pipeline moves to ${userName(id)}` }, where('OwnerId')] })
  const bulkOwner = (rs, done, id) => { const who = userName(id); rs.forEach(o => dispatch({ type: 'oppUpdate', id: o.Id, patch: { OwnerId: id }, log: { text: 'Owner changed to ' + who } })); notify(editToast(state, `${rs.length} deals assigned to ${who}`, 'Opportunity', 'OwnerId')); done() }
  const bulkStage = (rs, done, st) => {
    let moved = 0, skipped = 0
    const reqs = []
    rs.forEach(o => {
      if (o.IsClosed || o.StageName === st) return
      if (STAGES.indexOf(st) > STAGES.indexOf(o.StageName) && missing(o).length) { skipped++; return }
      if (pendingOf(state, o)) { skipped++; return }
      if (phasesFor(o.StageName, st).length) { reqs.push(newRequest(state, o, st)); return }
      dispatch({ type: 'oppUpdate', id: o.Id, patch: { StageName: st }, log: { text: `Stage changed from ${o.StageName} to ${st}` } }); moved++
    })
    if (reqs.length) dispatch({ type: 'set', key: 'stageApprovals', value: [...reqs, ...approvalsOf(state)] })
    const t = editToast(state, `${moved} moved to ${st}`, 'Opportunity', 'StageName')
    notify(t + (reqs.length ? `${t.endsWith('.') ? ' ' : '. '}${reqs.length} sent for approval` : '') + (skipped ? `. ${skipped} skipped: key fields missing or already waiting approval` : '')); done()
  }
  return (<>
    {ask && <BlastConfirm {...ask} onConfirm={ask.run} onClose={() => setAsk(null)} />}
    <DataTable id="opportunities" rows={list.map(o => ({ ...o, _read: rayaRead(state, o) }))} rowKey={o => o.Id} first={FIRST} columns={COLUMNS} defaultCols={DEFAULT_COLS} initialSort={{ k: 'close', dir: 1 }}
      onRow={o => go('/opportunities?o=' + o.Id)} activeKey={sel?.Id} exportName="opportunities" empty="No deals match these filters."
      bulk={(rs, done) => <>
        <Menu width={220} items={USERS.map(u => ({ label: u.Name, onClick: () => askOwner(rs, done, u.Id) }))} trigger={({ toggle }) => <button className="btn sm" onClick={toggle}><Icon name="user" />Assign owner</button>} />
        <Menu width={200} items={STAGES.map(st => ({ label: st, onClick: () => askStage(rs, done, st) }))} trigger={({ toggle }) => <button className="btn sm" onClick={toggle}><Icon name="opps" />Move stage</button>} />
      </>} />
  </>)
}

/* Owner filter, Twenty style: avatar trigger, search, multi-select with counts, keyboard. value: User ids. The signed-in user reads '(you)'. */
function OwnerFilter({ value, onChange, opps }) {
  const { state } = useStore()
  const me = currentUserId(state)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const ref = useRef()
  useEffect(() => {
    if (!open) return
    const off = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', off); return () => document.removeEventListener('mousedown', off)
  }, [open])
  useEffect(() => { setHi(0) }, [q, open])
  const stats = id => { const mine = opps.filter(o => o.OwnerId === id && !o.IsClosed); return { n: mine.length, amt: mine.reduce((t, o) => t + o.Amount, 0) } }
  const rows = [null, ...USERS.map(u => u.Id)].filter(id => !q || (id ? userName(id) : 'All owners').toLowerCase().includes(q.toLowerCase()))
  const toggle = id => id === null ? onChange([]) : onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id])
  const key = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, rows.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter' && rows[hi] !== undefined) { e.preventDefault(); toggle(rows[hi]) }
    else if (e.key === 'Escape') setOpen(false)
  }
  const label = !value.length ? 'All owners' : value.length === 1 ? (value[0] === me ? 'My deals' : userName(value[0])) : `${value.length} owners`
  return (
    <span className="ofilter" ref={ref}>
      <button className={'otrig' + (value.length ? ' set' : '')} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {value.length ? <span className="ostack">{value.slice(0, 3).map(id => <Avatar key={id} name={userName(id)} />)}</span> : <Icon name="people" />}
        <span className="truncate">{label}</span><Icon name="chev" />
      </button>
      {value.length > 0 && <button className="oclear" aria-label="Clear owner filter" onClick={() => onChange([])}><Icon name="x" /></button>}
      {open && (
        <div className="owner-popover" role="dialog" aria-label="Filter by owner">
          <div className="osearch"><Icon name="search" /><input autoFocus value={q} placeholder="Search owners" onChange={e => setQ(e.target.value)} onKeyDown={key} aria-label="Search owners" /></div>
          <div className="olist" role="listbox" aria-multiselectable="true">
            {rows.map((id, i) => { const on = id === null ? !value.length : value.includes(id); const st = id && stats(id); return (
              <button key={id || 'all'} role="option" aria-selected={on} className={'owner-option' + (i === hi ? ' hi' : '')} onMouseEnter={() => setHi(i)} onClick={() => toggle(id)}>
                {id ? <Avatar name={userName(id)} /> : <span className="owner-all"><Icon name="people" /></span>}
                <span className="grow min-width-0"><span className="truncate">{id === null ? 'All owners' : id === me ? `${userName(id)} (you)` : userName(id)}</span><small className="faint">{id === null ? `${opps.filter(o => !o.IsClosed).length} open deals` : st.n ? `${st.n} open · ${money(st.amt)}` : 'No open deals'}</small></span>
                <span className={'ocheck' + (on ? ' on' : '')}>{on && <Icon name="check" />}</span>
              </button>
            ) })}
            {!rows.length && <div className="padding-8 muted small">No owner matches “{q}”.</div>}
          </div>
          <div className="ofoot row"><button className="link-button" onClick={() => onChange([me])}>Only my deals</button><span className="grow" /><button className="btn sm" onClick={() => setOpen(false)}>Done</button></div>
        </div>
      )}
    </span>
  )
}

/* ---------- create and close ---------- */
// A new deal gets a temporary id (tmp006_...) until write-back gives it a Salesforce Id. The store adds the owner and the 'created' change.
function NewOpp({ preset, onClose }) {
  const { dispatch, go, tempId, notify } = useStore()
  const in60 = ymd(new Date(Date.now() + 60 * 864e5).toISOString())
  // preset: { stage } from a board column, or a deal found in email (FoundInEmail): account, name, amount, nextStep, from, onCreated.
  const [f, setF] = useState({ account: preset.account || '', name: preset.name || '', amount: preset.amount ?? '', close: in60, stage: preset.stage || 'Lead Staging', nextStep: preset.nextStep || '' })
  const [tried, setTried] = useState(false)
  const errs = { account: !f.account && 'Pick an account', name: !f.name.trim() && 'Add a name', amount: !(Number(f.amount) > 0) && 'Add an amount above 0', close: !f.close && 'Add a close date' }
  const set = (k, v) => setF(x => ({ ...x, [k]: v, ...(k === 'account' && !x.name ? { name: accountName(v) + ', New deal' } : {}) }))
  const create = () => {
    setTried(true); if (Object.values(errs).some(Boolean)) return
    const id = tempId('Opportunity')
    dispatch({ type: 'oppCreate', opp: { Id: id, Name: f.name.trim(), AccountId: f.account, Amount: Number(f.amount), CloseDate: f.close, StageName: f.stage, NextStep: f.nextStep } })
    if (preset.from) dispatch({ type: 'oppActivity', id, item: { kind: 'system', text: 'Created from email. ' + preset.from } })
    preset.onCreated?.(id)
    notify('Opportunity created'); onClose(); go('/opportunities?o=' + id)
  }
  const E = k => tried && errs[k] && <small className="bad">{errs[k]}</small>
  return (
    <Modal title="New opportunity" onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={create}>Create</button></>}>
      <div className="form">
        {preset.from && <p className="qualification-src small"><Icon name="mail" /><span>{preset.from}</span></p>}
        <label>Account<Select className="input select" value={f.account} onChange={e => set('account', e.target.value)}><option value="">Select an account</option>{ACCOUNTS.map(a => <option key={a.Id} value={a.Id}>{a.Name}</option>)}</Select>{E('account')}</label>
        <label>Opportunity name<input className="input" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Acme Corp, Platform expansion" />{E('name')}</label>
        <div className="grid2 gap12"><label>Amount ($)<input className="input" type="number" min="0" value={f.amount} onChange={e => set('amount', e.target.value)} placeholder="250000" />{E('amount')}</label><label>Close date<input className="input" type="date" value={f.close} onChange={e => set('close', e.target.value)} />{E('close')}</label></div>
        <label>Stage<Select className="input select" value={f.stage} onChange={e => set('stage', e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</Select></label>
        <label>Next step <span className="faint">(optional)</span><input className="input" value={f.nextStep} onChange={e => set('nextStep', e.target.value)} placeholder="Book discovery call" /></label>
      </div>
    </Modal>
  )
}

// Close won or lost: StageName moves to Closed Won or Closed Lost (the store keeps the open stage in raya.lastOpenStage).
function CloseDeal({ o, won: preset, onClose }) {
  const { state, dispatch, notify } = useStore()
  const [won, setWon] = useState(preset ?? true)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const miss = won ? missing(o) : []
  const save = () => {
    setTried(true); if (!won && !reason) { document.getElementById('loss-reason')?.focus(); return } if (miss.length) return
    dispatch({ type: 'oppUpdate', id: o.Id, patch: { StageName: won ? CLOSED_WON : CLOSED_LOST, raya: { closedAt: now(), lossReason: won ? undefined : reason, closeNote: note || undefined } }, log: { text: won ? `Closed won at ${money(o.Amount)}` : `Closed lost. Reason: ${reason}${note ? '. ' + note : ''}` } })
    notify(editToast(state, won ? `Won ${money(o.Amount)}` : 'Marked lost', 'Opportunity', 'StageName')); onClose()
  }
  return (
    <Modal title="Close this opportunity" onClose={onClose} size="small" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
      <p className="muted small">{o.Name} · {money(o.Amount)}</p>
      <div className="seg mt12" role="radiogroup">{[[true, 'Closed won'], [false, 'Closed lost']].map(([v, l]) => <button key={l} role="radio" aria-checked={won === v} className={won === v ? 'on' : ''} onClick={() => setWon(v)}>{l}</button>)}</div>
      <div className="form mt12">
        {won && miss.length > 0 && <p className="path-err row gap6"><Icon name="info" />To close won, add: {miss.map(k => NEED_LABEL[k].toLowerCase()).join(', ')}. Or close it as lost.</p>}
        {!won && <label>Loss reason<Select id="loss-reason" className="input select" value={reason} aria-invalid={tried && !reason} aria-describedby={tried && !reason ? 'loss-why' : undefined} onChange={e => setReason(e.target.value)}><option value="">Select a reason</option>{LOSS_REASONS.map(r => <option key={r}>{r}</option>)}</Select>{tried && !reason && <small id="loss-why" className="bad row gap6" role="alert"><Icon name="info" />Pick a reason. It feeds win-loss reporting.</small>}</label>}
        <label>Note <span className="faint">(optional)</span><textarea className="input" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder={won ? 'What won it?' : 'What would have changed the outcome?'} /></label>
      </div>
    </Modal>
  )
}

/* Started by (Proposed, 19 Oct 2026, attribution.js): what Raya credits this deal to, with its evidence. */
function StartedBy({ o }) {
  const { state } = useStore()
  const src = sourceOf(state, o)
  return <p className="small muted rec-src row gap6 wrap"><Icon name="source" className="faint" /><span className="grow min-width-0"><b>Started by</b> {src.kind === 'none' ? src.label : `${src.kindLabel}: ${src.label}`}{src.detail ? `. ${src.detail.replace(/\.$/, '')}` : ''}. <span className="faint">{src.basis}</span></span></p>
}
