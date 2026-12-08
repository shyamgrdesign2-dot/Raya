import { Icon } from '@/components/icons'
import { rel } from '@/time'

/* The open "Why this change" (Dec 2026 review). Nothing here repeats the card: the header already shows the change and the
   confidence tag, so the body only answers "how does Raya know?". 3 parts, always in this order, on the neutral well:
     Evidence     where it came from (kind, who, a time tag) and the words themselves, on a white card
     Raya's read  1 plain sentence on why that evidence supports the change
     Notes        what will happen around it (CRM write-back, a known value kept), each a tonal row with its icon
   `children` holds an inline editor when the user is editing the value. */
export function WhyBody({ source, quote, note, read, notes = [], children }) {
  const kind = source?.kind === 'meeting' ? 'Meeting' : source?.kind === 'email' ? 'Email' : source?.label || 'Source'
  const who = source?.who || source?.from
  return <div data-why-body="">
    {(quote || note || source) && <figure data-why-evidence="">
      <figcaption>
        <Icon name={source?.kind === 'meeting' ? 'meet' : 'mail'} size="sm" />
        <b>{kind}</b>{who && <span>from {who}</span>}{source?.title && <span>{source.title}</span>}
        {source?.at && <time data-why-when="" dateTime={source.at}>{rel(source.at)}</time>}
      </figcaption>
      {quote ? <blockquote>“{quote}”</blockquote> : note ? <p data-why-evidence-note="">{note}</p> : null}
    </figure>}
    {read && <div data-why-row="">
      <span data-why-label=""><Icon name="spark" size="xs" variant="bulk" />Raya's read</span>
      <p>{read}</p>
    </div>}
    {notes.filter(Boolean).map((item, i) => <p key={i} data-why-note="" data-tone={item.tone || 'neutral'}>
      <Icon name={item.icon || 'info'} size="sm" variant="bulk" />{item.text}
    </p>)}
    {children}
  </div>
}
