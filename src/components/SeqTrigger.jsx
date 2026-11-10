import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Toggle } from './ui'
import { STEP_ICON, STEP_KEYS, STEP_LABEL, TRIGGERS, blankPlay, ownerName, triggerLine } from '../signalPlays'
import { PlayCredit, RunView, SignalFields, runSignal } from '../pages/SignalPlays'

/* Start when (Proposed, 18 Oct 2026): a sequence can start itself from a buyer signal. This replaces Signal plays as a separate page:
   the same trigger, conditions and steps (pages/SignalPlays.jsx SignalFields and runSignal), with Enroll fixed to this sequence.
   State: sequence.trigger = { id (the sequence id, so drafts credit it), on, trigger, conditions, steps, runs }. Signals are sample
   data, and the prototype has no live feed, so a trigger runs when you press Run on sample data. Step 1 always waits in Review. */
const trig = id => TRIGGERS.find(t => t.id === id) || TRIGGERS[0]
const fresh = q => ({ ...blankPlay(q.id), id: q.id, on: true, runs: [], steps: { ...blankPlay(q.id).steps, slack: { on: false, channel: '#signals' } } })

export default function SeqTrigger({ q }) {
  const { getState, dispatch, notify, enrollIn } = useStore()
  const saved = q.trigger || null
  const [p, setP] = useState(null) // the form while adding or editing
  const save = patch => dispatch({ type: 'seqUpdate', id: q.id, patch: { trigger: patch } })
  const current = () => (getState().sequences || []).find(x => x.id === q.id)?.trigger
  const run = () => runSignal(saved, { getState, enrollIn, dispatch, notify, seqName: q.name, saveRuns: f => { const t = current(); if (t) save({ ...t, runs: f(t.runs || []) }) } })

  if (p) return (
    <div className="stack16">
      <div className="card trigger-form">
        <SignalFields p={p} setP={setP} fixedSeq />
        <div className="row gap8 wrap plays-wizard-foot">
          {saved && <button className="btn danger-text" onClick={() => { save(null); setP(null); notify('Trigger removed. People join only when you add them.') }}><Icon name="trash" />Remove trigger</button>}
          <span className="grow" />
          <button className="btn" onClick={() => setP(null)}>Cancel</button>
          <button className="btn primary" onClick={() => { save({ ...p, id: q.id, steps: { ...p.steps, enroll: { on: true, sequenceId: q.id } }, runs: saved?.runs || [] }); setP(null); notify(`${q.name} now starts on ${trig(p.trigger.type).label.toLowerCase()}`) }}>Save trigger</button>
        </div>
      </div>
    </div>
  )

  if (!saved) return (
    <div className="stack16">
      <section className="card step-status-empty">
        <Icon name="bolt" />
        <span className="grow min-width-0"><b>Starts when you add people</b><small className="muted">Add a trigger and Raya enrolls people when a buyer signal shows up: a website visit, a product usage change, a job change or a CRM event. It checks your conditions and qualify rule first.</small></span>
        <button className="btn primary" onClick={() => setP(fresh(q))}><Icon name="plus" />Add a trigger</button>
      </section>
    </div>
  )

  const last = (saved.runs || [])[0]
  return (
    <div className="stack16">
      <section className="card">
        <div className="row gap8 wrap">
          <b className="grow">Starts on {trig(saved.trigger.type).label.toLowerCase()}</b>
          <Toggle on={saved.on !== false} label="Trigger on" onChange={() => { save({ ...saved, on: saved.on === false }); notify(saved.on === false ? 'Trigger on' : 'Trigger off. People join only when you add them.') }} /><span className="small muted">{saved.on === false ? 'Off' : 'On'}</span>
          <button className="btn sm" onClick={() => setP(saved)}><Icon name="edit" />Edit</button>
          <button className="btn primary sm" disabled={saved.on === false} onClick={run}><Icon name="play" />Run on sample data</button>
        </div>
        <div className="trigger-flow mt12" aria-label="Trigger steps">
          <span className="chip confidence"><Icon name={trig(saved.trigger.type).icon} />{triggerLine(saved.trigger)}</span><Icon name="right" />
          <span className="chip"><Icon name="filter" />ICP fit {saved.conditions.fitMin} or above{saved.conditions.ownerId !== 'any' ? `, owner ${ownerName(saved.conditions.ownerId)}` : ''}</span>
          {STEP_KEYS.map(k => <span key={k} className="row gap6"><Icon name="right" /><span className={'chip' + (saved.steps[k].on ? '' : ' trigger-off')}><Icon name={STEP_ICON[k]} />{k === 'enroll' ? 'Add to this journey' : STEP_LABEL[k]}{saved.steps[k].on ? '' : ' (off)'}</span></span>)}
        </div>
        {saved.steps.qualify.on && <p className="muted small mt8">Qualify rule: {saved.steps.qualify.rule}</p>}
        <p className="faint small mt8">Signals are sample data and there is no live feed yet, so the trigger runs when you press Run on sample data. Step 1 waits in Review.</p>
      </section>
      <PlayCredit p={saved} />
      {/* The last run's per-account detail folds away (19 Oct 2026): settings stay short, the detail is 1 click away. */}
      {last ? <details className="journey-board-watch-list"><summary className="small">Last run: {last.results.length} {last.results.length === 1 ? 'company' : 'companies'} matched. See the detail</summary><RunView p={saved} r={last} /></details> : <p className="muted small">Not run yet. Run it to see which companies match today and who would join.</p>}
    </div>
  )
}
