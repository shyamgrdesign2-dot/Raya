/* Stage approval phases: seed settings and a seed approval log (Proposed, 18 Oct 2026).
   After Rox's Stage Validation: "Review Required", "Approval Phases" with a required reviewer count and named reviewers (OMPhKYQD3lw @ 3:18),
   the live gate and the approval log with Waiting approval, Approved and Rejected (@ 4:28 to 5:06), the pending icon on the card and board
   counts that change only after approval (@ 4:55, fine re-cut). Narrated in 896ksTtIX20 @ 3:48 to 4:28 and 6:00 to 6:27.
   Sample settings and sample data. None of it comes from a real org.

   STAGE_APPROVALS is keyed by the stage a deal leaves: { phases: [{ required, approvers: [User Id] }] }. Phases run in order.
   An approval request (apv_): { id, oppId, from, to, phases, phase (index of the open phase), status ('waiting' | 'approved' | 'rejected'),
   submittedAt, submittedBy, decisions: [{ id, phase, by, verdict ('approved' | 'rejected'), comment, at }], decidedAt }. */
import { SEED_IDS, USER_IDS as U } from '../data'
import { daysAgo, hoursAgo } from '../time'

const O = SEED_IDS.opp
export const STAGE_APPROVALS = {
  Evaluation: { phases: [{ required: 1, approvers: [U.taylor, U.ben] }] },
  Proposal: { phases: [{ required: 1, approvers: [U.taylor, U.jordan] }, { required: 1, approvers: [U.ben] }] },
}

// Seed log (Demo): Acme moved Proposal to Negotiation after 2 phases, 12 days ago (its stageDays). Limon's first try was rejected,
// its second try passed phase 1 and waits on Ben in phase 2. Comments are sample text.
const P = STAGE_APPROVALS.Proposal.phases
export const SEED_APPROVALS = [
  { id: 'apv_0000000000RAYASEED00000003', oppId: O.o2, from: 'Proposal', to: 'Negotiation', phases: P, phase: 1, status: 'waiting', submittedAt: hoursAgo(30), submittedBy: U.taylor,
    decisions: [{ id: 'apd_0000000000RAYASEED00000003', phase: 0, by: U.jordan, verdict: 'approved', comment: 'Lena is the named economic buyer. Fine to move on.', at: hoursAgo(22) }], decidedAt: null },
  { id: 'apv_0000000000RAYASEED00000002', oppId: O.o2, from: 'Proposal', to: 'Negotiation', phases: P, phase: 0, status: 'rejected', submittedAt: daysAgo(10, 10), submittedBy: U.taylor,
    decisions: [{ id: 'apd_0000000000RAYASEED00000002', phase: 0, by: U.jordan, verdict: 'rejected', comment: 'The proposal review was cancelled. Rebook it first.', at: daysAgo(10, 15) }], decidedAt: daysAgo(10, 15) },
  { id: 'apv_0000000000RAYASEED00000001', oppId: O.o1, from: 'Proposal', to: 'Negotiation', phases: P, phase: 1, status: 'approved', submittedAt: daysAgo(13, 11), submittedBy: U.alex,
    decisions: [{ id: 'apd_0000000000RAYASEED00000011', phase: 0, by: U.taylor, verdict: 'approved', comment: '', at: daysAgo(13, 16) },
      { id: 'apd_0000000000RAYASEED00000012', phase: 1, by: U.ben, verdict: 'approved', comment: 'Pricing agreed on the call with Ron.', at: daysAgo(12, 9) }], decidedAt: daysAgo(12, 9) },
]
