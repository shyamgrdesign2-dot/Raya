import Icon from '../icons'
import { useStore } from '../store'
import { displayName, personById } from '../model'
import { ymd, now } from '../time'
import { rowsOf, summaryOf } from '../qualify'
import { isAdmin } from '../admin'
import '../styles/qualify.css'

/* Qualification tab (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.1). Answers top down: whose move (the summary line), then the rows
   that need the rep, then what nobody has heard yet, then what is backed. Every value shows the sentence it came from. Raya never fills a
   row it has no source for. Decisions are logged on the deal's timeline. */
const KIND = { mail: ['mail', 'email'], call: ['call', 'logged call'], meet: ['meet', 'meeting'], note: ['notes', 'note'] }
const ORDER = { conflict: 0, suggested: 1, missing: 2, auto: 3, rep: 4, backed: 5 }
const CHIP = { conflict: 'Disagrees', suggested: 'Needs you', missing: 'Not heard yet', auto: 'Filled by Raya', rep: 'Rep entry', backed: 'Backed' }
const ago = d => d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`

export default function Qualify({ o }) {
  const { state, dispatch, notify, go } = useStore()
  const rows = rowsOf(o, state.qualifyModes).sort((a, b) => ORDER[a.state] - ORDER[b.state])
  const sum = summaryOf(rows)
  const decide = (r, status, text) => {
    dispatch({ type: 'oppUpdate', id: o.Id, patch: { raya: { qualify: { ...(o.raya?.qualify || {}), [r.key]: { status, at: now(), by: state.user?.Id } } } }, log: { text } })
  }
  const from = r => r.ev ? `${displayName(personById(r.ev.who)) || 'the buyer'}'s ${KIND[r.ev.kind]?.[1] || 'note'}` : ''
  const ask = r => { dispatch({ type: 'oppActivity', id: o.Id, item: { kind: 'task', text: 'Ask: ' + r.ask, due: ymd(now()) } }); notify('Added to tasks') }
  const lead = sum.need ? `${sum.need} ${sum.need === 1 ? 'needs' : 'need'} you.` : sum.filled === sum.total ? 'Fully qualified.' : 'Nothing waiting on you.'
  return (
    <div className="stack16 qf">
      <div className="qualification-head">
        <b className="qualification-lead">{lead}</b>
        <span className="muted small">{sum.filled} of {sum.total} backed by a conversation or a rep.{sum.conflict ? ` ${sum.conflict} ${sum.conflict === 1 ? 'disagrees' : 'disagree'} with the rep's entry.` : ''}</span>
      </div>
      <ul className="qualification-list">
        {rows.map(r => (
          <li key={r.key} className={'qualification-row qualification-' + r.state}>
            <div className="row gap8 wrap">
              <b className="grow min-width-0">{r.label}</b>
              <span className={'qualification-chip qualification-chip-' + r.state}>{CHIP[r.state]}</span>
            </div>
            {r.state === 'conflict' ? (
              <div className="qualification-compare">
                <div><small className="muted">Rep's entry</small><p>{r.ev.rep}</p></div>
                <div><small className="muted">From {from(r)}</small><p>{r.value}</p></div>
              </div>
            ) : r.value ? <p className="qualification-value">{r.value}</p> : null}
            {r.ev && r.state !== 'missing' && r.state !== 'rep' && (
              <p className="qualification-src small"><Icon name={KIND[r.ev.kind]?.[0] || 'notes'} /><span>“{r.ev.quote}” <span className="muted">{displayName(personById(r.ev.who))}, {KIND[r.ev.kind]?.[1]}, {ago(r.ev.days)}</span></span></p>
            )}
            {r.state === 'missing' && <p className="qualification-ask small muted">{r.dismissed ? (r.d?.status === 'undone' ? 'You undid what Raya filled. ' : 'You dismissed what Raya found. ') : ''}Ask: {r.ask}</p>}
            <div className="row gap8 wrap qualification-action">
              {r.state === 'suggested' && <>
                <button className="btn primary sm" onClick={() => { decide(r, 'accepted', `${r.label} set to "${r.value}", from ${from(r)}`); notify(`${r.label} saved`) }}>Accept</button>
                <button className="btn sm" onClick={() => { decide(r, 'dismissed', `${r.label}: Raya's suggestion dismissed`); notify('Dismissed') }}>Dismiss</button>
              </>}
              {r.state === 'conflict' && <>
                <button className="btn primary sm" onClick={() => { decide(r, 'accepted', `${r.label} changed from "${r.ev.rep}" to "${r.value}", from ${from(r)}`); notify(`${r.label} updated`) }}>Use the {KIND[r.ev.kind]?.[1] || 'source'}</button>
                <button className="btn sm" onClick={() => { decide(r, 'kept', `${r.label}: kept the rep's entry "${r.ev.rep}"`); notify("Kept the rep's entry") }}>Keep rep's entry</button>
              </>}
              {r.state === 'missing' && !r.dismissed && <button className="btn sm" onClick={() => ask(r)}><Icon name="task" />Add as task</button>}
              {(r.state === 'auto' || r.dismissed || (r.d && (r.state === 'backed' || r.state === 'rep'))) && (
                <button className="link-button small" onClick={() => { decide(r, r.state === 'auto' ? 'undone' : null, `${r.label}: undone`); notify('Undone') }}><Icon name="undo" />Undo</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="faint small">Raya fills a row only from a conversation it can quote.{isAdmin(state) ? ' ' : ''}{isAdmin(state) && <button className="link-button" onClick={() => go('/settings/rules')}>Set what Raya may fill</button>}</p>
    </div>
  )
}
