import { useEffect, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Logo, Meter } from '../components/ui'
import { PageHead } from '../components/PageHead'
import ImportContacts from '../components/ImportContacts'
import { has } from '../connect'
import { countOf, runsOf, syncPct, syncing } from '../sync'
import { PERSONAL, RULES, WINDOWS, firstRead, freshCapture, proposePlan, setupOf } from '../setup'
import { SKIPPED_SENDERS } from '../data/inboxDeals'
import { openSuggestions } from '../components/FoundInEmail'
import '../styles/setup.css'
import '../styles/qualify.css'

/* Set up a CRM from the inbox (Proposed, 21 Oct 2026, docs/mvp-data-onboarding.md section 2, path S1: a team new to CRM).
   4 steps, 1 primary button each: 1 describe the business, Raya proposes the pipeline and fields (a preview you edit, then approve);
   2 choose what Raya reads and creates, then connect Google; 3 the first read, with live counts; 4 what came in, and where to go next.
   Deals are suggested, never created (they wait on Opportunities). Sample inbox in the prototype: counts come from the seed. */
const STEPS = ['Your business', 'Mail and calendar', 'First read', 'Ready']

export function Setup() {
  const { state, dispatch } = useStore()
  const s = setupOf(state) || { path: 's1', step: 1, business: '', plan: null, capture: freshCapture() }
  const put = patch => dispatch({ type: 'set', key: 'setup', value: { ...s, ...patch } })
  useEffect(() => { if (!setupOf(state)) put({}) }, [])
  return (
    <>
      <PageHead title="Set up your CRM" back="/home" />
      <div className="page-body narrow setup">
        <ol className="setup-steps" aria-label="Setup steps">{STEPS.map((t, i) => (
          <li key={t} className={i + 1 < s.step ? 'done' : i + 1 === s.step ? 'cur' : ''} aria-current={i + 1 === s.step ? 'step' : undefined}>
            <span className="setup-count">{i + 1 < s.step ? <Icon name="check" /> : i + 1}</span><span>{t}</span>
          </li>
        ))}</ol>
        {s.step === 1 && <StepBusiness s={s} put={put} />}
        {s.step === 2 && <StepCapture s={s} put={put} />}
        {s.step === 3 && <StepRead s={s} put={put} />}
        {s.step === 4 && <StepReady s={s} put={put} />}
      </div>
    </>
  )
}

function StepBusiness({ s, put }) {
  const [text, setText] = useState(s.business || '')
  const [plan, setPlan] = useState(s.plan)
  const [add, setAdd] = useState('')
  const edit = (k, list) => setPlan(p => ({ ...p, [k]: list }))
  return (
    <section className="card setup-card stack16">
      <div><h2 className="setup-heading">What do you sell, and to whom?</h2><p className="muted">1 or 2 lines. Raya proposes your pipeline and deal fields.</p></div>
      <textarea className="input" rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="We sell payroll software to Indian startups with 50 to 500 people." aria-label="What you sell, and to whom" />
      {!plan && <div className="row gap8"><span className="grow" /><button className="btn primary" disabled={!text.trim()} onClick={() => setPlan(proposePlan(text))}>Propose my CRM</button></div>}
      {plan && <div className="setup-preview stack16" aria-label="Proposed setup">
        <p className="small muted">Here is what Raya will set up for {plan.kind} sales. Edit anything before you approve.</p>
        <div><b className="small">Pipeline stages</b>
          <ol className="setup-chips">{plan.stages.map((x, i) => <li key={x + i} className="chip">{x}<button className="icon-button xs" aria-label={'Remove ' + x} onClick={() => edit('stages', plan.stages.filter((_, j) => j !== i))}><Icon name="x" /></button></li>)}
            <li className="chip faint">Won</li><li className="chip faint">Lost</li></ol>
          <div className="row gap8 mt8"><input className="input sm" value={add} onChange={e => setAdd(e.target.value)} placeholder="Add a stage" aria-label="New stage name" onKeyDown={e => { if (e.key === 'Enter' && add.trim()) { edit('stages', [...plan.stages, add.trim()]); setAdd('') } }} />
            <button className="btn sm" disabled={!add.trim()} onClick={() => { edit('stages', [...plan.stages, add.trim()]); setAdd('') }}><Icon name="plus" />Add</button></div>
        </div>
        <div><b className="small">Deal fields</b>
          <ul className="setup-chips">{plan.fields.map((x, i) => <li key={x} className="chip">{x}{i > 2 && <button className="icon-button xs" aria-label={'Remove ' + x} onClick={() => edit('fields', plan.fields.filter((_, j) => j !== i))}><Icon name="x" /></button>}</li>)}</ul>
        </div>
        <div className="row gap8 wrap"><button className="btn" onClick={() => setPlan(null)}>Start over</button><span className="grow" />
          <button className="btn primary" disabled={plan.stages.length < 2} onClick={() => put({ business: text.trim(), plan, step: 2 })}>Approve setup</button></div>
      </div>}
    </section>
  )
}

function StepCapture({ s, put }) {
  const { state, openConnect } = useStore()
  const c = s.capture || freshCapture()
  const [dnt, setDnt] = useState('')
  const set = patch => put({ capture: { ...c, ...patch } })
  const connected = has(state, 'email')
  const go = () => connected ? put({ step: 3 }) : openConnect({ need: 'email', app: 'Google Workspace', reason: 'Raya reads your mail and calendar to build your CRM. Nothing is sent.', doneLabel: 'Back to setup', onDone: () => put({ step: 3 }) })
  return (
    <section className="card setup-card stack16">
      <div><h2 className="setup-heading">What should Raya read?</h2><p className="muted">You can change these later in Settings.</p></div>
      <fieldset className="setup-field"><legend className="small"><b>Create people and companies</b></legend>
        {RULES.map(([v, l, sub]) => <label key={v} className="setup-option row top gap8"><input type="radio" name="rule" checked={c.rule === v} onChange={() => set({ rule: v })} /><span><span>{l}</span><small className="block muted">{sub}</small></span></label>)}
      </fieldset>
      <fieldset className="setup-field"><legend className="small"><b>Read past email</b></legend>
        <div className="seg" role="radiogroup" aria-label="How far back">{WINDOWS.map(([d, l]) => <button key={d} role="radio" aria-checked={c.days === d} className={c.days === d ? 'on' : ''} onClick={() => set({ days: d })}>{l}</button>)}</div>
      </fieldset>
      <fieldset className="setup-field"><legend className="small"><b>What Raya keeps</b></legend>
        <label className="setup-option row top gap8"><input type="radio" name="vis" checked={c.visibility === 'full'} onChange={() => set({ visibility: 'full' })} /><span><span>Full email</span><small className="block muted">Needed for quotes as evidence.</small></span></label>
        <label className="setup-option row top gap8"><input type="radio" name="vis" checked={c.visibility === 'meta'} onChange={() => set({ visibility: 'meta' })} /><span><span>Who and when only</span><small className="block muted">No message text. Fewer suggestions.</small></span></label>
      </fieldset>
      <fieldset className="setup-field"><legend className="small"><b>Never track these domains</b></legend>
        <div className="row gap8 wrap">{(c.dnt || []).map(d => <span key={d} className="chip">{d}<button className="icon-button xs" aria-label={'Track ' + d + ' again'} onClick={() => set({ dnt: c.dnt.filter(x => x !== d) })}><Icon name="x" /></button></span>)}
          <input className="input sm" value={dnt} onChange={e => setDnt(e.target.value)} placeholder="yourbank.com" aria-label="Domain to never track" onKeyDown={e => { const v = dnt.trim().toLowerCase(); if (e.key === 'Enter' && v) { set({ dnt: [...new Set([...(c.dnt || []), v])] }); setDnt('') } }} /></div>
        <small className="muted block mt8">Personal addresses ({PERSONAL.slice(0, 3).join(', ')} and others) never create a company.</small>
      </fieldset>
      <div className="row gap8 wrap"><button className="btn" onClick={() => put({ step: 1 })}>Back</button><span className="grow" />
        <button className="btn primary" onClick={go}>{connected ? <><Icon name="play" />Start reading</> : <><Logo name="Google Workspace" size={16} />Connect Google</>}</button></div>
    </section>
  )
}

function StepRead({ s, put }) {
  const { state } = useStore()
  const runs = runsOf(state).filter(r => r.app === 'Google Workspace'), busy = syncing(state)
  // The read stays on screen long enough to follow (about 3s), even when the sync finished behind the connect sheet.
  const [t, setT] = useState(0)
  useEffect(() => { if (t >= 100) return; const id = setTimeout(() => setT(x => Math.min(100, x + 4)), 120); return () => clearTimeout(id) }, [t])
  useEffect(() => { if (!busy && t >= 100) { const id = setTimeout(() => put({ step: 4 }), 700); return () => clearTimeout(id) } }, [busy, t])
  const pct = Math.min(busy ? syncPct(state) : 100, t), r = firstRead(state)
  const lines = [
    t >= 35 && `${r.skippedSenders} automated senders skipped (${r.skippedEmails} emails)`,
    t >= 65 && `${r.people.length} people and ${r.companies.length} companies created`,
    t >= 92 && `${r.deals} possible ${r.deals === 1 ? 'deal' : 'deals'} found`,
  ].filter(Boolean)
  return (
    <section className="card setup-card stack16" aria-live="polite">
      <div><h2 className="setup-heading">Reading the last {WINDOWS.find(w => w[0] === s.capture?.days)?.[1] || '90 days'}</h2><p className="muted">Automated mail is skipped first. Nothing is sent or changed.</p></div>
      <Meter value={pct} label="Reading progress" />
      <ul className="setup-live small">{runs.flatMap(x => x.items).map(i => <li key={i.k}>{countOf(i)}</li>)}{lines.map(l => <li key={l} className="setup-found"><Icon name="check" />{l}</li>)}</ul>
    </section>
  )
}

function StepReady({ s, put }) {
  const { state, go } = useStore()
  const [importing, setImporting] = useState(false)
  const r = firstRead(state), deals = openSuggestions(state).length
  const done = () => { put({ doneAt: s.doneAt || new Date().toISOString() }); go('/home') }
  return (
    <section className="card setup-card stack16">
      <div><h2 className="setup-heading">Your CRM is ready</h2><p className="muted">Sample inbox. On your real inbox the counts are yours.</p></div>
      <div className="setup-stats">
        <div><b>{r.companies.length}</b><small>companies</small></div>
        <div><b>{r.people.length}</b><small>people</small></div>
        <div><b>{deals}</b><small>possible deals</small></div>
        <div><b>{r.skippedEmails}</b><small>automated emails skipped</small></div>
      </div>
      {r.companies.length > 0 && <p className="small"><span className="muted">Companies: </span>{r.companies.slice(0, 6).map(a => a.Name).join(', ')}{r.companies.length > 6 ? ` and ${r.companies.length - 6} more` : ''}.</p>}
      <details className="found-in-email-skip"><summary>Skipped {r.skippedSenders} automated senders</summary>
        <ul className="found-in-email-slist">{SKIPPED_SENDERS.map(x => <li key={x.address} className="small"><b>{x.label}</b> <span className="muted">{x.address}. {x.why}.</span></li>)}</ul></details>
      <ul className="setup-next">
        {deals > 0 && <li className="row gap12"><Icon name="opps" /><span className="grow min-width-0"><b>Review {deals} possible {deals === 1 ? 'deal' : 'deals'}</b><small className="block muted">Found in email. You decide which become deals.</small></span><button className="btn primary" onClick={() => { put({ doneAt: s.doneAt || new Date().toISOString() }); go('/opportunities') }}>Review deals</button></li>}
        <li className="row gap12"><Icon name="upload" /><span className="grow min-width-0"><b>Add a spreadsheet</b><small className="block muted">Raya matches it to what the inbox built.</small></span><button className="btn" onClick={() => setImporting(true)}>Import</button></li>
        <li className="row gap12"><Icon name="agenda" /><span className="grow min-width-0"><b>See today's follow-ups</b><small className="block muted">Your teammates start from here.</small></span><button className={'btn ' + (deals ? '' : 'primary')} onClick={done}>Go to Home</button></li>
      </ul>
      {importing && <ImportContacts onClose={() => setImporting(false)} />}
    </section>
  )
}
