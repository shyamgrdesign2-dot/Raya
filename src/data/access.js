/* Record-level privacy seed (Proposed, 18 Oct 2026, Rox video SECfT2o7ixY 0:36 to 1:03: Org-wide defaults, sharing rules,
   Parent-child access cascade, Access provenance). Demo: the org chart, titles and teams below are made up for the 6 seed users.
   No real org gave them. A live build reads User.ManagerId and the CRM's role hierarchy instead: <TBD: source>. */
import { USER_IDS } from '../data'

const U = USER_IDS
// Demo org chart: Ben heads sales. Taylor runs East (Alex, Jordan). Casey runs West (Riley).
export const ORG = {
  [U.ben]: { managerId: null, title: 'Head of sales' },
  [U.taylor]: { managerId: U.ben, title: 'Sales manager' },
  [U.casey]: { managerId: U.ben, title: 'Sales manager' },
  [U.alex]: { managerId: U.taylor, title: 'Account executive' },
  [U.jordan]: { managerId: U.taylor, title: 'Account executive' },
  [U.riley]: { managerId: U.casey, title: 'Account executive' },
}
// Demo teams (Rox calls them pods).
export const TEAMS = [
  { id: 'east', name: 'East', members: [U.taylor, U.alex, U.jordan] },
  { id: 'west', name: 'West', members: [U.casey, U.riley] },
]

// The 3 objects record privacy covers. A deal is an Opportunity, a meeting is an Event.
export const PRIVACY_OBJECTS = [
  { id: 'Account', label: 'Accounts', one: 'Account', icon: 'accounts' },
  { id: 'Opportunity', label: 'Opportunities', one: 'Deal', icon: 'opps' },
  { id: 'Event', label: 'Events', one: 'Event', icon: 'calendar' },
]
// The 1 dropdown per object. The sentence is the policy, so a non-admin can read it.
export const LEVELS = [
  { id: 'edit', label: 'Editable', text: o => `Everyone can view and edit every field on ${o}` },
  { id: 'view', label: 'View only', text: o => `Everyone can view ${o}. Only the owner can edit` },
  { id: 'manager', label: 'Owner and manager', text: o => `Only the owner and their manager can see ${o}` },
  { id: 'private', label: 'Private', text: o => `Records start private. Only the owner can see ${o}` },
]

// Defaults: Accounts open, deals owner and manager, events private but inherited from the account (Rox 0:54).
export const freshRecordRules = () => ({
  objects: { Account: 'edit', Opportunity: 'manager', Event: 'private' },
  sharing: [
    { id: 'shr_org', kind: 'org', object: 'all', on: true },
    { id: 'shr_east', kind: 'team', teamId: 'east', object: 'Opportunity', on: true },
    { id: 'shr_west', kind: 'team', teamId: 'west', object: 'Opportunity', on: false },
  ],
  // Parent-child cascade: anyone who can see an Account can also see its linked records of this type.
  cascade: { Opportunity: false, Event: true },
})
