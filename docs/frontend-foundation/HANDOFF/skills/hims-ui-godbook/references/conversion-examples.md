# Conversion examples (Admission, live -> ours)

Live = `git -C /Users/shyamsundar/Documents/gen-hims-v3-ambulatory-ui show origin/tatvacare-hmis-v3:HIMS-Frontend/radt-frontend/src/<path>` (line numbers are the live file's). Ours = same path on `ambulatory-ui-uat-ready`. `IP/` = `features/Inpatient/`, `kit/` = `tesseract-kit/`. Scale: 63 commits on top of live, 768 files, +116,780 / -30,840 lines.

## 1. Admission Request list (list page archetype)

Live `IP/AdmissionRequest/components/AdmissionRequest.jsx` (1,263 lines). Ours: view (1,153) + `useAdmissionRequestListController.js` (1,131) + `admissionRequestListConstants.js` (166).

| Element | Before (live) | After (ours) |
|---|---|---|
| Frame | `div.rounded-xl.p-2.shadow-table`, `h2.headerMain` (`:1014-1016`) | `ListPage` banner "Admission Request" / "Plan upcoming admissions" |
| CTAs | `+ New Request` + "Export List" side by side | primary "New Admission Request" (`KIT_ICONS.add`, `shortcut: "new"`, `disabledReason` when no privilege) + secondary "Export List" (`AdmissionRequest.jsx:992-1009`) |
| Count | blue strip "Requests List [N]" with refresh (`:1032-1036`) | removed; counts on tabs |
| Tabs | pill buttons Pending, Converted / Admitted, Cancelled, All; no counts; disabled with an em-dash title when Status filter set (`:105-110,1149-1170`) | line Tabs Pending, Drafts, Converted / Admitted, Cancelled, All with icons and count tags via `useTabCounts` (`admissionRequestListConstants.js:52-58`, `useAdmissionRequestListController.js:370-387`); locked with a reason while a panel Status is applied |
| Search | `InputSearch` "Search Phone / UHID / Name" with patient suggestions (`:1137-1144`) | same placeholder, no suggestion dropdown; `scopedPatientId` still sent; searching clears dates, emptying returns to today |
| Dates | `Date (From)` / `Date (To)` inside the filter panel (`:1070-1077`) | toolbar `DateRangeField` "Expected admission date", `showPresets`, default today (none on Drafts) (`AdmissionRequest.jsx:862-871`); never a chip |
| Filters | absolute div, 9 uilibrary fields, Clear All + Apply (`:1067-1112`) | `FilterPopover` "Filter Admission Requests", `FieldGrid columns={3}`: Bed Category, Gender, Doctor, Status, Source, Urgency, Ward; Clear All + Apply Filters (`:884-967`) + `ActiveFilterBar` |
| Patient cell | centred bold 13px name + ABHA + "UHID: **x**" (`:808-826`) | `PatientCell` name + `(M, 45y)`, `UHID: x`, ABHA flag |
| Request cell | badge-info box "Adm. Request No" + "Expected: **date**" + "Raised: date" (`:829-851`) | `CellStack fit="id"`: number, `Expected: 20 Nov'26, 10:00 AM` (amber "(Overdue)"), raised short date without the word "Raised" |
| Location | "Ward: **x**" / "Bed: **y**" centred bold | `LabeledStack` regular weight, "Not assigned" muted |
| Doctor | violet bold name | `DoctorCell` neutral one line |
| Status | uppercase 10px bold Tailwind badges stacked (`STATUS_STYLE` `:126-140`) | `StatusStack` pill + `PriorityTag` beside it, lifecycle caption line 2 |
| Actions | kebab only: View, Print Advice, Edit / Edit Draft, Cancel, Convert to Admission (`:917-1003`) | eye View (only where live had View), inline "Convert to Admission" (`arrow:login`) when it is the next step, kebab Print Advice, Edit / Edit Draft, Cancel Request (red, last) (`AdmissionRequest.jsx:631-659`); conditions unchanged in `getRowActions` (`useAdmissionRequestListController.js:915-1000`) |
| Linked admission | underlined `#id` | blue link, no underline, opens the admission flow drawer |
| Pager | fixed 10 (`:72,1185-1190`) | 10/20/50 per user, default 10 |
| Loading / empty / error | `SkeletonLoader`, grey sentence, toast | shimmer by `datasetKey`, per-tab empty with "expected today" copy + create CTA, scoped "Back to today", error state with Retry (no toast) |
| Dialogs | uilibrary Dialogs export / cancel / convert | `TesseractDialog`s; same 30 export columns, same cancel payload (reason optional) |
| Navigation | `navigate("new", { state })` full page | `openAdmissionRequest({ mode, id, record, source })` drawer over the list |
| State | all `useState`, lost on leave | `usePersistedListState("admissionRequest", ..., { scope: branchId })` + option guard |

## 2. Active Inpatients (KPI tiles -> tabs)

Live `IP/ActiveInpatients/components/ActiveInpatients.jsx` (1,050) + `InpatientKpiCards.jsx`. Ours: view (469) + `useActiveInpatientsController.js` + `activeInpatientsView.constants.js` + `ActiveInpatientsFilterPanel.jsx`.

- 5 KPI tiles acting as filters -> 5 tabs (Total Active, Admission Confirmed, Under IP Care, Discharge Queue, Discharged Today) with icon, count from `kpiSummary`, tile caption as tooltip; same `KPI_CARD_STATUS_CODE` and `handleKpiSelect`.
- Dark strip "Inpatient Registry N active" + refresh + filter + search -> toolbar: search "Search (Name / UHID / Admission No / Bed)", NEW "Admission date" range (additive backend args with schema fallback and inline note), Filters (Care Area, Status, Ward, Doctor), tonal refresh.
- 8 columns -> 6 by merging pairs (Date & Time + Admission No. -> "Admission Details"; Ward + Bed -> "Bed / Ward"); no value dropped.
- Kebab ABHA, Move to IP Care + Cancel Admission (ADMISSION_CONFIRMED), View Timeline -> tonal clock "View timeline" in the eye slot, inline "Move to IP Care" on its tab (live wording, no confirm), kebab View Timeline, ABHA, Cancel Admission (red, reason required). Row click still opens the timeline.
- Non-tab status chosen in the panel is a real filter with a chip under Total Active.

## 3. Discharge Console (two panels -> PaneFill + tabs below lg)

- Live: header with Refresh + Export Queue, two bordered card panels, filter popover, no search, "Allocate one from the Bed Board" text (`:363-508`).
- Ours: banner "Discharge Console" / "Plan and complete discharges" / secondary "Export Queue"; lg+: `PaneFill.Row` with two panels (icon, title, count, own client-side search, toolbar, fill `ListTable`); below lg: two-tab `ListPage` "Discharge queue" / "Awaiting a bed"; Filters (Ward, Discharge stage) with `FilterChips`; row actions = next step (Intimate Discharge / Plan & Move to Queue / Physical Discharge, same `nextStepFor`) + labelled Print Slip; `AllocateBedDrawer` reusing Bed Board drop rules, `ConfirmAllocationDialog` and the same `allocateWaitingAdmission` mutation, gated by `FEATURE_CODES.BED_BOARD`.

## 4. Patient Policy (workspace page -> worklist + drawers)

- Live: worklist section inside `workspace/PatientPolicyWorkspace.jsx` (653), pill kinds, window pills, payer / plan InputSearches, Clear filters button, raw `<table>`, pager only over 15.
- Ours: the worklist IS the page (`ListPage` "Patient Policy" / "Coverage worklist" / "New Patient Policy"); tabs Expiring soon / Cashless not verified with counts; one `WorklistSearch`; 7/15/30/60 `SegmentedControl` (dropdown when narrow); payer / plan chips; columns "#", Patient, Payer / plan + Cashless/Reimbursement tag, Policy no., Billing order, Ends / Validity ("In 6 days"); one tonal "Open" with `arrow-right4` + row click; fixed 15 per page (live); `PatientPolicyDrawer` over the page, `PolicyViewDrawer` stacked, policy form as the `patientPolicy` flow stacked with `FloatingDrawerActions` + `useFloatingDrawerDirty`; Export moved into the patient drawer header.

## 5. Admission Request form (full page -> FlowDrawer)

Live `AdmissionRequestNew.jsx` 5,502 lines: `<FormHeaderBack onBack={() => navigate(-1)} /> <h2 className="headerSecondary">New Admission Request</h2>` (`:4087-4088`), `UniversalPatientBanner` + "Demographic Details" read-only Name / Gender / Age, Tailwind field rows with hand widths and raw hex, `errorLabel` spans, `navigate("../../patientPolicyDetails/new", { state: { admissionFormRestore } })` (`:3505`) and restore (`:3294-3359`).

Ours (`AdmissionRequestNew.jsx` view + controller + helpers + parts):
- `<FlowDrawer open ...>` (`:421`), title "New admission request" / "Admission request" / "Edit admission request" (`:232-240`), status tag + "Draft (saved 2:43 PM)" (`:305-307`), `RecordSubtitle` with copyable request number (`:325-339`), Print Advice beside Edit in view, `FormActionBar` Save / Save draft + Confirm / Update with Ctrl+S, Clear in More (`resetForm={{ label: "Clear", confirm: false }}`), `dirty` + `discardConfirm` (`:476-483`), autosave strip in `notice` (`:285-323`).
- Body `data-field-flow` (`:515`), `<fieldset disabled={isViewOnly}>`, `PatientPickerCard` + `usePatientSwap` (`:523-560`), `FormSection` Request Details (`clipboard-text`, 4 columns), MLC, Surgery Request, Undertaking / Relative, Attachments, Advance Payment, Cost Estimation; live Department / Speciality selects + Consultant search; `RequestedBedField` picker; one `RepeaterAddBar` per repeater; `FormSectionsSkeleton` while loading.
- Add policy / New estimate open as stacked child flows; result via `onDone`.
- `onInvalid` -> `focusFirstError(document.querySelector("[data-admission-request-drawer]"))`.

## 6. Patient Admission form

Live `PatientAdmissionNew.jsx` 5,987: header row with back, title, hand-coloured pills (Pediatric violet, Converted green, a blue "Read-only - editable only while ..." pill with an em dash), "Admission No: {savedAdmissionNo || em dash}", `FormDensityToggle`, Clear, Save/Update/Confirm and three print buttons all visible, `fieldset disabled opacity-70` body (`:4818-5000`); demographics block with `bg-[#f9fafb] border-[#d9e2ef]` and per-field widths (`:5000-5175`).

Ours: `FlowDrawer` (new / view / edit / convert) (`PatientAdmissionNew.jsx:244`); `AdmissionActionBar.jsx`: Print Sticker (outline) + Update (solid, Ctrl+S); Admission case sheet and Consent form in More; density in More; read-only reason as a body notice; sections Admission Details (3 cols), Consultant / Care Team, Bed & Notes, Previous Admission Details, MLC Details, Upload Attachments, Advance Payment, icons in `utils/admissionSectionIcons.js`; read-only view `AdmissionReadOnlyView.jsx`; `useErrorFocus(errors, submitCount, { root })`; `useUnsavedChanges({ dirty, label: "Patient Admission" })`; Bed / Consultation / Referral kept as live structured them.

## 7. Bed selection dialog (Dialog -> drawer)

Live `features/sharedComponents/BedSelectionDialog.jsx` (469): uilibrary `Dialog max-w-3xl`, lucide icons, Tailwind grid. Ours `kit/compat/shared/BedSelectionDialog.jsx` (293) + `useBedSelectionController.js` + `bedSelectionHelpers.js`: right drawer (`CompatDrawerShell`), sticky `ListToolbar` (search left; Available/All `SegmentedControl`, Ward `SelectField`, available count right), ward-grouped `SectionBand`s, state-toned bed cards named "<bed>, <status>", pending bed preview beside "Confirm Bed" (`data-shortcut="save"`), same `fetchBedBoardBeds` call and the same 9 fields to `onSelect`. Legacy file untouched.

## 8. Cost Estimation (workbench)

Live `CostEstimation.jsx` 3,526: aside "Estimates" with "+ New Estimation", search, two Selects, spinner, pager over 10; "Back to <source>" navigation. Ours: banner "Cost Estimation" with primary "New Cost Estimate"; `screen/EstimateRail.jsx` (heading + count, search + Filters tag groups, `ActiveFilterBar`, Skeleton cards, EmptyState kinds, selected card raised, compact pager), no collapse toggle; `form/CostEstimateForm.jsx` runs inline and in a flow drawer; "Use this estimate" header action hands the estimate back via `flow.done`; action bar total left, Update right; editor patient header not sticky.

## 9. Transaction Log

Live: plain h1, patient search + date inputs + type multi-select + Search + Reset, sort Select + direction toggle + PDF + Excel buttons, Back + Pagination at the bottom. Ours: `PaneFill` + `PageHeader onBack`; big patient `InputSearch size="lg"` (Enter submits, live toasts "Enter a UHID to search.", "No patient found for UHID x."), range control, searchable type multi-select, red "Clear all" link (live Reset semantics), Download menu (PDF, Excel); patient card + fill `ListTable` with header sort on live's `SORT_FIELDS`; pager pinned; state parked on row open.

## 10. Bed Board

Live `BedBrowser.jsx` (2,038): h2 "Bed Browser" + "N of M free", summary bar + legend as status filter, card/list buttons, 9-field filter panel. Ours: view (1,021) + `useBedBrowserController.js`; banner with free count in the subtitle; queue card (tabs Awaiting bed / Transfers with counts) beside the bed card; status tabs + More overflow; `ListToolbar` (search, unit Dropdown with free counts, FilterPopover live-apply with all nine filters, grid/list `SegmentedControl`); ward bands as push-up sticky headers; working tile kebabs; dialogs `CancelTransferDialog` / `ConfirmAllocationDialog` as `TesseractDialog`, `PickForBedDialog` as `FloatingDrawer`.

## 11. Shell

- Header (`auth-frontend/src/components/Navbar/Navbar.jsx`): greeting removed; search left with white input; controls right with tooltips; clock in branch time zone; branch name + chevron + tooltip; profile menu with version at the bottom and keyboard navigation; `CloseSquareIcon`.
- Sidebar (`layouts/Dashboard/Sidebar.jsx`): Tesseract Sidebar, `MODULE_ICONS`, version pinned at the rail foot.

## 12. Typical micro-conversions

| Live | Ours |
|---|---|
| `bg-green-50 text-green-700 border-green-200` pill | `StatusBadge` + `statusTones.js` |
| `<span className="errorLabel">` | `error` prop on the kit field |
| `{idx === 0 && <Label value="Type" />}` repeater labels | label-less cells drop by `--kit-label-offset` |
| `LoadingSpinner` | `FormSectionsSkeleton` / shimmer rows |
| lucide `X` | `kitIcon(KIT_ICONS.close)` bold close-square |
| `title="..."` on icon buttons | `IconTip` |
| `a • b` or `a - b` inline | `withSeps([a, b])` |
| "45 Y" / "22Y 10M" | `genderShort` + `ageShort` -> `(M, 45y)` |
| `formatStandardDateTime` "27 Oct 2026, 02:35 pm" | `formatDateTimeShort` "27 Oct'26, 2:35 PM" |
| `toast.error` only on load failure | in-table error state with Retry |
| `opacity-70` disabled fieldset | kit disabled look |
| Router-state `admissionFormRestore` | child flow + `onDone` |
