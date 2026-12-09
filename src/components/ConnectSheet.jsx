import { flags } from '../app/flags'
import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { APPS, CONSENT, NEEDS, TEMPLATES } from '../data'
import { useStore } from '../store'
import Face, { LogoDot } from './Face'
import { jobName, mateOf } from '../teammates'
import { agentsUsing, briefLoses, holdsNeed, missingNeeds, needsOf, needWord, peerOf, runnable, sharedNeed, syncResult } from '../connect'
import { syncItems, syncs } from '../sync'
import { namesList } from '../outbound'
import { GOOGLE_APPS, GOOGLE_NOTE, SCOPE_LOGO, scopesOf } from '../account'
import { memoryItems, sourcesOfApp } from '../memory'
import { fmtDay, rel } from '../time'
import { Logo, Modal, Toggle, Segmented } from './ui'
import { ToolRow } from './OutboundRun'
// Salesforce is connected once per workspace by an admin (Proposed, admin.js). Members ask their admin instead.
import { isAdmin } from '../admin'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'
const SF_TRUST = 'Raya runs as your integration user. It only reads the objects and fields you allow. Every write needs approval and is logged.'

/* 1 connect flow for every entry point: why > replace (pick-1 groups) > consent > sync > result.
   Opened through openConnect(req) in the store and rendered once in App.jsx. */

const SIM = [['connected', 'Allow'], ['admin', 'Admin approval needed'], ['cancelled', 'Cancelled'], ['failed', 'Fails']]
// Plan B: a simulated failure carries a one-line reason the asking step shows.
const FAIL_REASON = app => `${app} did not respond. Nothing was shared.`
const STEP_MS = 600, HOLD_MS = 300
// The Connectors chips. 'running' is green here: Connected is a done state. Agent chips use StatusChip (Agents.jsx), where running is blue.
// Waiting on admin and Needs reconnecting both need a human, so both are yellow ('paused').
// 'Deal Manager (Deal Update)': a job named with its teammate first.
const jobOf = state => a => `${mateOf(state, a).name} (${jobName(a)})`
export const STATUS = { connected: ['running', 'Connected'], admin: ['paused', 'Waiting on admin'], expired: ['paused', 'Needs reconnecting'] }

export function ConnectSheet({ req, onClose }) {
  const { state, dispatch, getState, go, notify, track } = useStore()
  const need = req.need, N = NEEDS[need]
  const trigger = useRef(document.activeElement)
  const reconnect = req.mode === 'reconnect'
  const email = state.user.Email
  const [app, setApp] = useState(req.app || null)
  const [peer, setPeer] = useState(() => req.app ? peerOf(state, req.app) : null)
  const [step, setStep] = useState(() => !req.app ? 'why' : peer ? 'replace' : 'consent')
  const [sim, setSim] = useState('connected')
  const [phase, setPhase] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const [before] = useState(() => runnable(state))

  // Consent covers every need the app serves, whichever need asked for it: Outlook opened for calendar still reads and sends email.
  const consent = app ? consentFor(app) : null
  const ev = { app, need, job: req.job }

  // Pick an app: a connected peer in a pick-1 group asks to replace it first.
  const choose = name => { const p = peerOf(getState(), name); setApp(name); setPeer(p); setSim('connected'); setStep(p ? 'replace' : 'consent') }

  const decide = result => {
    if (result === 'connected') { setPhase(0); setStep('sync'); return }
    dispatch({ type: 'connectResult', name: app, outcome: result, replace: peer, ...(result === 'failed' ? { reason: FAIL_REASON(app) } : {}) })
    track(result === 'admin' ? 'connect_admin_pending' : result === 'failed' ? 'connect_failed' : 'connect_cancelled', ev)
    setOutcome(result); setStep('result')
  }

  // Sync: 2 rows, STEP_MS each, then both read Done for HOLD_MS before the result. Closing the sheet clears the timer, so nothing connects.
  useEffect(() => {
    if (step !== 'sync') return
    if (phase < 2) { const t = setTimeout(() => setPhase(p => p + 1), STEP_MS); return () => clearTimeout(t) }
    const t = setTimeout(() => {
      dispatch({ type: 'connectResult', name: app, outcome: 'connected', replace: peer })
      track(reconnect ? 'reconnect' : 'connect_success', ev)
      // From onboarding (seventh session): the thread's own card turns green with the app's logo, so no second "connected" dialog.
      if (req.origin === 'onboarding') { onClose(); return req.onDone?.(app) }
      setOutcome('connected'); setStep('result')
    }, HOLD_MS)
    return () => clearTimeout(t)
  }, [step, phase])

  const copyRequest = () => {
    const c = consent
    const text = `Please approve Raya for ${app}. Raya can read: ${c.read} Raya can write: ${c.write} Raya never: ${c.never} Requested by ${email}.`
    try { navigator.clipboard?.writeText(text)?.catch?.(() => {}) } catch {}
    notify('Request copied. Copying is simulated.')
  }
  const done = () => { onClose(); req.onDone?.(app) }
  const fallback = () => { onClose(); req.fallback.onClick() }

  const needLabel = needWord(need)
  const target = flags.shell && app ? app : /^(a|an) /i.test(needLabel) ? needLabel : `your ${needLabel}`
  const title = (!req.firstRun || step === 'why' ? req.title : null) || (reconnect && app ? `Reconnect ${app}` : `Connect ${target}`)
  const other = app && N.apps.find(a => a !== app && state.conn[a]?.status !== 'connected')
  // A CRM makes dozens of jobs ready to start: the count, then 2 by name.
  const unlocked = runnable(state).filter(id => !before.includes(id)).map(id => TEMPLATES.find(t => t.id === id).title)
  const count = unlocked.length, unlockedLine = `Ready to start: ${count} ${count === 1 ? 'job' : 'jobs'}, ${count > 2 ? 'like ' : ''}${unlocked.slice(0, 2).join(' and ')}.`

  let body = null, foot = null
  if (step === 'why') {
    body = <>
      <p>{req.reason}</p>
      <div className="sheet-apps">{N.apps.map(n => { const st = STATUS[state.conn[n]?.status]; return (
        <div key={n} className="sheet-app row gap12">
          <LogoDot name={n} size={36} state={st ? (st[0] === 'running' ? 'connected' : 'attention') : null} words={st ? `${n}: ${st[1]}` : undefined} />
          <span className="grow min-width-0"><b>{n}</b><small className="muted clamp2">{APPS.find(a => a.name === n)?.line}</small></span>
          {state.conn[n]?.status !== 'connected' && <button className="btn primary" onClick={() => choose(n)}>Connect</button>}
        </div>
      ) })}</div>
    </>
    foot = <button className="btn" onClick={onClose}>Not now</button>
  } else if (step === 'replace') {
    const word = needWord(sharedNeed(app, peer))
    // A job that needs the peer itself (Salesforce Admin needs Salesforce) cannot switch. It pauses until the peer is back.
    const solo = state.agents.filter(a => (a.needs || []).some(n => NEEDS[n]?.tab === false && NEEDS[n].apps.includes(peer)))
    body = <>
      <div className="row gap8"><Logo name={peer} size={36} /><Icon name="arrowR" className="faint" /><Logo name={app} size={36} /></div>
      <p className="mt16"><b>Raya uses 1 {word} app at a time. Replace {peer} with {app}?</b></p>
      <p className="muted mt8">Agents that use {word} switch to {app}.{app === 'Google Workspace' && state.conn['Google Calendar'] ? ' It covers your calendar too, so Google Calendar folds into it.' : ''}</p>
      {solo.length > 0 && <p className="muted mt8">{solo.map(jobOf(state)).join(', ')} {solo.length === 1 ? 'needs' : 'need'} {peer} and {solo.length === 1 ? 'pauses' : 'pause'} until it is back.</p>}
    </>
    foot = <><button className="btn" onClick={() => req.app ? onClose() : setStep('why')}>Cancel</button><button className="btn primary" onClick={() => setStep('consent')}>Replace</button></>
  } else if (step === 'consent' && app === 'Salesforce' && !isAdmin(state)) {
    body = <>
      <div className="row gap12"><Logo name={app} size={36} /><span className="grow min-width-0"><b>{app}</b><small className="muted">Your admin connects it for the whole team</small></span></div>
      <p className="mt16">Reps never connect Salesforce themselves. Your admin connects it once, as the team's integration user. Ask them, and it shows as connected for you too.</p>
    </>
    foot = <><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => { dispatch({ type: 'admAsk', app }); track('connect_admin_asked', ev); setOutcome('asked'); setStep('result') }}>Ask your admin to connect</button></>
  } else if (step === 'consent') {
    const c = consent
    body = <>
      <div className="row gap12">
        <Logo name={app} size={36} />
        <span className="grow min-width-0"><b>{app}</b><small className="muted">Signed in as {email}</small></span>
      </div>
      {reconnect
        ? <p className="mt16">Sign in to {app} again. Raya keeps the same permissions.</p>
        : <dl className="key-value key-value-box">
            <dt>Raya can read</dt><dd>{c.read}</dd>
            <dt>Raya can write</dt><dd>{c.write}</dd>
            <dt>Raya never</dt><dd>{c.never}</dd>
          </dl>}
      {GOOGLE_APPS.includes(app) && <p className="google-note row gap6 mt12"><Icon name="info" />{GOOGLE_NOTE}</p>}
      {app === 'Salesforce' && <p className="small muted row top gap6 mt12"><Icon name="info" />{SF_TRUST} You connect it once for the whole team.</p>}
      {(!req.firstRun || (import.meta.env.DEV && new URLSearchParams(location.search).has('raya-dev'))) && <div className="row gap8 sheet-sim">
        <span className="small muted">Simulate:</span>
        <Segmented size="sm" label="Simulated sign-in outcome" value={sim} onChange={setSim} opts={SIM.map(([v, l]) => ({ id: v, label: l }))} />
      </div>}
    </>
    foot = <><button className="btn" onClick={() => decide('cancelled')}>Cancel</button><button className="btn primary" onClick={() => decide(sim)}>{reconnect ? 'Reconnect' : 'Allow access'}</button></>
  } else if (step === 'sync') {
    // The run grammar (OutboundRun.jsx ToolRow): the next row waits with a faint ring, a running row has a blue dot, a done row a green check.
    body = <div className="tool-call tool-call-steps sheet-sync" role="status"><div className="tool-call-rows">
      <ToolRow ic={<Logo name={app} size={16} />} name={`Connecting ${app}`} t={phase} startAt={0} doneAt={1} wait="Waiting" />
      <ToolRow ic="sync" name="Importing" t={phase} startAt={1} doneAt={2} wait="Waiting" />
    </div></div>
  } else if (outcome === 'connected') {
    body = <>
      <div className="row gap12"><span className="sheet-icon"><Icon name="checkCircle" /></span><b>{reconnect ? `${app} reconnected.` : `${app} connected as ${email}.`}</b></div>
      {/* An app with a first sync (sync.js) is still syncing here, so say what is coming, not what was found. The others report at once. */}
      {syncs(app) ? <p className="small mt16 row gap6"><Icon name="refresh" />Syncing now: {namesList(syncItems(app).map(i => i.label.replace(/ (processed|read|matched)$/, '')))}. Follow it on Home, or keep working.</p>
        : syncResult(app).length > 0 && <ul className="checks mt16">{syncResult(app).map(l => <li key={l}><Icon name="check" />{l}</li>)}</ul>}
      {/* Explore jobs only when the connect was not part of another flow, so it never skips req.onDone. */}
      {!req.firstRun && count > 0 && <p className="mt16 sheet-ready">{unlockedLine}{!req.onDone && <> <button className="link-button" onClick={() => { onClose(); go('/agents/explore') }}>Explore jobs</button></>}</p>}
    </>
    foot = <button className="btn primary" onClick={done}>{req.doneLabel || 'Done'}</button>
  } else if (outcome === 'asked') {
    body = <>
      <div className="row gap12"><span className="sheet-icon admin"><Icon name="hourglass" /></span><b>Asked your admin to connect {app}.</b></div>
      <p className="muted mt12">Nothing was shared. Waiting on your admin.</p>
    </>
    foot = <button className="btn primary" onClick={onClose}>Done</button>
  } else if (outcome === 'admin') {
    body = <>
      <div className="row gap12"><span className="sheet-icon admin"><Icon name="hourglass" /></span><b>Your {app} admin needs to approve Raya.</b></div>
      <p className="muted mt12">Nothing was shared. Waiting on your admin.</p>
    </>
    foot = <><button className="btn primary" onClick={copyRequest}><Icon name="copy" />Copy request for your admin</button>{req.fallback && <button className="btn" onClick={fallback}>{req.fallback.label}</button>}<button className="btn" onClick={onClose}>Close</button></>
  } else {
    body = <>
      <div className="row gap12"><span className="sheet-icon off"><Icon name="x" /></span><b>{app} was not connected.</b></div>
      <p className="muted mt12">{outcome === 'failed' ? FAIL_REASON(app) : `You closed the ${app} sign-in. Nothing was shared.`}</p>
    </>
    foot = <><button className="btn primary" onClick={() => { setSim('connected'); setStep('consent') }}>Try again</button>{other && <button className="btn" onClick={() => choose(other)}>Use {other} instead</button>}<button className="btn" onClick={onClose}>Not now</button></>
  }

  if (req.firstRun) {
    const retry = () => { setSim('connected'); setStep('consent') }
    const waiting = step === 'result' && outcome === 'admin'
    const cancelled = step === 'result' && (outcome === 'cancelled' || outcome === 'failed')
    const action = step === 'consent' && !(app === 'Salesforce' && !isAdmin(state)) ? <>
      <Button type="button" variant="tonal" theme="neutral" onClick={() => decide('cancelled')}>Cancel</Button>
      <Button type="button" onClick={() => decide(sim)}>Allow access</Button>
    </> : waiting || cancelled ? <>
      {req.fallback && <Button type="button" variant="tonal" theme="neutral" onClick={fallback}>{req.fallback.label}</Button>}
      <Button type="button" onClick={waiting ? copyRequest : retry}>{waiting ? 'Copy request' : 'Try again'}</Button>
    </> : step === 'result' && outcome === 'connected' ? <Button type="button" onClick={done}>{req.doneLabel || 'Done'}</Button>
      : foot
    return (
      <Dialog open onOpenChange={open => { if (!open) onClose() }}>
        <DialogContent className="raya-first-consent"
          onCloseAutoFocus={event => { if (trigger.current?.isConnected) { event.preventDefault(); trigger.current.focus() } }}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Preview connection. No information leaves this browser.</DialogDescription>
          </DialogHeader>
          <div className="raya-first-consent-body" data-slot="dialog-body">
            {body}
            {step === 'why' && req.need === 'crm' && <Button type="button" variant="ghost" onClick={() => { onClose(); go('/import?object=deal') }}>Import a spreadsheet</Button>}
          </div>
          {action && <DialogFooter>{action}</DialogFooter>}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Modal title={title} onClose={onClose} size="medium" foot={<><span className="grow" /><span className="modal-actions">{foot}</span></>}>
      {body}
    </Modal>
  )
}

/* What a connection lets Raya do, merged across the app's needs (Outlook is email and calendar).
   A CRM with write-back on writes what you approve: notes, tasks, deal updates and the leads an approved outbound batch emailed. */
const WRITE_BACK = 'Notes, tasks and the updates you approve: deal stage, close date, contact roles and new leads.'
// Only needs with a CONSENT entry: a single-app need (HubSpot for HubSpot Admin) has none, so HubSpot shows the CRM consent once.
export function consentFor(app, c) {
  const ns = needsOf(app).filter(n => CONSENT[n])
  const pick = k => { const v = [...new Set(ns.map(n => CONSENT[n][k]))]; return (v.length > 1 ? v.filter(x => x !== 'Nothing.') : v).join(' ') }
  return { read: pick('read'), write: ns.includes('crm') && c?.writeBack ? WRITE_BACK : pick('write'), never: pick('never') }
}

/* App drawer, the Manage panel (Proposed): who Raya is connected as, what it can see, which teammates use it, accounts, and a quiet way out.
   Order (14 Oct 2026): status line, What Raya can see (scope chips), what it can write and never does, Accounts (Add account),
   then Disconnect as a quiet danger text button at the bottom. Disconnect opens the confirm with forget or keep. */
export function AppDrawer({ name, onClose }) {
  const { state, dispatch, notify, track, openConnect } = useStore()
  const [leaving, setLeaving] = useState(false)
  const c = state.conn[name], st = c?.status
  // Disconnected (here or elsewhere): nothing left to manage.
  useEffect(() => { if (!c) onClose() }, [c])
  if (!c) return null
  if (leaving) return <DisconnectConfirm name={name} onClose={() => setLeaving(false)} />
  const chip = STATUS[st], k = consentFor(name, c), using = agentsUsing(state, name), first = syncResult(name)[0] || ''
  // Morning brief sections (and delivery channels) this app feeds, once a brief exists.
  const brief = state.brief?.issuedAt ? briefLoses(state, name) : []
  const sync = () => { dispatch({ type: 'syncNow', name }); notify(`${name} synced. ${first}`.trim()) }
  // adminApprove imports the seed deals for a CRM when there are none yet.
  const approve = () => { dispatch({ type: 'adminApprove', name }); notify(`${name} connected. ${first}`.trim()); track('admin_approved', { app: name }) }
  const reconnect = () => { onClose(); openConnect({ need: needsOf(name)[0], app: name, reason: APPS.find(a => a.name === name)?.desc, mode: 'reconnect' }) }
  const cancelRequest = () => { dispatch({ type: 'disconnect', name }); notify(`${name} request cancelled.`) }
  // CRM write-back: off until allowed here or from Opportunities.
  const setWrite = on => { dispatch({ type: 'writeBack', name, on }); track('write_back', { app: name, on }); notify(`Write-back ${on ? 'on' : 'off'} for ${name}.`) }
  const line = st === 'admin' ? `Waiting on your admin. Requested ${rel(c.requestedAt)}.`
    : st === 'expired' ? `Signed in as ${c.accountEmail} · Stopped syncing on ${fmtDay(c.failedAt)}`
    : `Connected as ${c.accountEmail} · since ${fmtDay(c.connectedAt)} · Last synced ${rel(c.lastSyncAt)}`
  const foot = st === 'admin' ? null : st === 'expired' ? <button className="btn primary" onClick={reconnect}>Reconnect</button>
    : <button className="btn" onClick={sync}><Icon name="sync" />Sync now</button>
  return (
    <Modal onClose={onClose} size="medium"
      title={<div className="row gap12 min-width-0"><LogoDot name={name} size={36} state={chip ? (chip[0] === 'running' ? 'connected' : 'attention') : null} words={chip ? `${name}: ${chip[1]}` : undefined} /><h3 className="truncate">{name}</h3></div>}
      foot={<><span className="grow" /><span className="modal-actions">{foot}<button className={st === 'expired' ? 'btn' : 'btn primary'} onClick={onClose}>Done</button></span></>}>
      <p className="muted">{line}</p>
      {st === 'expired' && <p className="mt8">New data from {name} is not reaching Raya. Sign in again to resume.</p>}
      <h4 className="drawer-heading">What Raya can see</h4>
      <span className="row gap6 wrap scope-chips" aria-label={name + ' scopes'}>{scopesOf(name).map(x => <span key={x} className="chip">{name === 'Google Workspace' && SCOPE_LOGO[x] && <Logo name={SCOPE_LOGO[x]} size={14} />}{x}</span>)}</span>
      <dl className="key-value key-value-box">
        <dt>Raya can write</dt><dd>{k.write}</dd>
        <dt>Raya never</dt><dd>{k.never}</dd>
      </dl>
      {GOOGLE_APPS.includes(name) && <p className="google-note row gap6 mt8"><Icon name="info" />{GOOGLE_NOTE}</p>}
      {st === 'connected' && needsOf(name).includes('crm') && <label className="row gap12 drawer-write mt16">
        <span className="grow min-width-0"><b>Write-back: {c.writeBack ? 'On' : 'Off'}</b><small className="muted">{c.writeBack ? `Raya writes notes, tasks and the updates you approve to ${name}.` : `Raya only reads ${name}.`}</small></span>
        <Toggle on={!!c.writeBack} label={'Write-back to ' + name} onChange={() => setWrite(!c.writeBack)} />
      </label>}
      <p className="mt16">{using.length ? <><b>Used by:</b> {using.map(jobOf(state)).join(', ')}</> : `No agents use ${name} yet.`}</p>
      {brief.length > 0 && <p className="mt8"><b>Morning brief:</b> {brief.join(', ')}</p>}
      {st !== 'admin' && <>
        <h4 className="drawer-heading">Accounts</h4>
        <div className="row gap12 wrap">
          <span className="grow min-width-0 truncate">{c.accountEmail}</span>
          <button className="btn" onClick={() => notify(`1 ${name} account per person in this prototype.`)}><Icon name="plus" />Add account</button>
        </div>
      </>}
      {/* Only an Admin (or the prototype's role switcher viewing as Admin) can stand in for the admin. A Member waits (VQA 15 Oct 2026). */}
      {(st === 'connected' || (st === 'admin' && isAdmin(state))) && <div className="row gap12 wrap drawer-demo">
        {st === 'connected' && <button className="link-button" onClick={() => dispatch({ type: 'expire', name })}>Simulate expired token</button>}
        {st === 'admin' && <button className="link-button" onClick={approve}>Simulate admin approval</button>}
      </div>}
      <div className="drawer-end">
        {st === 'admin' ? <button className="drawer-quiet" onClick={cancelRequest}>Cancel request</button>
          : <button className="drawer-quiet danger" onClick={() => setLeaving(true)}>Disconnect {name}</button>}
      </div>
    </Modal>
  )
}

/* Disconnect confirm (Proposed): names what stops before anything does. What the app taught Raya (its Vault items) is forgotten by
   default; 'Keep what it learned' keeps them (after the earlier live app's disconnect dialog). Also opened by /disconnect <app> in chat. */
export function DisconnectConfirm({ name, onClose }) {
  const { state, dispatch, notify, track } = useStore()
  const [removeDeals, setRemoveDeals] = useState(false)
  const [keep, setKeep] = useState(false)
  const ns = needsOf(name), conn = { ...state.conn }; delete conn[name]
  // Jobs that lose a need without this app. They pause until it is reconnected.
  const using = agentsUsing(state, name), paused = using.filter(a => missingNeeds({ ...state, conn }, a.needs).length > 0), n = paused.length, one = n === 1
  const crm = ns.includes('crm') && state.conn[name]?.status !== 'admin', deals = state.opps.length
  const brief = state.brief?.issuedAt ? briefLoses(state, name) : []
  // The Vault sources only this app feeds, and how many items they hold now.
  const lost = sourcesOfApp(ns).filter(x => holdsNeed(state, x) && !holdsNeed({ ...state, conn }, x))
  const learned = lost.length ? memoryItems(state).filter(i => lost.includes(i.source)).length : 0
  const confirm = () => {
    dispatch({ type: 'disconnect', name, removeDeals: crm && removeDeals, keep: learned > 0 && keep })
    const mem = learned ? (keep ? ` Raya kept what it learned.` : ` Raya forgot ${learned} ${learned === 1 ? 'thing' : 'things'} it learned.`) : ''
    notify((n ? `${name} disconnected. ${n} ${one ? 'job' : 'jobs'} paused.` : `${name} disconnected.`) + mem)
    track('disconnect', { app: name, paused: n, forgot: learned && !keep ? learned : undefined, kept: learned && keep ? learned : undefined })
    onClose()
  }
  return (
    <Modal title={`Disconnect ${name}?`} onClose={onClose} size="small"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn danger fill" onClick={confirm}>Disconnect</button></span></>}>
      {n ? <>
        <p>{n} {one ? 'job uses' : 'jobs use'} {name}. {one ? 'It pauses' : 'They pause'} until you reconnect:</p>
        <ul className="data-cell-list">{paused.map(a => <li key={a.id} className="row gap8"><Face teammate={mateOf(state, a)} size={24} state="paused" words="pauses" />{jobOf(state)(a)}</li>)}</ul>
      </> : <p>{using.length ? 'No agents pause.' : `No agents use ${name}.`}</p>}
      <p className="mt12">{ns.includes('email') ? 'Drafts stay in Raya. Sent email stays in your inbox.' : crm ? (removeDeals ? `Raya removes ${deals} imported deals.` : 'Imported deals stay in Raya.') : 'Data already in Raya stays.'}</p>
      {brief.length > 0 && <p className="mt12">Your morning brief stops showing: {brief.join(', ')}.</p>}
      {crm && deals > 0 && <label className="row gap8 data-cell-check mt12"><input type="checkbox" checked={removeDeals} onChange={e => setRemoveDeals(e.target.checked)} />{`Also remove ${deals} imported deals`}</label>}
      {learned > 0 && <>
        <p className="mt12">{keep ? `Raya keeps the ${learned} ${learned === 1 ? 'thing' : 'things'} it learned from ${name}. Forget them in the Vault any time.` : `Raya forgets the ${learned} ${learned === 1 ? 'thing' : 'things'} it learned from ${name}.`}</p>
        <label className="row gap8 data-cell-check mt12"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />Keep what it learned</label>
      </>}
    </Modal>
  )
}
