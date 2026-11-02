/* Inbox-first setup for a team new to CRM (Proposed, 21 Oct 2026, docs/mvp-data-onboarding.md section 2, path S1). Pure module.
   After Lightfield's capture settings (creation rule per mailbox, backsync window, full or metadata only, do-not-track domains) and
   Dreamteam's Alex (describe the business, review a preview card, confirm). The pipeline proposal here is rule-based on keywords, a
   stand-in for the model call the backend will make. Counts come from the seed data, never invented.
   state.setup = { path: 's1' | 's2' | 's3', step: 1..4, business, plan: { stages, fields }, capture: { rule, days, visibility, dnt }, doneAt } */
import { CONTACTS, ACCOUNTS } from './data'
import { DEAL_SUGGESTIONS, SKIPPED_SENDERS } from './data/inboxDeals'

export const PATHS = [
  { id: 's1', title: 'No CRM yet', sub: 'Email, calendar and maybe a spreadsheet.', icon: 'mail' },
  { id: 's2', title: 'A simple CRM', sub: 'Pipedrive, Zoho, Freshsales or HubSpot Starter.', icon: 'upload' },
  { id: 's3', title: 'Salesforce or HubSpot Pro', sub: 'Custom objects, workflows, an admin.', icon: 'record' },
]
export const RULES = [
  ['reply', 'When they reply', 'Only people who wrote back.'],
  ['outreach', 'When I reach out', 'Anyone you email.'],
  ['always', 'Always', 'Every person in every thread.'],
  ['off', 'Off', 'Raya reads, creates nothing.'],
]
export const WINDOWS = [[30, '30 days'], [90, '90 days'], [180, '6 months'], [365, '1 year'], [730, '2 years']]
// Personal mail domains never create a company. Shown to the user, applied always.
export const PERSONAL = ['gmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'hotmail.com']

const TEMPLATES = [
  { test: /saas|software|subscription|platform|api|seats?|b2b tool/i, kind: 'B2B software',
    stages: ['Lead', 'Discovery', 'Demo', 'Proposal', 'Negotiation'], fields: ['Plan', 'Seats', 'Renewal date'] },
  { test: /agency|services|consult|studio|implementation|project/i, kind: 'services',
    stages: ['Lead', 'Scoping call', 'Proposal sent', 'Negotiation'], fields: ['Project type', 'Budget', 'Start date'] },
  { test: /payment|fintech|lending|bank|gateway/i, kind: 'fintech',
    stages: ['Lead', 'Discovery', 'Integration', 'Pricing', 'Live'], fields: ['Monthly volume', 'Use case', 'Go-live date'] },
]
const DEFAULT = { kind: 'your', stages: ['Lead', 'Qualified', 'Proposal', 'Negotiation'], fields: ['Product', 'Budget'] }

// The pipeline and deal fields Raya proposes for a short description. Won and Lost are always added by the CRM.
export function proposePlan(text) {
  const t = TEMPLATES.find(x => x.test.test(text || '')) || DEFAULT
  return { kind: t.kind, stages: [...t.stages], fields: ['Amount', 'Close date', 'Next step', ...t.fields] }
}

export const freshCapture = () => ({ rule: 'reply', days: 90, visibility: 'full', dnt: [] })
export const setupOf = s => s.setup || null

// What the first read finds, from the sample inbox. With the rule Off nothing is created; metadata-only still creates people.
export function firstRead(s) {
  const c = setupOf(s)?.capture || freshCapture()
  const people = c.rule === 'off' ? [] : CONTACTS.filter(p => p.raya?.emailVerified && (c.rule !== 'reply' || p.raya?.stance !== 'Changed role'))
  const accountIds = [...new Set(people.map(p => p.AccountId))]
  const companies = ACCOUNTS.filter(a => accountIds.includes(a.Id) && !(c.dnt || []).some(d => (a.Website || '').endsWith(d)))
  const skippedEmails = SKIPPED_SENDERS.reduce((t, x) => t + x.count, 0)
  return { people, companies, skippedSenders: SKIPPED_SENDERS.length, skippedEmails, deals: c.rule === 'off' ? 0 : DEAL_SUGGESTIONS.length }
}
