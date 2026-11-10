/* Connect first, then sync (Proposed, 19 Oct 2026). Changes the earlier rule "apps are asked for only when a job needs one" for
   a brand-new workspace: Home now opens on the 2 connections that make Raya useful (Google and the CRM), and each one syncs right
   away, 1 after another, with live counts. Jobs still ask for any other app when they need it.
   - SyncDriver: ticks the running sync (sync.js tickSync). Mounted once in App.jsx. Nothing ticks when nothing is syncing.
   - SyncToast: top right while syncing, like a system notice: the app, the account, and what it is processing now. Closing it hides
     the toast only; the sync carries on and Home still shows it.
   - ConnectFirst: on Home for a workspace with no email and no CRM connected. Connect opens the usual connect sheet.
   - SyncPanel: on Home while anything syncs: "Syncing (34%)", 1 row per app, each kind with its count. */
import { useEffect, useRef } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Logo, Meter } from './ui'
import { activeRun, countOf, nowLine, runsOf, syncPct, syncing } from '../sync'
import { has } from '../connect'
import { PATHS, setupOf } from '../setup'
import '../styles/setup.css'

export function SyncDriver() {
  const { state, dispatch, notify } = useStore()
  const on = syncing(state), was = useRef(on)
  useEffect(() => { if (!on) return; const t = setInterval(() => dispatch({ type: 'syncTick' }), 260); return () => clearInterval(t) }, [on])
  // When the last sync finishes: 1 line saying what came in, from the counts the runs just walked.
  useEffect(() => {
    if (was.current && !on) {
      const items = runsOf(state).flatMap(r => r.items).filter(i => !/matched/.test(i.label))
      notify('Sync done. ' + items.map(i => countOf(i, i.total).replace(' processed', '').replace(' read', '')).join(', ') + '.')
    }
    was.current = on
  }, [on])
  return null
}

export function SyncToast() {
  const { state, dispatch } = useStore()
  const r = activeRun(state) || runsOf(state).find(x => x.status === 'queued')
  if (!r || state.sync?.hidden) return null
  return (
    <div className="sync-toast" role="status" aria-live="polite">
      <span className="sync-spin" aria-hidden="true" />
      <div className="grow min-width-0"><b>Syncing {r.app}</b><span className="truncate">{r.account}</span><small>{r.status === 'queued' ? 'Starts next' : nowLine(r)}</small></div>
      <button className="icon-button sm" aria-label="Hide sync notice" onClick={() => dispatch({ type: 'syncHide' })}><Icon name="x" /></button>
    </div>
  )
}

const CONNECT = [
  { need: 'email', app: 'Google Workspace', title: 'Google: Gmail and Calendar', why: 'Who you talk to, and what is on your calendar.' },
  { need: 'crm', app: null, title: 'Your CRM', why: 'Your accounts, contacts and deals. Salesforce, HubSpot and others.' },
]
/* What do you use today? (21 Oct 2026, docs/mvp-data-onboarding.md: Raya is the CRM). A new workspace picks its starting state first.
   No CRM yet (S1) opens the inbox-first setup (#/setup). A simple or a heavy CRM (S2, S3) keeps the 2 connections below: Google, then the
   CRM to import from. While S1 setup is unfinished, Home shows 1 line to continue it. */
export function ConnectFirst() {
  const { state, openConnect, dispatch, go } = useStore()
  const setup = setupOf(state)
  if (setup?.path === 's1') return setup.doneAt ? null : <div className="home-setup-line"><span className="home-setup-icon"><Icon name="checklist" /></span><span className="grow min-width-0">Finish setting up your CRM. Step {setup.step || 1} of 4.</span><button className="btn sm" onClick={() => go('/setup')}>Continue</button></div>
  if (state.sync?.skipped || (has(state, 'email') && has(state, 'crm'))) return null
  if (!setup && !has(state, 'email') && !has(state, 'crm')) return (
    <section className="card connection-list" aria-label="What do you use today">
      <h2 className="connection-list-heading">What do you use today?</h2>
      <p className="small muted">Raya sets up your CRM from where you are.</p>
      <ul className="setup-path">{PATHS.map(p => (
        <li key={p.id}><button onClick={() => { dispatch({ type: 'set', key: 'setup', value: { path: p.id, step: 1 } }); if (p.id === 's1') go('/setup') }}>
          <Icon name={p.icon} /><span className="grow min-width-0"><b>{p.title}</b><small>{p.sub}</small></span><Icon name="right" /></button></li>
      ))}</ul>
      <button className="link-button small" onClick={() => dispatch({ type: 'set', key: 'sync', value: { ...(state.sync || {}), skipped: true } })}>Skip for now. Raya asks when a job needs an app.</button>
    </section>
  )
  if (has(state, 'email') || has(state, 'crm')) {
    // Halfway: 1 is connected. Offer the other, quietly.
    const left = CONNECT.find(c => !has(state, c.need))
    return <div className="home-setup-line"><span className="home-setup-icon"><Icon name="connectors" /></span><span className="grow min-width-0">Connect {left.need === 'crm' ? 'your CRM' : 'Google'} so Raya sees the whole picture.</span>
      <button className="btn sm" onClick={() => openConnect({ need: left.need, app: left.app || undefined, reason: left.why })}>Connect</button></div>
  }
  return (
    <section className="card connection-list" aria-label="Connect your tools">
      <h2 className="connection-list-heading">Start by connecting your tools</h2>
      <p className="small muted">Raya reads them to learn your companies, people and meetings. It syncs them 1 by 1 and shows you what it finds. Nothing is sent or changed.</p>
      <div className="connection-list-items">{CONNECT.map(c => (
        <div key={c.need} className="connection-list-row row gap12">
          {c.app ? <Logo name={c.app} size={32} /> : <span className="connection-list-icon"><Icon name="accounts" /></span>}
          <span className="grow min-width-0"><b>{c.title}</b><small className="muted">{c.why}</small></span>
          <button className="btn primary sm" onClick={() => openConnect({ need: c.need, app: c.app || undefined, reason: c.why })}>Connect</button>
        </div>
      ))}</div>
      <button className="link-button small" onClick={() => dispatch({ type: 'set', key: 'sync', value: { ...(state.sync || {}), skipped: true } })}>Skip for now. Raya asks when a job needs an app.</button>
    </section>
  )
}

export function SyncPanel() {
  const { state } = useStore()
  const runs = runsOf(state)
  if (!runs.length || !syncing(state)) return null
  const pct = syncPct(state)
  return (
    <section className="card side-panel" aria-label="Syncing">
      <div className="row gap8"><b>Syncing ({pct}%)</b><span className="grow" /><small className="muted">You can keep working.</small></div>
      <Meter value={pct} label="Sync progress" />
      <ul className="sync-panel-list">{runs.map(r => (
        <li key={r.id} className="row top gap12">
          <Logo name={r.app} size={24} />
          <div className="grow min-width-0"><b className="small">{r.app}</b> <span className={'small ' + (r.status === 'done' ? 'ok' : 'muted')}>{r.status === 'done' ? 'Done' : r.status === 'running' ? 'Syncing' : 'Next'}</span>
            <p className="small muted">{r.items.map(i => i.done < i.total ? `${i.done.toLocaleString('en-US')} of ${countOf(i, i.total)}` : countOf(i)).join(' · ')}</p></div>
        </li>
      ))}</ul>
    </section>
  )
}
