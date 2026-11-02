import { useEffect, useRef, useState } from 'react'
import { TEAMMATE, mateOf, teamPath, withAlias } from '../teammates'
import Icon from '../icons'
import { ACCOUNTS, DEFAULT_JOBS, JOBS, NEEDS, ROLES } from '../data'
import { useStore } from '../store'
import { Logo } from './ui'
import { deliveryLabel, rel } from '../time'
import { current, firstApproval } from '../metrics'
import { crmReq } from '../jobs'
import { appFor, has, missingNeeds } from '../connect'
import { DemoButton } from './OutboundRun'
import { accountById, accountName } from '../model'

/* Home first run (Proposed). No setup wizard: Home shows 5 jobs Raya can run now, and the only input is the company
   a job runs on. Cards follow the role picked after the first win. Apps are asked for only when a job needs one.
   The 5th, the outbound run, finds and scores with 0 connections and asks for email and calendar on its approval card. */

// focus: a company job id from #/home?job=, sent by the chat's job chips. That card's company field gets focus.
// only: 1 job id (Home shows just that card under the composer for #/home?job=).
export function JobGrid({ focus, only } = {}) {
  const { state } = useStore()
  const order = only ? [only] : ROLES.find(r => r.id === state.role)?.jobs || DEFAULT_JOBS
  return (
    <section className="jobs">
      <div className="job-grid">{order.map(id => JOBS.find(j => j.id === id)).filter(Boolean).map(j => <JobCard key={j.id} job={j} focus={focus === j.id} />)}</div>
    </section>
  )
}

function JobCard({ job, focus }) {
  const { state, runJob, openConnect } = useStore()
  const [q, setQ] = useState('')
  const [pick, setPick] = useState(null)
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const inp = useRef()
  const t = q.trim().toLowerCase()
  const matches = t && !pick ? ACCOUNTS.filter(a => a.Name.toLowerCase().includes(t) || (a.Website || '').includes(t)).slice(0, 5) : []
  const id = 'job-' + job.id
  // pipeline_risk reads the connected CRM, else offers sample deals first.
  const crm = job.needs?.includes('crm') && has(state, 'crm') ? appFor(state, 'crm') : null
  // The outbound run sends with email and books on the calendar: its chip names the apps once both are in, else what it needs.
  // 1 app can serve both (Outlook is email and calendar), so the list is deduped: 'Uses Outlook', 1 logo.
  const outbound = job.id === 'outbound', sendApps = outbound && !missingNeeds(state, ['email', 'calendar']).length ? [...new Set([appFor(state, 'email'), appFor(state, 'calendar')])] : null

  useEffect(() => { if (focus && inp.current) { inp.current.focus(); inp.current.scrollIntoView({ block: 'center', behavior: 'smooth' }) } }, [focus])

  const choose = a => { setPick(a.Id); setQ(a.Name); setOpen(false) }
  // An exact name or domain counts as a pick, so typing 'Helix Data' in full enables Run.
  const type = v => { const x = v.trim().toLowerCase(), exact = ACCOUNTS.find(a => a.Name.toLowerCase() === x || a.Website === x); setQ(v); setPick(exact ? exact.Id : null); setOpen(true); setHi(0) }
  const run = () => { if (job.input && !pick) return; runJob(job.id, job.input ? { whatId: pick } : job.needs ? { source: crm ? 'crm' : 'sample' } : {}) }
  const key = e => {
    if (e.key === 'ArrowDown' && matches.length) { e.preventDefault(); setOpen(true); setHi(i => (i + 1) % matches.length) }
    else if (e.key === 'ArrowUp' && matches.length) { e.preventDefault(); setHi(i => (i - 1 + matches.length) % matches.length) }
    else if (e.key === 'Enter') { e.preventDefault(); if (open && matches[hi]) choose(matches[hi]); else run() }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="card job-card">
      <div className="row gap8"><span className="job-icon"><Icon name={job.icon} /></span><span className="grow" />{job.recommended && <span className="chip rec">Recommended</span>}</div>
      <h3>{job.title}</h3>
      <p className="muted">{job.outcome}</p>
      {crm ? <span className="chip"><Logo name={crm} size={16} />Uses {crm}</span>
        : sendApps ? <span className="chip">{sendApps.map(a => <Logo key={a} name={a} size={16} />)}Uses {sendApps.join(' and ')}</span>
        : <span className={'chip' + (job.needs || outbound ? ' need' : '')}>{(job.needs || outbound) && <Icon name="lock" />}{job.chip}</span>}
      {job.input === 'company' && <div className="job-input">
        <label htmlFor={id + '-q'} className="small muted">{job.inputLabel}</label>
        <div className="agent-card">
          <input ref={inp} id={id + '-q'} className="input" value={q} placeholder="Company name or domain" autoComplete="off"
            role="combobox" aria-expanded={open && matches.length > 0} aria-controls={id + '-list'} aria-autocomplete="list"
            onChange={e => type(e.target.value)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={key} />
          {open && matches.length > 0 && <ul id={id + '-list'} className="agent-card-list" role="listbox">{matches.map((a, i) => (
            <li key={a.Id} role="option" aria-selected={i === hi} className={'row gap8' + (i === hi ? ' on' : '')} onMouseDown={e => e.preventDefault()} onMouseEnter={() => setHi(i)} onClick={() => choose(a)}>
              <span className="favicon">{a.Name[0]}</span><b className="truncate">{a.Name}</b><span className="grow" /><small className="muted truncate">{a.Website}</small>
            </li>
          ))}</ul>}
        </div>
        {t && !pick && !matches.length && <small className="muted">This prototype has sample data for {ACCOUNTS.length} companies. Pick one.</small>}
        <div className="row gap6 wrap">{job.suggest.map(x => <button key={x} className={'chip btnchip' + (pick === x ? ' sel' : '')} onClick={() => choose(accountById(x))}>{accountName(x)}</button>)}</div>
      </div>}
      <div className="row gap8 wrap job-foot">
        {job.needs && !crm
          ? <><button className="btn primary" onClick={run}><Icon name="play" />Try on sample deals</button><button className="btn" onClick={() => openConnect(crmReq(runJob))}>Connect CRM</button></>
          : <button className="btn primary" disabled={!!job.input && !pick} onClick={run}><Icon name="play" />Run</button>}
        {outbound && <DemoButton from="home_job" />}
      </div>
    </div>
  )
}

// The app behind a need and its state: connected, waiting on admin, needs reconnecting, else not connected yet.
function needChip(state, need) {
  const apps = NEEDS[need].apps, find = st => apps.find(a => state.conn[a]?.status === st)
  const on = find('connected'), admin = find('admin'), exp = find('expired')
  if (on) return { app: on, cls: 'on', text: on }
  if (admin) return { app: admin, cls: 'admin', text: `Waiting on ${admin} admin` }
  if (exp) return { app: exp, cls: 'expired', text: `${exp} needs reconnecting` }
  return { app: appFor(state, need), cls: '', text: NEEDS[need].label }
}

function Ring({ n, total }) {
  const r = 14, c = 2 * Math.PI * r
  return <svg className="getting-started-ring" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r={r} /><circle className="on" cx="18" cy="18" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - n / total)} /></svg>
}

/* Getting started (Proposed, redesigned 15 Oct 2026; items synced 16 Oct 2026 to docs/messaging-and-lifecycle.md section 4, steps 3 to 7,
   in that order and in its words): a small pill near the Home composer, '1 of 5 done'. A click opens the list; the pill goes away once
   every item is done, or with Hide. Each item ticks itself from what the user did, never from a click on it. An item that needs an app
   shows that app and its connection state. Shown to a new user from the first visit. User menu > Show getting started brings it back. */
function useGettingStarted() {
  const { state, dispatch, go, openConnect, track } = useStore()
  const seg = current(state.analytics)
  if (state.stage !== 'new' || state.gettingStartedHidden) return null
  const ev = name => seg?.events.find(e => e.name === name)
  const mail = has(state, 'email') ? appFor(state, 'email') : null, cal = has(state, 'calendar') ? appFor(state, 'calendar') : null
  const mine = state.agents.filter(a => a.visibility !== 'shared'), hired = mine[0] ? mateOf(state, mine[0]) : null
  // Met: a teammate suggested a first task, or one ran (a job run, or the first meeting's Do it).
  const metId = Object.keys(state.team || {}).find(id => { const m = state.team[id]?.meet; return m?.task || m?.taskDone })
  const met = metId || ev('agent_first_output') ? (metId ? withAlias(state, TEAMMATE[metId]) : hired) : null
  const approved = firstApproval(seg)
  // Habit: the brief opened, or a return visit, after the first approval.
  const back = approved && seg.events.find(e => (e.name === 'brief_opened' || e.name === 'visit') && Date.parse(e.at) >= Date.parse(approved.at))
  const crm = has(state, 'crm') ? appFor(state, 'crm') : null
  const items = [
    { id: 'connect', title: 'Connect email and calendar', need: mail ? 'email' : cal ? 'calendar' : 'email', done: !!(mail || cal),
      note: mail || cal ? `${[mail, cal].filter(Boolean).filter((x, i, xs) => xs.indexOf(x) === i).join(' and ')} connected.` : 'Most founders start with email and calendar.',
      cta: { label: 'Connect email', on: () => openConnect({ need: 'email', reason: 'Most founders start with email and calendar.' }) } },
    { id: 'hire', title: 'Add your first job', done: !!hired,
      note: hired ? `${hired.name} is on your team.` : 'Hire AI teammates for pipeline, renewals and the CRM.',
      cta: { label: 'Explore jobs', on: () => go('/agents/explore') } },
    { id: 'meet', title: 'Meet your teammate', done: !!met,
      note: met ? `${met.name || 'Your teammate'} has a first task.` : 'Say hi and get a first task. Nothing gets sent, written or changed.',
      cta: hired ? { label: `Meet ${hired.name}`, on: () => go(teamPath(hired.id)) } : { label: 'Explore jobs', on: () => go('/agents/explore') } },
    { id: 'approve', title: 'Approve your first piece of work', done: !!approved,
      note: approved ? `Approved ${rel(approved.at)}.` : 'Agents do the busywork on your deals, accounts and CRM. You approve what goes out.',
      cta: { label: 'Open Review', on: () => go('/review') } },
    { id: 'brief', title: 'Come back to your morning brief', need: 'crm', done: !!back,
      note: back ? `Back ${rel(back.at)}. Next brief: ${deliveryLabel(state.user.raya?.brief?.time)}.` : 'Every morning, your teammates have done overnight work waiting for your approval.',
      cta: crm ? { label: 'Open brief', on: () => go('/brief') }
        : { label: 'Connect CRM', on: () => openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can prepare your morning brief.', job: 'brief', doneLabel: 'Open my brief', onDone: () => go('/brief') }) } },
  ]
  const n = items.filter(x => x.done).length, total = items.length
  const hide = () => { dispatch({ type: 'set', key: 'gettingStartedHidden', value: true }); track('getting_started_hidden', { done: n, total }) }
  return { items, n, total, hide, state }
}

// The pill: a ring and '2 of 6 done'. Open: the list in a panel under it. Esc or a click outside closes it.
export function GettingStarted() {
  const gs = useGettingStarted()
  const [open, setOpen] = useState(false)
  const box = useRef()
  useEffect(() => {
    if (!open) return
    const off = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    const k = e => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('.getting-started-pill')?.focus() } }
    document.addEventListener('mousedown', off); window.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', off); window.removeEventListener('keydown', k) }
  }, [open])
  if (!gs || gs.n === gs.total) return null
  const { items, n, total, hide, state } = gs
  return (
    <div className="getting-started-wrap" ref={box}>
      <button className="getting-started-pill" aria-expanded={open} aria-controls="getting-started-panel" onClick={() => setOpen(o => !o)}>
        <Ring n={n} total={total} /><span>Getting started</span><span className="getting-started-count">{n} of {total} done</span><Icon name="chev" />
      </button>
      {open && <section id="getting-started-panel" className="getting-started-panel" aria-label="Getting started">
        <div className="getting-started-list">{items.map(it => {
          const chip = it.need ? needChip(state, it.need) : null
          return (
            <div key={it.id} className={'getting-started-item row top gap12' + (it.done ? ' done' : '')}>
              <span className="getting-started-check">{it.done && <Icon name="check" />}</span>
              <div className="getting-started-body min-width-0">
                <b>{it.title}</b>
                <small className={it.done ? 'ok' : 'muted'}>{it.note}</small>
                {chip ? <span className={'chip getting-started-need ' + chip.cls}><Logo name={chip.app} size={16} />{chip.text}</span>
                  : it.tag && <span className="chip getting-started-need"><Icon name="globe" />{it.tag}</span>}
              </div>
              {!it.done && it.cta && <button className="btn" onClick={() => { setOpen(false); it.cta.on() }}>{it.cta.label}</button>}
            </div>
          )
        })}</div>
        <div className="row getting-started-foot"><span className="grow" /><button className="btn tertiary" onClick={hide}>Hide getting started</button></div>
      </section>}
    </div>
  )
}
