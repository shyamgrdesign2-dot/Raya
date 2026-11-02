// Mailbox groups (Proposed, 18 Oct 2026, after the Unify reference: capability only, Raya's look). Sample data only.
// Nothing here exists: no domain is bought, no mailbox is created and nothing is sent. 'Load sample mailboxes' in Settings > Sending
// adds these domains and groups to user.raya.sending so the groups have mailboxes to show.
import { USER_IDS } from '../data'
import { daysAgo } from '../time'

/* Warm-up (Proposed): a mailbox takes its domain's warm-up. A domain marked ready is Warmed. Otherwise its age decides: under
   NEW_DAYS it is New, under WARM_DAYS it is Warming, then Warmed. Both thresholds are Proposed settings, <TBD: source>. */
export const NEW_DAYS = 2
export const WARM_DAYS = 14

// boxes: [local part, assigned user]. Each person gets 1 mailbox per domain, the way the reference lists them.
const b = (local, userId) => ({ local, userId })
export const SAMPLE_DOMAINS = () => [
  { name: 'tryraya.com', limit: 30, status: 'ready', addedAt: daysAgo(40), sample: true, boxes: [b('ben', USER_IDS.ben), b('alex', USER_IDS.alex), b('taylor', USER_IDS.taylor)] },
  { name: 'rayahq.com', limit: 30, status: 'warming', addedAt: daysAgo(6), sample: true, boxes: [b('ben', USER_IDS.ben), b('alex', USER_IDS.alex), b('taylor', USER_IDS.taylor)] },
  { name: 'getraya.io', limit: 20, status: 'warming', addedAt: daysAgo(0), sample: true, boxes: [b('ben', USER_IDS.ben), b('alex', USER_IDS.alex)] },
]
export const SAMPLE_GROUPS = () => [
  { id: 'mbg_sample_founders', name: 'Founders mailboxes', sample: true, mailboxes: ['ben@tryraya.com', 'ben@rayahq.com', 'ben@getraya.io'] },
  { id: 'mbg_sample_sdrs', name: 'SDRs mailboxes', sample: true, mailboxes: ['alex@tryraya.com', 'taylor@tryraya.com', 'alex@rayahq.com', 'taylor@rayahq.com', 'alex@getraya.io'] },
]
