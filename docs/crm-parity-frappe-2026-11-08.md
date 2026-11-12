# Raya vs Frappe CRM: core capability check

8 Nov 2026. Source: github.com/frappe/crm README, read 8 Nov 2026 (Key Features: all-in-one lead and deal page, Kanban, custom views with filters, sorting and columns). The core objects (leads, deals, contacts, organizations) are from the brief; finer Frappe behaviour not in the README is marked as such. Test: `tests/modules/crm-parity.test.mjs`. First run: 68 of 68 on Companies, People and Deals. After the 3 gaps were built: 107 of 107, 0 console errors, on Leads, Companies, People and Deals.

## Objects

| Frappe CRM | Raya | Status |
|---|---|---|
| Organizations | Companies | Built, tested |
| Contacts | People | Built, tested |
| Deals | Deals | Built, tested |
| Leads (own object, statuses, convert to deal) | Leads, with Status (New, Contacted, Qualified, Unqualified, Converted) and Convert to deal | Built 8 Nov, tested |

## Views

| Capability | Raya | Test result |
|---|---|---|
| Table list | Yes | Pass, 3 objects |
| Kanban board, drag or move a card | Yes (drag, or the card's Move to menu) | Pass, 3 objects |
| Group by | Yes (Group menu) | Pass, 3 objects |
| Sort by column | Yes (header) | Pass, 3 objects |
| Filters | Yes (Filter sheet, "is any of") | Pass, 3 objects |
| Search | Yes | Pass, 3 objects |
| Saved views: save, rename, delete | Yes, with Undo on delete | Pass, 3 objects |
| Pin a view to the sidebar | Yes | Not in this suite |
| Choose and reorder columns | Yes (Columns, saved with the view) | Built 8 Nov: pass |
| Resize columns | No | Gap |

## Record CRUD and actions

| Capability | Raya | Test result |
|---|---|---|
| Quick create | New modal | Pass, 3 objects |
| Edit in the list (cell) | Double-click a cell | Pass, 3 objects |
| Edit on the record page | Properties panel | Pass, 3 objects |
| All-in-one record page: activity, notes, tasks | Overview, Emails, Meetings, Notes, Tasks, Files | Notes and tasks pass, 3 objects |
| Delete | Move to trash (bulk), with Undo | Pass, 3 objects |
| Restore from trash | Settings > Trash | Was broken, fixed: pass, 3 objects |
| Delete from the record page | Yes (⋯ > Move to trash, with Undo; a trashed record's page offers Restore) | Built 8 Nov: pass |
| Bulk assign owner | Yes | Pass (companies, deals; people have no owner) |
| Bulk update a field, merge 2 | Yes | Not in this suite (crm-records covers them) |
| Export CSV | Yes | Pass, 3 objects |
| Relations: an organization's deals and contacts; a contact's organization | Yes (org tree, subtitle link) | Pass |

## Fixed during this check

1. Settings > Trash did not list records you deleted, so after the 5 second Undo a deleted company, person or deal could not be restored. Trash now lists them, newest first, with Restore (`data/crmViews.js` records when; `pages/CrmSettings.jsx` lists them).

## Built after the check (8 Nov 2026)

1. Leads. Status is Raya's own list; Frappe's exact list is not in its README. Convert to deal shows what it will do first: link the company if one has the lead's company name, else create it; create the person unless one has the lead's email; create the deal in the first stage; mark the lead Converted. Undo takes all of it back. Tested: new company, existing company, person, deal, amount, lead link, Pipeline board.
2. Columns. Show, hide and reorder per view; Save view keeps it across a reload; Reset restores the default. Name is always first.
3. Delete from the record page, with Undo, and a Restore banner on a trashed record's page.

## Gaps left

1. Resize columns.
2. Convert's Undo is checked by hand only (8 Nov: deal, company and person removed, lead back to New), not in the suite.
3. Leads have no emails or meetings: the inbox matches only companies and people.
