# Pilot review

| Area | Evidence | Resume point |
|---|---|---|
| Agents | All five tabs checked in light and dark at 1440 and 390. Job creation, Library search and the Library Sheet, activity deep links, and job-scoped Inbox were exercised. The scope kept unrelated drafts and CRM updates out. | The mobile Jobs table scrolls horizontally. The shared Skills and populated Activity bodies still contain existing data views. Preserve typed Library queries in the URL before opening an overlay. |
| Deals list | The board and table use the live record operations. The dnd-kit board covers mouse, touch, keyboard and cancellation, including stage-specific creation. Browser checks cover scoped Inbox, view filters and reload, desktop peek and mobile navigation. A 150-row fixture passed bounded rendering, keyboard movement to row 43, selection and search. | Review additional first-run and error fixtures before the page-wave gate. The existing flat filter conditions remain supported. Nested condition groups need their own migration. |
| Deal record | Test the record name, adaptive Activity or Details rail, persisted key-field edits, person and company visibility, saved email drafts, and actual linked file previews. The dirty browser Back and clean Inbox ownership checks passed. | Retain the existing activity and field-write behavior when moving these adapters to new record pages. The preview can show bytes only for files that have them in the local app state. |

The three pilots use separate page flags. Use `?ui=shell,agents,deals,records` to review them together. These pilot checks complement the Phase 0 baseline comparison. The remaining app-wide migration is tracked in PLAN section 12 under Phase 5.
