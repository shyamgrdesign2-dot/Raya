import { useEffect, useState } from 'react'
import { OBJECTS, display, titleOf } from '../crm'
import { useStore } from '../store'
import { sendCheck } from '../deliverability'
import { rel } from '../time'
import Icon from '../icons'
import { FieldInput, FieldValue } from './CrmField'
import { recordPath, updatesOf, useDecide } from './Suggestion'
import { Tabs } from './ui'
import { UpdatesList, feedOf, unreadOf, useSeen, markUpdatesSeen } from './Notifications'

/* Approvals, built for fast decisions (22 Oct 2026, Mothi: "show only relevant info", "make it easy to take decisions").
   Every row answers 3 questions at a glance, left to right:
   1. What changes: the field, then the current value and the suggested value (the suggested one stands out).
   2. Why: the buyer's own words in 1 line, then who said it and when. That is the evidence a decision needs.
   3. What to do: Reject or Approve, 1 click each. Edit is a pencil next to the suggested value.
   Rows sit under their record (named once), with Approve all for that record. Emails are 1 row each: subject, who, Reject or Send.
   Removed to cut load: record type labels, the type and object filters, checkboxes, the long source labels. */
function Change({ u, done }) {
  const { approve, skip, restore, keepMine } = useDecide()
  const [editing, setEditing] = useState(false), [open, setOpen] = useState(false)
  const has = u.current != null && u.current !== ''
  const who = [u.source?.from, u.source?.kind === 'meeting' ? 'in a meeting' : u.source?.kind === 'email' ? 'by email' : u.source?.kind === 'event' ? `at ${u.source.title}` : u.source?.kind === 'restore' ? 'field history' : '', u.source?.at ? rel(u.source.at) : ''].filter(Boolean).join(', ')
  return (
    <li className={'approval-feed-row' + (done ? ' done' : '')}>
      <div className="approval-feed-what">
        <span className="approval-feed-field">{u.f.label}</span>
        <span className="approval-feed-vals">
          {has && <><span className="approval-feed-old"><FieldValue f={u.f} v={u.current} /></span><Icon name="arrowR" className="approval-feed-arrow" /></>}
          {editing ? <FieldInput f={u.f} value={u.value} label={`New ${u.f.label}`} onCommit={v => { setEditing(false); approve(u, v) }} onCancel={() => setEditing(false)} />
            : <span className="approval-feed-new"><FieldValue f={u.f} v={u.appliedValue ?? u.value} /></span>}
          {!done && !editing && <button className="icon-button approval-feed-edit" aria-label={`Edit the suggested ${u.f.label}`} title="Edit before approving" onClick={() => setEditing(true)}><Icon name="edit" /></button>}
        </span>
      </div>
      <div className="approval-feed-why">
        {(u.quote || u.note) ? <button className={'approval-feed-quote' + (open ? ' open' : '')} onClick={() => setOpen(!open)} aria-expanded={open} title={open ? 'Show less' : 'Show all'}>{u.quote ? `“${u.quote}”` : u.note}</button> : null}
        <span className="approval-feed-who">{who}{u.why && open ? ' · ' + u.why : ''}</span>
        {!done && u.conflict && <p className="suggestion-conflict" role="note"><Icon name="warn" />You changed this to {display(u.f, u.conflict.value) || 'empty'} {rel(u.conflict.at)}, after Raya read it.</p>}
      </div>
      <div className="approval-feed-action">
        {!done ? u.conflict ? <>
          <button className="btn" onClick={() => approve(u, undefined, true)}>Approve over my edit</button>
          <button className="btn" onClick={() => keepMine(u)}>Keep mine</button>
        </> : <>
          <button className="btn" onClick={() => skip(u)} title="Keep the current value">Reject</button>
          <button className="btn" onClick={() => approve(u)}>Approve</button>
        </> : <>
          <span className={'approval-feed-status ' + u.status}>{u.status === 'applied' ? 'Approved' : 'Rejected'}</span>
          {u.status === 'skipped' && <button className="btn sm" onClick={() => restore(u)}>Restore</button>}
        </>}
      </div>
    </li>
  )
}


/* ---------- Approvals drawer (22 Oct 2026, Mothi: "do we need a review tab? show it in notifications for approve").
   Opened by the bell (sidebar and phone top bar) or by any old #/for-review link. Same decision rows, grouped by record.
   Decided items leave the drawer and land in Activity (#/activity). ---------- */
export const openApprovals = () => window.dispatchEvent(new CustomEvent('raya:approvals'))
// Everything waiting on you: record changes, your email drafts, and teammates' drafts (those are approved as a batch in Review).
const pendingCount = state => updatesOf(state).length + (state.drafts || []).filter(d => d.status === 'pending').length
// The bell (Notifications, 22 Oct 2026): what waits on you plus updates you have not opened yet.
const useBellCount = state => { const seen = useSeen(); return pendingCount(state) + unreadOf(feedOf(state), seen) }
/* Notifications row (25 Oct 2026, after Clarify's sidebar: Home, Notifications with a count, Tasks). It replaced the bell in the
   sidebar head and opens the same drawer. The count is what waits on you plus unread updates. The phone top bar keeps the bell. */
export function NotificationsRow({ collapsed }) {
  const { state } = useStore(), n = useBellCount(state)
  return <button className="nav-row nav-notify" aria-label={n ? `Notifications, ${n} new` : 'Notifications'} title={collapsed ? 'Notifications' : undefined} onClick={openApprovals}><Icon name="bell" />Notifications{n > 0 && <span className="nav-count" aria-hidden="true">{n > 99 ? '99+' : n}</span>}</button>
}
// The bell, in the phone top bar.
export function NotificationsBell() {
  const { state } = useStore(), n = useBellCount(state)
  return <button className="icon-button approvals-drawer-bell" aria-label={n ? `Notifications, ${n} new` : 'Notifications'} title="Notifications" onClick={openApprovals}><Icon name="bell" />{n > 0 && <span className="approvals-drawer-badge">{n > 99 ? '99+' : n}</span>}</button>
}

/* Notifications drawer (22 Oct 2026): the approvals drawer became the bell's drawer for everything. Needs you holds the approvals
   below, unchanged; Updates lists what happened (Notifications.jsx). It opens on Needs you, or on Updates when nothing waits and an
   update is unread. Opening Updates marks every update read; rows unread when the drawer opened keep their mark until it closes. */
export function ApprovalsDrawer({ onClose }) {
  const { state, go, dispatch, notify } = useStore()
  const { approve } = useDecide()
  const seen = useSeen()
  const [seenAtOpen] = useState(seen)
  const unread = unreadOf(feedOf(state), seenAtOpen)
  const [tab, setTab] = useState(() => !pendingCount(state) && unread ? 'updates' : 'needs')
  useEffect(() => { if (tab === 'updates') markUpdatesSeen() }, [tab])
  const updates = updatesOf(state)
  const groups = updates.reduce((m, u) => { const k = u.object + ':' + u.recordId; (m[k] = m[k] || []).push(u); return m }, {})
  const drafts = (state.drafts || []).filter(d => d.status === 'pending' && !d.agentId && !d.runId)
  const batched = (state.drafts || []).filter(d => d.status === 'pending' && (d.agentId || d.runId))
  const n = updates.length + drafts.length
  // Bulk approve offers 1 Undo for every record change in the batch (crmUndo each). Other kinds are undone from Activity.
  const approveAll = list => { list.forEach(u => approve(u)); const back = list.filter(u => u.kind === 'crm'); notify(`${list.length} ${list.length === 1 ? 'change' : 'changes'} approved. See them in Activity.`, back.length ? { label: 'Undo', onClick: () => { back.forEach(u => dispatch({ type: 'crmUndo', id: u.key })); notify(`${back.length} ${back.length === 1 ? 'change' : 'changes'} put back.`) } } : undefined) }
  return (
    <div className="approvals-drawer-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()} onKeyDown={e => e.key === 'Escape' && onClose()}>
      <aside className="approvals-drawer" role="dialog" aria-modal="true" aria-labelledby="ap-h">
        <header className="approvals-drawer-head">
          <div className="grow min-width-0"><h2 id="ap-h">Notifications</h2><p>{tab === 'updates' ? 'What your agents and connected tools did. Nothing to decide here.'
            : pendingCount(state) ? `${pendingCount(state)} waiting for you. Nothing changes until you approve.` : 'Nothing waiting.'}</p></div>
          <button className="icon-button" aria-label="Close" onClick={onClose} autoFocus><Icon name="x" /></button>
        </header>
        <Tabs className="approvals-drawer-tabs" value={tab} onChange={setTab} tabs={[{ id: 'needs', label: 'Needs you', count: pendingCount(state) }, { id: 'updates', label: 'Updates', count: unread || null }]} />
        <div className="approvals-drawer-body">
          {tab === 'updates' ? <UpdatesList state={state} seen={seenAtOpen} onGo={to => { onClose(); go(to) }} /> : <>
          {!n && !batched.length && <div className="empty"><h3>You are all caught up</h3><p>New suggestions from your inbox and meetings show up here.</p></div>}
          {/* 1 primary for the drawer (10 Nov 2026, Apple HIG hierarchy): Approve all record changes. Rows keep a default Approve. */}
          {updates.filter(u => !u.conflict).length > 1 && <div className="row approvals-drawer-all"><span className="grow" /><button className="btn primary" onClick={() => approveAll(updates.filter(u => !u.conflict))}>Approve all {updates.filter(u => !u.conflict).length} changes</button></div>}
          {Object.entries(groups).map(([k, list]) => (
            <section key={k} className="approval-feed-group ap-group" aria-label={titleOf(state, list[0].object, list[0].recordId)}>
              <header className="approval-feed-group-heading">
                <button className="link-button approval-feed-rec" onClick={() => { onClose(); go(recordPath(list[0].object, list[0].recordId)) }}><Icon name={OBJECTS[list[0].object].icon} />{titleOf(state, list[0].object, list[0].recordId)}</button>
                <span className="grow" />
                {list.filter(u => !u.conflict).length > 1 && <button className="btn sm" onClick={() => approveAll(list.filter(u => !u.conflict))}>Approve all {list.filter(u => !u.conflict).length}</button>}
              </header>
              <ul className="approval-feed-list">{list.map(u => <Change key={u.key} u={u} />)}</ul>
            </section>
          ))}
          {drafts.length > 0 && <section className="approval-feed-group ap-group" aria-labelledby="ap-e">
            <header className="approval-feed-group-heading"><span className="approval-feed-rec" id="ap-e"><Icon name="mail" />Emails to send</span></header>
            <ul className="approval-feed-list">{drafts.map(d => <li key={d.id} className="approval-feed-row">
              <div className="approval-feed-what"><span className="approval-feed-field">To {d.toAddress || 'no address yet'}</span><span className="approval-feed-subject">{d.subject || 'No subject'}</span></div>
              <div className="approval-feed-why"><span className="approval-feed-who">{d.held ? <span className="approval-feed-held">Held: {d.held}</span> : [d.source?.title, d.createdAt ? rel(d.createdAt) : ''].filter(Boolean).join(', ')}</span></div>
              <div className="approval-feed-action">
                <button className="btn" onClick={() => { dispatch({ type: 'draftSkip', id: d.id }); notify('Rejected. Nothing was sent.') }}>Reject</button>
                <button className="btn" onClick={() => { const why = sendCheck(state, d); dispatch({ type: 'draftApprove', id: d.id }); notify(why ? `Not sent. ${why}` : 'Sent.', why || d.origin === 'step' ? undefined : { label: 'Undo', onClick: () => { dispatch({ type: 'draftUnsend', id: d.id }); notify('Not sent. It is back in Review.') } }) }}>Send</button>
              </div>
            </li>)}</ul>
          </section>}
          {batched.length > 0 && <button className="link-button approvals-drawer-batch" onClick={() => { onClose(); go('/review') }}><Icon name="people" />{batched.length} {batched.length === 1 ? 'email' : 'emails'} from agents wait in Review as a batch</button>}
          </>}
        </div>
        <footer className="approvals-drawer-foot"><button className="btn ghost" onClick={() => { onClose(); go('/activity') }}><Icon name="history" />Activity log</button></footer>
      </aside>
    </div>
  )
}

/* ---------- Activity (#/activity): every decision and sent email, newest first, for future reference. ---------- */
export function ActivityPage({ filter = 'all' }) {
  const { state, go } = useStore()
  const { restore, undo } = useDecide()
  const decided = updatesOf(state, { status: 'done' }).map(u => ({ kind: 'update', at: u.decidedAt, u }))
  const mails = (state.drafts || []).filter(d => (d.status === 'sent' || d.status === 'skipped') && (d.sentAt || d.decidedAt)).map(d => ({ kind: 'mail', at: d.sentAt || d.decidedAt, d }))
  const all = [...decided, ...mails].filter(x => x.at).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const shown = all.filter(x => filter === 'all' || (filter === 'approved' && (x.u?.status === 'applied' || x.d?.status === 'sent')) || (filter === 'rejected' && (x.u?.status === 'skipped' || x.d?.status === 'skipped')))
  const day = iso => { const d = new Date(iso), t = new Date(); const y = new Date(t); y.setDate(t.getDate() - 1); return d.toDateString() === t.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }
  const byDay = shown.reduce((m, x) => { const k = day(x.at); (m[k] = m[k] || []).push(x); return m }, {})
  const F = [['all', 'All'], ['approved', 'Approved'], ['rejected', 'Rejected']]
  return (
    <>
      <div className="page-hero row gap8">
        <div className="grow min-width-0"><h1>Activity</h1><p className="approval-feed-summary">Every change you approved or rejected, and every email sent, with the words behind it.</p></div>
        <button className="btn" onClick={openApprovals}><Icon name="checkCircle" />Approvals{pendingCount(state) > 0 ? ` ${pendingCount(state)}` : ''}</button>
      </div>
      <div className="crm-bar row gap8"><div className="activity-filter" role="group" aria-label="Show">{F.map(([id, l]) => <button key={id} aria-pressed={filter === id} onClick={() => go('/activity' + (id === 'all' ? '' : '?f=' + id))}>{l}</button>)}</div></div>
      <div className="crm-body approval-feed-body">
        {!shown.length && <div className="activity-empty"><h3>No activity yet</h3><p>Approvals, rejections and sent emails are logged here.</p></div>}
        {Object.entries(byDay).map(([d, list]) => (
          <section key={d} aria-label={d}>
            <h2 className="activity-log-day">{d}</h2>
            <ul className="activity-log-list">{list.map(x => x.kind === 'update' ? (
              <li key={x.u.key} className="activity-log-row">
                <span className={'activity-log-icon ' + x.u.status}><Icon name={x.u.status === 'applied' ? 'check' : 'x'} /></span>
                <div className="grow min-width-0">
                  <p className="activity-log-line"><b>You</b> {x.u.status === 'applied' ? 'approved' : 'rejected'} <b>{x.u.f.label}</b> on <button className="link-button" onClick={() => go(recordPath(x.u.object, x.u.recordId))}>{titleOf(state, x.u.object, x.u.recordId)}</button></p>
                  <p className="activity-log-vals">{x.u.current != null && x.u.current !== '' && x.u.status !== 'applied' ? <><FieldValue f={x.u.f} v={x.u.current} /> kept, </> : null}{x.u.status === 'applied' ? <>now <span className="approval-feed-new"><FieldValue f={x.u.f} v={x.u.appliedValue ?? x.u.value} /></span></> : <>suggested <FieldValue f={x.u.f} v={x.u.value} /></>}</p>
                  {x.u.quote && <p className="activity-log-quote">“{x.u.quote}” <span className="approval-feed-who">{[x.u.source?.from, x.u.source?.kind === 'meeting' ? 'in a meeting' : x.u.source?.kind === 'email' ? 'by email' : x.u.source?.kind === 'event' ? `at ${x.u.source.title}` : ''].filter(Boolean).join(', ')}</span></p>}
                </div>
                <span className="activity-log-at">{new Date(x.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                {x.u.status === 'skipped' && <button className="btn sm" onClick={() => restore(x.u)}>Bring back</button>}
                {/* 9 Nov 2026: an approved change undoes in 1 click here; once undone, the row says so. */}
                {x.u.status === 'applied' && x.u.kind === 'crm' && (x.u.undoneAt ? <span className="activity-log-at">Undone</span>
                  : x.u.canUndo && <button className="btn sm" onClick={() => undo(x.u)}>Undo</button>)}
              </li>) : (
              <li key={x.d.id} className="activity-log-row">
                <span className={'activity-log-icon ' + (x.d.status === 'sent' ? 'applied' : 'skipped')}><Icon name={x.d.status === 'sent' ? 'send' : 'x'} /></span>
                <div className="grow min-width-0"><p className="activity-log-line"><b>You</b> {x.d.status === 'sent' ? 'sent' : 'rejected'} the email <b>{x.d.subject || 'No subject'}</b>{x.d.toAddress ? <> to {x.d.toAddress}</> : null}</p></div>
                <span className="activity-log-at">{new Date(x.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
              </li>))}</ul>
          </section>
        ))}
      </div>
    </>
  )
}
