/* Make a segment from chat (19 Oct 2026). "Create a segment: CROs not contacted yet" in any thread returns this card (store.jsx).
   It shows what Raya read (chips), who matches (count and 5 names) and a name you can change. Save keeps the description, so the
   segment stays current (segments.js). After saving: Open it in Contacts, or start a journey for them. The card remembers (m.done). */
import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { newId } from '../model'
import { contactRows, matchSegment, readSegment, segmentsOf } from '../segments'
import { NewJourney } from './JourneySequence'

export function SegmentProposal({ chat, m }) {
  const { state, dispatch, go, notify } = useStore()
  const [name, setName] = useState(m.name || ''), [journey, setJourney] = useState(false)
  const rows = contactRows(state), rules = readSegment(m.query), hits = matchSegment(m.query, rows)
  const saved = m.done && segmentsOf(state).find(x => x.id === m.done)
  const save = () => {
    const x = { id: newId('seg'), name: (name.trim() || m.query).replace(/^./, c => c.toUpperCase()), query: m.query }
    dispatch({ type: 'set', key: 'segments', value: [...(state.segments || []), x] })
    dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { done: x.id } })
    notify(`${x.name} saved to Contacts.`)
  }
  if (saved) return (
    <div className="journey-sequence-property card stack16">
      <p className="small row top gap8"><Icon name="checkCircle" className="ok" /><span><b>{saved.name}</b> is saved. {hits.length === 1 ? '1 contact' : hits.length + ' contacts'} today, and it updates as contacts change.</span></p>
      <div className="row gap8 wrap"><span className="grow" /><button className="btn sm" onClick={() => go('/contacts?seg=' + saved.id)}>Open segment</button>
        <button className="btn sm primary" disabled={!hits.length} onClick={() => setJourney(true)}><Icon name="journey" />Start a journey for them</button></div>
      {journey && <NewJourney segmentId={saved.id} onClose={() => setJourney(false)} />}
    </div>
  )
  return (
    <div className="journey-sequence-property card stack16">
      <div><small className="journey-brief-eyebrow">New segment</small><h3 className="journey-brief-title">{m.query.replace(/^./, c => c.toUpperCase())}</h3></div>
      <div className="small">{rules.length ? <><span className="muted">Raya reads this as: </span>{rules.map(r => <span key={r.label} className="chip seg-rule">{r.label}</span>)}</> : <span className="muted">Raya could not read a rule from that. Try a title, an industry or "not contacted yet".</span>}</div>
      {rules.length > 0 && <div className="seg-preview">
        <b className="small">{hits.length === 1 ? '1 contact matches' : `${hits.length} contacts match`}</b>
        {hits.length ? <ul className="small mt8">{hits.slice(0, 5).map(p => <li key={p.id}>{p.name} <span className="muted">· {p.title}, {p.company}</span></li>)}{hits.length > 5 && <li className="muted">and {hits.length - 5} more</li>}</ul>
          : <p className="small muted mt4">Nobody matches yet. You can still save it: it fills in as contacts arrive.</p>}
      </div>}
      <label className="stack8"><b className="small">Name</b><input className="input" value={name} placeholder={m.query} aria-label="Segment name" onChange={e => setName(e.target.value)} /></label>
      <div className="row gap8 wrap"><span className="grow" /><button className="btn" onClick={() => go('/contacts')}>Open Contacts</button><button className="btn primary" disabled={!rules.length} onClick={save}>Save segment</button></div>
    </div>
  )
}
