/* First sync after connecting (Proposed, 19 Oct 2026, after the reference Mothi shared: a "Syncing" toast with live counts and
   a progress state on Home). Connecting an app queues a sync. Syncs run 1 at a time, in the order the apps were connected, and
   each walks its data 1 kind after another: emails, then contacts matched; calendar events; accounts, contacts, then deals.
   Counts are the seed data's real sizes (data.js), never invented. The pace is the prototype's (SyncDriver in App.jsx ticks it),
   not a measurement of a real sync.
   state.sync = { runs: [{ id, app, account, items: [{ k, label, total, done }], status: 'queued' | 'running' | 'done', at, doneAt }], hidden } */
import { ACCOUNTS, CAL_EVENTS, CONTACTS, EMAIL_MESSAGES, INBOX_THREADS, MEETINGS, OPPORTUNITIES } from './data'
import { needsOf } from './connect'

const KINDS = {
  email: () => [['emails', 'emails read', EMAIL_MESSAGES.length + INBOX_THREADS.length, 'email read'], ['matched', 'contacts matched', CONTACTS.filter(p => p.raya?.emailVerified).length, 'contact matched']],
  calendar: () => [['events', 'calendar events processed', MEETINGS.length + CAL_EVENTS.length, 'calendar event processed']],
  crm: () => [['accounts', 'accounts', ACCOUNTS.length, 'account'], ['contacts', 'contacts', CONTACTS.length, 'contact'], ['deals', 'deals', OPPORTUNITIES.length, 'deal']],
}
// '1 deal', '7 emails read'. Runs saved before the singular was added fall back to the plural.
export const countOf = (i, n = i.done) => `${n.toLocaleString('en-US')} ${n === 1 && i.one ? i.one : i.label}`
// What a sync for this app walks through. An app that covers email and calendar (Google Workspace) does both, email first.
export const syncItems = app => needsOf(app).filter(n => KINDS[n]).flatMap(n => KINDS[n]().map(([k, label, total, one]) => ({ k: n + ':' + k, label, one, total, done: 0 })))
export const syncs = app => syncItems(app).length > 0

export const runsOf = s => s?.sync?.runs || []
export const activeRun = s => runsOf(s).find(r => r.status === 'running') || null
export const syncing = s => runsOf(s).some(r => r.status !== 'done')
// Overall progress across every run not yet acknowledged, 0 to 100.
export function syncPct(s) {
  const items = runsOf(s).flatMap(r => r.items), total = items.reduce((a, i) => a + i.total, 0)
  return total ? Math.floor(items.reduce((a, i) => a + i.done, 0) * 100 / total) : 100
}
// The line the toast shows: the item being worked on, '139 calendar events processed'.
export function nowLine(r) {
  if (!r) return ''
  const it = r.items.find(i => i.done < i.total) || r.items[r.items.length - 1]
  return it ? countOf(it) : ''
}

// Reducer helpers (store.jsx). queue: add a run for an app that syncs. tick: move the running run on by 1 step, start the next.
export function queueSync(s, app, account) {
  if (!syncs(app) || runsOf(s).some(r => r.app === app && r.status !== 'done')) return s
  const run = { id: 'syn_' + Date.now().toString(36) + app.length, app, account, items: syncItems(app), status: 'queued', at: new Date().toISOString(), doneAt: null }
  // A new batch starts clean once everything before it finished, so the % is about what is syncing now.
  return { ...s, sync: { ...(s.sync || {}), hidden: false, runs: [...(syncing(s) ? runsOf(s) : []), run] } }
}
export function tickSync(s) {
  const runs = runsOf(s)
  let cur = runs.find(r => r.status === 'running')
  if (!cur) { const next = runs.find(r => r.status === 'queued'); if (!next) return s; cur = { ...next, status: 'running' } }
  // About 12 steps per kind, so a small seed still reads as progress and a large one does not take forever.
  const items = cur.items.map(i => ({ ...i }))
  const it = items.find(i => i.done < i.total)
  if (it) it.done = Math.min(it.total, it.done + Math.max(1, Math.ceil(it.total / 12)))
  const finished = items.every(i => i.done >= i.total)
  const run = { ...cur, items, status: finished ? 'done' : 'running', doneAt: finished ? new Date().toISOString() : null }
  return { ...s, sync: { ...(s.sync || {}), runs: runs.map(r => r.id === run.id ? run : r) } }
}
