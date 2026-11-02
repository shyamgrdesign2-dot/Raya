import { useEffect, useRef, useState } from 'react'
import '../styles/workflow.css'
import Icon from '../icons'
import { useStore } from '../store'
import { Menu, Toggle, Select } from './ui'
import { has } from '../connect'
import { rel } from '../time'
import { AgentOutput } from './Outputs'
import { ACTS, DEAL_EVENTS, KINDS, LEADS, LOOP_OVER, SCHEDULES, TRIGGERS, addNode, autofix, blank, briefFor, changeLine, chatEdit, condCode, diff, fieldCount, flat, nextFire, numbers, recap, removeNode, sampleData, testRun, trigMeta, triggerLine, updateNode, varsFor, WAITS, waitLabel } from '../workflow'
import { fmtWhen } from '../time'

/* Workflow builder (Proposed, 18 Oct 2026). A custom job as a vertical flow: the trigger card on top, numbered step cards under it, loop
   and If / Else boxes drawn as dashed boxes with their steps inside (yRh52t8_a0E @ 0:49, 0:43 re-cut). Rules:
   - Every change, from the chat or by hand, is staged. Nodes carry New (green) or Modified (orange) and a banner counts them:
     'N new changes. Save or revert.' Revert undoes the last set of changes, Discard drops all of them, Save keeps them
     (7-J8iw8O0wE @ 0:27). Nothing goes live until it is saved, and Live starts off ('Not live. Turn on Live to start.', @ 0:51 re-cut).
   - Test Run reads the trigger's data, shown on the card under 'Trigger data' (KPLTVjuo5bQ @ 59.5s). A failed run marks its step red,
     dims the steps after it and offers Autofix (7-J8iw8O0wE @ 0:46). Autofix posts the request as your line, lists every issue it found,
     fixes what it can and stages the fix (@ 0:52 to 1:00 re-cut). It says which issues it left for you.
   - The chat's replies follow keyword rules (Demo). Runs are simulated on seed or sample data; nothing sends. */

// A step id's unique suffix is noise on screen: check_icp_fit_k3x1.output reads check_icp_fit.output. The full name is the tooltip.
const shortVar = v => v.replace(/_[a-z0-9]{4,6}(?=\.output)/, '')
// {{ var }} as a chip, the rest as text.
function VarText({ text, className = '' }) {
  const parts = String(text || '').split(/(\{\{[^}]*\}\})/g)
  return <span className={className}>{parts.map((p, i) => /^\{\{/.test(p) ? <span key={i} className="workflow-variable" title={p}>{shortVar(p.replace(/^\{\{\s*|\s*\}\}$/g, ''))}</span> : p)}</span>
}

/* Test Run card: Trigger pill, Trigger data (expandable, with how many fields), the run's status, and Save and start.
   data undefined: an older caller with no data row (job settings of outbound jobs). */
function TestRunCard({ trigger, onTest, testing, onSave, saveLabel = 'Save and start', blocked, data, note, status }) {
  return (
    <div className="testrun">
      <div className="tr-top">
        <button className="row gap12 tr-title" onClick={onTest} disabled={testing || !!blocked} title={blocked || undefined}><Icon name="playO" />{testing ? 'Running test…' : 'Test Run'}</button>
        <div className="row mt16"><span className="muted grow">Trigger</span><span className="trig-pill">{trigger}</span></div>
        {data !== undefined && (data
          ? <details className="workflow-tdata mt12"><summary>Trigger data ({fieldCount(data)} {fieldCount(data) === 1 ? 'field' : 'fields'})</summary><pre>{JSON.stringify(data, null, 2)}</pre></details>
          : <p className="muted small mt12">{note}</p>)}
        {data && note && <p className="faint small mt8">{note}</p>}
        {status}
      </div>
      {/* With Test in the header (requireTest), the card shows the result only: 1 Test control, 1 primary button per view. */}
      {onSave && <div className="tr-foot"><button className="save-start row gap8" onClick={onSave}><Icon name="playO" />{saveLabel}</button></div>}
    </div>
  )
}

const PILL = { new: ['New', 'branch-new'], modified: ['Modified', 'branch-modified'], done: ['Done', 'node-status-done'], failed: ['Failed', 'node-status-failed'], stopped: ['Stopped', 'node-status-stopped'], skipped: ['Skipped', 'node-status-skipped'], unreached: ['Not reached', 'node-status-unreached'], running: ['Running', 'node-status-running'] }
const Pill = ({ k }) => PILL[k] ? <span className={'workflow-pill ' + PILL[k][1]}>{PILL[k][0]}</span> : null

// + Add step: the 6 kinds, actions by what they do. where: a loop body or a branch lane, else the top level.
function AddStep({ onAdd, small, between }) {
  const items = [
    { label: 'AI step', icon: 'spark', sub: 'A prompt with variables', onClick: () => onAdd('ai') },
    { label: 'Stop if false', icon: 'flag', sub: 'Ends the run quietly when false', onClick: () => onAdd('gate') },
    { label: 'If / Else', icon: 'chain', sub: 'Two paths on 1 condition', onClick: () => onAdd('branch') },
    { label: 'For each', icon: 'refresh', sub: 'Repeat steps for each item', onClick: () => onAdd('loop') },
    { label: 'Human approval', icon: 'checkCircle', sub: 'Waits for you to approve', onClick: () => onAdd('approval') },
    { label: 'Wait', icon: 'hourglass', sub: 'Pauses the run for a while', onClick: () => onAdd('wait') },
    '-',
    ...Object.entries(ACTS).map(([k, v]) => ({ label: v.label, icon: 'bolt', sub: v.external ? 'Drafts for your approval' : 'Inside Raya', onClick: () => onAdd('action:' + k) })),
  ]
  if (between) return <Menu width={260} items={items} trigger={({ open, toggle }) => <button className={'workflow-insert-button' + (open ? ' on' : '')} onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={between} title={between}><Icon name="plus" /></button>} />
  return <Menu width={260} items={items} trigger={({ open, toggle }) => <button className={'workflow-add' + (small ? ' sm' : '')} onClick={toggle} aria-haspopup="menu" aria-expanded={open}><Icon name="plus" />Add step</button>} />
}

// A variable picker: inserts {{ var }}.
function VarMenu({ vars, onPick }) {
  return <Menu align="right" width={260} items={vars.map(v => ({ label: v, onClick: () => onPick(v) }))}
    trigger={({ open, toggle }) => <button type="button" className="icon-button sm" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label="Insert a variable" title="Insert a variable"><Icon name="plus" /></button>} />
}

// Static or mapped, per field (KPLTVjuo5bQ @ 50.1s: "Static | Custom"). Mapped reads a variable.
function FieldRow({ f, vars, onChange }) {
  const opts = [...new Set([...vars.map(v => `{{ ${v} }}`), ...(f.mode === 'mapped' && f.value ? [f.value] : [])])]
  return (
    <div className="workflow-field">
      <span className="workflow-flabel truncate">{f.label}</span>
      <div className="seg sm" role="radiogroup" aria-label={f.label + ': static or mapped'}>{[['static', 'Static'], ['mapped', 'Mapped']].map(([m, l]) => (
        <button key={m} type="button" role="radio" aria-checked={f.mode === m} className={f.mode === m ? 'on' : ''} onClick={() => onChange({ ...f, mode: m, value: m === 'mapped' ? opts[0] || '' : '' })}>{l}</button>
      ))}</div>
      {f.mode === 'static'
        ? <input className="input" value={f.value} aria-label={f.label} onChange={e => onChange({ ...f, value: e.target.value })} />
        : <Select className="input" value={f.value} aria-label={f.label} onChange={e => onChange({ ...f, value: e.target.value })}>{opts.map(o => <option key={o} value={o}>{o.replace(/^\{\{\s*|\s*\}\}$/g, '')}</option>)}</Select>}
    </div>
  )
}

// A step's settings, inline under its card.
function NodeConfig({ n, vars, edit, remove }) {
  const set = patch => edit(n.id, patch)
  const condVars = [...new Set([...vars, n.cond?.path].filter(Boolean))]
  return (
    <div className="workflow-config">
      <label className="workflow-labeled-field"><span>Name</span><input className="input" value={n.title} onChange={e => set({ title: e.target.value })} /></label>
      {n.kind === 'ai' && <div className="workflow-labeled-field"><span className="row">Prompt<span className="grow" /><VarMenu vars={vars} onPick={v => set({ prompt: `${n.prompt} {{ ${v} }}` })} /></span>
        <textarea className="input" rows={4} value={n.prompt} aria-label="Prompt" onChange={e => set({ prompt: e.target.value })} /></div>}
      {n.cond && <div className="workflow-labeled-field"><span>Condition</span>
        <input className="input" value={n.cond.text} aria-label="Condition, written out" onChange={e => set({ cond: { ...n.cond, text: e.target.value } })} />
        <div className="workflow-cond-row">
          <Select className="input" value={n.cond.path} aria-label="Variable" onChange={e => set({ cond: { ...n.cond, path: e.target.value } })}>{condVars.map(v => <option key={v} value={v}>{v}</option>)}</Select>
          <Select className="input" value={n.cond.op} aria-label="Test" onChange={e => set({ cond: { ...n.cond, op: e.target.value } })}><option value="exists">is not empty</option><option value="true">is true</option><option value="false">is false</option></Select>
        </div></div>}
      {n.kind === 'loop' && <label className="workflow-labeled-field"><span>For</span><Select className="input" value={n.over} onChange={e => set({ over: e.target.value })}>{LOOP_OVER.map(o => <option key={o}>{o}</option>)}</Select></label>}
      {n.kind === 'wait' && <label className="workflow-labeled-field"><span>Wait for</span><Select className="input" value={n.duration} onChange={e => set({ duration: e.target.value })}>{WAITS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></label>}
      {n.kind === 'approval' && <label className="workflow-labeled-field"><span>What you see</span><input className="input" value={n.text} onChange={e => set({ text: e.target.value })} /></label>}
      {n.kind === 'action' && <label className="workflow-labeled-field"><span>Does</span><Select className="input" value={n.act} onChange={e => set({ act: e.target.value })}>{Object.entries(ACTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></label>}
      {(n.fields || []).map((f, i) => <FieldRow key={f.key + i} f={f} vars={vars} onChange={g => set({ fields: n.fields.map((x, j) => j === i ? g : x) })} />)}
      <div className="row"><span className="grow" /><button className="btn danger" onClick={() => remove(n.id)}><Icon name="trash" />Delete step</button></div>
    </div>
  )
}

// The trigger's settings.
function TriggerConfig({ wf, jobId, setTrigger }) {
  const { state, notify } = useStore()
  const t = wf.trigger, nf = nextFire(state, t, wf.fired || {})
  const url = `https://hooks.raya.example/w/${jobId || 'new-job'}`
  const copy = () => { try { navigator.clipboard?.writeText(url) } catch {} notify('Copied. A placeholder URL: nothing listens yet.') }
  return (
    <div className="workflow-config">
      <label className="workflow-labeled-field"><span>Trigger</span><Select className="input" value={t.type} onChange={e => setTrigger({ type: e.target.value, ...(e.target.value === 'meeting' ? { when: 'before', leadMin: 30 } : e.target.value === 'schedule' ? { schedule: SCHEDULES[0] } : e.target.value === 'deal' ? { event: 'stage' } : {}) })}>
        {TRIGGERS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</Select><small className="muted">{trigMeta(t.type).help}</small></label>
      {t.type === 'meeting' && <>
        <div className="workflow-labeled-field"><span>When</span><div className="row gap8 wrap">
          <div className="seg" role="radiogroup" aria-label="Before or after">{[['before', 'Before'], ['after', 'After']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={(t.when || 'before') === v} className={(t.when || 'before') === v ? 'on' : ''} onClick={() => setTrigger({ ...t, when: v })}>{l}</button>)}</div>
          <Select className="input workflow-lead" value={t.leadMin || 30} aria-label="How long" onChange={e => setTrigger({ ...t, leadMin: +e.target.value })}>{LEADS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        </div></div>
        <p className="small muted">{nf ? (nf.at <= Date.now() ? `${nf.row.title} is inside the window now. It fires as soon as the job is live.` : `Next: ${nf.row.title}. Fires ${fmtWhen(new Date(nf.at).toISOString())}.`) : 'No meeting ahead in your calendar.'} Checked while Raya is open. Simulated.</p>
      </>}
      {t.type === 'schedule' && <label className="workflow-labeled-field"><span>Schedule</span><Select className="input" value={t.schedule || SCHEDULES[0]} onChange={e => setTrigger({ ...t, schedule: e.target.value })}>{SCHEDULES.map(x => <option key={x}>{x}</option>)}</Select></label>}
      {t.type === 'deal' && <label className="workflow-labeled-field"><span>When a deal</span><Select className="input" value={t.event || 'stage'} onChange={e => setTrigger({ ...t, event: e.target.value })}>{DEAL_EVENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></label>}
      {t.type === 'column' && <label className="workflow-labeled-field"><span>Column (optional)</span><input className="input" value={t.column || ''} placeholder="Empty: any column" onChange={e => setTrigger({ ...t, column: e.target.value })} /></label>}
      {t.type === 'webhook' && <>
        <div className="workflow-labeled-field"><span>Webhook URL (optional)</span><small className="muted">Send a POST request to this URL to start the job.</small>
          <div className="workflow-url"><code className="truncate">{url}</code><button type="button" className="icon-button sm" aria-label="Copy the webhook URL" title="Copy" onClick={copy}><Icon name="copy" /></button></div>
          <small className="faint">Placeholder. No server listens yet. Simulated.</small></div>
        <label className="workflow-labeled-field"><span>Output schema (optional)</span><small className="muted">A JSON schema to check each payload.</small>
          <textarea className="input mono" rows={3} value={t.schema || ''} placeholder='{ "email": "string" }' onChange={e => setTrigger({ ...t, schema: e.target.value })} /></label>
      </>}
    </div>
  )
}

function Preview({ n }) {
  if (n.kind === 'ai') return <VarText className="workflow-preview clamp2" text={n.prompt} />
  if (n.kind === 'gate') return <span className="workflow-preview"><VarText className="workflow-code truncate" text={condCode(n.cond)} /><span className="faint">Else the run stops here.</span></span>
  if (n.kind === 'loop') return <span className="workflow-preview truncate">Repeats {n.body.length} {n.body.length === 1 ? 'step' : 'steps'} for each item.</span>
  if (n.kind === 'approval') return <span className="workflow-preview truncate">{n.text}</span>
  if (n.kind === 'wait') return <span className="workflow-preview truncate">Waits {waitLabel(n.duration)}.</span>
  if (n.kind === 'branch') return <VarText className="workflow-preview workflow-code truncate" text={condCode(n.cond)} />
  if (n.kind === 'action') return <span className="workflow-preview truncate"><span>{ACTS[n.act]?.label}{ACTS[n.act]?.external ? '. Drafts for your approval.' : '.'}</span>{(n.fields || []).filter(f => f.mode === 'mapped').map(f => <VarText key={f.key} className="workflow-field-chip" text={f.label + ': ' + f.value} />)}</span>
  return null
}

// A list of steps with an insert point on each connector between them (edit view only). where: the list's owner, null on top.
function Flow({ list, where, p, lead }) {
  return <ol className={'workflow-flow' + (lead ? ' lead' : '')}>{list.map((c, i) => [
    (i > 0 || lead) && <li key={'ins' + c.id} className="workflow-insert" aria-hidden={p.view !== 'edit' ? 'true' : undefined}>{p.view === 'edit' && <AddStep between={`Insert a step before step ${p.nums[c.id]}`} onAdd={k => p.add(k, where, i)} />}</li>,
    <StepNode key={c.id} {...p} n={c} />,
  ])}</ol>
}

// 1 step card, and for a loop or a branch its box of steps.
function StepNode(p) {
  const { n, nums, badges, run, shown, sel, setSel, view, vars, edit, remove, add, fix } = p
  const num = nums[n.id], badge = view === 'edit' ? badges[n.id] : null
  const idx = run ? run.order.indexOf(n.id) : -1
  const st = view === 'test' && run ? (idx < shown ? run.steps[n.id]?.st : idx === shown && shown < run.order.length ? 'running' : null) : null
  const note = st && st !== 'running' ? run.steps[n.id]?.note : null
  const on = sel === n.id && view === 'edit'
  // The bold line says what the step does: a condition for gates and branches, what a loop repeats over.
  const head = n.kind === 'gate' || n.kind === 'branch' ? n.cond.text : n.kind === 'loop' ? 'For ' + n.over : n.title
  const kid = (list, lane) => <Flow list={list} where={{ id: n.id, lane }} p={p} />
  return (
    <li className={'workflow-node node-kind-' + n.kind + (badge ? ' has-' + badge : '') + (st ? ' step-status-' + st : '') + (on ? ' sel' : '')}>
      <div className="workflow-card">
        <button className="workflow-card-button" onClick={() => view === 'edit' && setSel(on ? null : n.id)} aria-expanded={view === 'edit' ? on : undefined} aria-label={`Step ${num}, ${KINDS[n.kind].label}: ${head}${badge ? ', ' + PILL[badge][0] : ''}${st ? ', ' + PILL[st][0] : ''}`}>
          <span className="workflow-icon"><Icon name={KINDS[n.kind].icon} /></span>
          <span className="min-width-0 grow workflow-text"><small className="faint">Step {num} · {KINDS[n.kind].label}</small><b className="truncate" title={head}>{head}</b><Preview n={n} /></span>
          <Pill k={st || badge} />
        </button>
        {note && <p className={'workflow-note' + (st === 'failed' ? ' bad' : '')}>{note}</p>}
        {st === 'failed' && <div className="row gap8 workflow-fix-row"><button className="btn primary" onClick={fix}><Icon name="spark" />Autofix</button></div>}
        {on && <NodeConfig n={n} vars={vars} edit={edit} remove={remove} />}
      </div>
      {n.kind === 'loop' && <div className="workflow-box">{kid(n.body, 'body')}{view === 'edit' && <AddStep small onAdd={k => add(k, { id: n.id, lane: 'body' })} />}</div>}
      {n.kind === 'branch' && <div className="workflow-box branch">
        <div className="workflow-lanes">{[['then', 'If'], ['else', 'Else']].map(([lane, l]) => (
          <div key={lane} className="workflow-lane"><span className="workflow-lane-label">{l}</span>{n[lane].length ? kid(n[lane], lane) : <p className="faint small">No steps.</p>}{view === 'edit' && <AddStep small onAdd={k => add(k, { id: n.id, lane })} />}</div>
        ))}</div>
      </div>}
    </li>
  )
}

const STARTERS = ['Add a human approval step', 'Only run when the account has an open deal', 'Run it 24 hours before each meeting', 'Run it on a webhook call']
// A passing test on a calendar trigger hands back the brief for your next seed meeting, labelled as a test.
const testBrief = data => { const o = briefFor(data, {}); return { ...o, lines: [...o.lines.slice(0, -1), 'Test run on your next seed meeting. Simulated, nothing sent.'] } }
const FAIL_ASK = id => `My test run failed (run ${id}). Inspect the run, fix the issue, and propose a new test run.`

/* The builder. saved: the last saved workflow (BLANK for a job not saved yet). initial: the first draft. onSave(wf, { test }).
   live and onLive: the Live toggle (off until saved: canLive). sampleOutput: what a passing test hands back for triggers with no
   meeting (the matching template's output, else a labelled sample). */
export default function WorkflowBuilder({ saved, initial, savedAt, live, canLive, onLive, onSave, jobId, prompt, autoTest, sampleOutput, requireTest = false }) {
  const { state, notify } = useStore()
  const [draft, setDraft] = useState(initial)
  const [history, setHistory] = useState([])
  const [sel, setSel] = useState(null)
  const [view, setView] = useState('edit')
  const [run, setRun] = useState(null)
  // The version a passed test ran on (design step 3, 24 Oct 2026): with requireTest, Live needs a passed test of the current draft.
  const [testedKey, setTestedKey] = useState(null)
  const [shown, setShown] = useState(0)
  const [out, setOut] = useState(null)
  const [msgs, setMsgs] = useState(() => prompt ? [{ role: 'user', text: prompt }, { role: 'raya', tool: 'Building the job', text: "Here's what I built. Review it, then give it a test run.", lines: recap(initial) }] : [{ role: 'raya', text: 'Describe edits or ask a question about this job.' }])
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const editing = useRef(false), timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const after = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const d = diff(saved, draft), nums = numbers(draft.steps), vars = varsFor(draft, state)
  const sample = sampleData(state, draft.trigger)
  // A set of changes: Revert goes back to the draft before it. Typing in 1 step's settings is 1 set until you pick another step.
  const change = next => { setHistory(h => [...h, draft].slice(-20)); setDraft(next); editing.current = false }
  const editBy = next => { if (!editing.current) { setHistory(h => [...h, draft].slice(-20)); editing.current = true } setDraft(next) }
  const pick = id => { editing.current = false; setSel(id) }
  const edit = (id, patch) => editBy(updateNode(draft, id, patch))
  const remove = id => { change(removeNode(draft, id)); setSel(null) }
  const add = (kind, where, at) => { const node = blank(kind, draft); change(addNode(draft, node, where, at)); setSel(node.id) }
  const setTrigger = t => editBy({ ...draft, trigger: t })
  const revert = () => { const prev = history.at(-1); if (!prev) return; setHistory(h => h.slice(0, -1)); setDraft(prev); editing.current = false; notify('Reverted the last changes') }
  const discard = () => { setDraft(saved); setHistory([]); setSel(null); editing.current = false; notify('Unsaved changes discarded') }
  const save = (test = false) => { editing.current = false; setHistory([]); onSave(draft, { test }); if (test && jobId) startTest() }
  const startTest = (wf = draft) => {
    timers.current.forEach(clearTimeout); timers.current = []
    const r = testRun(wf, sampleData(state, wf.trigger).data, need => has(state, need))
    if (r.status === 'passed') setTestedKey(JSON.stringify(wf))
    setRun(r); setShown(0); setView('test'); setSel(null); setOut(null)
    // Steps light up 1 by 1 up to the step that failed or stopped. The steps after it dim at once.
    const end = r.status === 'passed' ? r.order.length : r.order.findIndex(id => ['failed', 'stopped'].includes(r.steps[id].st)) + 1
    for (let i = 0; i < end; i++) after(() => setShown(i + 1 === end ? r.order.length : i + 1), 450 * (i + 1))
    after(() => {
      if (r.status !== 'passed') return
      const sd = sampleData(state, wf.trigger)
      setOut(wf.trigger.type === 'meeting' && sd.data ? testBrief(sd.data) : sampleOutput ? sampleOutput() : null)
    }, 450 * (end + 1))
  }
  useEffect(() => { if (autoTest) after(() => startTest(), 300) }, [])
  const testing = run && view === 'test' && shown < run.order.length
  // Autofix: the request lands as your line with the run id, then the diagnosis, then the staged fix.
  const fix = () => {
    const ask = FAIL_ASK(run.id), res = autofix(draft, run, sample.data)
    setMsgs(m => [...m, { role: 'user', text: ask }]); setTyping(true); setView('edit')
    after(() => {
      setTyping(false)
      const all = res.issues.length, f = res.fixed
      setMsgs(m => [...m, { role: 'raya', tool: f ? 'Updating step' : 'Inspecting the run', text: `I can see ${all} ${all === 1 ? 'issue' : 'issues'}.`, issues: res.issues,
        end: f === all ? 'I fixed all of them. Save, then test again.' : f ? `I fixed ${f} of ${all}. The rest need you. Save, then test again.` : 'I could not fix any of them myself.' }])
      if (f) change(res.wf)
    }, 1100)
  }
  const ask = v => {
    const t = (v ?? text).trim(); if (!t || typing) return
    setText(''); setMsgs(m => [...m, { role: 'user', text: t }]); setTyping(true)
    after(() => {
      setTyping(false)
      const r = chatEdit(t, draft)
      setMsgs(m => [...m, { role: 'raya', tool: r.wf !== draft ? 'Updating the job' : null, text: r.reply, lines: r.lines }])
      if (r.wf !== draft) { change(r.wf); setView('edit') }
    }, 900)
  }
  const tested = testedKey != null && testedKey === JSON.stringify(draft)
  const live1 = () => { if (!canLive) { notify('Save the job first. Then turn on Live.'); return } if (!live && requireTest && !tested) { notify('Run a test first. Test is next to Save.'); return } if (!live && d.count) notify('Live runs the saved version. Your unsaved changes wait.'); onLive(!live) }
  const status = run && view === 'test' ? (testing ? <p className="small muted mt12 row gap8"><span className="pulse" />Running step {Math.min(shown + 1, run.order.length)} of {run.order.length}</p>
    : <p className={'small mt12 row gap8 ' + (run.status === 'failed' ? 'bad' : run.status === 'passed' ? 'ok' : 'muted')}><Icon name={run.status === 'failed' ? 'warn' : run.status === 'passed' ? 'checkCircle' : 'info'} />{run.status === 'failed' ? `Failed at step ${nums[run.failedId]}.` : run.status === 'passed' ? 'Test run passed. Simulated, nothing sent.' : 'Stopped at a Stop if false step. Nothing else ran.'}</p>) : null
  const failedTitle = run?.failedId && flat(draft.steps).find(n => n.id === run.failedId)?.title
  return (
    <div className="workflow">
      <div className="workflow-main min-width-0">
        <div className="workflow-head">
          <span className="row gap8 workflow-live"><Toggle on={!!live} label="Live" onChange={live1} /><b>{live ? 'Live' : 'Not live'}</b></span>
          <small className="muted wf-saved">{savedAt ? 'Last saved ' + rel(savedAt) : canLive ? 'Saved' : 'Not saved yet'}</small>
          <span className="grow" />
          <span className="workflow-actions">
            <button className="btn" disabled={!history.length} title="Undo the last set of changes" onClick={revert}><Icon name="undo" />Revert</button>
            <button className="btn" disabled={!d.count} title="Drop every unsaved change" onClick={discard}>Discard</button>
            {requireTest && <button className="btn" disabled={!!testing} title="Run the steps on sample data" onClick={() => startTest()}><Icon name="playO" />Test</button>}
            <button className="btn primary" disabled={!d.count && canLive} onClick={() => save(false)}>Save</button>
          </span>
        </div>
        {view === 'test' && run && <div className={'workflow-banner test' + (run.status === 'failed' && !testing ? ' failed' : '')} role="status">
          <Icon name="playO" /><span className="grow min-width-0">{testing ? 'Viewing a test run.' : run.status === 'failed' ? `Viewing a test run. It failed at step ${nums[run.failedId]}, ${failedTitle}.` : 'Viewing a test run.'}</span>
          {run.status === 'failed' && !testing && <button className="btn primary" onClick={fix}><Icon name="spark" />Autofix</button>}
          <button className="btn" onClick={() => setView('edit')}>Back to editor</button>
        </div>}
        {view === 'edit' && d.count > 0 && <div className="workflow-banner staged" role="status"><Icon name="spark" /><span className="grow min-width-0">{changeLine(d)}</span></div>}
        {canLive && !live && <div className="workflow-banner off"><Icon name="info" /><span className="grow min-width-0">{requireTest && !tested ? 'Not live. Run a test, then turn on Live.' : 'Not live. Turn on Live to start.'}</span></div>}
        <ol className="workflow-flow top">
          <li className={'workflow-node node-kind-trigger' + (view === 'edit' && d.trigger ? ' has-modified' : '') + (sel === 'trigger' && view === 'edit' ? ' sel' : '')}>
            <div className="workflow-card">
              <button className="workflow-card-button" onClick={() => view === 'edit' && pick(sel === 'trigger' ? null : 'trigger')} aria-expanded={view === 'edit' ? sel === 'trigger' : undefined} aria-label={`Trigger: ${trigMeta(draft.trigger.type).label}${d.trigger && view === 'edit' ? ', Modified' : ''}`}>
                <span className="workflow-icon"><Icon name="bolt" /></span>
                <span className="min-width-0 grow workflow-text"><small className="faint">Trigger</small><b className="truncate">{trigMeta(draft.trigger.type).label}</b><span className="workflow-preview truncate">{triggerLine(draft.trigger)}</span></span>
                {view === 'edit' && d.trigger && <Pill k="modified" />}
              </button>
              {sel === 'trigger' && view === 'edit' && <TriggerConfig wf={draft} jobId={jobId} setTrigger={setTrigger} />}
            </div>
          </li>
        </ol>
        <Flow lead list={draft.steps} where={null} p={{ nums, badges: d.badges, run, shown, sel, setSel: pick, view, vars, edit, remove, add, fix }} />
        {view === 'edit' && <div className="workflow-addrow"><AddStep onAdd={k => add(k)} /></div>}
      </div>
      <aside className="wf-side stack16">
        <TestRunCard trigger={trigMeta(draft.trigger.type).label} onTest={() => startTest()} testing={!!testing} onSave={requireTest ? undefined : () => save(true)} saveLabel={d.count || !canLive ? 'Save and start' : 'Start test'} data={sample.data} note={sample.note} status={status} />
        {out && <div className="test-out"><div className="row gap6 small ok"><Icon name="checkCircle" />Test run complete</div><AgentOutput entry={{ output: out, sample: out.sample }} when={false} /></div>}
        <section className="workflow-chat" aria-label="Build with Raya">
          <div className="workflow-chat-heading"><b>Build with Raya</b><small className="faint">Edits apply to this draft.</small></div>
          <div className="workflow-msgs">{msgs.map((m, i) => m.role === 'user'
            ? <p key={i} className="workflow-user-message">{m.text}</p>
            : <div key={i} className="workflow-r">
              {m.tool && <span className="workflow-tool"><Icon name="check" />{m.tool}</span>}
              <p>{m.text}</p>
              {m.lines?.length > 0 && <ul>{m.lines.map((l, j) => <li key={j}>{l}</li>)}</ul>}
              {m.issues && <ol>{m.issues.map((x, j) => <li key={j}><span className={'workflow-pill ' + (x.fixed ? 'node-status-done' : 'node-status-stopped')}>{x.fixed ? 'Fixed' : 'Not fixed'}</span> {x.text}</li>)}</ol>}
              {m.end && <p>{m.end}</p>}
            </div>)}
            {typing && <p className="workflow-r muted row gap8"><span className="pulse" />Thinking</p>}
          </div>
          <div className="workflow-starters">{STARTERS.map(s => <button key={s} className="chip btnchip" onClick={() => ask(s)} disabled={typing}>{s}</button>)}</div>
          <div className="workflow-compose">
            <textarea rows={2} value={text} placeholder="Type a change or a question" aria-label="Describe edits to the job" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }} />
            <button className={'send' + (text.trim() ? ' ready' : '')} aria-label="Send" onClick={() => ask()}><Icon name="up" /></button>
          </div>
        </section>
      </aside>
    </div>
  )
}
