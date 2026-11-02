import { useEffect, useState } from 'react'
import { knowledgeOf } from '../knowledge'
import Icon from '../icons'
import { Meter } from './ui'
import { useStore } from '../store'
import { ANSWER_MS, answeredCount, autofillOf, isIndexed, statusOf } from '../data/autofill'

/* RFP as a chat job (Proposed, 18 Oct 2026). Ask Raya to answer an RFP or security questionnaire and this card is the reply:
   live progress while Raya answers, then the confidence mix and the review table one click away. Every answer still needs your
   approval there (pages/Autofill.jsx Review). The questionnaire is also a file in Knowledge base from the start (data/files.js). */
export function RfpCard({ m }) {
  const { state, go } = useStore()
  const d = autofillOf(state).docs.find(x => x.id === m.docId)
  const st = d ? statusOf(d) : null
  const [, tick] = useState(0)
  useEffect(() => { if (st !== 'processing') return; const t = setInterval(() => tick(x => x + 1), ANSWER_MS); return () => clearInterval(t) }, [st])
  if (!d) return <p className="muted small">This questionnaire was removed.</p>
  const total = d.questions.length, done = answeredCount(d), approved = d.questions.filter(q => q.approved).length
  const mix = ['high', 'medium', 'low'].map(c => [c, d.questions.filter(q => q.conf === c).length]).filter(([, k]) => k)
  const indexed = knowledgeOf(state).filter(k => isIndexed(state, k.id)).length
  const bar = (k, label) => <div className="rfp-bar"><span className="row gap6 small"><span className="grow">{label}</span><b>{k}/{total}</b></span><Meter value={k} max={total} /></div>
  return (
    <div className="card rfp-card mt8">
      <div className="row gap8"><Icon name="checklist" /><b className="grow truncate">{d.name}</b><span className={'chip autofill-status ' + st}>{st === 'processing' ? 'Answering' : st === 'reviewing' ? 'Needs your review' : 'Completed'}</span></div>
      <small className="muted">{d.category} · {total} questions · answered from {indexed} indexed {indexed === 1 ? 'doc' : 'docs'}</small>
      <div className="stack8 mt8">{bar(done, 'Answered')}{bar(approved, 'Approved by you')}</div>
      {st !== 'processing' && mix.length > 0 && <p className="small mt8">Confidence: {mix.map(([c, k]) => `${k} ${c[0].toUpperCase() + c.slice(1)}`).join(', ')}. Low answers had little or no evidence. Check them first.</p>}
      {!indexed && <p className="small admin-warn row top gap6 mt8"><Icon name="warn" />No docs are indexed, so every answer reads Low. Index docs in Knowledge base under Docs.</p>}
      <div className="row gap8 wrap mt12">
        <button className="btn primary" disabled={st === 'processing'} onClick={() => go('/autofill/' + d.id)}>{st === 'completed' ? 'Open answers' : 'Review answers'}</button>
        <button className="btn" onClick={() => go('/knowledge')}>Docs</button>
        <button className="btn tertiary" onClick={() => go('/knowledge?tab=made&f=' + encodeURIComponent('fil_' + d.id))}>Open in Knowledge base</button>
      </div>
    </div>
  )
}
