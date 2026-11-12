# IA map: Deals, Events, Companies

10 Nov 2026. How the 3 modules are built today, from the code and a browser walk at 1440px.

## Method

- 3 read-only code maps, 1 per module, each claim tied to a file and line.
- A browser walk of every list, record page and tab.
- 4 key claims checked again by hand before writing: deal create, event record page, search "See all", stage gate on approve. All 4 hold.

## Modules and objects

| Sidebar row | Lives here | Tabs | Record page |
|---|---|---|---|
| Deals `#/pipeline` | Deal | none (1 list: Board, Table, Form) | `#/crm/deals/<id>`: old layout, Properties on the right |
| Events `#/events` | Event, Attendance | Events, Attendance | `#/events/<id>`: 7-tab workflow page |
| Companies `#/accounts` | Company, Person, Lead, Renewals (custom) | Companies, People, Leads, Meetings, Renewals | `#/crm/companies/<id>`, `#/crm/people/<id>`: profile header, Details on the left. Leads: old layout |

The rule that decides this is `src/ia.js`. 1 list per object, a tab of its module.

## 3 record page patterns

| Pattern | Used by | Shape |
|---|---|---|
| Profile | Company, Person | Header with facts and 4 numbers, Details left, work right |
| Classic | Deal, Lead, Attendance, custom | Title, tabs, Properties right |
| Workflow | Event | Stage cards (Before, At, After), 7 tabs, Details right |

A rep moving from a company to its deal changes page shape and the side the details sit on.

## Objects with 2 homes

| Object | Home 1 | Home 2 | Effect |
|---|---|---|---|
| Event | `#/events/<id>` workflow page | `#/crm/events/<id>` generic page (App.jsx:307) | Unlinked, but reachable. Delete behaves differently on each |
| Deal | `#/pipeline` and record | `#/opportunities` (Opportunities.jsx, 704 lines) | Routed, then redirected. Features stranded there |
| Person | Person record | Search opens the company instead (GlobalSearch.jsx:75) | Search for a person lands on their company |
| Lead | Leads tab | Outbound run leads open a chat (outbound.js:186) | 2 lead lists that never meet |
| Meeting | `#/meetings/<id>` | A tab of Companies with no object behind it | Meetings is a Companies tab, breadcrumb "Companies › Meetings" |

## 4 kinds of "person"

- **Person**: a CRM contact at a company.
- **Lead**: a CRM lead, company as free text (crm.js:92).
- **Outbound run lead**: lives in an agent run, never in the Leads tab (outbound.js:186-199).
- **Booth lead**: lives in an event. A new one is never created as a person or lead.

## 3 meanings of "renewal"

- A "Renewals in 120 days" saved view on Deals (crmViews.js:69-72).
- A Renewal block on a deal page (RecordViews.jsx:506-524).
- The Renewals custom object, a tab of Companies.

## Entry points

| Into | From |
|---|---|
| Deals list | Sidebar, shortcut G P, Home "Closing in 30 days" (opens the unfiltered board), Cycle breadcrumb, bare `#/crm` |
| Deal record | Home priorities, tasks, closing; company overview; meetings; events; suggestions; related lists; lead convert |
| Deal record, through a redirect | Search, brief, chat outputs, insights and jobs all use `/opportunities/<id>` |
| Events | Sidebar, shortcut E, search, chat asks, Approvals drafts, person Attendance list, deal "Sourced by event" |
| Events, missing | Home has no event entry. A company page shows nothing about events |
| Company | Sidebar, search, chat "Open", signals, journeys, insights, booth leads |
| Person | Company org tree, deal and event links. Not from search |

## Naming still split

| Thing | Names in use |
|---|---|
| Deals | Deals (label), Pipeline (route), Opportunities (legacy route, export), Records: Deals (title) |
| Companies | Companies (label), Accounts (route, code) |
| People | People (label), Contacts (legacy route) |
| Event tabs | id `invites` shows "Who to invite"; id `outreach` shows "Invites" |
| Approvals | "Review in Notifications" on the Events page |
| Event | A trade show here, a calendar event elsewhere |

## What is consistent

- Every record change goes through 1 traced write path, so each object's Activity shows who changed what.
- Raya never writes a field without an approval, except on fields set to Raya updates.
- Every list has the same grid: views, filters, Board, Table, Form, export.
