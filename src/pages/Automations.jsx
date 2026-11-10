/* Automations (Proposed, 22 Oct 2026). Routes: #/automations (list, suggested, kill switch), #/automations/new (describe it or
   build by hand), #/automations/<id> (editor: steps, test, runs, guardrails, versions). Demo data only.
   Matches Lightfield's Automations and Workflows: plain-language steps; triggers schedule, record change, stage change, webhook,
   manual; steps update record, draft email, if/else, wait, AI agent, HTTP request, code; run-as user; Run now; Pause; emails go to
   review. Matches Twenty's versioned workflows: the live version is read-only, edits go to a draft, Publish makes a new version, run
   history with each step's input and output.
   Better: Publish needs a passing dry run (step by step, nothing written, credit cost shown); every record change is a suggestion in
   Approvals unless that field is Auto; guardrails per automation (runs per day, credits per month, fields it may touch, email
   approval locked on); a workspace kill switch that pauses everything at once. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Modal, BlastConfirm, Menu, MoreMenu, Select, Toggle } from '../components/ui'
import { AutoStart } from '../components/AutoStart'
import { OBJECTS, customObjectsList, display, fieldOf, getPath, recordsOf, titleOf } from '../crm'
import { CONTACTS, USERS } from '../data'
import { rel, fmtDate, daysUntil } from '../time'
import {
  TRIGGERS, STEPS, STEP_ORDER, OPS, RUNS_PER_MONTH, creditsPerRun, triggerSummary,
  useAutos, patch, setPausedAll, addAuto, removeAuto, addRun, updateRun, liveDef, defKey, draftFromText,
} from '../data/automations'
import '../styles/crm.css'
import '../styles/automations.css'

const userName = id => USERS.find(u => u.Id === id)?.Name || 'Unassigned'
const STATUS = { live: 'Live', paused: 'Paused', draft: 'Draft' }
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }

export function Automations({ id, query }) {
  if (id === 'new') return <NewAutomation query={query || {}} />
  if (id) return <Editor id={id} />
  return <AutomationList />
}


// Every object in the data model can start an automation (9 Nov 2026): the built-in ones, meetings, then each custom object by name.
const TRIGGER_OBJECTS = () => [...['deal', 'company', 'person', 'lead', 'event', 'attendance'].map(x => [x, OBJECTS[x]?.one?.toLowerCase() || x]), ['meeting', 'meeting'],
  ...customObjectsList().map(o => [o.id, (o.one || o.label).toLowerCase()])]
/* ---------- List ---------- */

function AutomationList() {
  const { go, notify } = useStore()
  const { autos, pausedAll } = useAutos()
  const [confirm, setConfirm] = useState(false)
  const live = autos.filter(a => a.status === 'live')
  const waiting = autos.reduce((n, a) => n + a.waiting, 0)
  const turnOn = tp => { const nid = addAuto({ name: tp.name, object: tp.object, def: tp.def() }); go('/automations/' + nid) }
  const inUse = name => autos.find(a => a.name === name)
  const off = a => a.status === 'paused' || (pausedAll && a.status === 'live')
  const drafts = autos.filter(a => a.status === 'draft')
  // One status per automation, in the order that needs attention first: needs you, running, paused.
  const STATE = { attention: { id: 'attention', label: 'Needs you', rank: 0 }, live: { id: 'live', label: 'Running', rank: 1 }, paused: { id: 'paused', label: 'Paused', rank: 2 } }
  // A draft needs you. Under Pause all, nothing runs, so a live automation reads Paused, even with changes waiting.
  const stateOf = a => a.status === 'draft' ? STATE.attention : off(a) ? STATE.paused : a.waiting > 0 ? STATE.attention : STATE.live
  const rows = autos.map(a => ({ a, state: stateOf(a) })).sort((x, y) => x.state.rank - y.state.rank)
  const act = (a, st) => st.id === 'attention' ? <button className="btn primary sm" onClick={e => { e.stopPropagation(); go('/automations/' + a.id) }}>{a.status === 'draft' ? 'Finish setup' : 'Review'}</button>
    : st.id === 'paused' && !pausedAll ? <button className="btn sm" onClick={e => { e.stopPropagation(); patch(a.id, () => ({ status: 'live' })); notify(`${a.name} resumed.`) }}><Icon name="play" />Resume</button>
    : <button className="btn ghost sm" onClick={e => { e.stopPropagation(); go('/automations/' + a.id) }}>Open</button>
  const summary = [live.length && `${live.length} running`, drafts.length && plural(drafts.length, 'draft'), waiting && `${plural(waiting, 'change')} to review`].filter(Boolean).join(' · ')
  return (
    <div className="automation automation-scroll">
      <div className="page-hero row gap8">
        <div className="grow min-width-0"><h1>Automations</h1>{summary && <p className="automation-summary-line">{summary}</p>}</div>
        <Menu align="right" width={280} items={[
          { label: 'Describe it', sub: 'Say what should happen. Raya writes the steps.', icon: 'spark', onClick: () => go('/automations/new') },
          { label: 'Build by hand', sub: 'Pick a trigger and add each step.', icon: 'edit', onClick: () => go('/automations/' + addAuto({ name: 'Untitled automation', object: 'deal', def: { trigger: { kind: 'manual' }, steps: [] } })) },
          { label: 'Start from a template', sub: 'Ready-made, tested before it goes live.', icon: 'lightbulb', onClick: () => document.querySelector('.auto-start')?.scrollIntoView({ behavior: 'smooth' }) },
        ]} trigger={({ open, toggle }) => <button className="btn primary" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />New automation<Icon name="chev" /></button>} />
        {/* Pause all is the stop switch for every automation (Mothi, 22 Oct 2026: out of the header, into this menu). It still confirms first.
           While paused, Resume all sits in the banner, so the way back is never hidden. */}
        {autos.length > 0 && !pausedAll && <MoreMenu label="More automation actions" items={[{ label: 'Pause all automations', icon: 'pause', onClick: () => setConfirm(true) }]} />}
      </div>
      <div className="automation-body">
        {pausedAll && <div className="automation-banner warn" role="status"><Icon name="warn" /><span className="grow">All automations are paused. Nothing runs until you resume.</span><button className="btn sm" onClick={() => setConfirm(true)}><Icon name="play" />Resume all</button></div>}
        {autos.length > 0 && <section aria-labelledby="au-yours">
          <h2 id="au-yours" className="automation-heading">Your automations <span className="automation-count">{autos.length}</span></h2>
          {/* One list (24 Oct 2026, "don't make users think"). Sorted by what needs you first, then running, then paused. Each row
             says its state in one word and has the one action that state needs. No groups to read through. */}
          <ul className="automation-rows">
            {rows.map(({ a, state: st }) => { const def = a.draft || liveDef(a), trig = TRIGGERS[def.trigger.kind]; return (
              <li key={a.id} className="automation-row" onClick={() => go('/automations/' + a.id)}>
                <span className="automation-icon" aria-hidden="true"><Icon name={trig?.icon || 'bolt'} /></span>
                <span className="automation-row-main">
                  <button className="automation-name" onClick={e => { e.stopPropagation(); go('/automations/' + a.id) }}>{a.name}</button>
                  <span className="automation-meta">{trig?.label || 'Trigger'} · {triggerSummary(def.trigger)}</span>
                </span>
                <span className={'automation-state ' + st.id}><span className="automation-status">{st.label}</span></span>
                <span className="automation-row-last">{a.lastRunAt ? rel(a.lastRunAt) : 'Never run'}</span>
                <span className="automation-row-act">{act(a, st)}</span>
              </li>) })}
          </ul>
        </section>}

        <AutoStart onTurnOn={turnOn} inUse={inUse} onOpen={a => go('/automations/' + a.id)} first={autos.length === 0} />
      </div>
      {confirm && (pausedAll
        ? <BlastConfirm title="Resume all automations" label="Resume all" onClose={() => setConfirm(false)} onConfirm={() => { setPausedAll(false); notify('Automations resumed.') }}
            lines={[{ text: `${plural(live.length, 'live automation')} start running again` }, { text: 'Runs missed while paused do not catch up', sub: 'Schedules pick up at their next time.' }]} />
        : <BlastConfirm title="Pause all automations" label="Pause all" danger onClose={() => setConfirm(false)} onConfirm={() => { setPausedAll(true); notify('All automations paused.') }}
            lines={[{ text: `${plural(live.length, 'live automation')} stop now`, tone: 'warn' }, { text: 'A run in progress stops after its current step' },
              { text: `${plural(waiting, 'change')} in Approvals stay there`, sub: 'Nothing waiting is lost or sent.' }]} />)}
    </div>
  )
}

function StatusPill({ a, pausedAll }) {
  const off = pausedAll && a.status === 'live'
  return <span className={'crm-field-pill automation-status ' + (off ? 'paused' : a.status)}>{off ? 'Paused' : STATUS[a.status]}{a.status !== 'draft' && a.liveV ? ` v${a.liveV}` : ''}{a.draft && a.liveV ? ', draft' : ''}</span>
}

/* ---------- New: describe it or build by hand ---------- */
/* New automation (redesigned 22 Oct 2026; Mothi: "this is bland"). Left: 1 composer card. You describe it, Raya shows what starts it as you
   type, and Draft it writes the steps right under it. Below: ideas grouped by what starts them, each a card with its trigger. Right: how it
   works in 3 steps and what never happens on its own. Build by hand stays in the header. */
const IDEAS = [
  { group: 'After meetings', items: ['After an external meeting, draft a follow-up with the next step', 'When a meeting is booked with a company that has no open deal, suggest one'] },
  { group: 'Deal risk', items: ['Every morning, flag deals closing this month that went quiet', 'When a deal is closed lost, ask the owner why and log the reason'] },
  { group: 'Renewals and stages', items: ['Remind me 120, 90 and 60 days before each renewal', 'When a deal moves to Proposal, draft a recap for the champion'] },
]
function NewAutomation() {
  const { go } = useStore()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState(null)
  const timer = useRef(), box = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const draft = () => { if (!text.trim()) return; setBusy(true); setPlan(null); timer.current = setTimeout(() => { setPlan(draftFromText(text)); setBusy(false) }, 1400) }
  const open = p => go('/automations/' + addAuto(p))
  const pickIdea = x => { setText(x); setPlan(null); box.current?.focus() }
  const guess = text.trim().length > 8 ? draftFromText(text).def.trigger : null
  return (
    <div className="automation automation-scroll">
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/automations')}>Automations</button><Icon name="right" /><span aria-current="page">New</span></nav>
        <button className="btn" onClick={() => open({ name: 'Untitled automation', object: 'deal', def: { trigger: { kind: 'manual' }, steps: [] } })}><Icon name="edit" />Build by hand</button>
      </div>
      <div className="automation-body automation-new">
        <div className="au-new-main">
          <h1 className="automation-new-heading">What should happen on its own?</h1>
          <p className="automation-new-subtitle">Describe it in plain words. Raya writes the steps. You check them, test them, then turn it on.</p>
          <div className={'automation-compose' + (busy ? ' busy' : '')}>
            <label className="sr-only" htmlFor="automation-desc">Describe the automation</label>
            <textarea id="automation-desc" ref={box} rows={3} value={text} onChange={e => { setText(e.target.value); setPlan(null) }} placeholder="When a deal moves to Proposal, draft a recap for the champion"
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) draft() }} />
            <div className="automation-compose-foot">
              {guess ? <span className="automation-guess"><Icon name={TRIGGERS[guess.kind]?.icon} />Starts: {triggerSummary(guess)}</span> : <span className="automation-guess muted">Say when it should start and what it should do.</span>}
              <span className="grow" />
              <kbd className="automation-kbd">⌘ Enter</kbd>
              <button className={'btn' + (plan ? '' : ' primary')} disabled={!text.trim() || busy} onClick={draft}><Icon name="spark" />{plan ? 'Draft again' : 'Draft it'}</button>
            </div>
          </div>
          {busy && <p className="automation-writing" role="status"><span className="automation-pulse" aria-hidden="true" />Writing the steps</p>}
          {plan && (
            <section className="automation-plan" aria-labelledby="automation-plan-heading">
              <span className="automation-plan-key">Draft</span>
              <h2 id="automation-plan-heading" className="automation-plan-heading">{plan.name}</h2>
              <ol className="automation-flow read-only">
                <li className="automation-node trig"><Icon name={TRIGGERS[plan.def.trigger.kind].icon} /><div><b>Trigger</b><span>{triggerSummary(plan.def.trigger)}</span></div></li>
                {plan.def.steps.map((s, i) => <li key={s.id} className="automation-node"><Icon name={STEPS[s.type].icon} /><div><b>{i + 1}. {STEPS[s.type].label}</b><span>{s.text}</span></div></li>)}
              </ol>
              <div className="automation-plan-foot"><span className="automation-hint grow">About {creditsPerRun(plan.def)} credits a run. It starts as a draft.</span><button className="btn" onClick={() => setPlan(null)}>Start over</button><button className="btn primary" onClick={() => open(plan)}>Open in editor</button></div>
            </section>
          )}
          {!plan && !busy && <section className="automation-ideas" aria-labelledby="automation-ideas-heading">
            <h2 id="automation-ideas-heading" className="automation-ideas-heading">Or start from an idea</h2>
            {IDEAS.map(g => (
              <div key={g.group} className="automation-idea-group">
                <h3>{g.group}</h3>
                <div className="automation-idea-grid">{g.items.map(x => { const tr = draftFromText(x).def.trigger; return (
                  <button key={x} className={'automation-idea' + (text === x ? ' on' : '')} onClick={() => pickIdea(x)}>
                    <span className="automation-icon" aria-hidden="true"><Icon name={TRIGGERS[tr.kind]?.icon} /></span>
                    <span className="automation-idea-text"><small>{TRIGGERS[tr.kind]?.label}</small>{x}</span>
                  </button>) })}</div>
              </div>))}
          </section>}
        </div>
        <aside className="automation-new-side" aria-label="How it works">
          <h2>How it works</h2>
          <ol className="automation-how">
            <li><b>Describe it</b><span>When it starts and what it does, in your words.</span></li>
            <li><b>Check the steps</b><span>Raya writes each step. Change any of them.</span></li>
            <li><b>Test, then turn on</b><span>A dry run on a real record first. Nothing runs until you publish.</span></li>
          </ol>
          <h2>Never on its own</h2>
          <ul className="automation-safe">
            <li><Icon name="lock" />Emails wait for your approval</li>
            <li><Icon name="checkCircle" />Record changes go to Approvals</li>
            <li><Icon name="wallet" />Capped at a credit limit you set</li>
          </ul>
        </aside>
      </div>
    </div>
  )
}

/* ---------- Simulation: what a run would do on 1 record ---------- */
const FINDINGS = {
  NextStep: ['Send the forecasting case study by Friday, then book 30 minutes on the rollout plan', 'Share pilot success criteria with the champion by Thursday', 'Confirm the new budget owner before the proposal review'],
  'raya.nextStep': ['Book the renewal call with the champion in the next 2 weeks', 'Send the usage summary before the renewal call'],
}
function ctxOf(state, object, r) {
  const accId = object === 'company' ? r.Id : r.AccountId
  const h = hash(r.Id)
  return {
    name: titleOf(state, object, r.Id), company: accId ? titleOf(state, 'company', accId) : '', owner: userName(r.OwnerId),
    contact: CONTACTS.find(c => c.AccountId === accId)?.Name || 'the main contact',
    openDeals: recordsOf(state, 'deal').filter(d => d.AccountId === accId && !d.IsClosed).length,
    lastContact: 3 + (h % 23), renewalDate: 40 + (h % 100), closedAt: 20 + (h % 90), replied: 'no',
  }
}
function valueFor(state, object, r, key) {
  const c = ctxOf(state, object, r)
  return key in c ? c[key] : getPath(r, key)
}
function check(state, object, r, s) {
  const v = valueFor(state, object, r, s.field), n = Number(s.value)
  if (s.op === 'is empty') return v == null || v === '' || v === 0
  if (s.op === 'is within days') { const d = s.field === 'renewalDate' ? v : daysUntil(v); return d != null && d >= 0 && d <= n }
  if (s.op === 'was more than days ago') return v != null && Number(v) >= n
  if (s.op === 'is not') return String(v ?? '') !== String(s.value)
  return String(v ?? '') === String(s.value)
}
const condText = (object, s) => `${fieldOf(object, s.field)?.label || s.field} ${s.op}${s.op === 'is empty' ? '' : ' ' + s.value}`

function simulate(state, a, def, r) {
  const object = a.object, c = ctxOf(state, object, r), out = []
  let stopped = false, credits = 0
  for (const s of def.steps) {
    const meta = STEPS[s.type]
    if (stopped) { out.push({ s, status: 'skip', title: meta.label, text: 'Skipped. An earlier condition was not met.', input: {}, credits: 0 }); continue }
    let row = { s, status: 'ok', title: meta.label, credits: meta.credits, input: {}, text: '' }
    if (s.type === 'agent') {
      row.input = { record: c.name, reads: (s.inputs || []).join(', ') || 'emails, meetings' }
      row.text = `Read ${plural(2 + hash(r.Id) % 5, 'email')} and ${plural(1 + hash(r.Id) % 3, 'meeting')} for ${c.name}. ${c.contact[0].toUpperCase() + c.contact.slice(1)} last replied ${c.lastContact} days ago. ${FINDINGS.NextStep[hash(r.Id) % 3]}.`
    } else if (s.type === 'update') {
      const f = fieldOf(object, s.field), cur = getPath(r, s.field)
      const to = s.field === 'CloseDate' ? new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10) : s.field === 'Amount' ? Math.round((Number(cur) || 100000) * 1.1)
        : (FINDINGS[s.field] || ['From the AI step'])[hash(r.Id) % (FINDINGS[s.field]?.length || 1)]
      const allowed = a.guardrails.fields.includes(s.field)
      const mode = !allowed ? 'blocked' : f?.autonomy === 'auto' ? 'auto' : 'review'
      row = { ...row, status: allowed ? 'ok' : 'blocked', credits: allowed ? meta.credits : 0, input: { field: f?.label || s.field, current: display(f || {}, cur) || 'Empty' },
        write: { field: f?.label || s.field, from: display(f || {}, cur) || 'Empty', to: display(f || {}, to), mode, key: s.field, raw: to },
        text: !allowed ? `Blocked. ${f?.label || s.field} is not in the fields this automation may change.` : mode === 'auto' ? `${f.label} is set to Auto, so this would be written and logged.` : 'Would wait in Approvals with the words it came from.' }
    } else if (s.type === 'email') {
      row.input = { to: s.to || 'Main contact', subject: s.subject || '' }
      row.email = { to: c.contact, subject: s.subject || 'Following up', body: `Hi ${c.contact === 'the main contact' ? 'there' : c.contact.split(' ')[0]},\n\nThanks for the time on ${c.company || c.name}. ${FINDINGS.NextStep[hash(r.Id) % 3]}.\n\nDoes that still work on your side?\n\n${userName(a.runAs).split(' ')[0]}` }
      row.text = 'Would draft this email. It waits for your approval. Nothing is sent on its own.'
    } else if (s.type === 'branch') {
      const ok = check(state, object, r, s)
      row = { ...row, status: ok ? 'ok' : 'stop', input: { rule: condText(object, s), value: String(valueFor(state, object, r, s.field) ?? 'Empty') }, text: ok ? 'Condition met. Continues.' : 'Condition not met. The run stops here.' }
      if (!ok) stopped = true
    } else if (s.type === 'wait') {
      row.input = { wait: `${s.amount || 1} ${s.unit || 'days'}` }; row.text = `Would wait ${s.amount || 1} ${s.unit || 'days'}. A dry run skips the wait.`
    } else if (s.type === 'create') {
      const name = (s.name || '{Company}, New deal').replace('{Company}', c.company || c.name).replace('{domain}', (c.company || c.name).toLowerCase().replace(/\W+/g, '') + '.com')
      row.input = { type: s.target || 'deal' }; row.write = { field: `New ${s.target || 'deal'}`, from: 'None', to: name, mode: 'review' }; row.text = 'Would wait in Approvals as a new record.'
    } else if (s.type === 'task') {
      row.input = { owner: c.owner, due: `in ${s.due ?? 1} days` }; row.text = `Would add "${s.title || 'Follow up'}" to ${c.owner}’s Tasks, due ${s.due ? 'in ' + plural(s.due, 'day') : 'today'}.`
    } else if (s.type === 'http') {
      row.input = { method: s.method || 'POST', url: s.url || '' }; row.text = `Would call ${s.method || 'POST'} ${s.url || 'the URL'}. Not sent in a dry run.`
    } else if (s.type === 'code') {
      row.input = { language: 'Python', record: c.name }; row.text = `Returns { "domain": "${(c.company || c.name).toLowerCase().replace(/\W+/g, '')}.com", "plan": "trial" }`
    }
    credits += row.credits
    out.push(row)
  }
  return { rows: out, credits }
}

/* ---------- Editor ---------- */
const TABS = [{ id: 'steps', label: 'Steps' }, { id: 'test', label: 'Test' }, { id: 'runs', label: 'Runs' }, { id: 'guard', label: 'Settings' }, { id: 'versions', label: 'Versions' }]
function Editor({ id }) {
  const { state, go, notify } = useStore()
  const { autos, pausedAll, runs } = useAutos()
  const a = autos.find(x => x.id === id)
  const [tab, setTab] = useState('steps')
  const [view, setView] = useState(a?.draft ? 'draft' : a?.liveV)
  const [sel, setSel] = useState('trigger')
  const [confirm, setConfirm] = useState(null)
  const [runNow, setRunNow] = useState(false)
  const [rename, setRename] = useState(null)
  if (!a) return <><div className="page-hero"><h1>Automation not found</h1></div><div className="automation-body"><button className="btn" onClick={() => go('/automations')}>Back to Automations</button></div></>

  const editing = view === 'draft' && !!a.draft
  const def = editing ? a.draft : a.versions.find(v => v.v === view)?.def || liveDef(a) || a.draft
  const nextV = (a.versions.at(-1)?.v || 0) + 1
  const tested = !!a.draft && a.testedKey === defKey(a.draft)
  const setDraft = fn => patch(a.id, x => ({ draft: fn(x.draft), testedKey: x.testedKey }))
  const startDraft = (from = liveDef(a)) => { patch(a.id, () => ({ draft: JSON.parse(JSON.stringify(from)) })); setView('draft'); notify(`Draft v${nextV} started. v${a.liveV} keeps running.`) }
  const publish = () => {
    const v = nextV
    patch(a.id, x => ({ versions: [...x.versions, { v, at: new Date().toISOString(), by: USERS[0].Id, note: v === 1 ? 'First version' : 'Published from draft', def: x.draft }], liveV: v, draft: null, testedKey: null, status: x.status === 'draft' ? 'live' : x.status }))
    setView(v); notify(`v${v} is live.`)
  }
  const perMonth = RUNS_PER_MONTH[def.trigger.kind] || 10, perRun = creditsPerRun(def)
  const canRun = a.status === 'live' && !pausedAll
  const togglePause = () => { patch(a.id, x => ({ status: x.status === 'paused' ? 'live' : 'paused' })); notify(a.status === 'paused' ? 'Resumed.' : 'Paused. Nothing runs until you resume.') }
  return (
    <div className="automation automation-editor">
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/automations')}>Automations</button><Icon name="right" /><h1 className="automation-breadcrumb-h1" aria-current="page">{a.name}</h1></nav>
        <StatusPill a={a} pausedAll={pausedAll} />
        <Select aria-label="Version" value={String(view)} onChange={e => setView(e.target.value === 'draft' ? 'draft' : Number(e.target.value))}>
          {a.draft && <option value="draft">{`Draft · v${nextV}`}</option>}
          {[...a.versions].reverse().map(v => <option key={v.v} value={String(v.v)}>{`v${v.v}${v.v === a.liveV ? ' · live' : ''}`}</option>)}
        </Select>
        {/* One primary action per state (24 Oct 2026): a draft is tested, then published; a live automation is run on demand. */}
        {a.liveV && !a.draft && <button className="btn" disabled={!canRun} title={pausedAll ? 'All automations are paused' : undefined} onClick={() => setRunNow(true)}><Icon name="play" />Run now</button>}
        {a.draft && (tested
          ? <button className="btn primary" onClick={() => setConfirm('publish')}>{`Publish v${nextV}`}</button>
          : <button className="btn primary" onClick={() => setTab('test')}><Icon name="play" />Test draft</button>)}
        <MoreMenu label="Automation actions" items={[
          ...(a.liveV && a.draft ? [{ label: 'Run live version now', icon: 'play', onClick: () => setRunNow(true) }] : []),
          ...(a.liveV ? [{ label: a.status === 'paused' ? 'Resume' : 'Pause', icon: a.status === 'paused' ? 'play' : 'pause', onClick: togglePause }] : []),
          { label: 'Rename', icon: 'edit', onClick: () => setRename(a.name) },
          { label: 'Settings', icon: 'gear', onClick: () => setTab('guard') },
          ...(a.draft && a.liveV ? [{ label: 'Discard draft', icon: 'undo', onClick: () => { patch(a.id, () => ({ draft: null, testedKey: null })); setView(a.liveV) } }] : []),
          '-', { label: 'Delete automation', icon: 'trash', danger: true, onClick: () => setConfirm('delete') },
        ]} />
      </div>
      <div className="crm-bar row gap8">
        <div className="tabs tabs-line" role="tablist" aria-label="Automation">
          {TABS.map(t => <button key={t.id} role="tab" aria-selected={tab === t.id} className={'tab' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)}>{t.label}{t.id === 'runs' && <span className="tab-number">{(runs[a.id]?.length || 0) + seedRuns(a).length}</span>}</button>)}
        </div>
        <span className="grow" />
        <span className="automation-dim automation-summary">{triggerSummary(def.trigger)}. About {perRun} credits a run.</span>
      </div>
      {!editing && tab === 'steps' && (
        <div className="automation-banner read-only" role="status"><Icon name="lock" /><span className="grow">{`v${view}`} is read-only{view === a.liveV ? ' because it is live' : ''}. {a.draft ? 'Edit the draft instead.' : 'Edits go to a new draft. This version keeps running.'}</span>
          {a.draft ? <button className="btn" onClick={() => setView('draft')}>Open draft</button> : <button className="btn" onClick={() => startDraft(def)}>Edit as draft</button>}</div>)}
      {tab === 'steps' && <StepsTab a={a} def={def} editing={editing} sel={sel} setSel={setSel} setDraft={setDraft} />}
      {tab !== 'steps' && <div className="automation-tabbody">
        {tab === 'test' && <TestTab a={a} def={def} editing={editing} state={state} />}
        {tab === 'runs' && <RunsTab a={a} state={state} />}
        {tab === 'guard' && <GuardTab a={a} perMonth={perMonth} perRun={perRun} pausedAll={pausedAll} onPause={togglePause} onRename={() => setRename(a.name)} onDelete={() => setConfirm('delete')} />}
        {tab === 'versions' && <VersionsTab a={a} nextV={nextV} onView={v => { setView(v); setTab('steps') }} onRestore={v => startDraft(a.versions.find(x => x.v === v).def)} />}
      </div>}

      {confirm === 'publish' && <BlastConfirm title={`Publish v${nextV}`} label="Publish" onClose={() => setConfirm(null)} onConfirm={publish} lines={[
        { text: a.liveV ? `v${nextV} replaces v${a.liveV} for new runs` : `v${nextV} goes live`, sub: a.liveV ? `v${a.liveV} stays in Versions, read-only.` : 'It runs on its trigger from now on.' },
        { text: `About ${perMonth * creditsPerRun(a.draft)} credits a month`, sub: `${perMonth} runs at ${creditsPerRun(a.draft)} credits each. Capped at ${a.guardrails.maxCredits}.`, tone: perMonth * creditsPerRun(a.draft) > a.guardrails.maxCredits ? 'warn' : undefined },
        { text: 'Record changes wait in Approvals', sub: 'Unless the field is set to Auto.' },
        { text: 'Emails always wait for your approval' },
        pausedAll && { text: 'All automations are paused', sub: 'It will not run until you resume them.', tone: 'warn' },
      ]} />}
      {confirm === 'delete' && <BlastConfirm title="Delete automation" label="Delete" danger onClose={() => setConfirm(null)} onConfirm={() => { removeAuto(a.id); go('/automations'); notify('Automation deleted.') }}
        lines={[{ text: `${a.name} stops and is removed`, tone: 'warn' }, { text: `${plural(a.waiting, 'change')} in Approvals stay there` }]} />}
      {runNow && <RunNow a={a} state={state} onClose={() => setRunNow(false)} />}
      {rename != null && <Modal title="Rename automation" onClose={() => setRename(null)} size="small" foot={<><span className="grow" /><button className="btn" onClick={() => setRename(null)}>Cancel</button><button className="btn primary" disabled={!rename.trim()} onClick={() => { patch(a.id, () => ({ name: rename.trim() })); setRename(null) }}>Save</button></>}>
        <label className="automation-label" htmlFor="au-rn">Name</label><input id="au-rn" className="input automation-input" value={rename} onChange={e => setRename(e.target.value)} autoFocus />
      </Modal>}
    </div>
  )
}

/* ---------- Steps tab ---------- */
function StepsTab({ a, def, editing, sel, setSel, setDraft }) {
  const steps = def.steps
  const cur = sel === 'trigger' ? null : steps.find(s => s.id === sel)
  const add = type => { const s = { id: 's' + Date.now().toString(36), type, text: '', ...(type === 'update' ? { field: a.guardrails.fields[0] || 'NextStep', from: 'agent' } : type === 'branch' ? { field: 'CloseDate', op: 'is within days', value: '30' } : type === 'wait' ? { amount: 2, unit: 'days' } : type === 'email' ? { to: 'Main contact', subject: '' } : type === 'http' ? { method: 'POST', url: '' } : {}) }; setDraft(d => ({ ...d, steps: [...d.steps, s] })); setSel(s.id) }
  const move = (i, by) => setDraft(d => { const x = [...d.steps], [s] = x.splice(i, 1); x.splice(i + by, 0, s); return { ...d, steps: x } })
  const del = sid => { setDraft(d => ({ ...d, steps: d.steps.filter(s => s.id !== sid) })); setSel('trigger') }
  const upd = (sid, p) => setDraft(d => ({ ...d, steps: d.steps.map(s => s.id === sid ? { ...s, ...p } : s) }))
  const updTrig = p => setDraft(d => ({ ...d, trigger: { ...d.trigger, ...p } }))
  return (
    <div className="automation-split">
      <div className="automation-canvas">
        <ol className="automation-flow">
          <li><button className={'automation-node trig' + (sel === 'trigger' ? ' on' : '')} onClick={() => setSel('trigger')}><Icon name={TRIGGERS[def.trigger.kind]?.icon} /><div><b>Trigger</b><span>{triggerSummary(def.trigger)}</span></div></button></li>
          {steps.map((s, i) => (
            <li key={s.id} className="automation-step">
              <button className={'automation-node' + (sel === s.id ? ' on' : '')} onClick={() => setSel(s.id)}>
                <Icon name={STEPS[s.type].icon} /><div><b>{i + 1}. {STEPS[s.type].label}</b><span>{s.text || 'Say what this step should do.'}</span></div>
                {(s.type === 'email' || s.type === 'update' || s.type === 'create') && <span className="automation-tag">{s.type === 'email' ? 'Waits for approval' : 'Approval'}</span>}
              </button>
              {editing && <MoreMenu label={`Step ${i + 1} actions`} items={[
                { label: 'Move up', icon: 'up', onClick: () => i > 0 && move(i, -1) }, { label: 'Move down', icon: 'down', onClick: () => i < steps.length - 1 && move(i, 1) },
                '-', { label: 'Delete step', icon: 'trash', danger: true, onClick: () => del(s.id) }]} />}
            </li>))}
          {!steps.length && <li className="crm-none">No steps yet. Add the first one.</li>}
        </ol>
        {editing && <Menu width={300} items={STEP_ORDER.map(t => ({ label: STEPS[t].label, sub: STEPS[t].blurb, icon: STEPS[t].icon, onClick: () => add(t) }))}
          trigger={({ open, toggle }) => <button className="btn automation-add" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />Add step</button>} />}
      </div>
      <aside className="automation-panel" aria-label="Edit step">
        {cur ? <StepPanel a={a} s={cur} n={steps.indexOf(cur) + 1} ro={!editing} onChange={p => upd(cur.id, p)} />
          : <TriggerPanel t={def.trigger} ro={!editing} onChange={updTrig} />}
      </aside>
    </div>
  )
}

function Field({ label, children, hint }) { return <div className="automation-field"><span className="automation-label">{label}</span>{children}{hint && <span className="automation-hint">{hint}</span>}</div> }
const Text = ({ value, onChange, ro, label, ...p }) => <input className="input automation-input" aria-label={label} value={value ?? ''} disabled={ro} onChange={e => onChange(e.target.value)} {...p} />

function TriggerPanel({ t, ro, onChange }) {
  return (
    <>
      <h2 className="automation-panel-heading"><Icon name={TRIGGERS[t.kind]?.icon} />Trigger</h2>
      <Field label="Starts when">
        <Select aria-label="Trigger" disabled={ro} value={t.kind} onChange={e => onChange({ kind: e.target.value })}>{Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
      </Field>
      {t.kind === 'schedule' && <>
        <Field label="How often"><Select aria-label="How often" disabled={ro} value={t.every || 'Every day'} onChange={e => onChange({ every: e.target.value })}>{['Every day', 'Every weekday', 'Every Monday', 'Every Friday', 'Every month'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Time"><Text label="Time" ro={ro} value={t.at || '8:00'} onChange={v => onChange({ at: v })} /></Field>
      </>}
      {t.kind === 'record' && <>
        <Field label="Record"><Select aria-label="Record" disabled={ro} value={t.object || 'deal'} onChange={e => onChange({ object: e.target.value })}>{TRIGGER_OBJECTS().map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Change"><Select aria-label="Change" disabled={ro} value={t.change || 'is updated'} onChange={e => onChange({ change: e.target.value })}>{['is created', 'is updated', 'is booked', 'field changes'].map(x => <option key={x}>{x}</option>)}</Select></Field>
      </>}
      {t.kind === 'stage' && <Field label="Moves to"><Select aria-label="Moves to" disabled={ro} value={t.to || 'any stage'} onChange={e => onChange({ to: e.target.value })}>{['any stage', ...OBJECTS.deal.fields.find(f => f.key === 'StageName').options.map(o => o.label)].map(x => <option key={x}>{x}</option>)}</Select></Field>}
      {t.kind === 'meeting' && <div className="automation-field row gap8"><Toggle on={!!t.external} label="Only meetings with an external guest" onChange={() => !ro && onChange({ external: !t.external })} /><span className="automation-label">Only meetings with an external guest</span></div>}
      {t.kind === 'webhook' && <Field label="Send events to" hint="Requests need the signing key from Settings. Raya rejects unsigned calls."><code className="automation-code">https://hooks.raya.ai/in/acme-7f3k</code></Field>}
      {t.kind === 'manual' && <p className="automation-note">Runs only when someone clicks Run now on a record.</p>}
    </>
  )
}

function StepPanel({ a, s, n, ro, onChange }) {
  const meta = STEPS[s.type], fields = OBJECTS[a.object].fields.filter(f => !f.primary)
  return (
    <>
      <h2 className="automation-panel-heading"><Icon name={meta.icon} />{n}. {meta.label}</h2>
      <p className="automation-note">{meta.blurb}</p>
      <Field label="What should this step do" hint="Plain words. Raya follows this, within the fields below.">
        <textarea className="input automation-input" rows={3} aria-label="Instruction" disabled={ro} value={s.text} onChange={e => onChange({ text: e.target.value })} />
      </Field>
      {s.type === 'update' && <>
        <Field label="Field" hint={a.guardrails.fields.includes(s.field) ? `${fieldOf(a.object, s.field)?.autonomy === 'auto' ? 'Auto: written and logged.' : 'Goes to Approvals.'}` : 'Not allowed in Guardrails. This step will be blocked.'}>
          <Select aria-label="Field" disabled={ro} value={s.field} onChange={e => onChange({ field: e.target.value })}>{fields.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}</Select></Field>
        <Field label="Value"><Select aria-label="Value" disabled={ro} value={s.from || 'agent'} onChange={e => onChange({ from: e.target.value })}><option value="agent">From the AI step</option><option value="fixed">A fixed value</option></Select></Field>
        {s.from === 'fixed' && <Field label="Fixed value"><Text label="Fixed value" ro={ro} value={s.value} onChange={v => onChange({ value: v })} /></Field>}
      </>}
      {s.type === 'email' && <>
        <Field label="To"><Select aria-label="To" disabled={ro} value={s.to || 'Main contact'} onChange={e => onChange({ to: e.target.value })}>{['Main contact', 'Champion', 'Everyone on the deal', 'Deal owner'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Subject"><Text label="Subject" ro={ro} value={s.subject} onChange={v => onChange({ subject: v })} /></Field>
        <Field label="Tone"><Select aria-label="Tone" disabled={ro} value={s.tone || 'Plain and short'} onChange={e => onChange({ tone: e.target.value })}>{['Plain and short', 'Warm and brief', 'Formal'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <div className="automation-lock"><Icon name="lock" />Waits for your approval. This cannot be turned off.</div>
      </>}
      {s.type === 'branch' && <>
        <Field label="Field"><Select aria-label="Condition field" disabled={ro} value={s.field} onChange={e => onChange({ field: e.target.value })}>
          {[...fields.map(f => [f.key, f.label]), ['lastContact', 'Days since last contact'], ['renewalDate', 'Renewal date'], ['openDeals', 'Open deals'], ['closedAt', 'Days since closed'], ['replied', 'Replied']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field label="Rule"><Select aria-label="Rule" disabled={ro} value={s.op} onChange={e => onChange({ op: e.target.value })}>{OPS.map(o => <option key={o}>{o}</option>)}</Select></Field>
        {s.op !== 'is empty' && <Field label="Value"><Text label="Condition value" ro={ro} value={s.value} onChange={v => onChange({ value: v })} /></Field>}
        <p className="automation-note">If it does not hold, the run stops. Nothing after this step happens.</p>
      </>}
      {s.type === 'wait' && <div className="row gap8">
        <Field label="Wait"><Text label="Wait amount" type="number" min="1" ro={ro} value={s.amount} onChange={v => onChange({ amount: Number(v) })} /></Field>
        <Field label="Unit"><Select aria-label="Unit" disabled={ro} value={s.unit || 'days'} onChange={e => onChange({ unit: e.target.value })}>{['hours', 'days', 'business days'].map(x => <option key={x}>{x}</option>)}</Select></Field>
      </div>}
      {s.type === 'agent' && <Field label="Reads">
        <div className="automation-checks">{['emails', 'meetings', 'notes', 'web'].map(k => { const on = (s.inputs || []).includes(k); return <label key={k} className="automation-check"><input type="checkbox" disabled={ro} checked={on} onChange={() => onChange({ inputs: on ? s.inputs.filter(x => x !== k) : [...(s.inputs || []), k] })} />{k[0].toUpperCase() + k.slice(1)}</label> })}</div></Field>}
      {s.type === 'create' && <>
        <Field label="Record"><Select aria-label="Record type" disabled={ro} value={s.target || 'deal'} onChange={e => onChange({ target: e.target.value })}>{['deal', 'company', 'person'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Name" hint="{Company} fills in the company name."><Text label="Record name" ro={ro} value={s.name} onChange={v => onChange({ name: v })} /></Field>
      </>}
      {s.type === 'task' && <>
        <Field label="Task"><Text label="Task title" ro={ro} value={s.title} onChange={v => onChange({ title: v })} /></Field>
        <Field label="Due in days"><Text label="Due in days" type="number" min="0" ro={ro} value={s.due ?? 1} onChange={v => onChange({ due: Number(v) })} /></Field>
      </>}
      {s.type === 'http' && <>
        <Field label="Method"><Select aria-label="Method" disabled={ro} value={s.method || 'POST'} onChange={e => onChange({ method: e.target.value })}>{['GET', 'POST', 'PUT', 'PATCH'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="URL"><Text label="URL" ro={ro} value={s.url} onChange={v => onChange({ url: v })} placeholder="https://" /></Field>
        <Field label="Body"><textarea className="input automation-input mono" rows={3} aria-label="Body" disabled={ro} value={s.body || ''} onChange={e => onChange({ body: e.target.value })} /></Field>
      </>}
      {s.type === 'code' && <Field label="Python" hint="Runs in a sandbox. No network. 10 second limit.">
        <textarea className="input automation-input mono" rows={6} aria-label="Code" disabled={ro} value={s.code || ''} onChange={e => onChange({ code: e.target.value })} /></Field>}
      <p className="automation-dim automation-cost">{meta.credits ? `${plural(meta.credits, 'credit')} each run` : 'No credits'}</p>
    </>
  )
}

/* ---------- Test tab: dry run ---------- */
function TestTab({ a, def, editing, state }) {
  const records = recordsOf(state, a.object)
  const [rid, setRid] = useState(records[0]?.Id)
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const r = records.find(x => x.Id === rid)
  const run = () => { setBusy(true); setRes(null); timer.current = setTimeout(() => { const out = simulate(state, a, def, r); setRes(out); setBusy(false); if (editing) patch(a.id, () => ({ testedKey: defKey(def) })) }, 900) }
  const perMonth = RUNS_PER_MONTH[def.trigger.kind] || 10
  const writes = res?.rows.filter(x => x.write) || [], emails = res?.rows.filter(x => x.email) || []
  return (
    <div className="automation-body narrow">
      <div className="automation-banner"><Icon name="shield" /><span className="grow">A dry run shows what would happen. Nothing is written, sent or called.</span></div>
      <div className="row gap8 automation-testbar">
        <span className="automation-label">Record</span>
        <Select aria-label={`Test ${OBJECTS[a.object].one.toLowerCase()}`} value={rid} onChange={e => { setRid(e.target.value); setRes(null) }}>{records.map(x => <option key={x.Id} value={x.Id}>{titleOf(state, a.object, x.Id)}</option>)}</Select>
        <span className="grow" />
        <button className={'btn' + (a.draft && a.testedKey === defKey(a.draft) ? '' : ' primary')} disabled={busy || !r || !def.steps.length} onClick={run}><Icon name="play" />{busy ? 'Running' : 'Dry run'}</button>
      </div>
      {busy && <p className="automation-note" role="status">Running each step on {titleOf(state, a.object, rid)}.</p>}
      {res && (
        <div aria-live="polite">
          <div className="automation-stats">
            <div><b>{res.credits}</b><span>credits a live run would use. This test used none.</span></div>
            <div><b>{perMonth * res.credits}</b><span>credits a month at about {perMonth} runs</span></div>
            <div><b>{writes.filter(w => w.write.mode !== 'blocked').length}</b><span>changes for review</span></div>
            <div><b>{emails.length}</b><span>{emails.length === 1 ? 'email' : 'emails'} drafted</span></div>
          </div>
          {perMonth * res.credits > a.guardrails.maxCredits && <div className="automation-banner warn"><Icon name="warn" /><span className="grow">This would pass the {a.guardrails.maxCredits} credit cap. Runs stop at the cap.</span></div>}
          <StepResults rows={res.rows} />
          {editing && <p className="automation-note">Dry run passed for this draft. You can publish it now. Any edit needs a new dry run.</p>}
        </div>
      )}
    </div>
  )
}
const ST = { ok: ['check', 'Done'], blocked: ['lock', 'Blocked'], stop: ['x', 'Stopped'], skip: ['minus', 'Skipped'], error: ['warn', 'Failed'] }
function StepResults({ rows, io }) {
  return (
    <ol className="automation-result">
      {rows.map((x, i) => (
        <li key={x.s.id + i} className={'automation-r ' + x.status}>
          <span className="automation-r-icon" title={ST[x.status][1]}><Icon name={ST[x.status][0]} /></span>
          <div className="automation-r-main">
            <div className="row gap8"><b>{i + 1}. {x.title}</b><span className="automation-dim">{ST[x.status][1]}</span><span className="grow" /><span className="automation-dim">{x.credits ? plural(x.credits, 'credit') : ''}</span></div>
            {io && Object.keys(x.input).length > 0 && <dl className="automation-input-output"><dt>Input</dt><dd>{Object.entries(x.input).map(([k, v]) => <span key={k}>{k}: {String(v)}</span>)}</dd></dl>}
            <p>{io && <span className="automation-input-output-key">Output </span>}{x.text}</p>
            {x.write && <div className={'automation-write ' + x.write.mode}><span className="automation-dim">{x.write.field}</span><s>{x.write.from}</s><Icon name="arrowR" /><b>{x.write.to}</b><span className="automation-tag">{x.write.mode === 'auto' ? 'Auto' : x.write.mode === 'blocked' ? 'Blocked' : 'Approval'}</span></div>}
            {x.email && <div className="automation-mail"><div className="automation-dim">To {x.email.to}. Subject: {x.email.subject}</div><pre>{x.email.body}</pre><span className="automation-tag">Waits for approval</span></div>}
          </div>
        </li>))}
    </ol>
  )
}

/* ---------- Runs tab ---------- */
// Demo run history for published automations, built from the same simulation so the detail matches the steps.
function seedRuns(a) {
  if (!a.liveV) return []
  const n = Math.min(8, a.runsWeek + 2), out = []
  for (let i = 0; i < n; i++) {
    const h = hash(a.id + i)
    out.push({ id: `${a.id}-r${i}`, at: new Date(Date.now() - (2 + i * 19 + (h % 7)) * 3600e3).toISOString(), recordIndex: h % 5, v: i < 3 ? a.liveV : Math.max(1, a.liveV - 1),
      fail: i === 4 && a.id === 'a1', duration: 4 + (h % 40), seeded: true })
  }
  return out
}
function runView(state, a, run) {
  const records = recordsOf(state, a.object), r = records.find(x => x.Id === run.recordId) || records[run.recordIndex % records.length]
  const def = a.versions.find(v => v.v === run.v)?.def || liveDef(a)
  const sim = simulate(state, a, def, r)
  if (run.fail) { const i = sim.rows.findIndex(x => x.s.type === 'email'); if (i >= 0) { sim.rows[i] = { ...sim.rows[i], status: 'error', email: null, text: 'The mailbox connection timed out. Nothing was drafted. Raya retries once, then stops.' }; sim.rows.slice(i + 1).forEach((x, k) => { sim.rows[i + 1 + k] = { ...x, status: 'skip', text: 'Skipped after the failure.', write: null, email: null, credits: 0 } }) } sim.credits = sim.rows.reduce((t, x) => t + (x.status === 'skip' ? 0 : x.credits), 0) }
  const status = run.status === 'running' ? 'Running' : run.fail ? 'Failed' : sim.rows.some(x => x.status === 'stop') ? 'Stopped' : sim.rows.some(x => x.status === 'blocked') ? 'Blocked' : 'Succeeded'
  return { ...run, r, title: titleOf(state, a.object, r.Id), sim, status }
}
function RunsTab({ a, state }) {
  const { runs } = useAutos()
  const [open, setOpen] = useState(null)
  const list = useMemo(() => [...(runs[a.id] || []), ...seedRuns(a)].map(x => runView(state, a, x)), [runs, a, state])
  const cur = list.find(x => x.id === open)
  if (!list.length) return <div className="automation-body narrow"><p className="crm-none">No runs yet. Runs show here once a version is live. Dry runs are never listed.</p></div>
  return (
    <div className="automation-body">
      <div className="automation-table-wrap">
        <table className="automation-table">
          <thead><tr><th scope="col">Status</th><th scope="col">Record</th><th scope="col">Version</th><th scope="col">Started</th><th scope="col" className="num">Duration</th><th scope="col" className="num">Credits</th></tr></thead>
          <tbody>
            {list.map(x => <tr key={x.id} onClick={() => setOpen(x.id)}>
              <td><button className={'automation-run-status ' + x.status.toLowerCase()} onClick={e => { e.stopPropagation(); setOpen(x.id) }} aria-label={`${x.status}, ${x.title}. Open run`}>{x.status}</button></td>
              <td>{x.title}</td><td className="automation-dim">v{x.v}</td><td className="automation-dim">{rel(x.at)}</td>
              <td className="num">{x.status === 'Running' ? '...' : x.duration + 's'}</td><td className="num">{x.sim.credits}</td></tr>)}
          </tbody>
        </table>
      </div>
      {cur && <Drawer title={`${cur.status}: ${cur.title}`} onClose={() => setOpen(null)}>
        <p className="automation-dim">v{cur.v}. Started {rel(cur.at)}. Ran as {userName(a.runAs)}. {cur.sim.credits} credits.</p>
        <StepResults rows={cur.sim.rows} io />
      </Drawer>}
    </div>
  )
}
function Drawer({ title, onClose, children }) {
  const ref = useRef()
  useEffect(() => { ref.current?.focus(); const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="automation-drawer-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <aside className="automation-drawer" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="row gap8 automation-drawer-heading"><h2 className="grow">{title}</h2><button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
        <div className="automation-drawer-b">{children}</div>
      </aside>
    </div>
  )
}

function RunNow({ a, state, onClose }) {
  const { notify, dispatch } = useStore()
  const records = recordsOf(state, a.object)
  const [rid, setRid] = useState(records[0]?.Id)
  const def = liveDef(a)
  const go = () => {
    const runId = 'run' + Date.now(), r = records.find(x => x.Id === rid)
    addRun(a.id, { id: runId, at: new Date().toISOString(), recordId: rid, v: a.liveV, duration: 6, status: 'running' })
    onClose()
    setTimeout(() => {
      const sim = simulate(state, a, def, r), n = sim.rows.filter(x => (x.write && x.write.mode === 'review') || x.email).length
      // A real run queues each record change as a pending suggestion (crmSuggest writes nothing). Dry runs never reach this.
      const quote = sim.rows.find(x => x.s.type === 'agent')?.text || ''
      sim.rows.filter(x => x.write?.mode === 'review' && x.write.key).forEach(x => dispatch({ type: 'crmSuggest', object: a.object, recordId: rid, field: x.write.key, value: x.write.raw, quote,
        source: def.trigger.kind === 'meeting' ? { kind: 'meeting', from: userName(a.runAs), at: new Date().toISOString() } : { kind: 'automation', from: a.name, at: new Date().toISOString() }, why: `From the automation ${a.name}.`, origin: 'automation' }))
      updateRun(a.id, runId, () => ({ status: 'done' }))
      patch(a.id, x => ({ lastRunAt: new Date().toISOString(), runsWeek: x.runsWeek + 1, waiting: x.waiting + n }))
      notify(n ? `Done. ${plural(n, 'item')} ${n === 1 ? 'waits' : 'wait'} in Approvals.` : 'Done. Nothing to review.')
    }, 1600)
  }
  return (
    <Modal title="Run now" onClose={onClose} size="small" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={go}>Run</button></>}>
      <Field label={OBJECTS[a.object].one}><Select aria-label="Record to run on" value={rid} onChange={e => setRid(e.target.value)}>{records.map(x => <option key={x.Id} value={x.Id}>{titleOf(state, a.object, x.Id)}</option>)}</Select></Field>
      <p className="automation-note">Runs v{a.liveV} once, about {creditsPerRun(def)} credits. Changes and drafts wait in Approvals.</p>
    </Modal>
  )
}

/* ---------- Settings (was Guardrails; Mothi, 22 Oct 2026: "detail page very well optimized for settings") ----------
   1 column of sections, each a white card with a title, a 1 line why, and its controls: General (name, run as), Limits, Fields it may
   change, Approvals (locked), and Pause or delete. Every change saves as you make it and applies to every version. */
function Sec({ title, why, children, danger }) {
  return <section className={'automation-sec' + (danger ? ' danger' : '')}><header><h2>{title}</h2>{why && <p>{why}</p>}</header><div className="automation-sec-body">{children}</div></section>
}
function GuardTab({ a, perMonth, perRun, pausedAll, onPause, onRename, onDelete }) {
  const g = a.guardrails, set = p => patch(a.id, x => ({ guardrails: { ...x.guardrails, ...p } }))
  const fields = OBJECTS[a.object].fields.filter(f => !f.primary)
  return (
    <div className="automation-body narrow automation-settings">
      <Sec title="General" why="Saved as you change it. Applies to every version.">
        <div className="automation-row"><span className="automation-row-key">Name</span><span className="automation-row-value truncate">{a.name}</span><button className="btn sm" onClick={onRename}>Rename</button></div>
        <div className="automation-row"><span className="automation-row-key">Run as</span>
          <Select aria-label="Run as" value={a.runAs} onChange={e => patch(a.id, () => ({ runAs: e.target.value }))}>{USERS.map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}</Select>
          <span className="automation-hint grow">Raya uses this person’s access. Approved emails go from their mailbox.</span></div>
      </Sec>
      <Sec title="Limits" why="When a limit is hit, runs stop and you get a note on Home.">
        <div className="automation-grid2">
          <Field label="Most runs a day"><Text label="Most runs a day" type="number" min="1" value={g.maxPerDay} onChange={v => set({ maxPerDay: Math.max(1, Number(v) || 1) })} /></Field>
          <Field label="Most credits a month" hint={`Expected about ${perMonth * perRun} at today’s steps.`}><Text label="Most credits a month" type="number" min="0" value={g.maxCredits} onChange={v => set({ maxCredits: Math.max(0, Number(v) || 0) })} /></Field>
        </div>
      </Sec>
      <Sec title="Fields it may change" why={`${g.fields.length} of ${fields.length} allowed. A step that writes any other field is blocked.`}>
        <ul className="automation-fields">
          {fields.map(f => { const on = g.fields.includes(f.key); return (
            <li key={f.key}><label className="automation-check"><input type="checkbox" checked={on} onChange={() => set({ fields: on ? g.fields.filter(k => k !== f.key) : [...g.fields, f.key] })} />{f.label}</label>
              <span className="automation-dim">{f.autonomy === 'auto' ? 'Auto: written and logged' : f.autonomy === 'off' ? 'You only: always goes to review' : 'Goes to Approvals'}</span></li>) })}
        </ul>
      </Sec>
      <Sec title="Approvals">
        <div className="automation-field row gap8 automation-locked">
          <Toggle on label="Emails wait for approval" onChange={() => {}} /><span className="grow">Emails always wait for your approval</span><Icon name="lock" title="Locked on" />
        </div>
      </Sec>
      <Sec title="Pause or delete" danger>
        {a.liveV && <div className="automation-row"><span className="grow"><b>{a.status === 'paused' ? 'Resume this automation' : 'Pause this automation'}</b><span className="automation-hint">{a.status === 'paused' ? 'It runs on its trigger again.' : 'Nothing runs until you resume. Changes in Approvals stay there.'}{pausedAll ? ' All automations are paused right now.' : ''}</span></span>
          <button className="btn" onClick={onPause}><Icon name={a.status === 'paused' ? 'play' : 'pause'} />{a.status === 'paused' ? 'Resume' : 'Pause'}</button></div>}
        <div className="automation-row"><span className="grow"><b>Delete this automation</b><span className="automation-hint">It stops and is removed. Its versions go with it.</span></span>
          <button className="btn danger" onClick={onDelete}><Icon name="trash" />Delete</button></div>
      </Sec>
    </div>
  )
}

/* ---------- Versions ---------- */
function VersionsTab({ a, nextV, onView, onRestore }) {
  return (
    <div className="automation-body narrow">
      <p className="automation-note">A published version never changes. To change one, restore it as a draft, test it, then publish.</p>
      <ul className="crm-list automation-vers">
        {a.draft && <li className="crm-row static"><span className="crm-field-pill tone-info">v{nextV}</span><span className="grow">Draft{a.testedKey === defKey(a.draft) ? ', dry run passed' : ', not tested yet'}</span><button className="btn" onClick={() => onView('draft')}>Open</button></li>}
        {[...a.versions].reverse().map(v => (
          <li key={v.v} className="crm-row static">
            <span className={'crm-field-pill' + (v.v === a.liveV ? ' tone-good' : '')}>v{v.v}{v.v === a.liveV ? ' live' : ''}</span>
            <span className="grow truncate">{v.note}<span className="automation-dim">. {userName(v.by)}, {fmtDate(v.at.slice(0, 10))}. {plural(v.def.steps.length, 'step')}.</span></span>
            <button className="btn" onClick={() => onView(v.v)}>View</button>
            <MoreMenu label={`v${v.v} actions`} items={[{ label: 'Restore as draft', icon: 'undo', onClick: () => onRestore(v.v) }]} />
          </li>))}
        {!a.versions.length && <li className="crm-none">Nothing published yet.</li>}
      </ul>
    </div>
  )
}

