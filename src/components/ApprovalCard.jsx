/* Approval card (23 Oct 2026, after Claude Duet's approval: "$640.00 / County health permit / Approve / Not now", then "Paid").
   1 shell for every approval in chat, Review, the brief and team threads:
     pending   what will happen in plain words (title), its context (sub), when it was found (meta); 1 row that opens the detail;
               Approve and Not now, full width, stacked. Edit, Copy and the like are small links under them.
     decided   collapses to 1 line with a badge: Sent, Approved, Saved for later, Skipped. The detail stays 1 tap away; Undo when there is one.
   Colours from tokens only (styles/approval-card.css). */
import { useEffect, useState } from 'react'
import Icon from '../icons'
import '../styles/approval-card.css'

export default function ApprovalCard({ lead, title, sub, meta, warn, detailLabel = 'Details', detail, open: open0 = false,
  decided, badge, tone = 'done', onUndo, approveLabel = 'Approve', onApprove, approveIcon, primary = true, disabled, disabledWhy,
  laterLabel = 'Not now', onLater, declineLabel = 'Decline', onDecline, links, decidedLinks, forceOpen, className = '' }) {
  const [open0s, setOpen] = useState(open0), open = open0s || !!forceOpen
  // Once decided, the card folds to its 1 line (Claude Duet); the detail stays 1 tap away.
  useEffect(() => { if (decided) setOpen(false) }, [decided])
  return (
    <section className={'approval-card ' + (decided ? 'decided ' : '') + className} aria-label={typeof title === 'string' ? title : undefined}>
      <header className="approval-card-heading">
        {lead && <span className="approval-card-lead">{lead}</span>}
        <span className="approval-card-what"><b className="approval-card-title">{title}</b>{sub && <small className="approval-card-subtitle">{sub}</small>}</span>
        {decided ? <span className={'approval-card-badge ' + tone}>{tone === 'done' && <Icon name="checkCircle" fill />}{badge}</span> : meta && <small className="approval-card-meta">{meta}</small>}
      </header>
      {!decided && warn && <p className="approval-card-warn"><Icon name="warn" />{warn}</p>}
      {detail && <>
        <button className="approval-card-row" aria-expanded={open} onClick={() => setOpen(!open0s)} disabled={!!forceOpen && open}><span className="grow">{detailLabel}</span><Icon name="chev" className={open ? 'flip' : ''} /></button>
        {open && <div className="approval-card-detail">{detail}</div>}
      </>}
      {decided ? (onUndo || decidedLinks) && <div className="approval-card-links">{onUndo && <button className="link-button" onClick={onUndo}>Undo</button>}{decidedLinks}</div> : <>
        <div className="approval-card-actions">
          <button className={'btn lg apv-go' + (primary ? ' primary' : '')} disabled={disabled} title={disabled ? disabledWhy : undefined} onClick={onApprove}>{approveIcon && <Icon name={approveIcon} />}{approveLabel}</button>
          {onLater && <button className="btn lg apv-later" onClick={onLater}>{laterLabel}</button>}
          {/* Decline (8 Nov 2026, after OpenDots' Approve or Decline): say no, and nothing is sent or saved. The decision shows, with Undo. */}
          {onDecline && <button className="btn lg ghost apv-decline" onClick={onDecline}>{declineLabel}</button>}
        </div>
        {links && <div className="approval-card-links">{links}</div>}
      </>}
    </section>
  )
}
