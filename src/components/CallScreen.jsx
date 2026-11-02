import { useEffect, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal } from './ui'
import { callScript } from '../callScript'
import '../styles/call.css'

/* Live call screen (Proposed, 18 Oct 2026, after Rox's dialer, 1O76ZwInJCc @ 12.33s to 17.88s). Opens from a Call step on a sequence's
   Overview (the queue is its people) or from Call on 1 person. Left: the person, 'Your number is assigned at call time', Call, then
   'Calling 00:00' with End call. Right: the script, Why you, Why now with Useful questions, Value prop, from the person's account data
   (callScript.js, no invented facts), collapsed with Expand like Rox's card. Skip moves to the next person. Log call manually, or ending
   a call, opens the log form; Log call saves 1 activity to state.callLog ({ id, whoId, sequenceId, accountId, outcome, note, seconds,
   at, dialed }) and logs 'call_logged'. Dialing is simulated: no number is dialed and no call is placed. The screen says so. */
const OUTCOMES = ['Connected', 'No answer', 'Left voicemail', 'Wrong number']
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const callsFor = (state, whoId) => (state.callLog || []).filter(c => c.whoId === whoId)

export default function CallScreen({ queue, start = 0, sequenceId, onClose }) {
  const { state, dispatch, notify } = useStore()
  const [i, setI] = useState(start)
  const [phase, setPhase] = useState('ready') // ready | calling | log
  const [t0, setT0] = useState(0), [sec, setSec] = useState(0), [dialed, setDialed] = useState(false)
  const [outcome, setOutcome] = useState('Connected'), [note, setNote] = useState('')
  const [wide, setWide] = useState(false)
  useEffect(() => { if (phase !== 'calling') return; const id = setInterval(() => setSec(Math.floor((Date.now() - t0) / 1000)), 250); return () => clearInterval(id) }, [phase, t0])
  const who = queue[i], sc = who && callScript(state, who.whoId)
  if (!sc) return null
  const reset = () => { setPhase('ready'); setSec(0); setDialed(false); setOutcome('Connected'); setNote('') }
  const next = () => { if (i + 1 < queue.length) { setI(i + 1); reset() } else onClose() }
  const call = () => { setT0(Date.now()); setSec(0); setDialed(true); setPhase('calling') }
  const end = () => { setPhase('log'); setOutcome('Connected') }
  const log = () => {
    const rec = { id: 'cal_' + Date.now().toString(36), whoId: sc.whoId, sequenceId: sequenceId || null, accountId: sc.accountId, outcome, note: note.trim(), seconds: dialed ? sec : null, at: new Date().toISOString(), dialed }
    dispatch({ type: 'set', key: 'callLog', value: [rec, ...(state.callLog || [])] })
    dispatch({ type: 'event', name: 'call_logged', props: { whoId: sc.whoId, sequenceId: sequenceId || undefined, outcome, dialed } })
    notify(`Call with ${sc.name} logged: ${outcome}.`)
    next()
  }
  const past = callsFor(state, sc.whoId)
  const Sec = ({ title, lines, sub }) => <section className="call-screen-section"><b>{title}</b><ul>{lines.map(l => <li key={l}>{l}</li>)}</ul>{sub}</section>
  return (
    <Modal title={queue.length > 1 ? `Calls · ${i + 1} of ${queue.length}` : `Call ${sc.first || sc.name}`} onClose={onClose} size="large">
      <div className="call-screen">
        <div className="call-screen-left">
          <div className="call-screen-card">
            <div className="call-screen-who"><span className="call-screen-initial" aria-hidden="true">{sc.name[0]}</span><span className="call-screen-who-text"><b className="truncate">{sc.name}</b><small className="muted truncate">{[sc.title, sc.company].filter(Boolean).join(' · ')}</small></span></div>
            <p className="small">{sc.phone || <span className="muted">No phone number on file</span>}</p>
            <p className="small muted">Your number is assigned at call time.</p>
            {phase === 'ready' && <>
              <button className="btn primary call-screen-go" onClick={call}><Icon name="call" />Call {sc.first || sc.name}</button>
              <div className="row gap8 wrap"><button className="link-button" onClick={next}>Skip</button><span className="faint">/</span><button className="link-button" onClick={() => { setDialed(false); setPhase('log') }}>Log call manually</button></div>
            </>}
            {phase === 'calling' && <div className="call-screen-live" role="status" aria-live="polite">
              <span className="call-screen-dot" aria-hidden="true" /><span className="grow">Calling · {mmss(sec)}</span>
              <button className="btn call-screen-end" onClick={end}><Icon name="call" />End call</button>
            </div>}
            {phase === 'log' && <div className="call-screen-log">
              <p className="small">{dialed ? `Call ended · ${mmss(sec)}` : 'Log a call you made outside Raya'}</p>
              <div className="call-screen-outcomes" role="radiogroup" aria-label="Call outcome">{OUTCOMES.map(o => <button key={o} role="radio" aria-checked={outcome === o} className={'chip lg' + (outcome === o ? ' confidence' : '')} onClick={() => setOutcome(o)}>{o}</button>)}</div>
              <textarea className="input" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="What did you learn? Next step?" aria-label="Call notes" />
              <div className="row gap8"><button className="btn" onClick={reset}>Cancel</button><span className="grow" /><button className="btn primary" onClick={log}><Icon name="check" />Log call</button></div>
            </div>}
          </div>
          <p className="small muted row top gap6"><Icon name="info" />Dialing is simulated. No call is placed.</p>
          {past.length > 0 && <div className="call-screen-past small"><b>Logged calls</b>{past.slice(0, 3).map(c => <p key={c.id} className="muted">{new Date(c.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {c.outcome}{c.seconds != null ? ` · ${mmss(c.seconds)}` : ' · logged by hand'}{c.note ? ` · ${c.note}` : ''}</p>)}</div>}
        </div>
        <div className={'call-screen-script' + (wide ? ' open' : '')}>
          <div className="row gap8"><Icon name="spark" /><b className="grow">Call script</b><button className="link-button small" aria-expanded={wide} onClick={() => setWide(w => !w)}>{wide ? 'Collapse' : 'Expand'}</button></div>
          <Sec title="Why you" lines={sc.whyYou} />
          <Sec title="Why now" lines={wide ? sc.whyNow : sc.whyNow.slice(0, 1)} sub={wide && <div className="call-screen-question"><small className="muted">Useful questions</small><ol>{sc.questions.map(q => <li key={q}>{q}</li>)}</ol></div>} />
          {wide && <Sec title="Value prop" lines={sc.value} />}
          <small className="faint">From {sc.sources.join(', ').toLowerCase()}. Sample data.</small>
        </div>
      </div>
    </Modal>
  )
}
