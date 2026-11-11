import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { teamPath } from '../teammates'
import Icon from '../icons'
import { AUTOPILOT_AFTER, OUTBOUND_PROMPT, OUTBOUND_SUGGESTIONS, PERF, TUNING_SETTINGS } from '../data'
import { useStore } from '../store'
import DataTable from '../components/DataTable'
import { Modal, Toggle } from '../components/ui'
import { PageHead } from '../components/PageHead'
import { has } from '../connect'
import { prospectDraft, tuningSummary } from '../jobs'
import { companyOf, displayName, personById, placeOf, recipientOf } from '../model'
import { LOADER_MS, LOADER_STEPS, outboundPlan, parseConstraint, planDiff } from '../outboundPlan'
import { ToolRow } from '../components/OutboundRun'
import '../styles/outbound-plan.css'
import '../styles/prospect-search.css'

/* Outbound prompt (screenshot): opens as a floating box over the jobs table. */
export function OutboundPrompt({ onClose, inbound }) {
  const { go } = useStore()
  const [v, setV] = useState('')
  const [mine, setMine] = useState(false)
  const submit = (text = v) => { const t = text.trim(); if (!t) return; onClose?.(); go('/agents/new/outbound?p=' + encodeURIComponent(t) + (mine ? '&mine=1' : '') + (inbound ? '&kind=inbound' : '')) }
  useEffect(() => { const k = e => e.key === 'Escape' && onClose?.(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="overlay blur" onMouseDown={e => e.target === e.currentTarget && onClose?.()}>
      <div className="build float" role="dialog" aria-label={inbound ? "New inbound job for Inbound Responder" : "New outbound job for Outbound Prospector"}>
        <div className="build-top">
          <textarea rows={4} autoFocus value={v} placeholder={OUTBOUND_PROMPT} aria-label="Who do you want to reach?" onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }} />
          <div className="row">
            <label className="row gap12 home-toggle"><Toggle on={mine} label="Limit prospecting to my companies" onChange={() => setMine(m => !m)} />My companies only</label>
            <span className="grow" />
            <button className={'send big' + (v.trim() ? ' ready' : '')} aria-label="Start" onClick={() => submit(v || OUTBOUND_PROMPT)}><Icon name="up" /></button>
          </div>
        </div>
        <div className="build-tray">
          <div className="tray-grid">{OUTBOUND_SUGGESTIONS.map((s, i) => (
            <button key={s.title} className="tpl-card compact" onClick={() => setV(s.prompt)} title={s.prompt}>
              <h3>{s.title}</h3>
            </button>
          ))}</div>
        </div>
      </div>
    </div>
  )
}

/* Prospect review (screenshot fields: avatar, name + LinkedIn, company link, title + location, fit) on the shared table.
   Selection means "keep": rejected prospects cannot be kept. A prospect row is { whoId, ok, reason?, logo? } (jobs.js prospectSet);
   prospectView adds what the table shows from the person record. Rows and the kept list are keyed by whoId.
   Column keys (k) stay as they were, so saved column picks still match. */
const prospectView = (r, search) => { const p = personById(r.whoId), f = search?.rows.find(x => x.whoId === r.whoId); return { ...r, id: r.whoId, name: displayName(p), company: companyOf(p), title: p?.Title || '', place: placeOf(p), ...(f ? { round: f.round, stack: f.stack, email: f.email, verified: f.verified } : {}) } }

/* The filters Raya read from the prompt, as chips, and what it could not filter on (Proposed, 18 Oct 2026, Unify reference). */
function FilterChips({ search }) {
  if (!search) return null
  return (
    <div className="row gap6 wrap outbound-plan-chips" aria-label="Filters from your prompt">
      {search.filters.map(x => <span key={x.kind} className="chip"><Icon name="filter" />{x.label}: {x.value}</span>)}
      {search.notFiltered.map(x => <span key={x} className="chip muted" title="The sample data has nothing to check this against.">Not filtered: {x}</span>)}
    </div>
  )
}
const P_FIRST = { k: 'name', label: 'Person', icon: 'user', w: 230, sort: p => p.name, cell: p => <span className="row gap8 min-width-0"><span className="initial">{p.name[0]}</span><b className="truncate">{p.name}</b><span className="linkedin">in</span></span> }
const P_COLS = [
  { k: 'co', label: 'Company', icon: 'building', w: 180, sort: p => p.company, cell: p => <span className="row gap8 min-width-0"><span className="company-initial">{p.company[0]}</span><span className="truncate company-link">{p.company}</span></span> },
  { k: 'title', label: 'Title', icon: 'role', w: 190, sort: p => p.title, cell: p => <span className="truncate">{p.title}</span> },
  { k: 'loc', label: 'Location', icon: 'globe', w: 190, sort: p => p.place, cell: p => <span className="truncate muted">{p.place}</span> },
  { k: 'fit', label: 'Fit', icon: 'thumbUp', w: 200, sort: p => p.ok === false ? 1 : 0, csv: p => p.ok === false ? p.reason : 'Good Fit', cell: p => p.ok === false ? <span className="row gap6 muted"><Icon name="thumbDown" fill className="bad" /><span className="truncate">{p.reason || 'Not a Fit'}</span></span> : <span className="row gap6"><Icon name="thumbUp" fill className="ok" />Good Fit</span> },
]
/* Company-filter columns (Proposed, 18 Oct 2026, after the Unify reference): Round, Tech stack and Email from prospectSearch.js. 'Unknown'
   when the seed record has none. Own table id, so the saved column picks of the plain prospect table stay as they were. */
const S_COLS = [
  { k: 'round', label: 'Round', icon: 'amount', w: 120, sort: p => p.round, cell: p => <span className={'truncate' + (p.round === 'Unknown' ? ' muted' : '')}>{p.round}</span> },
  { k: 'stack', label: 'Tech stack', icon: 'record', w: 150, sort: p => p.stack, cell: p => <span className={'truncate' + (p.stack === 'Unknown' ? ' muted' : '')}>{p.stack}</span> },
  { k: 'email', label: 'Email', icon: 'mail', w: 230, sort: p => p.email, cell: p => p.email ? <span className="row gap6 min-width-0"><span className="truncate">{p.email}</span>{p.verified ? <Icon name="verified" className="ok" /> : <small className="muted">Not verified</small>}</span> : <span className="muted">No email on file</span> },
]
function ProspectTable({ rows, kept, onToggle, search }) {
  return <DataTable id={search ? 'prospects-filtered' : 'prospects'} rows={rows} rowKey={p => p.whoId} first={P_FIRST} columns={search ? [P_COLS[0], ...S_COLS, P_COLS[1], P_COLS[3]] : P_COLS} picked={kept} onPicked={v => { const changed = [...v.filter(x => !kept.includes(x)), ...kept.filter(x => !v.includes(x))]; changed.forEach(onToggle) }}
    canPick={p => p.ok !== false} pickLabel="kept" rowClass={p => p.ok === false ? 'muted-row' : ''} exportName="prospects" />
}


/* Agent tuning card (screenshot): summary + Edit, 6 settings. */
export function TuningCard({ summary, settings, onSave }) {
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState({ summary, settings })
  useEffect(() => setDraft({ summary, settings }), [summary, settings])
  const val = s => s.kind === 'bool' ? (s.value ? 'On' : 'Off') : s.value
  const bump = (id, f) => setDraft(d => ({ ...d, settings: d.settings.map(x => x.id === id ? { ...x, value: f(x) } : x) }))
  return (
    <div className="tuning">
      <div className="tuning-top row top gap12">
        <Icon name="spark" />
        <div className="grow min-width-0"><b>Tuning</b>
          {edit ? <textarea className="input mt8" rows={3} value={draft.summary} onChange={e => setDraft(d => ({ ...d, summary: e.target.value }))} /> : <p className="muted clamp2">{summary}</p>}
        </div>
        {edit ? <span className="row gap8"><button className="btn sm" onClick={() => { setDraft({ summary, settings }); setEdit(false) }}>Discard</button><button className="btn primary sm" onClick={() => { onSave(draft); setEdit(false) }}>Save</button></span>
          : <button className="btn" onClick={() => setEdit(true)}><Icon name="edit" />Edit</button>}
      </div>
      {edit && <div className="draft-bar row gap8 tuning-draft"><Icon name="edit" />Unsaved draft. The running job keeps the saved brief until you save.</div>}
      <div className="tuning-grid">{(edit ? draft.settings : settings).map(s => (
        <div key={s.id} className="row gap12 tuning-item">
          <Icon name={s.icon} /><span className="grow muted">{s.label}</span>
          {edit ? (s.kind === 'bool' ? <Toggle on={s.value} label={s.label} onChange={() => bump(s.id, x => !x.value)} />
            : <span className="row gap6"><button className="icon-button sm" aria-label={'Fewer ' + s.label} onClick={() => bump(s.id, x => Math.max(0, x.value - 1))}>−</button>{s.value}<button className="icon-button sm" aria-label={'More ' + s.label} onClick={() => bump(s.id, x => x.value + 1)}>+</button></span>)
            : <span>{val(s)}</span>}
        </div>
      ))}</div>
    </div>
  )
}

/* Step editor (screenshot): "Step 1: Agent Email | Automatic Send", Auto-send toggle, Preview card.
   Earned autopilot (Proposed): an Email or LinkedIn step stays locked to manual until the agent has AUTOPILOT_AFTER
   approvals with no edits (clean). Turning it on early asks first. sample: a real draft for the preview.
   steps: a Sequence's steps ({ id, channel, day, mode, subject }). A step added or duplicated here gets its own id. */
export function StepList({ steps, onChange, clean, sample }) {
  const { state, newId } = useStore()
  const [open, setOpen] = useState(0)
  const [early, setEarly] = useState(null) // step index waiting on 'Turn on autopilot early?'
  const kind = { Email: 'Email', Call: 'Call', LinkedIn: 'LinkedIn' }
  const set = (i, patch) => onChange(steps.map((s, j) => j === i ? { ...s, ...patch } : s))
  const locked = s => clean != null && s.mode !== 'auto' && (s.channel === 'Email' || s.channel === 'LinkedIn') && clean < AUTOPILOT_AFTER
  // No draft yet: a neutral preview with the user's pitch line and no invented facts, like every prospect draft (jobs.js prospectDraft).
  const to = (sample && recipientOf(sample).name) || 'Sample prospect', body = sample?.body || `Hi there,\n\n${state.pitch}\n\nWorth 30 minutes next week?\n\n${state.user.Name}`
  const first = sample ? to.split(' ')[0] : null
  return (
    <div className="steps">{steps.map((s, i) => {
      const auto = s.mode === 'auto', lock = locked(s)
      return (
        <div key={s.id || i} className="step">
          <span className="step-dot" />
          <div className="step-head row gap8">
            <Icon name="drag" className="faint" /><Icon name={s.channel === 'Email' ? 'spark' : s.channel === 'Call' ? 'call' : 'linkedin'} />
            <button className="row gap6 step-title" onClick={() => setOpen(open === i ? -1 : i)}>Step {i + 1}: {kind[s.channel]} | {auto ? 'Automatic Send' : 'Manual Send'}<Icon name="chev" className={open === i ? 'flip' : ''} /></button>
            <span className="grow" />
            {lock && <span className="row gap6 lock-note"><Icon name="lock" className="faint" /><small className="muted">Unlocks after {AUTOPILOT_AFTER} approvals with no edits ({clean} of {AUTOPILOT_AFTER})</small></span>}
            <Toggle on={auto} label="Auto-send" onChange={() => lock ? setEarly(i) : set(i, { mode: auto ? 'manual' : 'auto' })} /><span className="muted">Auto-send</span>
            <span title="On: this step sends without asking."><Icon name="info" className="faint" /></span>
            <button className="icon-button" aria-label="Duplicate step" onClick={() => onChange([...steps.slice(0, i + 1), { ...s, id: newId('stp') }, ...steps.slice(i + 1)])}><Icon name="dup" /></button>
            <button className="icon-button" aria-label="Delete step" onClick={() => onChange(steps.filter((_, j) => j !== i))}><Icon name="trash" /></button>
          </div>
          {open === i && (
            <div className="preview">
              <span className="preview-tag">Preview</span>
              {s.channel === 'Email' ? (
                <>
                  <div className="row gap16 preview-line"><span className="muted preview-label">To</span><span className="turn-on-chip row gap6"><span className="initial">{to[0]}</span>{to}<Icon name="edit" className="faint" /></span><span className="grow" /><span className="row gap6 small muted"><Icon name="check" className="ok" />Saved</span><b>Step {i + 1}</b><Icon name="clock" className="faint" /></div>
                  <div className="row gap16 preview-line"><span className="muted preview-label">Subject</span><input className="preview-subject" value={s.subject} onChange={e => set(i, { subject: e.target.value })} aria-label="Subject" /></div>
                  <button className="row gap6 small muted preview-add-copy">Add Cc/Bcc<Icon name="chev" /></button>
                  <div className="preview-body">{body.split('\n').map((l, k) => <p key={k}>{l || ' '}</p>)}</div>
                </>
              ) : (
                <div className="preview-body"><p><b>{s.channel === 'Call' ? 'Call script' : 'LinkedIn note'}</b></p><p className="mt8">{s.channel === 'Call' ? `Say why you are calling${first ? ' ' + first : ''}. Ask how the team works today. Offer 30 minutes next week.` : `Hi${first ? ' ' + first : ''}, I would like to connect and share what Raya does for sales teams.`}</p></div>
              )}
              <small className="faint mt12">Day {s.day}. Sample prospect shown.{s.channel === 'Email' && i === 0 ? ' Each prospect gets this draft with their name and company.' : ''}</small>
            </div>
          )}
        </div>
      )
    })}
    <button className="btn sm add-step" onClick={() => onChange([...steps, { id: newId('stp'), channel: 'Email', day: (steps.at(-1)?.day || 0) + 3, mode: 'manual', subject: 'Following up' }])}><Icon name="plus" />Add step</button>
    {early != null && <Modal title="Turn on autopilot early?" size="small" onClose={() => setEarly(null)}
      foot={<><span className="grow" /><button className="btn" onClick={() => setEarly(null)}>Cancel</button><button className="btn primary" onClick={() => { set(early, { mode: 'auto' }); setEarly(null) }}>Turn on anyway</button></>}>
      <p>Raya has {clean} {clean === 1 ? 'approval' : 'approvals'} to learn from. This step will send without review.</p>
    </Modal>}
    </div>
  )
}

/* Performance chart (screenshot): 3 series, last 30 days. The SVG is drawn at its real pixel width (measured), so the 12px axis
   labels stay 12px at every width. A date label needs DATE_PX: when the points sit closer, every 2nd (or 3rd) date shows, counted
   back from today, so the last label is always today. */
const DATE_PX = 48
export function PerfChart() {
  const H = 260, L = 34, R = 16, T = 12, B = 30
  const box = useRef(), [W, setW] = useState(640)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const read = () => { const cs = getComputedStyle(el), w = Math.floor(el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)); if (w > 0) setW(w) }
    read()
    if (typeof ResizeObserver !== 'function') { window.addEventListener('resize', read); return () => window.removeEventListener('resize', read) }
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const max = 8, n = PERF.dates.length, step = (W - L - R) / (n - 1), every = Math.max(1, Math.ceil(DATE_PX / step))
  const x = i => L + i * step, y = v => T + (1 - v / max) * (H - T - B)
  const [hover, setHover] = useState(null)
  // 10 Nov 2026 (Apple HIG charts): the chart says its point in words, and its values read without a pointer. The summary is the
  // 30-day total per series, from PERF. Arrow keys on the focused chart step through the days.
  const summary = PERF.series.map(s => `${s.name} ${s.values.reduce((a, v) => a + v, 0)}`).join(', ')
  const onKey = e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); setHover(h => Math.max(0, Math.min(n - 1, (h ?? (e.key === 'ArrowLeft' ? n : -1)) + (e.key === 'ArrowLeft' ? -1 : 1)))) }
  return (
    <div className="card perf">
      <div className="row perf-head"><b className="grow">Performance</b><span className="muted small">last 30 days</span></div>
      <div className="row gap16 wrap legend">{PERF.series.map((s, k) => <span key={s.name} className="row gap6 small"><i className={'chart-series-' + (k + 1)} />{s.name}</span>)}</div>
      <p className="muted small perf-summary">Last 30 days: {summary}.</p>
      <div ref={box} className="perf-plot">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="perf-svg" role="img" aria-label={`Performance over the last 30 days: ${summary}`} tabIndex={0} onKeyDown={onKey} onBlur={() => setHover(null)} onMouseLeave={() => setHover(null)}>
        {[0, 2, 4, 6, 8].map(v => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid-line" /><text x={L - 10} y={y(v) + 4} className="axis-label" textAnchor="end">{v}</text></g>)}
        {PERF.dates.map((d, i) => (n - 1 - i) % every === 0 && <text key={d} x={x(i)} y={H - 8} className="axis-label" textAnchor="middle">{d}</text>)}
        {PERF.series.map((s, k) => <g key={s.name} className={'chart-series-' + (k + 1)}><polyline points={s.values.map((v, i) => x(i) + ',' + y(v)).join(' ')} />{s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 5 : 3.5} />)}</g>)}
        {PERF.dates.map((d, i) => <rect key={d} x={x(i) - Math.min(20, step / 2)} y={T} width={Math.min(40, step)} height={H - T - B} fill="transparent" onMouseEnter={() => setHover(i)} />)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="perf-hover-line" />}
      </svg>
      </div>
      {hover != null && <div className="tip small" aria-live="polite">{PERF.dates[hover]}: {PERF.series.map(s => `${s.name} ${s.values[hover]}`).join(' · ')}</div>}
    </div>
  )
}

/* Reasoning (Proposed, 18 Oct 2026, after Rox's Reasoning panel, mKk4glxynss @ 1:00.0 and TPrHqqD_zTg @ 0:31.1): the plan in plain
   words, the defaults Raya chose for what the prompt left out (and why), and the sample person the preview drafts for.
   stream: lines appear 1 at a time (the prototype paces them, there is no model). open: starts expanded. */
const REASON_MS = 380
function ReasoningPanel({ lines, defaults, stream = false, open: open0 = true, title = 'Reasoning' }) {
  const [open, setOpen] = useState(open0)
  const [k, setK] = useState(stream ? 0 : lines.length)
  useEffect(() => { if (!stream) { setK(lines.length); return } setK(0); const id = setInterval(() => setK(x => { if (x >= lines.length) { clearInterval(id); return x } return x + 1 }), REASON_MS); return () => clearInterval(id) }, [stream, lines.join('|')])
  const done = k >= lines.length
  return (
    <section className="outbound-plan-reason" aria-label={title}>
      <button type="button" className="outbound-plan-reason-head" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name="spark" /><b>{title}</b>{!done && <span className="row gap6 muted small"><span className="pulse" />Thinking</span>}<span className="grow" /><Icon name="chev" className={open ? 'flip' : ''} />
      </button>
      {open ? <>
        <ol className="outbound-plan-reason-lines">{lines.slice(0, k).map((l, i) => <li key={i} className="outbound-plan-rise">{l}</li>)}</ol>
        {done && defaults?.length > 0 && <div className="outbound-plan-defaults outbound-plan-rise">
          <p className="small muted">Defaults I chose</p>
          <dl>{defaults.map(d => <div key={d.label} className="outbound-plan-definition"><dt>{d.label}</dt><dd><b>{d.value}</b><small className="muted">{d.why}</small></dd></div>)}</dl>
        </div>}
      </> : <p className="small muted truncate outbound-plan-reason-peek">{lines[0]}</p>}
    </section>
  )
}

/* Named loader steps (Proposed, 18 Oct 2026, after Rox's rotating captions, mKk4glxynss @ 1:02.8 and recap 1:42.6): each step of
   the simulated search is named and ticks off, instead of 1 bare spinner. t: ms since the search started. */
function SearchSteps({ t }) {
  return (
    <div className="tool-call outbound-plan-search" role="status" aria-label="Search progress">
      <div className="tool-call-rows">{LOADER_STEPS.map((name, i) => <ToolRow key={name} ic={['thumbUp', 'people', 'accounts', 'search'][i]} name={name} t={t} startAt={i * LOADER_MS} doneAt={(i + 1) * LOADER_MS} runLabel="Working" wait="Next" />)}</div>
      <p className="small muted">Search is simulated. Sample people only.</p>
    </div>
  )
}

/* The plan chat beside the draft job (Proposed, 18 Oct 2026, after Rox's draft page and chat panel, mKk4glxynss @ 0:58 to 1:02 and
   TPrHqqD_zTg @ 0:41 to 0:44). Raya reasons, then proposes 1 job card: Dismiss, or Create and start prospecting. A line typed in chat
   ('at least 50 employees') marks the open card Dismissed, and Raya proposes again with it applied and says what changed. The old cards
   stay in the thread, so every version is visible. Local state only: nothing is saved until Create. */
function PlanChat({ prompt, mine, inbound, cons, setCons, onCreate }) {
  const { state } = useStore()
  const who = inbound ? 'Inbound Responder' : 'Outbound Prospector'
  const [props, setProps] = useState([{ id: 1, cons: [], dismissed: false }])
  const [msgs, setMsgs] = useState([{ id: 'u0', role: 'user', text: prompt }, { id: 'r0', role: 'raya', propId: 1, first: true }])
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const [statusT, setStatusT] = useState(0)
  const end = useRef()
  const runPlanOf = c => outboundPlan({ prompt, cons: c, mine, inbound, answers: state.answers })
  const p0 = runPlanOf([])
  // The first proposal waits for the reasoning to finish streaming, then 2 status lines, like Rox's 'Enriching and validating' and 'Updating outbound agent'.
  const wait0 = p0.reasoning.length * REASON_MS + 200
  useEffect(() => { const t0 = Date.now(); const id = setInterval(() => { const t = Date.now() - t0; setStatusT(t); if (t > wait0 + 1400) clearInterval(id) }, 120); return () => clearInterval(id) }, [])
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }) }, [msgs.length, busy])
  const open = props.find(x => !x.dismissed)
  const dismiss = id => { setProps(ps => ps.map(x => x.id === id ? { ...x, dismissed: true } : x)); setMsgs(m => [...m, { id: 'r' + Date.now(), role: 'raya', text: 'Dismissed. Tell me what to change and I will propose again.' }]) }
  const send = () => {
    const con = parseConstraint(v)
    if (!con || busy) return
    const before = runPlanOf(cons), next = [...cons, con], after = runPlanOf(next), id = props.length + 1
    setProps(ps => ps.map(x => x.dismissed ? x : { ...x, dismissed: true }))
    setMsgs(m => [...m, { id: 'u' + id, role: 'user', text: v.trim() }]); setV(''); setBusy(true)
    setTimeout(() => {
      setCons(next); setProps(ps => [...ps, { id, cons: next, dismissed: false }])
      setMsgs(m => [...m, { id: 'r' + id, role: 'raya', propId: id, reasoning: [`You asked for ${con.kind === 'text' ? `“${con.text}”` : con.text}. I will update the search and build the list again.`], diff: planDiff(before, after, con) }])
      setBusy(false)
    }, 900)
  }
  const card = x => {
    const pl = runPlanOf(x.cons)
    return (
      <div className={'outbound-plan-property' + (x.dismissed ? ' dismissed' : '')}>
        <div className="row gap8 small muted"><Icon name="send" />{inbound ? 'Inbound job' : 'Outbound job'}<span className="grow" />{x.dismissed && <span className="outbound-plan-tag">Dismissed</span>}</div>
        <b className="clip2">{pl.title}</b>
        <p className="small muted clip2">{pl.criteria}</p>
        <p className="small">{pl.ok} {pl.ok === 1 ? 'person matches' : 'people match'} · {pl.defaults[0].value}</p>
        {!x.dismissed && <div className="row gap8 wrap mt8">
          <button className="btn sm" onClick={() => dismiss(x.id)}>Dismiss</button>
          <button className="btn primary sm" disabled={!pl.ok} title="Saves the job and starts the search. No email is sent until you approve it." onClick={() => onCreate(x.cons)}><Icon name="bolt" />Create and start prospecting</button>
        </div>}
        {!x.dismissed && <small className="faint">Keep chatting to change it. Nothing is saved yet.</small>}
      </div>
    )
  }
  return (
    <aside className="outbound-plan-chat" aria-label={`Plan with ${who}`}>
      <div className="outbound-plan-thread">
        {msgs.map(m => m.role === 'user' ? <p key={m.id} className="bubble outbound-plan-bubble">{m.text}</p> : (
          <div key={m.id} className="outbound-plan-say">
            {m.first ? <>
              <ReasoningPanel lines={p0.reasoning} defaults={p0.defaults} stream />
              {statusT > wait0 && <ToolRow ic="spark" name="Checking fit and verified emails" t={statusT} startAt={wait0} doneAt={wait0 + 700} />}
              {statusT > wait0 + 700 && <ToolRow ic="send" name={inbound ? 'Updating inbound job' : 'Updating outbound job'} t={statusT} startAt={wait0 + 700} doneAt={wait0 + 1300} />}
              {statusT > wait0 + 1300 && card(props.find(x => x.id === m.propId))}
            </> : m.text ? <p className="small">{m.text}</p> : <>
              <ReasoningPanel lines={m.reasoning} />
              <ul className="outbound-plan-diff">{m.diff.map(l => <li key={l}>{l}</li>)}</ul>
              {card(props.find(x => x.id === m.propId))}
            </>}
          </div>
        ))}
        {busy && <span className="row gap6 small muted"><span className="pulse" />Thinking</span>}
        <div ref={end} />
      </div>
      <div className="outbound-plan-compose row gap8">
        <input className="input grow" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Add a rule, like at least 50 employees" aria-label={`Tell ${who} what to change`} />
        <button className={'send' + (v.trim() ? ' ready' : '')} aria-label="Send" disabled={!v.trim() || busy} onClick={send}><Icon name="up" /></button>
      </div>
      {!open && !busy && <p className="small muted">Every card is dismissed. Say what to change and Raya proposes again.</p>}
    </aside>
  )
}

/* Outbound flow: prompt → plan (reasoning and proposal, refine in chat) → prospects → tuning + steps → launch. Every new job starts in
   review mode (Proposed): every step asks first, and launch writes 1 pending step-1 draft per kept prospect into Review. */
export function NewOutbound() {
  const { state, route, go, dispatch, newId, notify, openConnect } = useStore()
  const inbound = route.query.kind === 'inbound'
  const prompt = route.query.p, mine = !!route.query.mine
  const [cons, setCons] = useState([])
  const plan = outboundPlan({ prompt: prompt || '', cons, mine, inbound, answers: state.answers }), rows = plan.rows.map(r => prospectView(r, plan.search))
  const [step, setStep] = useState(0)
  const [t0, setT0] = useState(0), [t, setT] = useState(0)
  const searching = step === 1 && t < LOADER_STEPS.length * LOADER_MS
  useEffect(() => { if (step !== 1 || !t0) return; const id = setInterval(() => { const x = Date.now() - t0; setT(x); if (x >= LOADER_STEPS.length * LOADER_MS) clearInterval(id) }, 100); return () => clearInterval(id) }, [step, t0])
  const [kept, setKept] = useState(() => rows.filter(p => p.ok).map(p => p.whoId))
  const [tuning, setTuning] = useState(() => ({ summary: tuningSummary({ kind: inbound ? 'inbound' : 'outbound', prompt }), settings: TUNING_SETTINGS }))
  // Every step starts on 'Ask me first'. The plan sets the cadence (3 emails over about 2 weeks unless told otherwise). Each step has its own id.
  const [steps, setSteps] = useState(() => plan.steps.map(x => ({ ...x, id: newId('stp') })))
  if (!prompt) return <><PageHead back={'/agents/jobs?kind=' + (inbound ? 'inbound' : 'outbound')} title={inbound ? 'New inbound job for Inbound Responder' : 'New outbound job for Outbound Prospector'} /><OutboundPrompt inbound={inbound} onClose={() => go('/agents/jobs?kind=' + (inbound ? 'inbound' : 'outbound'))} /></>
  const create = c => {
    const pl = outboundPlan({ prompt, cons: c, mine, inbound, answers: state.answers })
    setCons(c); setKept(pl.rows.filter(p => p.ok !== false).map(p => p.whoId)); setSteps(pl.steps.map(x => ({ ...x, id: newId('stp') })))
    setT(0); setT0(Date.now()); setStep(1)
  }
  const email = has(state, 'email')
  const picked = rows.filter(p => p.ok !== false && kept.includes(p.whoId))
  // The step preview shows step 1 as the first kept prospect gets it.
  const sample = picked[0] ? prospectDraft(picked[0], null, state) : null
  const planSample = plan.sample ? prospectDraft({ whoId: plan.sample.whoId }, null, state) : null
  /* The agent and its sequence. Steps live on the sequence only (agent.sequenceId). agentKind gives the sequence its owner line
     ('Outbound agent' or 'Inbound agent', model.js sequenceOwner). ownerId and visibility default to the user and 'private'. */
  const launch = () => {
    const id = newId('agt'), sequenceId = newId('seq'), kind = inbound ? 'inbound' : 'outbound', name = plan.title
    dispatch({ type: 'agentCreate', id, agent: { kind, name, status: 'running', sendMode: 'review', clean: 0, needs: ['email'], sequenceId, counts: { prospects: picked.length, sent: 0, replies: 0, meetings: 0 }, tuning, brief: { target: plan.criteria || prompt } } })
    dispatch({ type: 'seqCreate', seq: { id: sequenceId, name, agentId: id, agentKind: kind, counts: { enrolled: picked.length, replies: 0, meetings: 0 }, active: true, steps } })
    // draftCreate puts each new draft first, so create them last to first to keep the prospect order in Review.
    ;[...picked].reverse().forEach(p => dispatch({ type: 'draftCreate', draft: prospectDraft(p, id, state, sequenceId) }))
    notify(`${inbound ? 'Inbound Responder' : 'Outbound Prospector'} is on it, in review mode. ${picked.length} ${picked.length === 1 ? 'draft' : 'drafts'} in Review.`); go(teamPath(inbound ? 'tara' : 'sachin') + '?job=' + id)
  }
  return (
    <>
      <PageHead back={'/agents/jobs?kind=' + (inbound ? 'inbound' : 'outbound')} title={inbound ? 'New inbound job for Inbound Responder' : 'New outbound job for Outbound Prospector'}></PageHead>
      <div className="stepper row">{['Plan', 'Prospects', 'Tuning and rhythm'].map((s, i) => <span key={s} className={'stage-step' + (i === step ? ' on' : i < step ? ' done' : '')}><i>{i < step ? <Icon name="check" /> : i + 1}</i>{s}</span>)}</div>
      <div className="page-body">
        {step === 0 && (
          <div className="outbound-plan-grid">
            <section className="outbound-plan-draft">
              <div className="draft-bar row gap8"><Icon name="info" /><span className="grow">Draft job. Nothing is saved or sent yet.</span></div>
              <div className="row gap8 wrap"><h3 className="h3 grow min-width-0 truncate">{plan.title}</h3><span className="status paused">Waiting for you</span></div>
              <FilterChips search={plan.search} />
              <dl className="key-value key-value-box"><dt>Who</dt><dd>{plan.criteria}</dd><dt>Companies</dt><dd>{mine ? 'Only your companies' : 'Any company'}</dd><dt>Rhythm</dt><dd>{plan.defaults[0].value}</dd><dt>Matches</dt><dd>{plan.ok} of {plan.rows.length} in the sample search</dd></dl>
              {planSample ? <div className="outbound-plan-sample">
                <p className="small row gap6"><Icon name="user" />Sample preview for <b>{plan.sample.who}</b></p>
                <p className="small muted">Real people are found once you create the job.</p>
                <div className="email draft-body mt8"><p className="small"><span className="muted">Subject</span> {planSample.subject}</p>{planSample.body.split('\n').map((l, i) => <p key={i}>{l || ' '}</p>)}</div>
              </div> : <p className="muted small">Nobody in the sample list matches.</p>}
              <ol className="outbound-plan-steps small">{plan.steps.map((x, i) => <li key={i} className="row gap8"><Icon name={x.channel === 'Email' ? 'mail' : x.channel === 'Call' ? 'call' : 'linkedin'} />Step {i + 1}: {x.channel}, day {x.day}<span className="muted">· waits for your approval</span></li>)}</ol>
            </section>
            <PlanChat prompt={prompt} mine={mine} inbound={inbound} cons={cons} setCons={setCons} onCreate={create} />
          </div>
        )}
        {step > 0 && <div className="mb16"><ReasoningPanel lines={plan.reasoning} defaults={plan.defaults} open={false} /></div>}
        {step === 1 && (searching ? <SearchSteps t={t} /> : (
          <div className="stack16">
            <div>
              <div className="row gap8"><h3 className="h3 grow">Review matches</h3><span className="muted small">{kept.length} kept · {rows.filter(p => !p.ok).length} rejected</span></div>
              <p className="small muted mt8">{plan.search ? 'Filtered from the sample companies and people. Search is simulated.' : 'Sample prospects. Search is simulated.'}{!plan.matched && ' The list does not follow your prompt.'}</p>
              {plan.search && <div className="mt8"><FilterChips search={plan.search} /></div>}
            </div>
            <ProspectTable search={plan.search} rows={rows} kept={kept} onToggle={id => setKept(k => k.includes(id) ? k.filter(x => x !== id) : [...k, id])} />
            <div className="row gap8 wrap"><button className="btn" onClick={() => setStep(0)}>Back to plan</button><button className="btn" onClick={() => go('/agents/new/outbound' + (inbound ? '?kind=inbound' : ''))}>Change prompt</button><span className="grow" /><button className="btn primary" disabled={!kept.length} onClick={() => setStep(2)}>Continue with {kept.length}</button></div>
          </div>
        ))}
        {step === 2 && (
          <div className="stack16 seq-wrap">
            <TuningCard summary={tuning.summary} settings={tuning.settings} onSave={setTuning} />
            <StepList steps={steps} onChange={setSteps} clean={0} sample={sample} />
            {!email && <div className="draft-bar row gap8 wrap"><Icon name="info" /><span className="grow">Raya drafts step 1 for each prospect. Connect email to send the ones you approve.</span>
              <button className="btn" onClick={() => openConnect({ need: 'email', reason: 'Connect your email so Raya can send the drafts you approve from your address.', doneLabel: 'Back to your job' })}>Connect email</button></div>}
            <div className="row gap8"><button className="btn" onClick={() => setStep(1)}>Back</button><span className="grow" /><button className="btn primary" disabled={!picked.length} onClick={launch}><Icon name="bolt" />{email ? 'Start the job' : 'Start in review mode'}</button></div>
          </div>
        )}
      </div>
    </>
  )
}
