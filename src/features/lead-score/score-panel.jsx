import { useState } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store'
import { fieldOf } from '@/crm'
import { MQL_AT, leadScore } from '@/leadScore'
import { rel } from '@/time'
import './lead-score.css'

/* "Why this score" on a lead or person page (8 Dec 2026, PRD selling §9, list-builder §7; the live build shows it on people).
   The score and its 2 parts with a bar each, MQL ready at 60, then every signed line folded under "Why this score".
   Mark as MQL sets the lifecycle stage through the normal field edit (with Undo); Raya never marks it itself. */
export function ScorePanel({ p, object, editField, readOnly }) {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const s = leadScore(state, p)
  if (!s) return null
  const field = fieldOf(object, 'raya.lifecycle')
  const mark = () => field && editField?.(field, 'MQL')
  const part = (label, value) => <div data-lead-score-part="">
    <span>{label}</span><strong>{value}<small> / 50</small></strong>
    <span data-lead-score-bar="" style={{ '--lead-score-fill': `${value * 2}%` }} aria-hidden="true" />
  </div>
  return <section data-lead-score="" aria-labelledby="lead-score-title">
    <div data-lead-score-head="">
      <strong id="lead-score-title" data-lead-score-title=""><Icon name="spark" size="sm" />Score</strong>
      <span data-lead-score-value="">{s.score}<small> / 100</small></span>
      {s.marked ? <span data-lead-score-tag="marked"><Icon name="checkCircle" size="sm" />{p.raya?.lifecycle}</span>
        : s.mqlReady ? <span data-lead-score-tag="ready">MQL ready</span>
          : <span data-lead-score-tag="">MQL at {MQL_AT}</span>}
      {!readOnly && !s.marked && s.mqlReady && field && <Button size="xs" variant="tonal" theme="ai" onClick={mark}>Mark as MQL</Button>}
    </div>
    <div data-lead-score-parts="">{part('Fit', s.fit)}{part('Engagement', s.engagement)}</div>
    <button type="button" data-lead-score-fold="" aria-expanded={open} onClick={() => setOpen(!open)}>
      <Icon name={open ? 'chevUp' : 'chev'} size="sm" />Why this score
    </button>
    {open && <>
      <ul data-lead-score-lines="">
        {s.lines.map((l, i) => <li key={i} data-lead-score-line={l.points > 0 ? 'up' : l.points < 0 ? 'down' : 'zero'}>
          <span data-lead-score-points="">{l.points > 0 ? '+' : ''}{l.points}</span>
          <span data-lead-score-copy=""><span>{l.text}</span><small>{l.part === 'fit' ? 'Fit' : 'Engagement'} · {l.src}</small></span>
        </li>)}
      </ul>
      <p data-lead-score-meta="">Scoring rules {s.version} · worked out {rel(s.computedAt)} · Raya never marks MQL on its own</p>
    </>}
  </section>
}
