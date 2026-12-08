# Learnings from each module after Admission

Read this before planning a new module. Each section is what the previous module's run taught, so the next one avoids the same traps.

## Ambulatory (20-Nov-2026, branch `ambulatory-ui-uat-ready`)

**What worked**
- **A per-module screen scope.** Routes outside `/inpatient` have no drawer or shortcut scope in `routes/AppRoute.jsx`. Each module gets a `<Module>ScreenScope` in its `shared/` folder: `FloatingDrawerScope` plus `useActionShortcutScope` (`/`, `N`, `?`), so nobody edits AppRoute. Wrap every converted screen in it, use `shortcuts={false}` when a screen is embedded in another, and never wrap an unconverted live screen. Example: `features/AmbulatoryCare/shared/AmbulatoryScreenScope`.
- **Patient surface by re-export.** A module's `shared/patient` re-exports Admission's `PatientPickerCard`, `usePatientSwap` and the search-row helpers unchanged, and adds one adapter (`toPickerPatient(row)`) that reads every row shape the module has. Never fork the picker.
- **Kit additions belong to the architect.** Examples: `DateNavigator` (day / week / month pager, "yyyy-MM-dd" in and out, so no request change) and new status codes in `statusTones.js`. Areas build their own candidates and list them under "Promote to shared".
- **Status colour by meaning** can differ from live colours (Checked-in amber, not green). Flag it as an owner decision; don't ship it silently.

**What did not fit one fix round** (plan for these up front)
- **Very large live form bodies:** registration Demographics / Visit / Review (about 11,500 lines), Schedule Definition (about 5,000), the OPD consultation controller (about 4,300). They were kept behaviour-identical behind the new chrome (wizard frame, header, drawer), with a `...LegacyShell` file where needed. Convert them later, one agent per section, each starting with a **payload fixture test** (the save payload captured before and after must be identical).
- **Duplicate candidates across areas:** tab strips (`ListTabs`, `LineTabs`, `ConfigSubTabs`), drawer wrappers (`SchedulingDrawer`, `ConfigDrawer`), dirty hooks (`useSnapshotDirty`, `useSettledDirty`), `useFilterPanel`. The architect should provide these up front:
  - a kit **tab strip with a "More" overflow** (the BedBrowser pattern)
  - **`FormDrawer` options:** `size`, `titleMeta`, `disabledReason`, auto-dirty
  - a **`RefreshButton`** (`busy` disables it; it spins only on a user press)
- **Cross-area imports of candidate files** (Nursing importing `AmbulatoryCare/BayManagement/shared-candidates`) work, but each one is debt until promoted.
- **No browser walk inside the run.** The integrator builds, tests and commits. The 8282 walk-through is a separate step, and it needs the owner logged in (never type credentials).

**Process numbers**
- 7 areas plus architect and integrator: 30 agents, about 2 h wall-clock, about 12 M subagent tokens.
- 4,024 of 4,028 tests passed (2 known live failures, 2 skipped).
- Every area's QA returned FIX; one bounded fix round resolved most blockers.

## Next module: clinical charting and assessment forms (Nursing)

These rules are derived from the godbook; the owner has not yet reviewed them.
- A clinical form opens in a **FlowDrawer** (94vw) with the patient sticky strip, or full-page inside the patient workspace when live is a page. Header grammar is the same as Admission's drawers.
- **Scored scales** (Morse, Humpty Dumpty, Braden, pain, DVT):
  - Each item is a kit radio-card group, with the item score visible.
  - A running total and a risk band tag (status tone by meaning) sit in the sticky footer next to Save.
  - Live's score maths moves verbatim into the helpers.
- **Flowsheets** (fluid balance, ICU, vitals, diabetic, cath):
  - The time axis is in columns and the parameters are in rows.
  - The sticky first column holds the parameter name and unit. The current hour is highlighted.
  - Out-of-range values get the error tone plus an icon, never colour alone.
  - Totals go in a sticky last row.
  - Keyboard grid navigation (arrows, Enter to edit).
  - Wide grids scroll horizontally inside the card, never the page.
- **History:** every form keeps live's previous-entries list. Show it as a ListTable under or beside the form, with recorded by, recorded at (branch time zone) and actions View / Edit / Print as live allows.
- **Autosave and drafts:** keep live's autosave (`PatientCare/autosave/**`) untouched. Surface its state as a quiet "Saved 10:42" line in the drawer footer.
- **Checklists** (pre-op, OT, handover): Yes / No / NA segmented control per row, a remarks field revealed when No, and a progress count in the header.
- **Never** introduce native date, time, checkbox or radio inputs. The `noNativeControls` guard covers these folders, and the current Nursing offenders (FluidBalanceHourlySheet, PatientFormsReview) are to be fixed in this run.

## Nursing Workbench (21-Nov-2026, branch `nursing-workbench-ui-uat-ready`)

Two passes: a first pass (11 areas) and a deep pass (UX blueprint, nurse scenarios, shared clinical pieces, then 16 groups each built, QA'd for scenarios and visuals, and fixed, then a consistency sweep). 53 agents in the deep pass, about 3 h 15 min, about 19 M subagent tokens; 5,951 of 5,955 tests passed.

**What worked**
- **A blueprint and a scenario file before any build.** One UX lead wrote the workspace grammar (category nav, sticky strip, module bar, footer) and one researcher wrote nurse scenarios with acceptance ids (AC-WS-04 and so on). QA then tested against ids, not taste.
- **One header per layer.** Inside a workspace a module draws no header of its own; it puts its title, status tags and actions in the shared module bar (`useModuleBar().inBar`, `ModuleBarSlot`, `ModuleStatus`). Frame headers appear only outside the workspace (drawers, single-module hosts, which use `ModuleBarBoundary`).
- **Measured sticky offsets.** Sticky strip, module bar and footer heights are measured (`useStickyStackHeights`), never fixed values, so a bar that wraps to two rows does not hide fields.
- **Verbatim controllers.** Large logic (CPOE 3,800 lines, patient receive 1,800) moved into `use<Module>Controller.js` unchanged, with payload fixtures. Splitting them further needs hook fixtures first; plan that as its own step.
- **A consistency sweep with AST scanners** (em dash, title, Tailwind, hex, icon-only names, save shortcut) at the end catches drift that 16 groups introduce.

**Traps to avoid**
- **Focus ring token.** `--tesseract-focus-primary` is a full box-shadow value. `outline: 2px solid var(--tesseract-focus-primary)` computes to `none` (invisible focus). Use `outline: 2px solid var(--tesseract-border-focus)`, or `box-shadow: var(--tesseract-focus-primary)` alone. Ambulatory and PatientDocuments had the same bug.
- **Printed documents are exempt from the no-em-dash rule.** Print builders keep their live text (a guard test pins them). Only on-screen copy changes.
- **Em dashes in helper data.** Scale option labels, sample data and generated note text may be stored or compared. Never edit the helper; map at the view with a display-only `dashless()` / `displayValue` and flag the rest as owner decisions.
- **Loading and error.** A failed load must show `EmptyState kind="error"` with Retry, never an empty editable form or an empty list.
- **Mocked hooks must be stable.** A `useToast` mock that returns a new object per render re-triggers effects and makes tests flaky; use `vi.hoisted`.
- **Locked items stay visible.** Disabled controls and locked modules keep a visible reason (and Enter on a locked match announces why).

**Kit asks still open** (build locally and list under "Promote to shared" until they land): `RefreshButton`, `ModuleStatus` portal, `TesseractDialog primaryAction.disabledReason`, `DateField defaultNow` (server clock), `ScoredScale allowClear`, a compact month `DateNavigator`, one "Name (M, 45y) | UHID" identity line.

## Surgical Suite, Emergency, Physiotherapy (SES run, 21-Nov-2026)

- **Host frames go last.** A routed host (OT Manager `OTBoard.jsx`) that wraps every destination in a live title and white card gives a doubled title once each destination draws its own ListPage / PageHeader. Drop the host frame in the same branch, after the last destination converts; keep routing, redirects and window events verbatim.
- **Guards follow the owner.** A repo-wide guard (`noNativeControls`) fails on sibling branches until the owning module's branch lands. Record it as a baseline on the sibling, fix it only on the owner's branch.
- **Print sheets are not exempt from the dash guard** when the module's kit-rules test scans them (Nursing `workspaceKitRules` scans the ER handover print). Use "-" for empty cells and ":" in titles.
- **Freeze-first on giant files.** For 1,500+ line bodies (SurgeryCompletion 5,624, PAC about 4,300) move the controller verbatim into a hook first, then convert the view; never re-derive stage gates or payloads.
- **Drawers that unmount on close lose focus.** Keep the record held through the exit animation (`useHeldWhileClosing`) so focus returns to the opener.
- **Embedded screens must say so.** A workspace reused inside another (Triage inside ER EMR) takes `embedded` so it does not draw a second patient card or a close button that leaves the parent.
- **Reason prompts.** Replace `window.prompt` with a one-field reason dialog with an inline error; this repeats across OT, billing and ER, so it is a kit candidate.
- **Load failures are not empty lists.** QA kept finding "No X." on a failed read (OT Clearance, billing projection skeleton forever). Every list read needs the error EmptyState with Retry.
