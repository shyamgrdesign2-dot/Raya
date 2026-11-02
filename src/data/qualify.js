/* Qualification from evidence (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.1). After Dreamhub's MEDDPICC badges ("Auto-filled",
   "Mismatch") and Lightfield's source quote on every suggested update. Demo seed: every quote, speaker and track record here is sample text
   for the sample deals. None of it comes from a real customer.

   QUALIFY: the 8 MEDDPICC elements, in order. ask: the question a rep asks when nothing is heard yet.
   QUALIFY_SEED[oppId][key]: what Raya read. { value, quote, who, kind ('mail' | 'meet' | 'call' | 'note'), days (days ago), rep?, backed? }
   rep: the rep's own entry when it says something else (shown as "Disagrees"). backed: the rep accepted it before this load.
   QUALIFY_TRACK[key]: the last 30 days of decisions on Raya's suggestions for that element, workspace-wide. { accepted, total }. */
import { CONTACT_IDS as C, OPPORTUNITY_IDS as O } from '../data'

export const QUALIFY = [
  { key: 'metrics', label: 'Metrics', ask: 'What number has to move for this to be worth it?' },
  { key: 'economic', label: 'Economic buyer', ask: 'Who signs off on the budget?' },
  { key: 'criteria', label: 'Decision criteria', ask: 'What must the pilot show for you to roll it out?' },
  { key: 'process', label: 'Decision process', ask: 'Who else weighs in, and in what order?' },
  { key: 'paper', label: 'Paper process', ask: 'What do legal and procurement need from us?' },
  { key: 'pain', label: 'Pain', ask: 'What breaks today if nothing changes?' },
  { key: 'champion', label: 'Champion', ask: 'Who will push for this when we are not in the room?' },
  { key: 'competition', label: 'Competition', ask: 'What else are you looking at?' },
]

export const QUALIFY_SEED = {
  [O.o3]: {
    metrics: { value: 'Pipeline review prep from 2 days to an afternoon', quote: 'If pipeline review prep drops from 2 days to an afternoon, this pays for itself.', who: C.maya, kind: 'call', days: 7 },
    economic: { value: 'Daniel Ortiz, CFO', rep: 'Maya Reeves', quote: 'Our CFO, Daniel Ortiz, signs anything over $150K.', who: C.maya, kind: 'mail', days: 2 },
    process: { value: 'Pilot, then pricing for the full rollout', quote: 'We are happy with the pilot. Please send pricing for the full rollout.', who: C.maya, kind: 'mail', days: 1 },
    paper: { value: 'Procurement review, about 2 weeks', quote: 'Procurement needs 2 weeks once pricing is in.', who: C.maya, kind: 'mail', days: 1, backed: true },
    pain: { value: 'Reps fix CRM fields on Fridays instead of selling', quote: 'My reps spend every Friday fixing Salesforce instead of selling.', who: C.maya, kind: 'call', days: 7, backed: true },
    champion: { value: 'Maya Reeves, CRO', quote: 'I will take this to the exec team once the pilot ends.', who: C.maya, kind: 'call', days: 7, backed: true },
  },
  [O.o1]: {
    economic: { value: 'Priya, procurement owner', quote: 'Procurement will need the full security pack.', who: C.priya, kind: 'mail', days: 11 },
    process: { value: 'Security review, then procurement', quote: 'Procurement will need the full security pack.', who: C.priya, kind: 'mail', days: 11, backed: true },
    paper: { value: 'Full security pack before procurement signs', quote: 'Procurement will need the full security pack.', who: C.priya, kind: 'mail', days: 11, backed: true },
    champion: { value: 'Ron Blankfield, CRO', quote: 'Agreed on a 3-year term. I will get Priya moving.', who: C.ron, kind: 'call', days: 14, backed: true },
    competition: { value: 'Their current CRM vendor\'s add-on', quote: 'Our CRM vendor offered their add-on at a discount.', who: C.ron, kind: 'call', days: 14 },
  },
  [O.o5]: {
    pain: { value: 'Renewal forecast misses by a quarter', quote: 'We found out about 2 churned teams a quarter late.', who: C.ines, kind: 'meet', days: 7, backed: true },
    champion: { value: 'Ines Duarte, Head of RevOps', rep: 'Ines Duarte, Director', quote: 'Now that I lead RevOps, I own the tooling roadmap.', who: C.ines, kind: 'meet', days: 7 },
    metrics: { value: 'Seats used across 4 teams', quote: 'If all 4 teams use it weekly, the upsell is easy to defend.', who: C.ines, kind: 'meet', days: 7 },
  },
  [O.o2]: {
    pain: { value: 'Forecast calls take a full day', quote: 'Our forecast call eats a full day every week.', who: C.lena, kind: 'mail', days: 40, backed: true },
  },
}

// Demo seed. Chosen so 2 elements already qualify for Auto (10 or more decisions, 90% or more accepted) and the rest do not.
export const QUALIFY_TRACK = {
  metrics: { accepted: 11, total: 15 }, economic: { accepted: 9, total: 13 }, criteria: { accepted: 4, total: 5 }, process: { accepted: 18, total: 19 },
  paper: { accepted: 19, total: 20 }, pain: { accepted: 17, total: 18 }, champion: { accepted: 8, total: 11 }, competition: { accepted: 3, total: 6 },
}
