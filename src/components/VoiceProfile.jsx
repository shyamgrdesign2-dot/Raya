import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { prefsOf } from '../account'
import { voiceLines, voiceProfile, voiceReset } from '../voice'
import '../styles/grounding.css'

/* Settings > Writing style > Your voice (Proposed, 18 Oct 2026, after Unify's "Written in your voice": copy draws on the user's
   voice and past outreach. Reference capture from the build brief, no video id). Shows what Raya learned from the drafts you
   edited and sent in this browser, in plain words, and resets it after a confirm. Nothing here leaves the browser. */
export default function VoiceProfile() {
  const { state, dispatch, notify } = useStore()
  const [ask, setAsk] = useState(false)
  const prof = voiceProfile(state), lines = voiceLines(prof), off = prefsOf(state).ownTone === false
  const status = off ? 'Off. Drafts use a plain, neutral tone.'
    : prof.ready ? `Drafts follow your voice, from ${prof.n} ${prof.n === 1 ? 'example' : 'examples'}.`
    : `Learning: ${prof.n} of ${prof.need} examples. Drafts stay plain until then.`
  const reset = () => { dispatch({ type: 'set', key: 'voice', value: voiceReset(state) }); setAsk(false); notify('Voice reset. Raya starts learning again.') }
  return (
    <section className="card set-card mt12" aria-label="Your voice">
      <div className="row gap8"><Icon name="spark" /><b className="grow">Your voice</b>{prof.ready && !off && <span className="status active">In use</span>}</div>
      <p className="small muted mt8">{status}</p>
      {lines.length
        ? <ul className="voice-profile-list mt8">{lines.map(l => <li key={l}>{l}</li>)}</ul>
        : <p className="small mt8">Nothing learned yet. Edit and send drafts, and Raya picks up your greeting, sign-off and length.</p>}
      <small className="muted mt8 block">Learned in this browser only. Sample data.</small>
      {prof.n > 0 && (ask
        ? <div className="row gap8 wrap mt12"><span className="grow small">Forget all {prof.n} {prof.n === 1 ? 'example' : 'examples'}?</span><button className="btn" onClick={() => setAsk(false)}>Cancel</button><button className="btn primary" onClick={reset}>Reset voice</button></div>
        : <div className="row mt12"><button className="btn" onClick={() => setAsk(true)}><Icon name="refresh" />Reset voice</button></div>)}
    </section>
  )
}
