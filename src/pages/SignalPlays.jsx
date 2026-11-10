import { useMemo, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Empty, Toggle, Select } from '../components/ui'
import { PageHead } from '../components/PageHead'
import { USERS } from '../data'
import { WEB_PAGES, USAGE_METRICS, CRM_STAGES } from '../data/signalPlays'
import { STEP_ICON, STEP_KEYS, STEP_LABEL, TRIGGERS, blankPlay, creditFor, lineFor, ownerName, runPlay, samplePlay, signalsFor, triggerLine, withSignal } from '../signalPlays'
import { newId } from '../model'
import { fmtAgo, now } from '../time'
import '../styles/signal-plays.css'
import { JOURNEY_IDS } from '../journey'

/* Signal plays (Proposed, 18 Oct 2026). Capability reference: a competitor's signal-triggered Plays, briefed by the main session;
   no Rox video shows it, so there is no video id or timestamp. Raya's look and words.
   - New signal play: a trigger (website visit, product usage change, job change, CRM event), conditions (ICP fit at or above,
     account owner), then the chain: Enrich, Find people, Qualify, Enroll in a sequence, Slack alert. Each step has its own switch.
   - Run on sample data: every matched account says why it matched, the qualify verdict and reason, and what each step did.
     Enrolling goes through the store's enrollIn, so the step-1 drafts wait in Review, then each draft gets the signal line after
     its greeting and draft.signal for credit. Nothing sends until approval. Slack is simulated.
   - Pipeline credit: counted from state only (signalPlays.js creditFor), first touch, 0 when nothing happened. */

const useSignalPlays = () => {
  const { state, dispatch, getState } = useStore()
  const plays = state.signalPlays || []
  const save = fn => dispatch({ type: 'set', key: 'signalPlays', value: fn(getState().signalPlays || []) })
  const update = (id, patch) => save(ps => ps.map(p => p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p))
  return { plays, save, update }
}
const n = (k, w) => `${k} ${k === 1 ? w : w + 's'}`
const trig = id => TRIGGERS.find(t => t.id === id) || TRIGGERS[0]

/* ---------- The Signal plays tab ---------- */
export function SignalPlaysTab() {
  const { state, go } = useStore()
  const { plays } = useSignalPlays()
  if (!plays.length) return <Empty icon="signal" title="No signal plays yet" body="Start a play from a buyer signal: a website visit, a usage change, a job change or a CRM event.">
    <button className="btn primary" onClick={() => go('/plays/signal-new')}>New signal play</button></Empty>
  return (
    <div className="stack16">
      <div className="plays-cards">{plays.map(p => { const c = creditFor(state, p), last = (p.runs || [])[0]; return (
        <button key={p.id} className="plays-card" onClick={() => go('/journeys/' + p.id)}>
          <span className="row gap8"><Icon name={trig(p.trigger.type).icon} /><b className="truncate grow">{p.name}</b><span className="chip">{trig(p.trigger.type).label}</span></span>
          <span className="muted small truncate">{triggerLine(p.trigger)}</span>
          <span className="faint small">{STEP_KEYS.filter(k => p.steps[k].on).length} of 5 steps on · {last ? `last run ${fmtAgo(last.at)}` : 'not run yet'}</span>
          <span className="plays-mini"><span><b>{c.triggered}</b> triggered</span><span><b>{c.enrolled}</b> enrolled</span><span><b>{c.approved}</b> approved</span><span><b>{c.deals.length}</b> deals</span></span>
        </button>) })}</div>
      <CreditTable plays={plays} />
    </div>
  )
}

/* Pipeline credit, 1 row per journey and the deals each 1 started. */
function CreditTable({ plays }) {
  const { state } = useStore()
  const rows = plays.map(p => ({ p, c: creditFor(state, p) })), deals = rows.flatMap(r => r.c.deals.map(d => ({ ...d, play: r.p.name })))
  return (
    <section className="card">
      <h2 className="h3">Pipeline credit</h2>
      <p className="muted small mt8">First touch: a deal goes to the signal play whose approved email reached the company first. Counted from what happened in Raya. Sample data.</p>
      <div className="plays-scroll mt8" tabIndex={0} role="region" aria-label="Pipeline credit table">
        <table className="plays-table"><thead><tr><th scope="col">Journey</th><th scope="col">Signal</th>{['Companies triggered', 'People enrolled', 'Emails approved', 'Replies', 'Meetings', 'Deals'].map(h => <th key={h} scope="col" className="num">{h}</th>)}</tr></thead>
          <tbody>{rows.map(({ p, c }) => <tr key={p.id}><td>{p.name}</td><td>{trig(p.trigger.type).label}</td>{[c.triggered, c.enrolled, c.approved, c.replies, c.meetings, c.deals.length].map((x, i) => <td key={i} className="num">{x}</td>)}</tr>)}</tbody></table>
      </div>
      {deals.length > 0 && <ul className="signal-plays-deals">{deals.map(d => <li key={d.id}><b className="truncate">{d.name}</b><span className="muted small">{d.play}: {d.signal.type.toLowerCase()}, {d.signal.text}</span></li>)}</ul>}
    </section>
  )
}

/* The trigger, conditions and steps form (18 Oct 2026): used by a new signal play and by a sequence's Start when tab (fixedSeq: the
   Enroll step always targets that sequence, so it has no picker and no switch). */
export function SignalFields({ p, setP, fixedSeq }) {
  const { state } = useStore()
  // Journeys that reach out, listed by name; the value is the journey's rhythm (its sequence id).
  const seqs = (state.journeys || []).filter(j => j.sequenceId).map(j => ({ id: j.sequenceId, name: j.name, active: j.status === 'live' }))
  const set = (k, patch) => setP(x => ({ ...x, [k]: { ...x[k], ...patch } }))
  const setStep = (k, patch) => setP(x => ({ ...x, steps: { ...x.steps, [k]: { ...x.steps[k], ...patch } } }))
  const pickTrigger = type => setP(x => ({ ...x, trigger: type === 'web' ? { type, page: '/pricing', minVisits: 3 } : type === 'usage' ? { type, metric: 'any', direction: 'drop', minPct: 10 } : type === 'job' ? { type, titles: '' } : { type, kind: 'stage', stage: 'any' } }))
  const live = useMemo(() => new Set(signalsFor(p.trigger).map(x => x.accountId)).size, [p.trigger])
  const t = p.trigger, S = p.steps
  return (
    <>
          <section><h2 className="h3">Trigger</h2><p className="muted small">The buyer signal that starts the journey.</p>
            <div className="signal-plays-triggers" role="radiogroup" aria-label="Trigger">{TRIGGERS.map(x => <button key={x.id} type="button" role="radio" aria-checked={t.type === x.id} className={'signal-plays-trigger' + (t.type === x.id ? ' on' : '')} onClick={() => t.type !== x.id && pickTrigger(x.id)}>
              <Icon name={x.icon} /><span className="min-width-0"><b>{x.label}</b><small className="muted">{x.desc}</small></span></button>)}</div>
            <div className="signal-plays-params">
              {t.type === 'web' && <><label className="signal-plays-field"><span>Page</span><Select className="input select" value={t.page} onChange={e => set('trigger', { page: e.target.value })}><option value="any">Any page</option>{WEB_PAGES.map(x => <option key={x}>{x}</option>)}</Select></label>
                <label className="signal-plays-field"><span>Visits this week, at least</span><input type="number" min={1} className="input" value={t.minVisits} onChange={e => set('trigger', { minVisits: Math.max(1, +e.target.value || 1) })} /></label></>}
              {t.type === 'usage' && <><label className="signal-plays-field"><span>Metric</span><Select className="input select" value={t.metric} onChange={e => set('trigger', { metric: e.target.value })}><option value="any">Seats or invites</option>{USAGE_METRICS.map(x => <option key={x}>{x}</option>)}</Select></label>
                <label className="signal-plays-field"><span>Direction</span><Select className="input select" value={t.direction} onChange={e => set('trigger', { direction: e.target.value })}><option value="drop">Drops</option><option value="rise">Rises</option><option value="any">Either way</option></Select></label>
                <label className="signal-plays-field"><span>Change of at least (%)</span><input type="number" min={0} className="input" value={t.minPct} onChange={e => set('trigger', { minPct: Math.max(0, +e.target.value || 0) })} /></label></>}
              {t.type === 'job' && <label className="signal-plays-field wide"><span>Title has (optional, comma separated)</span><input className="input" value={t.titles} onChange={e => set('trigger', { titles: e.target.value })} placeholder="For example: Revenue, RevOps" /></label>}
              {t.type === 'crm' && <><label className="signal-plays-field"><span>Event</span><Select className="input select" value={t.kind} onChange={e => set('trigger', { kind: e.target.value })}><option value="stage">Deal stage change</option><option value="role">New contact role</option></Select></label>
                {t.kind === 'stage' && <label className="signal-plays-field"><span>Moves to</span><Select className="input select" value={t.stage} onChange={e => set('trigger', { stage: e.target.value })}><option value="any">Any stage</option>{CRM_STAGES.map(x => <option key={x}>{x}</option>)}</Select></label>}</>}
            </div>
            <p className="faint small mt8" role="status">{`${live} ${live === 1 ? 'company' : 'companies'}`} in the sample data {live === 1 ? 'has' : 'have'} this signal now.</p></section>

          <section><h2 className="h3">Conditions</h2><p className="muted small">A company must pass both before any step runs.</p>
            <div className="signal-plays-params">
              <label className="signal-plays-field"><span>ICP fit at or above</span><input type="number" min={0} max={100} className="input" value={p.conditions.fitMin} onChange={e => set('conditions', { fitMin: Math.min(100, Math.max(0, +e.target.value || 0)) })} /></label>
              <label className="signal-plays-field"><span>Company owner</span><Select className="input select" value={p.conditions.ownerId} onChange={e => set('conditions', { ownerId: e.target.value })}><option value="any">Any owner</option>{USERS.map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}</Select></label>
            </div></section>

          <section><h2 className="h3">Steps</h2><p className="muted small">They run in this order for each company. Turn off any you do not want.</p>
            <ol className="signal-plays-chain">{STEP_KEYS.map((k, i) => <li key={k} className={S[k].on ? '' : 'off'}>
              <div className="row gap8"><span className="signal-plays-number">{i + 1}</span><Icon name={STEP_ICON[k]} /><b className="grow">{fixedSeq && k === 'enroll' ? 'Enroll in this sequence' : STEP_LABEL[k]}</b>{!(fixedSeq && k === 'enroll') && <Toggle on={S[k].on} onChange={() => setStep(k, { on: !S[k].on })} label={`${STEP_LABEL[k]} step`} />}</div>
              {S[k].on && <div className="signal-plays-config">
                {k === 'enrich' && <p className="muted small">Adds industry, size, warehouse and funding from the sample fields.</p>}
                {k === 'people' && <label className="signal-plays-field wide"><span>Titles to find (comma separated)</span><input className="input" value={S.people.titles} onChange={e => setStep('people', { titles: e.target.value })} /></label>}
                {k === 'qualify' && <label className="signal-plays-field wide"><span>Rule, in plain words</span><textarea className="input" rows={2} value={S.qualify.rule} onChange={e => setStep('qualify', { rule: e.target.value })} />
                  <small className="faint">Raya checks size, warehouse, funding, ICP, new CRO, customer and open deal. It gives a reason for each company.</small></label>}
                {k === 'enroll' && fixedSeq && <p className="muted small">People who pass go into this sequence. Step 1 waits in Review for your approval, with the signal in the first line.</p>}
                {k === 'enroll' && !fixedSeq && <label className="signal-plays-field wide"><span>Journey</span><Select className="input select" value={S.enroll.sequenceId} onChange={e => setStep('enroll', { sequenceId: e.target.value })}>
                  {!seqs.length && <option value="">No journeys yet</option>}{seqs.map(q => <option key={q.id} value={q.id}>{q.name}{q.active ? '' : ' (paused)'}</option>)}</Select>
                  <small className="faint">{seqs.length ? 'Step 1 waits in Review for your approval. The signal goes into the first email.' : 'Create a sequence first, or turn this step off to save.'}</small></label>}
                {/* Journeys (Proposed, 19 Oct 2026): each qualified account also gets a New logo run, so a reply moves on to a meeting. */}
                {k === 'enroll' && <label className="row gap8 small mt8"><input type="checkbox" checked={!!S.enroll.journey} onChange={e => setStep('enroll', { journey: e.target.checked })} />Also start a New logo journey for each company</label>}
                {k === 'slack' && <label className="signal-plays-field wide"><span>Channel</span><input className="input" value={S.slack.channel} onChange={e => setStep('slack', { channel: e.target.value })} />
                  <small className="faint">Simulated. Raya shows the message and posts nothing.</small></label>}
              </div>}
            </li>)}</ol></section>

    </>
  )
}

/* 1 run: match on the sample signals, enroll every qualified person in 1 batch through enrollIn (pending drafts in Review), then give
   each draft its signal line and draft.signal. saveRuns(fn) stores runs wherever the play lives (a signal play or a sequence). */
export function runSignal(p, { getState, enrollIn, dispatch, notify, saveRuns, seqName }) {
  const out = runPlay(getState(), p), t0 = now(), rid = newId('spr'), ids = [...new Set(out.results.flatMap(r => r.enrollIds))]
  const said = ids.length ? enrollIn(p.steps.enroll.sequenceId, ids) : null
  // Journeys (19 Oct 2026): 1 run per qualified account in the journey that owns this rhythm, on the people this signal enrolled. The batch is the run's step 1.
  const owner = (getState().journeys || []).find(j => j.sequenceId === p.steps.enroll.sequenceId)
  if (ids.length && (p.steps.enroll.journey || owner)) { const go = out.results.filter(r => r.enrollIds.length)
    dispatch({ type: 'journeyStart', journeyId: owner?.id || JOURNEY_IDS.newlogo, accountIds: go.map(r => r.accountId), from: 'Signal play: ' + p.name, people: Object.fromEntries(go.map(r => [r.accountId, r.enrollIds])), sequenceId: p.steps.enroll.sequenceId, noEnroll: true }) }
  saveRuns(runs => [{ id: rid, at: t0, ...out, line: said?.text || '' }, ...(runs || [])].slice(0, 5))
  if (!ids.length) return notify(`${`${out.results.length} ${out.results.length === 1 ? 'company' : 'companies'}`} matched. Nobody to enroll.`)
  setTimeout(() => {
    const s = getState(), b = (s.runs || []).filter(r => r?.kind === 'enroll' && r.sequenceId === p.steps.enroll.sequenceId && r.createdAt >= t0).at(-1)
    const ds = b ? (s.drafts || []).filter(d => (b.draftIds || []).includes(d.id)) : []
    for (const d of ds) { const line = lineFor(p, d.whatId, d.whoId); dispatch({ type: 'draftUpdate', id: d.id, patch: { body: withSignal(d.body, line), signal: { playId: p.id, accountId: d.whatId, type: out.results.find(r => r.accountId === d.whatId)?.sig.type || '', text: line } } }) }
    const name = seqName || 'the sequence'
    saveRuns(runs => (runs || []).map(r => r.id !== rid ? r : { ...r, batchRunId: b?.id, results: r.results.map(z => {
      if (!z.enrollIds.length || !z.steps.enroll.on || z.steps.enroll.text) return z
      const went = ds.filter(d => d.whatId === z.accountId).map(d => d.whoId), left = z.enrollIds.length - went.length
      const text = went.length ? `${(went.length === 1 ? '1 person' : went.length + ' people')} in the ${name} batch, waiting in Review.${left ? ` ${left} left out: already in a journey or no verified email.` : ''}` : 'Nobody new: already in a sequence or no verified email.'
      return { ...z, steps: { ...z.steps, enroll: { on: true, text, tone: went.length ? 'ok' : 'warn' } } }
    }) }))
    notify(ds.length ? `${n(ds.length, 'email')} ${ds.length === 1 ? 'waits' : 'wait'} in Review. Nothing sends until you approve.` : said.text)
  }, 120)
}

/* ---------- New signal play ---------- */
export function NewSignalPlay() {
  const { state, go, notify } = useStore()
  const { save } = useSignalPlays()
  // Journeys that reach out, listed by name; the value is the journey's rhythm (its sequence id).
  const seqs = (state.journeys || []).filter(j => j.sequenceId).map(j => ({ id: j.sequenceId, name: j.name, active: j.status === 'live' }))
  const [p, setP] = useState(() => blankPlay(seqs[0]?.id || ''))
  const S = p.steps
  const ok = p.name.trim() && (!S.enroll.on || S.enroll.sequenceId)
  const create = runNow => {
    const id = newId('spl')
    save(ps => [{ ...p, id, name: p.name.trim(), createdAt: now(), ownerId: state.user.Id, runs: [] }, ...ps])
    notify(runNow ? 'Signal play saved. Run it on the sample data.' : 'Signal play saved')
    go('/journeys/' + id + (runNow ? '?run=1' : ''))
  }
  return (
    <>
      <PageHead title="New signal play" back="/plays?tab=signal" />
      <div className="page-body narrow">
        <div className="card trigger-form">
          <section><h2 className="h3">Name</h2>
            <div className="row gap8 mt8"><input className="input grow" value={p.name} onChange={e => setP(x => ({ ...x, name: e.target.value }))} placeholder="For example: Pricing page visitors" aria-label="Signal play name" autoFocus />
              <button className="btn sm" onClick={() => setP(samplePlay(seqs[0]?.id || ''))}>Use a sample</button></div></section>

          <SignalFields p={p} setP={setP} />

          <div className="row gap8 wrap plays-wizard-foot">
            <button className="btn" onClick={() => go('/journeys?tab=signal')}>Cancel</button><span className="grow" />
            <button className="btn" disabled={!ok} onClick={() => create(false)}>Save journey</button>
            <button className="btn primary" disabled={!ok} onClick={() => create(true)}>Save and run</button>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- 1 signal play ---------- */
export function SignalPlayPage({ id }) {
  const { state, dispatch, getState, go, route, notify, enrollIn } = useStore()
  const { plays, update } = useSignalPlays()
  const p = plays.find(x => x.id === id)
  if (!p) return <><PageHead back="/journeys?tab=signal" title="Journey not found" /><div className="page-body"><Empty icon="signal" title="This signal play is gone"><button className="btn" onClick={() => go('/journeys?tab=signal')}>All signal plays</button></Empty></div></>
  const seq = (state.sequences || []).find(q => q?.id === p.steps.enroll.sequenceId)
  /* 1 run: match, then enroll every qualified person in 1 batch through enrollIn (pending drafts in Review). After the store has the
     batch, each draft gets its signal line and draft.signal, and each account's Enroll step says who went in. */
  const run = () => {
    runSignal(p, { getState, enrollIn, dispatch, notify, seqName: seq?.name, saveRuns: f => update(p.id, x => ({ runs: f(x.runs || []) })) })
    if (route.query.run) go('/journeys/' + p.id)
  }
  const last = (p.runs || [])[0]
  return (
    <>
      <PageHead back="/journeys?tab=signal" title={p.name}><button className="btn primary sm" onClick={run}><Icon name="journey" />Run on sample data</button></PageHead>
      <div className="page-body">
        <div className="stack16">
          <section className="card">
            <div className="trigger-flow" aria-label="Journey steps">
              <span className="chip confidence"><Icon name={trig(p.trigger.type).icon} />{trig(p.trigger.type).label}: {triggerLine(p.trigger)}</span><Icon name="right" />
              <span className="chip"><Icon name="filter" />ICP fit {p.conditions.fitMin} or above{p.conditions.ownerId !== 'any' ? `, owner ${ownerName(p.conditions.ownerId)}` : ''}</span>
              {STEP_KEYS.map(k => <span key={k} className="row gap6"><Icon name="right" /><span className={'chip' + (p.steps[k].on ? '' : ' trigger-off')}><Icon name={STEP_ICON[k]} />{k === 'enroll' && p.steps.enroll.on && seq ? `Enroll in ${seq.name}` : STEP_LABEL[k]}{p.steps[k].on ? '' : ' (off)'}</span></span>)}
            </div>
            {p.steps.qualify.on && <p className="muted small mt8">Qualify rule: {p.steps.qualify.rule}</p>}
            <p className="faint small mt8">Signals are sample data. Enrolling waits in Review. Slack is simulated.</p>
          </section>
          {route.query.run && !last && <div className="signal-plays-note row gap8 wrap"><Icon name="info" /><span className="grow">Saved. Run it to see which companies match today.</span><button className="btn primary sm" onClick={run}>Run on sample data</button></div>}
          <PlayCredit p={p} />
          {!last ? <Empty icon="journey" title="Not run yet" body="Run it on the sample signals to see which companies match and what each step does." /> : <RunView p={p} r={last} />}
        </div>
      </div>
    </>
  )
}

export function PlayCredit({ p }) {
  const { state } = useStore()
  const c = creditFor(state, p)
  const kpis = [['Companies triggered', c.triggered], ['People enrolled', c.enrolled], ['Emails approved', c.approved], ['Replies', c.replies], ['Meetings', c.meetings], ['Deals', c.deals.length]]
  return (
    <section className="card" aria-label="Pipeline credit">
      <h2 className="h3">Pipeline credit</h2>
      <div className="signal-plays-kpis mt8">{kpis.map(([l, v]) => <div key={l}><b>{v}</b><span className="muted small">{l}</span></div>)}</div>
      {c.deals.length > 0 && <ul className="signal-plays-deals">{c.deals.map(d => <li key={d.id}><b className="truncate">{d.name}</b><span className="muted small">Started by {d.signal.type.toLowerCase()}: {d.signal.text}</span></li>)}</ul>}
      <p className="faint small mt8">First touch: each deal goes to the signal whose approved email reached the company first. Counted from Raya only, 0 until it happens. Sample data.</p>
    </section>
  )
}

export function RunView({ p, r }) {
  const { go } = useStore()
  return (
    <section className="stack16">
      <div className="row gap8 wrap"><h2 className="h3 grow">Last run, {fmtAgo(r.at)}</h2>{r.batchRunId && <button className="btn sm" onClick={() => go('/review')}><Icon name="inbox" />Open Review</button>}</div>
      <p className="muted small">{`${r.results.length} ${r.results.length === 1 ? 'company' : 'companies'}`} matched.{r.line ? ' ' + r.line : ''}</p>
      {r.leftOut.length > 0 && <p className="faint small">Left out by the conditions: {r.leftOut.map(x => `${x.name} (${x.why})`).join(', ')}.</p>}
      {!r.results.length ? <Empty icon="filter" title="No company matched" body="Try a lower visit count or ICP fit." /> : <div className="signal-plays-results">{r.results.map(x => (
        <article key={x.accountId} className="card signal-plays-result">
          <div className="row gap8"><button className="link-button truncate grow signal-plays-acc" onClick={() => go('/accounts/' + x.accountId)}>{x.name}</button>
            {x.verdict === false ? <span className="chip">Not qualified</span> : x.verdict ? <span className="chip confidence"><Icon name="checkCircle" />Qualified</span> : <span className="chip">Not checked</span>}</div>
          <p className="faint small">{x.owner} · ICP fit {x.fit}</p>
          <p className="signal-plays-why small"><Icon name="lightbulb" /><span><b>Why it matched.</b> {x.sig.type}: {x.sig.why}</span></p>
          <ol className="signal-plays-did">{STEP_KEYS.map(k => { const st = x.steps[k]; return <li key={k} className={(st.on ? '' : 'off ') + (st.tone || '')}><Icon name={STEP_ICON[k]} /><span className="min-width-0"><b>{STEP_LABEL[k]}</b> {st.text || 'Working'}{k === 'slack' && st.on ? <em className="faint"> Simulated.</em> : null}</span></li> })}</ol>
        </article>))}</div>}
    </section>
  )
}
