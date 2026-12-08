# Records cutover review

The regression pass runs with every UI flag enabled in Chrome at 1440 × 900 and 390 × 844 in light and dark. It uses fresh browser contexts and local fixture data. All 76 checks passed on the final replay, including 56 route and geometry cases and 20 interactions, with zero browser errors. It covers Deals, Companies, People, Leads, Renewals, Events, Attendance, event details, deal and company details, the Data model, and import. [Final run](matrix-clean.log) · [Interaction rerun with stable filter selectors](flows-final-locator.log)

| Regression | Result |
| --- | --- |
| The Closing in 30 days saved link opened the default Board | A saved view supplies its own layout and an explicit layout in the URL still takes precedence. |
| Same-page Deals links retained stale search, selection, or results | Following a shared link restores the saved view, layout, and query. Adding or removing a peek or Inbox URL parameter preserves the table state. |
| Closing a Deal opened from the table by keyboard lost focus | Escape restores focus to the originating table cell on desktop. The mobile link opens the full record. |
| The buttons for removing contact roles overflowed the mobile Deal | The narrow role grid puts the role picker and both actions under the contact name. The buttons now fit and respond to Enter in light and dark. [Before and after measurements](role-bounds.log) · [Compiled verification](role-bounds-compiled.log) |

The interaction pass checks filter cancellation, application, reload and removal, numeric sorting against the full amount summary, approval edits and the Activity URL alias, guarded dismissal and creation in the new company drawer, and import preview, persistence, reload and Undo. The first compiled run passed all 56 route and geometry checks and hit a test timing race while the desktop Filter popover entered. The interaction rerun uses a stable locator for the Radix/cmdk choices. [Pre-fix reproduction](before.log)

## Selected screenshots

| View | Desktop light | Desktop dark | Mobile light | Mobile dark |
| --- | --- | --- | --- | --- |
| Deals saved view | [Closing in 30 days](final/deals-closing-1440-light.png) | [Closing in 30 days](final/deals-closing-1440-dark.png) | [Closing in 30 days](final/deals-closing-390-light.png) | [Closing in 30 days](final/deals-closing-390-dark.png) |
| Companies | [Table](final/companies-1440-light.png) | [Table](final/companies-1440-dark.png) | [Table](final/companies-390-light.png) | [Table](final/companies-390-dark.png) |
| Deal contact roles | [Roles](final/deal-contact-roles-1440-light.png) | [Roles](final/deal-contact-roles-1440-dark.png) | [Roles](final/deal-contact-roles-390-light.png) | [Roles](final/deal-contact-roles-390-dark.png) |
| Create a company | [Drawer](final/company-create-1440-light.png) | [Drawer](final/company-create-1440-dark.png) | [Drawer](final/company-create-390-light.png) | [Drawer](final/company-create-390-dark.png) |
| Import review | [Dry run](final/import-review-1440-light.png) | [Dry run](final/import-review-1440-dark.png) | [Dry run](final/import-review-390-light.png) | [Dry run](final/import-review-390-dark.png) |

The two visual reviewers checked record tables, approval and create drawers, mobile contact role actions, and the import review footer across the captured variants. The active conditions row scrolls horizontally on mobile when it has more chips than fit. The Remove sort button stays keyboard-focusable inside that row.

## Legacy suite comparison

- The archived baseline reported `flows-records` at 99/111, with failures on edited approvals and saved views, filtering, sorting, grouping, and totals. With all flags enabled, that legacy suite stops when its `.approvals-drawer` selectors cannot locate the Radix Inbox. The modern suite exercises scoped approvals, editable suggestions, saved views, filtering, sorting and totals against the current entry points. [All-flags legacy log](flows-records-all.log)
- The archived baseline reported `flows-data` at 67/72 on preview and 68/72 on the development server. The legacy suite expects a progress timer and the global `raya.imports.v1` history key. The modern import uses per-user history. The new browser checks use the visible UI to verify persistence and Undo across a reload. [All-flags legacy log](flows-data-all.log)
