import Icon from '../icons'
import { flags } from '../app/flags'
import { iconManifest } from './icons/index'
import { CardShell } from './patterns/card-shell'

/* Action card (design system, 10 Nov 2026, Mothi: "design like this section", the Automations templates). A grid of small cards,
   each 1 thing you can act on: a quiet eyebrow (icon and a word), a name, up to 2 lines of why, and a foot with quiet meta on the
   left and 1 action on the right. Used by Automations for both "Your automations" and "Templates". Classes are action-card-*,
   styled only in styles/cards.css.
   CardGrid: the grid. label names it for screen readers. wide: 320px columns, for preview cards.
   ActionCard: icon, eyebrow: the top line. lead: a node there instead (an app's logo, Connectors). title, onOpen: the name is a button when onOpen is set. body: the why. meta: quiet nodes
   in the foot (text, a chip). action: the foot's control(s). */
export function CardGrid({ label, labelledBy, wide, children }) {
  return <ul className={'action-card-grid' + (wide ? ' wide' : '')} aria-label={label} aria-labelledby={labelledBy}>{children}</ul>
}

export function ActionCard({ icon, lead, eyebrow, title, onOpen, body, meta, status, action }) {
  if (flags.shell) return <li data-shell-card-wrapper="">
    <CardShell title={onOpen ? <button className="action-card-title" title={typeof title === 'string' ? title : undefined} onClick={onOpen}>{title}</button> : title}
      status={status}
      icon={icon && Object.hasOwn(iconManifest, icon) ? icon : undefined} lead={lead ?? undefined}
      facts={eyebrow ? [{ key: 'kind', text: eyebrow }] : undefined}
      footerMeta={status ? undefined : meta} primaryAction={action}>
      {body && <span className="action-card-body">{body}</span>}
    </CardShell>
  </li>
  return (
    <li className="action-card">
      {(eyebrow || lead) && <span className="action-card-eyebrow">{lead}{icon && <Icon name={icon} />}{eyebrow}</span>}
      {onOpen ? <button className="action-card-title" onClick={onOpen}>{title}</button> : <b className="action-card-title">{title}</b>}
      {body && <span className="action-card-body">{body}</span>}
      <div className="action-card-foot"><span className="action-card-meta">{meta}</span><span className="action-card-actions">{action}</span></div>
    </li>
  )
}

/* Preview card (design system, 10 Nov 2026, Mothi: "make artifacts card style like attached image"). A card that shows the thing
   itself: a stage with a small live preview, then a foot with an icon tile, the name, a quiet line (type and context) and when.
   The whole card is 1 button. preview: a node drawn at half size on the stage (pages/Artifacts.jsx passes the artifact's own page).
   Use it in a CardGrid with wide. */
export function PreviewCard({ preview, icon, title, sub, time, onOpen }) {
  if (flags.shell) return <li data-shell-card-wrapper="">
    <CardShell title={title} icon={icon && Object.hasOwn(iconManifest, icon) ? icon : 'artifact'}
      facts={sub ? [{ key: 'context', text: sub }] : undefined} footerMeta={time}>
      <div className="preview-card-stage" aria-hidden="true"><div className="preview-card-page">{preview}</div></div>
    </CardShell>
    <button className="preview-card-open" aria-label={`Open ${title}`} onClick={onOpen} />
  </li>
  return (
    <li className="preview-card">
      <div className="preview-card-stage" aria-hidden="true"><div className="preview-card-page">{preview}</div></div>
      <div className="preview-card-foot">
        <span className="preview-card-icon" aria-hidden="true"><Icon name={icon} /></span>
        <span className="preview-card-text"><b className="truncate">{title}</b><span className="truncate">{sub}</span></span>
        <span className="preview-card-time">{time}</span>
      </div>
      <button className="preview-card-open" aria-label={`Open ${title}`} onClick={onOpen} />
    </li>
  )
}
