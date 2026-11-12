import { Avatar } from './ui'
import '../styles/list.css'

/* List card (design system, 10 Nov 2026, first used by Home after Attio's home). 1 bordered card of rows, 40px each, 1px lines between.
   A row: a lead (dot, checkbox or avatar), a title that opens, quiet meta, a trailing value. 1 row may open in place to show detail.
   Empty: a title, 1 line, and 1 action, centred in the card. Classes are list-card-*, styled only in styles/list.css. */
export function ListCard({ label, empty, ranked, children }) {
  const rows = [children].flat(Infinity).filter(Boolean)
  return (
    <div className="list-card" role="list" aria-label={label} data-ranked={ranked ? '' : undefined}>
      {rows.length ? rows : empty && <div className="list-card-empty" role="listitem">
        <p className="list-card-empty-title">{empty.title}</p>
        {empty.body && <p className="list-card-empty-body">{empty.body}</p>}
        {empty.action}
      </div>}
    </div>
  )
}

/* lead: a node before the title. dot: 'live' | 'next' | 'past' draws a status dot instead. title, onOpen: the title is a button when
   onOpen is set. meta: quiet text after the title. trail: right-aligned value or control. detail: shown under the row, in the same card.
   title may be a node (a Select, in the share dialog): it is drawn as given.
   sub (10 Nov 2026, Artifacts): a quiet line under the title that wraps and shows at every width. Use it when the line must be read
   (a rule, a source); use meta when it may hide on a phone. */
// A dot never speaks by colour alone (10 Nov 2026, Apple HIG colour): each has a word, read aloud and shown on hover.
const DOT_WORDS = { live: 'Happening now', next: 'Up next', past: 'Done' }
export function ListRow({ lead, dot, title, onOpen, meta, sub, trail, detail, tone }) {
  const name = onOpen ? <button className="list-card-title truncate" onClick={onOpen}>{title}</button> : typeof title === 'string' ? <span className="list-card-title text truncate">{title}</span> : title
  return (
    <div className={'list-card-row' + (detail ? ' open' : '') + (tone ? ' ' + tone : '')} role="listitem">
      <div className="list-card-line">
        {dot && <span className={'list-card-dot ' + dot} title={DOT_WORDS[dot]}><span className="sr-only">{DOT_WORDS[dot]}: </span></span>}
        {lead}
        {sub ? <span className="list-card-stack">{name}<span className="list-card-sub">{sub}</span></span> : name}
        {meta && <span className="list-card-meta truncate">{meta}</span>}
        <span className="list-card-gap" />
        {trail}
      </div>
      {detail && <div className="list-card-detail">{detail}</div>}
    </div>
  )
}

/* People inside an open row: a caption with the count, then 1 line each (avatar, name, quiet sub line). */
export function ListPeople({ label, people }) {
  return (
    <div className="list-card-people">
      <p className="list-card-caption">{label} <span className="list-card-count">{people.length}</span></p>
      <ul>{people.map(x => <li key={x.id || x.name}><Avatar name={x.name} /><span className="list-card-person">{x.name}</span>{x.sub && <span className="list-card-meta truncate">{x.sub}</span>}</li>)}</ul>
    </div>
  )
}
