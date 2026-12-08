# Tables

Every list uses `ListTable` (`kit/page/ListTable.jsx:161`) over Tesseract `DataTable`. Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`.

## 1. Table frame

| Rule | Implementation |
|---|---|
| Native columns `{ id, header, cell(row, i), minWidth, sticky, sortable }`; legacy uilibrary columns convert with `fromLegacyColumns(columns)` (`render(row, i)` becomes `cell`) | `kit/page/ListTable.jsx` |
| NEVER hide or fold a column at any width. All columns stay; narrow tables scroll horizontally with a sticky header and sticky right Actions. Fit at 1024px+ through widths and density, never by dropping columns | `KEEP_ALL_COLUMNS = true` (`kit/table/tierColumns.jsx:25-38`); `priority` / `fold` / `foldAction` on columns are inert. Test `kit/__tests__/listTable.test.jsx:55` |
| Rows: `rowHeight="md"` (12px vertical padding, comfortable white space), max 2 lines per cell | `kit/page/page.module.css:376-390`, `withMaxLines` |
| Left aligned, no centred text | |
| No bold anywhere: regular, light or medium; semibold rarely | |
| Same primary-line style and same secondary-line style in every table | |
| Serial "#" column by default (`serialOffset = pager.offset`); off where live had none (`serial={false}`) | `kit/columns.js:75-88` |
| Row hover lighter than the header colour | table component CSS |
| Patient column gets more width than the others, even on large screens; avoid heavy truncation on small screens | `minWidth` on the patient column |
| Row click: keep live's row click (AIP -> stay timeline; Policy -> patient drawer); clicks on buttons inside cells never trigger it (`withoutRowClick`) | `IP/ActiveInpatients/components/ActiveInpatients.jsx:66-78,397` |
| `rowOpenId` highlights the row whose drawer is open; `justChangedId` flashes a saved row | `kit/page/ListTable.jsx:65` |

## 2. Column headers

- Always ONE line. If a label would wrap, shorten it. The sticky header row never grows (known residual: `kit/page/page.module.css:245-256` still lets headers wrap under a 1100px table width, so short labels are what keep them on one line).
- Short single-concept headers; `&` joins a pair; a header names the date the date filter matches.
- Admission set: "Patient", "Request ID & Date", "Location", "Doctor / Unit", "Adm No & Date", "Status & Priority", "Actions"; "Admission Details", "Bed / Ward", "Current Status"; "Policy no.", "Billing order", "Ends" / "Validity"; "Transaction No". Live had "Patient Profile", "Request Details", "Location Preference", "Admission No.", "Date & Time", "Transaction Number".
- Sort icon (the shared up-down `essential:sort`, slightly larger; `arrow:sort-ascending` / `arrow:sort-descending` when active, `aria-sort` on the `th`) ONLY on columns the backend or live actually sorts (dates and similar). Never on every header. DS sort sorts the current rows only; for server sort refetch in `onSortChange`. Transaction Log keeps live's `SORT_FIELDS` as header sort (`IP/TransactionLog/components/useTransactionLogColumns.jsx:14-20`).

## 3. Cells (use the kit cell, never ad hoc spans)

| Column type | Kit cell | Exact rule |
|---|---|---|
| Patient | `PatientCell` (`kit/table/PatientCell.jsx:54`), `NameWithFacts`, `patientMeta`, `genderShort` / `ageShort` (`kit/utils/patientShort.js`) | Line 1: name + `(M, 45y)` inline (prefix via `displayPatientName`; VIP alias / masked name from server identity). Line 2: `UHID: x` (never cut), plus patient type (IPD/OPD) where useful. ABHA indicator via `flags`. If the name wraps to 2 lines, `(M, 45y)` stays visible at its end. No payer type ("Cash") beside the UHID |
| Identifier + date | `CellStack primary=<no> fit="id"` (`kit/table/CellStack.jsx:30`) | Line 1 the number (identifiers never cut; a bare identifier gets a label, "ID:", where its meaning is unclear). Line 2 the date. Do not write "Raised"; the date under a request number is self-explanatory. Labelled dates keep their label: `Expected: 20 Nov'26, 10:00 AM`; overdue in amber with " (Overdue)" in words; no date -> "No expected date". Full labelled text in the `title` |
| Labelled pair | `LabeledStack lines={[[label, value, "trunc"], [label, value, "id"]]}` (`kit/table/LabeledStack.jsx:21`) | `Ward: x` / `Bed: y`, `Dept: x` / `Spec: y`: equal-priority lines, same size and REGULAR weight, lighter label, normal-colour value. "Not assigned" muted when neither |
| Doctor | `DoctorCell` (`kit/table/DoctorCell.jsx:27`) | Stethoscope + full name, one line, neutral colour (not violet), title on cut |
| Bed / ward | `BedWardCell` | header "Bed / Ward" |
| Linked record | Tesseract `Button variant="link"` | Blue, no underline (underline on hover/focus only), hover state; line 2 the linked date. Converted request opens its admission from the "Adm No & Date" link, not from a row action |
| Date / time | `DateTimeCell`, `formatDateTimeShort` (`kit/utils/format.js:151,163`) | `12 Nov'26, 2:22 PM` (day, month, apostrophe 2-digit year, 12-hour); full `12-Nov-2026, 02:22 PM` in the title; `prefix` label with a colon. Read IST / branch zone explicitly (`istDate`, `getBranchTimeZone`); a date-only value never shows a fake midnight |
| Relative deadline | text with tone | "In 6 days" / "Tomorrow" / "Today", error tone <= 7 days else warning, exact date in title (`IP/PatientPolicyDetails/workspace/CoverageWorklist.jsx:250-279`) |
| Status | `StatusStack status label overrides tag={<PriorityTag/>}` (`kit/table/StatusStack.jsx:32`), `StatusBadge` (`kit/table/StatusBadge.jsx`) | Line 1: status pill, priority pill beside it. Line 2: the lifecycle caption ("Overdue since 20-Oct"), tone-coded text. Label = the admin's lookup name as entered (untranslated); tone from the lifecycle stage or `toneForStatus`. Admitted status may show a bed icon |
| Priority | `PriorityTag` (`kit/table/PriorityMark.jsx:69`) | Its own soft (tonal) pill, never outline: Routine grey, Elective / Planned violet, Urgent amber, Emergency red |
| Payment / plan | tag | Cashless (violet) / Reimbursement (neutral) tag beside the plan; a payment type ("Cash") is a highlighted tag in its own column, never beside the UHID |
| Free text | `FitText` | identifiers `fit="id"`, names `wrap2`, descriptions one line + hover |

Tag shape: rounded pill everywhere (`TAG_RADIUS = "pill"`), size md (sm reads too small), medium weight, no dots. Cancelled is always red. Two pieces of content on one line are joined by the kit's subtle vertical divider (`Sep` / `withSeps`), never brackets, commas, middle dots or bullets. Remove decorative dots that carry no meaning.

## 4. Row actions

Mechanism: `actionsColumn({ view, next, nextInline, items, busy, ariaName })` (`kit/columns.js:115-150`) -> `RecordRowActions` (`kit/table/RowActions.jsx:211-292`). Rendered as:

`[inline next step (only with nextInline)] [tonal eye View] [vertical kebab]`

- Header label "Actions". Column width measured to its widest row; buttons share one width and fill the column; no empty slots. Sticky right.
- View = tonal eye icon button (never the word "View"), only where live had View (`hidden` otherwise). Enter on a row opens View (`data-row-primary`), never the next step. A custom view icon is allowed when live's View means something else (AIP: tonal clock "View timeline").
- Next step (Approve, Convert, Complete, Move to IP Care, Continue editing) leads the kebab by default. Use `nextInline` (a text button, short label at lg, icon-only with full-name tooltip below) only when the tab's rows share that one next step (AR Convert to Admission on approved rows; AIP "Move to IP Care" on the Admission Confirmed tab; Drafts "Continue editing"). Next-step buttons share one width and span the View slot when a row has no View. The next step and View never share an icon (convert = `arrow:login`, open admission = `hospital-bed`, approve = `check-mark---tick`, never tick-circle; "Move to IP Care" has no icon or `arrow2/double-arrow-right`).
- One KIND of inline action per table. Never two views side by side (request view and admission view).
- Kebab: vertical three dots (`kebabIcon`), 36px, neutral (not blue) open state, no blue outer stroke. Renders nothing when empty. Items = EXACTLY live's items, same conditions, same order, live wording (a label may be named in full: "Cancel" -> "Cancel Request"). Never add a shortcut the live menu lacks. Icons are fine on menu items.
- Cancel items: red, `close-circle` (`KIT_ICONS.clear`), last. The boxy close-square is only for closing drawers and popups.
- Busy: spinner on the running control, the others disabled but listed; a concurrent action disabled with a reason ("Another conversion is running").
- Tables whose live action was "open the record" get one tonal "Open" button with `arrow-right4`, blue stroke and tonal background like the other table CTAs, plus row click (Policy worklist). Remove meaningless items ("Like"); "Renew" became "Open".
- Rows whose drawer opens over the list: `openX({ mode, id, record, source })`; the list stays mounted; opening/closing a drawer never refetches.

## 5. Pagination

- `ListPagination` (`kit/page/ListPagination.jsx:119`) + `usePersistentPageSize("<list-key>")` (`kit/usePagination.js:23,37,60`): "Rows per page" 10 / 20 / 50 (remembered per list per user in localStorage `radt:list-page-size:u<userId>:<list>`), range "11-20 of 57", compact chevron pager. Small, low vertical footprint.
- Default = live's page size, so the first request is unchanged. A list whose live size was FIXED keeps it with no size picker (Policy worklist 15).
- One page: the page buttons hide (owner: pagination on one page makes no sense); range and size picker may stay. Zero rows: the block is not rendered, and no stray divider above it.
- Disabled while loading; serial numbers continue across pages; changing size returns to page 1.

## 6. Loading, empty, error

- Loading = shimmer rows in the table only. New `datasetKey` (tab, filters, search, page, size) -> 8 shimmer rows; same key (refresh, reload after save) -> shimmer rows in place. Never a progress bar, never the empty state while loading, never a spinner or "Loading..." text. Rails: Tesseract `Skeleton` cards. Boards: skeleton on first load, `BusyRegion` over the board on refetch.
- Empty (`EmptyState`, `kit/feedback/EmptyState.jsx`), kinds:
  - `empty`: per-tab, context-specific title ("No discharges scheduled today", not "No matching results"), plus the create CTA in primary blue when permitted.
  - `filtered`: "No matching results" + Clear filters / Clear search.
  - `scoped`: for a chosen date window, "Back to today" / "Show all".
  - `error`: plain-language message + Retry (`error={loadError && t("Could not load admission requests")} onRetry`). Never a toast-only failure; if live toasted, keep the toast AND show the error state.
- Announce result counts once per search / filter / tab change (`ListPage` does it).

## 7. Persisted list state

`usePersistedListState("<screen>", defaults, { scope: branchId })` (`kit/usePersistedListState.js:77`) keeps tab, search, dates, panel filters and page across drawers, navigation and reload (sessionStorage, only diffs from defaults; untouched "today" recomputed). `usePersistedOptionGuard` drops restored ids that no longer exist in the lookups. Sanitise malformed stored ranges. Screens that leave for another route park state only when a row is opened and restore it once (Transaction Log).
