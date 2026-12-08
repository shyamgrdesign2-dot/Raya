/* Agent output card parts (8 Dec 2026 review: "make all the cards in the chat well-structured").
   1 kit for every card a run leaves in a thread, so each one adapts to its permutation instead of each card drawing its own:
     RecordTile      a company's logo when one exists, else a tinted initials tile (the avatar tints, data-person-tint).
     FactGrid        label and value pairs in 2 columns, each label with its linear icon. wide spans both columns.
     SignalCallout   the 1 AI-found fact worth reading first, on the AI tint, with its age as a tag.
     PersonLine      a person with their avatar, name, title and the reason they matter.
     Disclosure      a full-width accordion row: icon, label, a 1-line preview while closed, a chevron that turns.
     Footnote        a small muted line with an icon (Pitching, "Raya also sent this to Slack", "Sending is simulated").
     CardIconAction  a compact tonal neutral action (Edit, Copy). Its label hides when the footer runs out of room; the tooltip stays.
     OptionChip      a pick-one or pick-many reply chip (Which company?).
   The header band, status tag and footer row come from CardShell (patterns/card-shell.tsx) and ApprovalCard. Styles: styles/output-card.css. */
import { Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { tintFor } from '@/components/patterns/field-extras'
import { LOGOS } from '../logos.generated'
import { Logo } from './ui'
import '../styles/output-card.css'

const initialsOf = name => String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'

export function RecordTile({ name, size = 32, round = false }) {
  if (LOGOS[name]) return <span data-record-tile="logo" data-size={size}><Logo name={name} size={size} /></span>
  return <span data-record-tile="initials" data-size={size} data-round={round || undefined} data-person-tint={tintFor(String(name || ''))} aria-hidden="true">{initialsOf(name)}</span>
}

export function FactGrid({ facts, label }) {
  const shown = facts.filter(Boolean)
  if (!shown.length) return null
  return <dl data-fact-grid="" aria-label={label}>
    {shown.map(f => <div key={f.label} data-fact="" data-wide={f.wide || undefined}>
      <dt>{f.icon && <RayaIcon name={f.icon} size="xs" />}{f.label}</dt>
      <dd data-empty={f.empty || undefined}>{f.value}</dd>
    </div>)}
  </dl>
}

export function SignalCallout({ kind, text, age, empty }) {
  if (empty) return <div data-signal-callout="empty"><RayaIcon name="signal" size="sm" /><p>{empty}</p></div>
  return <div data-signal-callout="">
    <span data-signal-icon="" aria-hidden="true"><RayaIcon name="spark" size="sm" variant="bulk" /></span>
    <div data-signal-text="">
      <p data-signal-head=""><b>{kind}</b>{age && <span data-signal-age="">{age}</span>}</p>
      <p>{text}</p>
    </div>
  </div>
}

export function PersonLine({ name, title, why, empty }) {
  if (empty) return <p data-person-line="empty"><RayaIcon name="person" size="sm" />{empty}</p>
  return <div data-person-line="">
    <RecordTile name={name} size={32} round />
    <div data-person-text="">
      <p><b>{name}</b>{title && <span>{title}</span>}</p>
      {why && <small>{why}</small>}
    </div>
  </div>
}

export function Disclosure({ icon = 'notes', label, preview, open, onToggle, locked, id, children }) {
  return <div data-disclosure="" data-open={open || undefined}>
    <button type="button" data-disclosure-head="" aria-expanded={open} aria-controls={id} onClick={onToggle} disabled={locked}>
      <span data-disclosure-icon="" aria-hidden="true"><RayaIcon name={icon} size="sm" variant={open ? 'bulk' : undefined} /></span>
      <span data-disclosure-label="">{label}</span>
      {!open && preview ? <span data-disclosure-preview="">{preview}</span> : <span data-disclosure-gap="" />}
      <span data-disclosure-chev="" aria-hidden="true"><RayaIcon name="chev" size="sm" /></span>
    </button>
    {open && <div data-disclosure-body="" id={id}>{children}</div>}
  </div>
}

export function Footnote({ icon = 'info', children }) {
  return <p data-footnote=""><RayaIcon name={icon} size="xs" /><span>{children}</span></p>
}

export function CardIconAction({ icon, label, onClick, pressed }) {
  return <TooltipProvider delayDuration={300}>
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" size="sm" variant="tonal" theme="neutral" data-card-icon-action="" aria-label={label} aria-pressed={pressed} onClick={onClick}>
          <RayaIcon name={icon} size="sm" /><span data-action-label="">{label}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  </TooltipProvider>
}

/* selected: this chip is the pick. multi: chips toggle and show a check box; otherwise 1 pick, shown with a check. */
export function OptionChip({ name, sub, selected, multi, disabled, onClick }) {
  return <button type="button" data-option-chip="" data-selected={selected || undefined} role={multi ? 'checkbox' : undefined}
    aria-checked={multi ? !!selected : undefined} aria-pressed={multi ? undefined : !!selected} disabled={disabled} onClick={onClick}>
    {multi && <span data-option-check="" aria-hidden="true">{selected && <RayaIcon name="check" size="xs" />}</span>}
    <RecordTile name={name} size={20} />
    <span data-option-label="">{name}{sub && <small>{sub}</small>}</span>
    <span data-option-trail="" aria-hidden="true"><RayaIcon name={selected && !multi ? 'checkCircle' : 'arrowR'} size="xs" variant={selected ? 'bulk' : undefined} /></span>
  </button>
}
