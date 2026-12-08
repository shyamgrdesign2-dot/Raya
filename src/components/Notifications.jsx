/* Notifications (Proposed, 22 Oct 2026, Mothi: "why it's just for approvals, make it for global notifications"). The bell opens 1
   drawer with 2 tabs: Needs you (the approvals, ReviewTable.jsx) and Updates (what happened, nothing to decide). Updates are worked
   out from state every render, never stored: loop runs, finished teammate jobs, connectors that stopped syncing or wait on an admin, the morning
   brief once it is ready, and team threads that finished. Read or unread is 1 timestamp in this browser (SEEN_KEY): opening Updates
   marks everything up to now as read. The bell counts approvals plus unread updates. */
import { useSyncExternalStore } from 'react'
import Icon from '../icons'
import Face from './Face'
import { rel } from '../time'
import { teammateFor, teamPath, jobName } from '../teammates'
import { threadsOf } from '../handoff'

const SEEN_KEY = 'raya_notif_seen'
const WEEK = 7 * 864e5
const subs = new Set()
const readSeen = () => { try { return localStorage.getItem(SEEN_KEY) || '' } catch { return '' } }
export const markUpdatesSeen = () => { try { localStorage.setItem(SEEN_KEY, new Date().toISOString()) } catch {} subs.forEach(f => f()) }
export const useSeen = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, readSeen)

const ms = iso => (iso ? Date.parse(iso) : 0) || 0

// Every update, newest first: { key, at, text, mate?, icon?, tone?, to, act }.
export function feedOf(state) {
  const out = [], now = Date.now()
  for (const [app, c] of Object.entries(state.conn || {})) {
    if (c?.status === 'expired') out.push({ key: 'conn:' + app, at: c.failedAt || c.lastSyncAt || c.connectedAt, icon: 'warn', tone: 'warn',
      text: `${app} stopped syncing. Reconnect it to keep new data coming in.`, to: '/connectors?cat=connected', act: 'Reconnect' })
    else if (c?.status === 'admin') out.push({ key: 'conn:' + app, at: c.requestedAt || c.connectedAt, icon: 'clock',
      text: `${app} is waiting on your admin to approve access.`, to: '/connectors?cat=connected', act: 'Open' })
  }
  if (state.brief?.issuedAt && !state.brief.readAt) out.push({ key: 'brief:' + state.brief.id, at: state.brief.issuedAt, icon: 'spark',
    text: 'Your morning brief is ready.', to: '/brief', act: 'Read' })
  for (const r of state.runs || []) {
    if (r?.kind !== 'job' || r.status !== 'done' || now - ms(r.startedAt || r.createdAt) > WEEK) continue
    const a = (state.agents || []).find(x => x.id === r.agentId)
    if (!a) continue
    const mate = teammateFor(a)
    out.push({ key: 'run:' + r.id, at: r.startedAt || r.createdAt, mate, text: r.output?.headline || `${jobName(a)} finished.`,
      to: mate ? teamPath(mate.id) + '?job=' + a.id : '/agents', act: 'Open' })
  }
  // Loops (loop.js): the latest run of each loop, and a loop that finished.
  for (const c of state.chats || []) {
    const l = c.loop
    if (!l?.lastRunAt || l.runs < 2 || now - ms(l.lastRunAt) > WEEK) continue
    out.push({ key: 'loop:' + c.id + ':' + l.runs, at: l.lastRunAt, icon: 'loop', text: l.status === 'done' ? `${c.title}: loop finished after ${l.runs} runs.` : `${c.title}: run ${l.runs} is in.`, to: '/chat/' + c.id, act: 'Open' })
  }
  for (const t of threadsOf(state)) {
    if (t.status !== 'done') continue
    out.push({ key: 'thr:' + t.id, at: t.doneAt || t.updatedAt || t.createdAt, icon: 'people', text: `${t.title} is done.`, to: '/team-thread/' + t.id, act: 'Open' })
  }
  return out.sort((x, y) => ms(y.at) - ms(x.at))
}
export const unreadOf = (list, seen) => list.filter(u => ms(u.at) > ms(seen)).length

export function UpdatesList({ state, seen, onGo, filter }) {
  const all = feedOf(state)
  const list = filter ? all.filter(filter) : all
  if (all.length && !list.length) return <div className="empty"><h3>Nothing matches</h3><p>Try other words, another type or a wider date range.</p></div>
  if (!list.length) return <div className="empty"><h3>No updates yet</h3><p>Finished jobs, sync problems and your morning brief show up here.</p></div>
  return (
    <ul className="notification-list">
      {list.map(u => (
        <li key={u.key} className={'notification-row' + (ms(u.at) > ms(seen) ? ' unread' : '')}>
          {u.mate ? <Face teammate={u.mate} size={24} dot={false} /> : <span className={'notification-icon' + (u.tone ? ' ' + u.tone : '')}><Icon name={u.icon} /></span>}
          <div className="notification-what">
            <p>{u.mate && <b>{u.mate.name}: </b>}{u.text}</p>
            {u.at && <span className="notification-when">{rel(u.at)}</span>}
          </div>
          <button className="btn sm" onClick={() => onGo(u.to)}>{u.act}</button>
        </li>
      ))}
    </ul>
  )
}
