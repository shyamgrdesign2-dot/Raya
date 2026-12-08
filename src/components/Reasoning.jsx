import { useId, useState } from 'react'
import Icon from '../icons'
import { ListCard, ListRow } from './List'
import { levelLabel } from '../reason'
import { rel } from '../time'

/* 1 read, drawn the same way on every record (11 Nov 2026, after DreamTeam's analysis card, at Mothi's ask: "be super strong in
   reasoning"). Top to bottom: who says it and how sure (the level chip, with its reason), the conclusion in 1 line, the points as a
   checklist, the 1 next step with why, and "How Raya got here": every step with its rule and the facts it used, then every fact with
   the record it came from. Nothing here is written by a model (reason.js), so the last part is the whole argument, not a summary.
   r: an insight from reason.js. title: 'Raya's read', 'Why this email'. lead: a Face or icon. action: 1 button for the next step.
   open: start with the reasoning open. bare: no card frame (inside another card). Built from the card, read chip and list parts. */
const TONE = { high: 'match', medium: 'gaps', low: 'risk' }
// fold (fourteenth review): inside an approval card the read collapses to its title row and opens on click.
export function Reasoning({ r, title = "Raya's read", lead, action, open: open0 = false, bare, pointsLabel, fold }) {
  const [shown, setShown] = useState(!fold)
  const [open, setOpen] = useState(open0), id = useId()
  const factOf = Object.fromEntries(r.facts.map(f => [f.id, f]))
  const done = r.points.filter(x => x.done).length, checked = r.points.some(x => x.done)
  return (
    <section className={(bare ? '' : 'card ') + 'stack16 reasoning'} aria-label={title} data-reasoning={fold ? (shown ? 'open' : 'folded') : ''} data-ai-surface={fold ? '' : undefined}>
      {fold ? <button type="button" className="row gap8" data-reasoning-head="" aria-expanded={shown} onClick={() => setShown(!shown)}>{lead}<b data-ai-surface-title="">{title}</b>
        <span className={'read-chip read-' + TONE[r.level]} title={r.levelWhy}><span className="read-dot" aria-hidden="true" />{levelLabel(r.level)}</span>
        <span className="grow" /><Icon name="chev" className={shown ? 'flip' : ''} /></button>
      : <div className="row gap8 wrap">{lead}<b>{title}</b><span className="grow" />
        <span className={'read-chip read-' + TONE[r.level]} title={r.levelWhy}><span className="read-dot" aria-hidden="true" />{levelLabel(r.level)}</span></div>}
      {shown && <>
      <p data-reasoning-headline="">{r.headline} <span className="muted">{r.levelWhy}</span></p>
      {r.points.length > 0 && <div className="stack8">
        <p className="list-card-caption">{pointsLabel || (checked ? 'Points addressed' : 'Points to address')} <span className="list-card-count">{checked ? `${done}/${r.points.length}` : r.points.length}</span></p>
        {r.points.map((x, i) => <p key={i} className="row top gap6 small"><Icon name={x.done ? 'check' : checked ? 'x' : 'arrowR'} className={x.done ? 'ok' : 'muted'} /><span className="grow min-width-0">{x.text} <span className="muted">{x.why}</span></span></p>)}
      </div>}
      <p className="row top gap6" data-reasoning-next=""><Icon name="spark" className="muted" /><span className="grow min-width-0"><b>{fold ? 'Suggested' : 'Next'}: {r.next.label}.</b> <span className="muted">{r.next.why}</span></span>{action}</p>
      <button className="approval-card-row" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><span className="grow">How Raya got here · {r.steps.length} {r.steps.length === 1 ? 'step' : 'steps'} from {r.facts.length} {r.facts.length === 1 ? 'fact' : 'facts'}</span><Icon name="chev" className={open ? 'flip' : ''} /></button>
      {open && <div id={id} className="stack16">
        <ListCard label="Steps">
          {r.steps.map((s, i) => <ListRow key={i} lead={<span className="list-card-count">{i + 1}</span>} title={<span className="list-card-title text">{s.text}</span>}
            sub={<>Rule: {s.rule}. From: {s.from.map(f => factOf[f]?.text).filter(Boolean).join(' ')}</>} />)}
        </ListCard>
        <ListCard label="Facts">
          {r.facts.map(f => <ListRow key={f.id} title={<span className="list-card-title text">{f.text}</span>} sub={<>{f.src}{f.at ? ` · ${rel(f.at)}` : ''}</>} />)}
        </ListCard>
        <p className="small muted">Every line is read from a record. No model wrote this, and the same records always give the same read.</p>
      </div>}
      </>}
    </section>
  )
}
