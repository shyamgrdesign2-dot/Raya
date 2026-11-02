import { RUN_LEAD_IDS, emailVerified, personByEmail, personById } from './model'
import { holdReason, resultFor } from './mailguard'

/* Checked at send time (Proposed, 18 Oct 2026, after the Unify reference: managed deliverability checks each email before it goes).
   Lives here, not in components/Sending.jsx, so the store can enforce it without importing a component (store.jsx draftApprove,
   draftBatchApprove, outboundApprove hold a draft that fails it). null: fine to send. Else the reason the draft is held.
   19 Oct 2026: mailguard's verdict comes first when Raya has one for the address (mailguard.js). Without one (mailguard not running,
   not checked yet, or unknown), Raya falls back to the verified flag on file (model.js emailVerified; outbound run leads are verified). */
export function sendCheck(s, d) {
  const addr = (d?.toAddress || '').trim()
  if (!addr) return 'No email on file.'
  // Unsubscribed (cadence.js): the address asked to be removed, so nothing is ever sent to it again.
  if ((s.cadence?.suppress || []).includes(addr.toLowerCase())) return 'Unsubscribed. Raya will not email them again.'
  const mg = holdReason(resultFor(s, addr))
  if (mg !== undefined) return mg
  // A badge scan (Popl, iCapture, Captello) carries the email the attendee registered with, so a booth follow-up to it counts as
  // verified (data/events.js). A typed CSV row does not.
  if (RUN_LEAD_IDS.includes(d.whoId) || d.verifiedBy === 'badge' || emailVerified(personByEmail(addr)) || emailVerified(personById(d.whoId))) return null
  return 'Email not verified. Held so it does not bounce.'
}
