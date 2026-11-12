/* Inbox-first setup for a team new to CRM (Proposed, 21 Oct 2026, docs/mvp-data-onboarding.md section 2, path S1). Pure module.
   After Lightfield's capture settings (creation rule per mailbox, backsync window, full or metadata only, do-not-track domains) and
   Dreamteam's Alex (describe the business, review a preview card, confirm). The pipeline proposal here is rule-based on keywords, a
   stand-in for the model call the backend will make. Counts come from the seed data, never invented.
   11 Nov 2026: the 4-step wizard that used this (pages/Setup.jsx) was replaced by the chat onboarding (pages/Build.jsx). What is left
   is the path a new workspace picked, which Sync and the guide still read.
   state.setup = { path: 's1' | 's2' | 's3', step: 1..4, business, plan: { stages, fields }, capture: { rule, days, visibility, dnt }, doneAt } */
export const PATHS = [
  { id: 's1', title: 'No CRM yet', sub: 'Email, calendar and maybe a spreadsheet.', icon: 'mail' },
  { id: 's2', title: 'A simple CRM', sub: 'Pipedrive, Zoho, Freshsales or HubSpot Starter.', icon: 'upload' },
  { id: 's3', title: 'Salesforce or HubSpot Pro', sub: 'Custom objects, workflows, an admin.', icon: 'record' },
]
export const setupOf = s => s.setup || null
