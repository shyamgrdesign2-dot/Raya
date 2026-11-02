/* Signal play seed (Proposed, 18 Oct 2026). Sample data only: nothing here was captured from a real tracker, product or CRM.
   Capability reference: a signal-triggered play (website visit, product usage, job change, CRM event) from a competitor's Plays
   feature, briefed by the main session. No Rox video shows it, so there is no video id or timestamp.
   Every record points at a seed Account (ACCOUNT_IDS) or Contact (CONTACT_IDS). Times are relative to page load, so they read
   'this week' on any day the prototype opens.
   - WEB_VISITS: { id, accountId, page, visits, lastAt }. 1 row per account and page, from a website visitor tracker that is not built.
   - USAGE_CHANGES: { id, accountId, metric, from, to, at }. Brightline Health's seats come from its seed usage (52 to 41).
   - JOB_CHANGES: { id, whoId, accountId, title, text, at }. Known contacts who started a new role, each backed by the contact's seed
     fitReason or a seed signal (Ron at Acme, SIGNALS sig 1).
   - CRM_EVENTS: { id, accountId, kind: 'stage' | 'role', text, stage?, whoId?, role?, at }. */
import { ACCOUNT_IDS as A, CONTACT_IDS as C } from '../data'

const ago = days => new Date(Date.now() - days * 864e5).toISOString()

export const WEB_PAGES = ['/pricing', '/integrations', '/security', '/case-studies']
export const WEB_VISITS = [
  { id: 'wv_1', accountId: A.helix, page: '/pricing', visits: 6, lastAt: ago(1) },
  { id: 'wv_2', accountId: A.acme, page: '/pricing', visits: 4, lastAt: ago(2) },
  { id: 'wv_3', accountId: A.harbor, page: '/pricing', visits: 2, lastAt: ago(3) },
  { id: 'wv_4', accountId: A.quarry, page: '/pricing', visits: 7, lastAt: ago(1) },
  { id: 'wv_5', accountId: A.vantage, page: '/pricing', visits: 3, lastAt: ago(4) },
  { id: 'wv_6', accountId: A.orbit, page: '/integrations', visits: 3, lastAt: ago(2) },
  { id: 'wv_7', accountId: A.valeo, page: '/security', visits: 3, lastAt: ago(5) },
  { id: 'wv_8', accountId: A.vantage, page: '/case-studies', visits: 5, lastAt: ago(2) },
  { id: 'wv_9', accountId: A.limon, page: '/case-studies', visits: 2, lastAt: ago(6) },
]

export const USAGE_METRICS = ['Active seats', 'Workspace invites']
export const USAGE_CHANGES = [
  { id: 'us_1', accountId: A.brightline, metric: 'Active seats', from: 52, to: 41, at: ago(3) },
  { id: 'us_2', accountId: A.helix, metric: 'Workspace invites', from: 3, to: 11, at: ago(2) },
  { id: 'us_3', accountId: A.orbit, metric: 'Workspace invites', from: 1, to: 5, at: ago(4) },
  { id: 'us_4', accountId: A.kinetic, metric: 'Active seats', from: 18, to: 15, at: ago(5) },
]

export const JOB_CHANGES = [
  { id: 'jc_1', whoId: C.ron, accountId: A.acme, title: 'Chief Revenue Officer', text: 'started as CRO in February', at: ago(9) },
  { id: 'jc_2', whoId: C.lena, accountId: A.limon, title: 'Chief Revenue Officer', text: 'started as CRO in March', at: ago(8) },
  { id: 'jc_3', whoId: C.maya, accountId: A.northstar, title: 'Chief Revenue Officer', text: 'started as CRO in January', at: ago(10) },
  { id: 'jc_4', whoId: C.ines, accountId: A.brightline, title: 'Head of RevOps', text: 'was promoted to Head of RevOps', at: ago(6) },
]

export const CRM_STAGES = ['Discovery', 'Proposal', 'Negotiation']
export const CRM_EVENTS = [
  { id: 'ce_1', accountId: A.limon, kind: 'stage', stage: 'Proposal', text: 'A deal moved to Proposal', at: ago(1) },
  { id: 'ce_2', accountId: A.northstar, kind: 'stage', stage: 'Discovery', text: 'A deal moved to Discovery', at: ago(2) },
  { id: 'ce_3', accountId: A.acme, kind: 'role', whoId: C.priya, role: 'Economic Buyer', text: 'Priya Natarajan was added as Economic Buyer', at: ago(2) },
  { id: 'ce_4', accountId: A.brightline, kind: 'role', whoId: C.ines, role: 'Champion', text: 'Ines Duarte was added as Champion', at: ago(4) },
]
