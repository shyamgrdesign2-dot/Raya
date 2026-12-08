/* Approval card (23 Oct 2026, after Claude Duet's approval: "$640.00 / County health permit / Approve / Not now", then "Paid").
   1 shell for every approval in chat, Review, the brief and team threads:
     pending   what will happen in plain words (title), its context (sub), when it was found (meta); 1 row that opens the detail;
               1 row of actions: Not now at the far left, side links (Edit, Copy) as neutral buttons, Approve last (Dec 2026).
     by        the agent that suggested it: an AI tag in the header, and the reason drawn as the AI read.
     decided   collapses to 1 line with a badge: Sent, Approved, Saved for later, Skipped. The detail stays 1 tap away; Undo when there is one.
   Colours from tokens only (styles/approval-card.css). */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { HeaderStatusTag } from '@/components/patterns/card-shell'
import { Disclosure } from './OutputCard'

/* Decided tone (8 Dec 2026 review): the whole card takes the status colour, and its tile shows the outcome instead of the kind. */
const DECIDED = { done: ['success', 'checkCircle'], skip: ['error', 'x'], later: ['warning', 'clock'], held: ['warning', 'warn'] }
const PENDING = /^waits for you$/i

/* The footer stays on 1 line: when the row runs out of room the side actions (Edit, Copy) drop to icons; only if even that
   does not fit does it wrap. Measured, so it follows the card's real width in chat, Review and the Inbox. */
function useCompactRow() {
  const ref = useRef(null)
  const [state, setState] = useState({ compact: false, overflow: false })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // Measure the full row first, then the icon-only row; leave the attributes as the result so React and the DOM agree.
    const set = (k, on) => on ? el.setAttribute(k, '') : el.removeAttribute(k)
    const fits = () => el.scrollWidth <= el.clientWidth + 1
    const check = () => {
      set('data-overflow', false); set('data-compact', false)
      const compact = !fits()
      set('data-compact', compact)
      const overflow = compact && !fits()
      set('data-overflow', overflow)
      setState(s => s.compact === compact && s.overflow === overflow ? s : { compact, overflow })
    }
    check()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  })
  return [ref, state]
}

export default function ApprovalCard({ lead, title, sub, meta, warn, detailLabel = 'Details', detail, open: open0 = false,
  decided, badge, tone = 'done', onUndo, approveLabel = 'Approve', onApprove, approveIcon, primary = true, disabled, disabledWhy,
  laterLabel = 'Not now', laterIcon, onLater, declineLabel = 'Decline', onDecline, links, decidedLinks, forceOpen, className = '', by, chip, body,
  detailIcon, detailPreview }) {
  const [open0s, setOpen] = useState(open0), open = open0s || !!forceOpen
  const detailId = useId(), [rowRef, row] = useCompactRow()
  const [decidedTone, decidedIcon] = decided ? DECIDED[tone] || DECIDED.later : []
  const skipWord = /^(not now|skip|keep mine)$/i.test(laterLabel)
  // Once decided, the card folds to its 1 line (Claude Duet); the detail stays 1 tap away.
  useEffect(() => { if (decided) setOpen(false) }, [decided])
  return (
    <section className={'approval-card ' + (decided ? 'decided ' : '') + className} data-decided-tone={decidedTone} aria-label={typeof title === 'string' ? title : undefined}>
      <header className="approval-card-heading">
        {decided ? <span className="approval-card-lead" aria-hidden="true"><RayaIcon name={decidedIcon} size="md" variant="bulk" /></span>
          : lead && <span className="approval-card-lead">{lead}</span>}
        <span className="approval-card-what"><b className="approval-card-title">{title}</b>{sub && <small className="approval-card-subtitle">{sub}</small>}</span>
        <span data-card-aside="">
          {/* Status as a tag: Waits for you in warning; Sent, Approved, Declined, Saved for later in the decided tone. */}
          {decided ? <HeaderStatusTag label={badge} tone={decidedTone} />
            : meta && (typeof meta === 'string' && PENDING.test(meta) ? <HeaderStatusTag label={meta} tone="warning" /> : <small className="approval-card-meta">{meta}</small>)}
        </span>
      </header>
      {/* Dec 2026 review: the change itself sits in the body under the record header, like the record cards (Northstar Bio, Pilot). */}
      {!decided && body && <div data-card-body="">{body}</div>}
      {!decided && warn && <p className="approval-card-warn"><Icon name="warn" />{warn}</p>}
      {detail && (by ? <div data-why-fold="" data-ai-surface="" data-open={open || undefined}>
        {/* Dec 2026 review: the reason is the same quiet fold as "Why this email": spark, AI title, the confidence chip, chevron. */}
        <button type="button" data-why-head="" aria-expanded={open} onClick={() => setOpen(!open0s)} disabled={!!forceOpen && open}>
          <span data-ai-surface-icon="" aria-hidden="true"><RayaIcon name="spark" size="sm" variant="bulk" /></span>
          <b data-ai-surface-title="">{detailLabel}</b><span className="grow" />{chip}<RayaIcon name="chev" size="sm" data-flip={open || undefined} /></button>
        {open && <div data-why-body="" className="approval-card-detail">{detail}</div>}
      </div> : <Disclosure icon={detailIcon || 'notes'} label={detailLabel} preview={detailPreview} open={open} id={detailId}
        onToggle={() => setOpen(!open0s)} locked={!!forceOpen && open}>{detail}</Disclosure>)}
      {decided ? (onUndo || decidedLinks) && <div className="approval-card-links">{onUndo && <button className="link-button" onClick={onUndo}>Undo</button>}{decidedLinks}</div> : <>
        {/* Dec 2026 review: 1 compact row, not 2 full-width stacked buttons. Not now steps back at the far left in warning ink; side
            links (Edit the value) sit as neutral buttons; the decision is last on the right. */}
        <div className="approval-card-actions" ref={rowRef} data-compact={row.compact || undefined} data-overflow={row.overflow || undefined}>
          {/* Dec 2026 review: Save for later is a warning-tonal CTA with a clock; Not now and Skip keep the x. */}
          {onLater && <Button type="button" size="sm" variant="tonal" theme="warning" className="apv-later"
            data-skip-action={skipWord ? '' : undefined} onClick={onLater}><RayaIcon name={laterIcon || (skipWord ? 'x' : 'clock')} size="sm" />{laterLabel}</Button>}
          <span className="grow" />
          {links && <span className="approval-card-links">{links}</span>}
          {/* Decline (8 Nov 2026, after OpenDots' Approve or Decline): say no, and nothing is sent or saved. The decision shows, with Undo. */}
          {onDecline && <Button type="button" size="sm" variant="tonal" theme="error" className="apv-decline" onClick={onDecline}><RayaIcon name="x" size="sm" />{declineLabel}</Button>}
          <Button type="button" size="sm" variant="solid" theme="primary" className="apv-go" disabled={disabled} title={disabled ? disabledWhy : undefined}
            onClick={onApprove}>{approveIcon && <RayaIcon name={approveIcon} size="sm" />}{approveLabel}</Button>
        </div>
      </>}
    </section>
  )
}
