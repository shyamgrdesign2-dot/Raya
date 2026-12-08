import { useState } from 'react'
import { useStore } from '../store'
import { draftInsight } from '../reason'
import { rel } from '../time'
import { Reasoning } from './Reasoning'

/* Why an email draft says what it says (11 Nov 2026, after DreamTeam's analysis card on a drafted reply, at Mothi's ask).
   The reasoning card for 1 draft (reason.js draftInsight): who wrote last and when, what they asked, which asks the draft answers,
   whether it will send, and the 1 thing to do before approving. "Show messages" opens the buyer's email it replies to, in full.
   Every line is read from a record. A draft with nothing behind it says so, at Low confidence. */
export function DraftWhy({ d, fold }) {
  const { state } = useStore()
  const r = draftInsight(state, d), [thread, setThread] = useState(false)
  return <>
    {r.thread.length > 0 && <>
      <button className="link-button small" aria-expanded={thread} onClick={() => setThread(!thread)}>{thread ? 'Hide' : 'Show'} messages ({r.thread.length})</button>
      {thread && r.thread.map((m, i) => <div key={i} className="quote"><p className="small muted">{m.who} · {rel(m.at)}</p><p className="mt8">{m.text}</p></div>)}
    </>}
    <Reasoning r={r} title="Why this email" bare fold={fold} />
  </>
}
