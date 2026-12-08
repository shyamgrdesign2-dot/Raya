/* Loop UI (22 Oct 2026, like Codex tasks; model and rules in loop.js, runs in store.jsx).
   LoopButton: 'Repeat' in a chat's head, opens LoopSheet. LoopSheet: what runs, how often, when it stops, when to tell you, and the
   cost per run and per month before you start. LoopBar: the loop's state on top of the chat, with Run now, Pause or Resume, and ⋮
   (Edit, Stop). LoopMark: the 'Run n' line between runs. LoopChanges: under a run's answer, what is new since the run before. */
import { useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Modal, MoreMenu, Select, Segmented } from './ui'
import { EVERY, TIMES, loopWords, perMonth, untilWords, whenWords } from '../loop'
import { allSkills, matchSkill, skillsNow } from '../data/skills'

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
// The request to repeat: the last line the user typed. A line that only answered 'Which company?' joins the request it answered.
const lastPrompt = chat => {
  const ms = chat.messages || []
  for (let i = ms.length - 1; i >= 0; i--) {
    if (ms[i].role !== 'user') continue
    const asked = ms[i - 1]?.kind === 'skillAsk' || ms[i - 1]?.kind === 'pick'
    const before = asked && [...ms.slice(0, i - 1)].reverse().find(m => m.role === 'user')
    return before ? `${before.text} for ${ms[i].text}` : ms[i].text
  }
  return ''
}
const OFTEN = { hour: 'Hourly', day: 'Daily', weekday: 'Weekdays', week: 'Mondays' }
// Credits per run: the skill the prompt would run, else 2 (a plain answer).
const creditsFor = prompt => matchSkill(allSkills(skillsNow()), prompt)?.sk.credits || 2

// Can this chat be repeated on a schedule? Not while a loop is on or paused, and only once it has a prompt to repeat.
export const canRepeat = chat => !!chat && !(chat.loop && chat.loop.status !== 'done') && !!lastPrompt(chat)

export function LoopButton({ chat }) {
  const [open, setOpen] = useState(false)
  if (!canRepeat(chat)) return null
  return <>
    <button className="btn sm" onClick={() => setOpen(true)} title="Run this chat again on a schedule"><Icon name="loop" />Repeat</button>
    {open && <LoopSheet chat={chat} onClose={() => setOpen(false)} />}
  </>
}

export function LoopSheet({ chat, onClose }) {
  const { setLoop, notify } = useStore()
  const l = chat.loop && chat.loop.status !== 'done' ? chat.loop : null
  const [prompt, setPrompt] = useState(l?.prompt || lastPrompt(chat))
  const [every, setEvery] = useState(l?.every || 'weekday')
  const [at, setAt] = useState(l?.at || '8:00')
  const [until, setUntil] = useState(l?.until?.kind || 'never')
  const [runs, setRuns] = useState(l?.until?.kind === 'runs' ? l.until.value : 10)
  const [date, setDate] = useState(l?.until?.kind === 'date' ? l.until.value : new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10))
  const [tell, setTell] = useState(l?.notify || 'change')
  const per = creditsFor(prompt), month = per * perMonth({ every })
  const save = () => {
    setLoop(chat.id, { prompt: prompt.trim(), every, at, notify: tell, status: 'on', until: until === 'never' ? { kind: 'never' } : until === 'runs' ? { kind: 'runs', value: Number(runs) || 1 } : { kind: 'date', value: date } })
    notify(l ? 'Loop updated.' : `Loop on: ${loopWords({ every, at }).toLowerCase()}.`); onClose()
  }
  const seg = (value, set, opts, label) => (
    <Segmented className="loop-segment" label={label} value={value} onChange={set} opts={opts.map(([v, t]) => ({ id: v, label: t }))} />)
  return (
    <Modal title={l ? 'Edit loop' : 'Repeat this chat'} label="Loop" onClose={onClose} size="medium"
      foot={<><span className="loop-cost grow"><Icon name="bolt" />About {plural(per, 'credit')} a run, about {month} a month</span><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!prompt.trim()} onClick={save}><Icon name="loop" />{l ? 'Save loop' : 'Start loop'}</button></>}>
      <div className="loop-form">
        <label className="loop-label" htmlFor="lp-p">What runs</label>
        <textarea id="lp-p" className="input" rows={2} value={prompt} onChange={e => setPrompt(e.target.value)} />
        <p className="loop-hint">Each run asks this in this chat. Its answer lands here as Run 2, Run 3 and so on, with what changed since the last run.</p>
        <span className="loop-label">How often</span>
        <div className="row gap8 wrap">{seg(every, setEvery, Object.keys(EVERY).map(k => [k, OFTEN[k]]), 'How often')}
          {every !== 'hour' && <Select aria-label="At" className="input loop-at" value={at} onChange={e => setAt(e.target.value)}>{TIMES.map(x => <option key={x} value={x}>at {x}</option>)}</Select>}</div>
        <span className="loop-label">Stops</span>
        <div className="row gap8 wrap">{seg(until, setUntil, [['never', 'When I stop it'], ['runs', 'After'], ['date', 'On a date']], 'Stops')}
          {until === 'runs' && <span className="row gap6"><input className="input loop-count" type="number" min={1} max={200} value={runs} onChange={e => setRuns(e.target.value)} aria-label="Number of runs" />runs</span>}
          {until === 'date' && <input className="input loop-date" type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Stop date" />}</div>
        <span className="loop-label">Tell me</span>
        {seg(tell, setTell, [['change', 'When something changes'], ['every', 'After every run']], 'Tell me')}
        <p className="loop-hint">Runs happen while Raya is open. A run missed while it was closed runs once when you are back. Anything a run drafts waits in Approvals.</p>
      </div>
    </Modal>
  )
}

export function LoopBar({ chat }) {
  const { runLoop, dispatch, notify } = useStore()
  const [edit, setEdit] = useState(false)
  const l = chat.loop
  if (!l) return null
  const patch = p => dispatch({ type: 'loopPatch', chatId: chat.id, patch: p })
  const state = l.status === 'on' ? 'On' : l.status === 'paused' ? (l.pausedFor === 'credits' ? 'Paused: out of credits' : 'Paused') : 'Finished'
  return (
    <div className={'loop-bar ' + l.status} role="region" aria-label="Loop">
      <span className="loop-icon"><Icon name="loop" /></span>
      <div className="grow min-width-0">
        <b>{loopWords(l)}</b>
        <span className="loop-subtitle">{state}{l.status === 'on' ? ` · Next ${whenWords(l.nextAt)}` : ''} · {plural(l.runs || 0, 'run')} · {untilWords(l.until)}</span>
      </div>
      {l.status !== 'done' && <button className="btn sm" disabled={chat.pending} onClick={() => runLoop(chat.id, { manual: true })}><Icon name="play" />Run now</button>}
      {l.status === 'on' && <button className="btn ghost sm" onClick={() => { patch({ status: 'paused', pausedFor: null }); notify('Loop paused.') }}><Icon name="pause" />Pause</button>}
      {l.status === 'paused' && <button className="btn ghost sm" onClick={() => { patch({ status: 'on', pausedFor: null }); notify('Loop resumed.') }}><Icon name="play" />Resume</button>}
      <MoreMenu label="Loop options" items={[
        { label: 'Edit loop', icon: 'edit', onClick: () => setEdit(true) },
        ...(l.status !== 'done' ? [{ label: 'Stop loop', icon: 'stop', danger: true, onClick: () => { patch({ status: 'done' }); notify('Loop stopped. The runs stay in this chat.') } }] : []),
        { label: 'Remove loop', icon: 'trash', onClick: () => { dispatch({ type: 'loopSet', chatId: chat.id, loop: null }); notify('Loop removed.') } },
      ]} />
      {edit && <LoopSheet chat={chat} onClose={() => setEdit(false)} />}
    </div>
  )
}

export function LoopMark({ m }) {
  return <div className="loop-mark" role="separator"><span><Icon name="loop" />Run {m.n} · {whenWords(m.at)}{m.manual ? ' · you ran it' : ' · scheduled'}</span></div>
}

export function LoopChanges({ m }) {
  const r = m.loopRun
  if (!r || r.unknown) return null
  if (r.same) return <p className="loop-channel same"><Icon name="checkCircle" />Nothing new since run {r.n - 1}.</p>
  if (r.n === 1 || !r.count) return null
  return (
    <div className="loop-channel new">
      <b><Icon name="spark" />{plural(r.count, 'new line')} since run {r.n - 1}</b>
      <ul>{r.added.map(x => <li key={x}>{x}</li>)}</ul>
    </div>
  )
}
