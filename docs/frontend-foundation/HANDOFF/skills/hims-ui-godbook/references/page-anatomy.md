# Page anatomy

Paths are relative to `HIMS-Frontend/radt-frontend/src/`. `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`.

## 1. The frame

| Live | Ours |
|---|---|
| `div.w-full.h-full.bg-(--color-primaryBackground).rounded-xl.p-2.shadow-table` + `h2.headerMain` + count strip ("Requests List [N]") + uilibrary Table | `ListPage` (`kit/page/ListPage.jsx:154`): Tesseract `HeroBanner` (tone blue) and a white content card pulled over the banner (`data-overlap`) |

- The banner, tab row and list run flush end to end on the section card: no left/right padding, slightly reduced top padding (`layouts/Dashboard/Dashboard.module.css`, commit `0b1f8ea40`).
- Custom shells (two queues, rail + editor, board) use `PaneFill` (`kit/page/PaneFill.jsx`) with `PaneFill.Fixed`, `.Grow`, `.Row`, `.Scroll` (or the attributes `data-pane-fill`, `data-pane-fixed`, `data-pane-grow`, `data-pane-row`, `data-pane-scroll`, `data-pane-floor`).
- Count strips ("Requests List [N]", "Inpatient Registry N active") are removed. Counts live on the tabs.
- A "Back" button at the bottom of a page (live Transaction Log footer) becomes `PageHeader onBack={() => navigate(-1)}`.

## 2. Sticky regions (only rows scroll)

- Banner, tabs, toolbar, applied-filter bar and pager stay fixed. Only the table rows (or bed grid, queue lists, rail cards) scroll. Header row is sticky. Pager pinned at the card bottom. Applies to every screen of the module, not only the first one.
- Rules (kit README sticky audit K3/K4): a page root never sets its own `overflow-y`; no table gets `calc(100vh - Npx)` heights, use `fill`; a `maxHeight` turns fill off; a horizontally scrolling frame must also be the vertical scroller (`data-pane-scroll`) or its sticky header never sticks.
- Fallback: when the fixed parts leave the scroll region less than 240px (`PANE_FILL_FLOOR`), fill is dropped and the page scrolls normally. Under 640px wide or high the page scrolls normally.
- Long grouped lists (Bed Board wards): each section band ("PREMIUM BEDS - 12F - AB, 15 free") is a push-up sticky header; the next band replaces it.
- Every scroll container (rails, pages) gets a very subtle scroll indicator; no extra indicator on the table scroll.
- Opening an overlay never scales or zooms the page behind it.
- Dropdowns, menus and filter popovers are never clipped; they reposition into the viewport (`overlays/fitMenuToContent.js`, kit floating placement).

## 3. Hero banner (header)

| Element | Rule | Example / file |
|---|---|---|
| Title | Keep the live screen name | "Admission Request", "Active Inpatients", "Discharge Console", "Patient Policy", "Bed Board". Exception made: "Cost Estimation Workbench" -> "Cost Estimation" |
| Subtitle | 3-4 word purpose line, never a count, no emoji, no em dash | "Plan upcoming admissions", "Patients currently admitted", "Plan and complete discharges", "Coverage worklist", "Patient transaction history", "Estimate costs before admission". A board may carry live facts instead ("12 of 40 free") (`IP/BedBrowser/components/BedBrowser.jsx:606-621`) |
| Primary CTA | ONE solid blue "New <full object name>", `KIT_ICONS.add`, `shortcut: "new"` (stamps `data-shortcut="new"`) | "New Admission Request" (`IP/AdmissionRequest/components/AdmissionRequest.jsx:992-1009`), "New Patient Policy", "New Cost Estimate" (moved from the rail head to the banner) |
| Gated CTA | Never removed; disabled with `disabledReason` | "You do not have permission to create admission requests" |
| Secondary | Export (`KIT_ICONS.export`, `loading` while exporting) is always secondary, never the solid primary | "Export List", "Export Active IP", "Export Queue" (live labels) |
| Download formats | Where live offered PDF / Excel buttons, one download icon button in a tonal square box (like the header notification icon) opening a menu of live's formats | Transaction Log Download menu (PDF, Excel) |
| Limit | Max 2 visible CTAs; the rest under More, which is always last (`kit/page/HeaderActions.jsx:43-169`). md tier: secondary icon-only; sm/xs: into More | |
| Back | `onBack` on `PageHeader` / `ListPage` | Transaction Log |
| Add naming | Use the clearest name for every Add CTA across the module ("Add policy", "New Patient Policy") | owner [163] |

## 4. Tabs

- Tesseract `Tabs variant="line" activationMode="manual"`; `TabsTrigger` takes `value`, `leftIcon` (a node via `kitIcon`), `tag`, `tagTone="neutral"`.
- A count tag on EVERY tab, 0 included, Drafts included. While counts load, show a shimmer inside the badge; never let the badge disappear. No tag rather than a guessed number when the count failed.
- Counts: other tabs are counted with the SAME list call and filters, `limit: 1` (`src/hooks/useTabCounts.js:44-156`); stale totals are never shown (`tabCountSig`). Or use the screen's own summary (Active Inpatients `kpiSummary`).
- Handle hover, pressed and selected states (DS states, never custom).
- Tab = view, not filter: a tab's status is never a chip in the applied-filter bar.
- Order = live order; a new tab goes where it reads naturally (Drafts second in Admission Request: `IP/AdmissionRequest/components/admissionRequestListConstants.js:52-58`).
- Conversions:
  - Pill buttons -> line tabs (Admission Request, Patient Policy kinds).
  - KPI / summary tiles acting as filters -> status tabs with counts, same keys and handler (`IP/ActiveInpatients/components/activeInpatientsView.constants.js:17-43`, `ActiveInpatients.jsx:276-301`); the tile caption becomes the tab tooltip.
  - Primary view filters in a dropdown -> tab row (Patient Policy).
  - Many statuses on a board -> tabs + "More" dropdown for overflow when narrow (`BedBrowser.jsx:400-466`); Bed Board status tabs wide and end to end.
  - Side-by-side panels at lg -> two tabs below lg (Discharge Console `DischargeConsole.jsx:620-700`).
- Tab mapping to server args stays in a pure resolver (`resolveTabListArgs`, `admissionRequestListConstants.js:80-87`): status ids come from the LOOKUP by code or label (`statusIdForCode`), never hard-coded; return null while lookups load so the list never flashes the whole register.
- A panel Status filter that conflicts with tabs locks the tabs with a reason (`AdmissionRequest.jsx:826-840`).
- A time window ("Next 30 days") is a segmented quick selector (7 / 15 / 30 / 60 days, live values, default live's) that collapses to a dropdown when narrow. Its label sits inside the control in a lighter colour with a colon ("Expiring within:").

## 5. Toolbar

One line, below the tab bar, above the table (`kit/filters/ListToolbar.jsx:36-66`):

`[search, left, max 350px, "/" focuses it] ........ [date range] [Filters (count)] [tonal refresh]`

- Search: keep live's placeholder ("Search Phone / UHID / Name", "Search (Name / UHID / Admission No / Bed)", "Search bed / room"). A list search is a list filter, not a patient picker: no suggestion dropdown on list search (owner 19-Nov). Keep live's search side effects (Admission Request: searching clears dates, emptying returns to today). 250ms debounce where it hits the server. Where live had no search and the rows are fully loaded, a client-side search over the loaded rows is an allowed upgrade (Discharge Console); a second search on the same page sets `shortcut={false}`.
- Patient-centric screens (Transaction Log) use a large `InputSearch size="lg"` with `SuggestionLine` rows and Enter submits (`data-enter="submit"`); no Search / Reset buttons.
- Date range: always its own control, `DateRangeField showPresets` with `ariaLabel` naming the date ("Expected admission date", "Admission date") (`kit/form/DateRangeField.jsx:49`). Supports a range or a single date. Applies across all tabs. Default TODAY where the desk is day-scoped (Admission Request), all dates elsewhere, no window on Drafts. Never a chip. A disabled range says why (`disabledReason`, e.g. on "Discharged Today").
- Filters: `FilterPopover` (`kit/filters/FilterPopover.jsx:71`): trigger "Filters" + count tag; anchored panel at >= 768px with a fine pointer, narrow FloatingDrawer below; `FieldGrid columns={3}` of `SelectField`s; sticky footer "Clear All" + "Apply Filters" with a Ctrl/Cmd+Enter hint; close = bold close-square on the RIGHT of the panel header. Keep live's panel title and button labels ("Filter Admission Requests", "Apply Filters") and every live field, item for item. Boards may apply live on change (no Apply), as Bed Board.
- Option-group filters (few values): `ListFilter` / `FilterChips`, or DS `Chip` toggles with "All" first, one value per group when the query takes one (Cost Estimation).
- Refresh: tonal neutral icon `Button`, `IconTip` "Refresh", spins ONLY when the user pressed it (`manualRefreshing`); reloads after a save are silent.
- No helper or scope sentences in the toolbar. No nudge chips ("N admissions are waiting for a bed. Show them" was removed).
- Outside click on a filter popover with portalled menus: keep `bindFilterPopoverOutsideClick` (`IP/shared/utils/filterPopoverOutsideClick.js`).

## 6. Applied-filter bar

- `ActiveFilterBar` (`kit/filters/ActiveFilterBar.jsx:77`) directly under the toolbar: `Filter: N`, removable chips labelled "Group: Value", "Clear all" (with comfortable horizontal padding). Focus moves sensibly after a chip is removed.
- Only Filters-panel fields become chips. Never the date range, never the tab status.
- "Clear all" calls the same handler as live's "Clear All". Every "Reset Filters" / "Clear filters" button elsewhere is removed.
- Transaction Log exception (live Reset semantics): a red "Clear all" text link resets dates, types and sort but keeps the patient.

## 7. Shell: header and sidebar (auth-frontend + radt layout)

- Header (`HIMS-Frontend/auth-frontend/src/components/Navbar/Navbar.jsx`): no greeting; search on the left with a plain white input (grey reads disabled); every other control at the far right; date and time kept (clock follows the branch time zone, `version/EstateClock.jsx`, shown >= 1024px); branch control shows only the hospital branch name with a chevron and details in a tooltip; every header icon (notifications, pin, apps, clinic, profile) has a black explanatory tooltip (`HeaderTooltip`); profile dropdown matches the latest TatvaPractice EMR, with the build version at its bottom; sign-out icon `arrow/logout`; "Powered by TatvaCare" uses the real logo in a light neutral shade.
- Sidebar (`layouts/Dashboard/Sidebar.jsx`, `SidebarSection.jsx`, `sidebarIcons.js`): Tesseract Sidebar; every module and submodule gets a distinct Tesseract icon (`MODULE_ICONS`, Ambulatory `stethoscope`, Admission `hospital-bed`), names verified in `sidebarNav.test.jsx`; never repeat an icon across menus, and within one module no two section rows share an icon (exact labels in `SECTION_ICON_BY_LABEL`, checked before the regex rules); never change Admission's icons. A new module's rows get exact-label entries there, each name checked with the Tesseract MCP `get_icons`. `sidebarMenuConfig.js` stays the single menu source. A quiet build version is pinned at the foot of the rail, small and faded neutral, fixed while the nav scrolls behind it (`useRailVersion`).
- Keep the keyboard shortcuts and the iPad queue button.
- While a kit drawer is open, return chips ("Back to ...") and floating CTAs behind it are hidden and inert (`body[data-kit-drawer-open]`, `useKitDrawerOpen`).
