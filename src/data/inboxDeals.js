/* Deals found in email (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.5). From the hands-on Attio test the same day: its email sync
   creates companies and people but never deals, and it rates tool notifications (Jira alerts, meeting-notes bots) as "Very strong"
   relationships. Raya reads synced mail, skips automated senders first, then suggests a deal only where a person at an account with no
   open deal asked for something a deal is made of. Demo seed: every sender, quote and date here is sample text.

   DEAL_SUGGESTIONS: { id, accountId, who, title, quote, days (days ago), stage, amount (only when the email states 1, else null),
   nextStep, name }. SKIPPED_SENDERS: { address, label, why, sample, count } where why says which rule caught it. */
import { ACCOUNT_IDS as A } from '../data'

export const DEAL_SUGGESTIONS = [
  { id: 'dsg_orbit', accountId: A.orbit, who: 'Jada Fox', title: 'Head of Sales', days: 1, stage: 'Discovery', amount: null,
    quote: 'Can you send pricing for 25 seats? We want to start before Q1.', nextStep: 'Send pricing for 25 seats', name: 'Orbitline, 25 seats' },
  { id: 'dsg_harbor', accountId: A.harbor, who: 'Tom Reyes', title: 'VP Sales', days: 2, stage: 'Lead Staging', amount: null,
    quote: 'We are comparing 2 vendors for pipeline cleanup. Can we see a demo next week?', nextStep: 'Book the demo for next week', name: 'HarborGrid, Pipeline cleanup' },
  { id: 'dsg_kinetic', accountId: A.kinetic, who: 'Rosa Lin', title: 'Sales Operations', days: 4, stage: 'Discovery', amount: 60000,
    quote: 'Our current tool renews in January. Budget is around $60K if the pilot works.', nextStep: 'Agree pilot scope before January', name: 'Kinetic Foods, Pilot' },
]

export const SKIPPED_SENDERS = [
  { address: 'jira@yourteam.atlassian.net', label: 'Jira automation', why: 'Sent by an automation rule', sample: 'Automation for Jira: ticket RLY-77 moved to Done', count: 41 },
  { address: 'meet-recordings-noreply@google.com', label: 'Meeting notes bot', why: 'No-reply address', sample: 'Notes by Gemini: Weekly pipeline sync', count: 18 },
  { address: 'notifications@figma.com', label: 'Figma notifications', why: 'No-reply address', sample: '3 new comments on Q4 deck', count: 12 },
  { address: 'newsletter@revopsweekly.io', label: 'RevOps Weekly', why: 'Mailing list (unsubscribe link)', sample: 'This week: 5 forecast templates', count: 6 },
  { address: 'calendar-notification@google.com', label: 'Calendar', why: 'Calendar system message', sample: 'Updated invitation: Pipeline review', count: 23 },
]
