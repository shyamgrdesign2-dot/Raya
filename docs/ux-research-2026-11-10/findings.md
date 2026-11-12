# Findings, ranked

10 Nov 2026. 22 findings across Deals, Events and Companies. Ranked by damage: data lost or wrong first, then broken trust, then dead ends, then friction. Evidence is a file and line in `src/`.

## P0: data lost or wrong

| # | Finding | Evidence |
|---|---|---|
| 1 | A deal made with New deal or Form is saved to the browser store, not the deal list. It is missing from search, Home and the brief, and has no Qualification tab. | RecordViews.jsx:282, GlobalSearch.jsx:76, Crm.jsx:392 |
| 2 | Approving a Raya suggestion that changes a deal's stage skips the stage gate. Closed Lost lands with no reason. | store.jsx:1110, 1222 (no stageGate call) |
| 3 | An attendance status changed in the grid (Met, No-show) never reaches the event's People tab or Results. | Crm.jsx:36, events.js:244 |
| 4 | A trashed attendance row still counts in Results. | events.js:224-244 |
| 5 | An event made outside the plan list comes back after Delete event (it is merged in again). Inferred. | Events.jsx:171, events.js:40 |
| 6 | New booth leads never become a person or lead. The event is the only place they exist. | events.js:104-111 |

## P1: broken trust (the app promises what it does not do)

| # | Finding | Evidence |
|---|---|---|
| 7 | The invite Reminder step says "Raya drafts it then". Only step 1 is ever drafted. | Events.jsx:520, 541 |
| 8 | A loss reason is required, then never shown again. | Crm.jsx:60, Opportunities.jsx only |
| 9 | Search "See all" goes to a list that ignores the search. Deals, Events and the Records lists never read `q`. | Crm.jsx:76, GlobalSearch.jsx:76, EventList |
| 10 | A person found in search opens their company. | GlobalSearch.jsx:75 |
| 11 | A booked meeting at an event is a flag, not a calendar meeting. | Events.jsx:424 |
| 12 | Access rules (`filterVisible`) apply in search but not in lists or the company overview. | GlobalSearch.jsx:72, Crm.jsx, AccountOverview.jsx |

## P2: dead ends and duplicates

| # | Finding | Evidence |
|---|---|---|
| 13 | Opportunities.jsx (704 lines) is routed, then redirected. Log a call, Found in email and admin stage approvals live only there. | App.jsx:187, 308; Opportunities.jsx:74, 141, 383 |
| 14 | `#/crm/events/<id>` opens a generic page for an event. Its delete trashes; the event page's delete removes. | App.jsx:307, Crm.jsx:395, Events.jsx:171 |
| 15 | 4 kinds of person: Person, Lead, outbound run lead, booth lead. They never meet. | outbound.js:186, events.js:104, crm.js:92 |
| 16 | Meetings is a Companies tab with no object behind it. Meeting rows on a company's Overview are not links. | ia.js:37, AccountOverview.jsx:47 |
| 17 | 2 imports and 2 merges for the same records. The Leads import has no sample and names the file "sample-undefined.csv". | Setup.jsx:147, Import.jsx:22, 123, 344; CrmSettings.jsx:515 |

## P3: friction

| # | Finding | Evidence |
|---|---|---|
| 18 | 3 record page patterns: Profile (company, person), Classic (deal, lead, custom), Workflow (event). | Crm.jsx, Events.jsx |
| 19 | There is no At risk view. The Home card opens the unfiltered board. | Today.jsx:135, 140 |
| 20 | The org tree shows no stance and reads seed contacts only. | AccountOverview.jsx:29, 36 |
| 21 | Naming: Pipeline, Opportunities, Accounts, Contacts and Records still show in routes and titles. The event tab ids `invites` and `outreach` swap their labels. | App.jsx:101, 110; Events.jsx:185 |
| 22 | Home has no event entry. A company page shows nothing about the events its people attended. | Today.jsx, Crm.jsx:309 |

## Fix order

1. **1 store for deals** (finding 1). Every create path writes the deal list. Without this, the other deal fixes do not reach new deals.
2. **Gate every stage change** (2). Approve goes through the same gate as a drag.
3. **1 source for attendance** (3, 4). Grid edits and trash flow into People and Results.
4. **Booth leads into the CRM** (6, 15). A new lead becomes a Lead, with source Event and the event linked.
5. **Search keeps the search** (9, 10). Lists read `q`; a person opens the person.
6. **Retire Opportunities.jsx** (13). Move Log a call and stage approvals into the deal page first. Done 10 Nov 2026 (docs/cleanup-perf-plan-2026-11-10.md, step 1).
7. **1 page per event** (14). `#/crm/events/<id>` redirects to `#/events/<id>`.
8. **1 record page pattern** (18). Deal and lead adopt the profile layout.
9. **Promises kept** (7, 8, 11): draft the reminder, show the loss reason, book the meeting.
10. **Views and nudges** (19, 22): At risk view, event follow-up on Home.

## Not covered

- Phone width journeys.
- Permissions per role beyond `filterVisible`.
- Real users. These are journeys traced in code and the browser, not interviews or analytics.
