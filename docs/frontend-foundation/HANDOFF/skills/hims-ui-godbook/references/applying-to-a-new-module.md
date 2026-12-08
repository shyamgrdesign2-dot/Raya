# Applying the godbook to a new module

How to take a module that never had the Admission treatment (Ambulatory next, then Nursing, Surgical Suite, Emergency, Day Care, Housekeeping) and redesign it screen by screen, without having seen the Admission work. Paths relative to `HIMS-Frontend/radt-frontend/src/` unless absolute; `kit/` = `tesseract-kit/`. Worktree `W=/Users/shyamsundar/Documents/gen-hims-v3-ambulatory-ui`.

Order of work: inventory (1) -> personas (2) -> scenarios (3) -> one spec per screen (4) -> build with the conversion process in `SKILL.md` -> definition of done (8).

## 1. Module inventory (do this once per module)

1. List every route of the module in LIVE: `git -C $W show origin/tatvacare-hmis-v3:HIMS-Frontend/radt-frontend/src/routes/AppRoute.jsx`. Note the routed component (unrouted files are not the live screen), the sidebar label (`sidebarMenuConfig.js`) and the live file size (`git -C $W show origin/tatvacare-hmis-v3:<path> | wc -l`).
2. List shared pieces the module uses from elsewhere (patient banner, doctor picker, upload, dialogs opened from other modules) and every place OTHER modules open this module's forms (these become typed flow openers, NS-02).
3. List what the kit already has for it (`kit/compat/wave2/`, `kit/compat/shared/`, `kit/pickers/`). Reuse first.
4. Map each screen to an archetype (`SKILL.md` table). Unsure -> pick the closest and say why in the spec.
5. Order the work: shared components and flows first (they unblock many screens), then the highest-traffic screens, then masters and configuration.

### Ambulatory first-guess map (confirm every row in the step 1 audit)

| Sidebar label | Route (`ambulatoryCare/...`) | Live component (size in our tree) | Archetype |
|---|---|---|---|
| Patient Registration | `patientRegistration` (list), `patientRegistration/form` | `PatientList.jsx` (853); `PatientRegistration.jsx` (2,480) + `DemographicsSection` (4,560) + `VisitSection` (4,751) + `SummarySection` (2,195) | List page + multi-step form (wave2 `RegistrationWizard` exists) |
| Self Registration | `selfRegistration` | `SelfRegistrationList.jsx` | List page |
| Disaster Registration | `disasterRegistration` | `DisasterRegistration/*` | List page + short form drawer |
| Temporary Registration Workbench | `tempRegistration` | `QuickErWorkbench.jsx` | Worklist / console (wave2 `ErConvertTempModal`, `ErCancelTempModal` exist) |
| Registration Configuration | `patientRegistrationConfig` | `ConfigureConsultationTypeTab` (2,177), `ConfigureAdmissionTypeTab` (1,068), `ConfigureRegistrationTypeTab` (1,062) | Config / master |
| Appointments | `appointments` | `AppointmentsScreen.jsx` (917) + `AppointmentAuditDialog.jsx` | List page |
| OPD Consultation | `opdConsultation` | `OPDConsultationBookingScreen.jsx` (5,028), steps `ConsultationDetailsStep`, `PaymentStep` | Multi-step form |
| Appointment Scheduling | `appointmentScheduling/*` (scheduleDefinition, doctorRoster, tokenRules, quotaDefinition, opdSchedule, transferReschedule, cognitiveScheduling) | `AppointmentScheduling.jsx` (6,433), `DoctorRosterScreen.jsx` (2,482), `QuotaDefinitionScreen.jsx` (891) | Calendar / schedule board + config masters |
| OT Booking | `otBooking` | `OtBookingScreen.jsx` (867) | Calendar / schedule board |
| Bay Management | `bayManagement`, `bayManagement/bayMaster`, `.../resourceMapping` | `BayManagementScreen.jsx` (1,140), `BayManagement.jsx` (1,160) | Board (like Bed Board) + config masters |
| OPD Room Allocation | `opdRoomAllocation/static`, `/predictive` | `OPDRoomAllocationStatic.jsx` (744) | Board |
| Reschedule / Cancel Appointments | `refundsCancelReschedule/cancel` | `RefundsCancelRescheduleScreen.jsx` (788) | List page + action drawers |
| OP EMR | `opEmr`, `opEmr/:appointmentId` | `OpEmr` | Detail / workspace (`PatientWorkspace`) |
| Patient Documents | `patientDocuments` | `PatientDocuments.jsx`, `PatientDocumentsPanel.jsx` (487), `DocumentViewerModal.jsx`, `DocumentDetailDrawer.jsx`, `UploadDocumentModal.jsx` | Document viewer |
| OPD Schedule Details | `opdScheduleDetails` | `OpdScheduleDetails.jsx` | List page or board (decide in audit) |
| Patient Feedback | `patientFeedback` | `PatientFeedback.jsx` (+ `compat/shared/PatientFeedbackDialog`) | List page + form drawer |
| Home Care Service Opportunities | `homeCareOpportunities` | `HomeCareFollowupWorklist` | List page |

`WalkInOPDModal.jsx` (1,691) is shared and opened from several places: it becomes ONE flow drawer with typed openers.

## 2. Personas (write them per module; keep them short)

For each persona note: goal, device and posture, frequency and pace, what a mistake costs, what must be one click or one key away. Starting set for Ambulatory (adjust after watching live UAT):

| Persona | Goal | Device and context | Pace | Must be instant |
|---|---|---|---|---|
| Front desk / registration clerk | Find or register the patient, book the visit, take payment, print the slip | Desktop, keyboard heavy, queue at the counter, phone ringing | 1 to 3 minutes per patient, hundreds a day | Patient search by name / UHID / mobile, duplicate check, Enter to the next field, print |
| Appointment coordinator / call centre | Book, reschedule, cancel on the phone | Desktop, headset, talking while typing | Fast, interrupted | Doctor and slot availability, patient history, cancel reason, reschedule in place |
| OPD nurse | Vitals, triage, room / bay allocation, queue movement | iPad landscape in hand or on a cart, sometimes gloves, standing | Bursty, many small updates | Queue with status tabs and counts, big touch targets, patient strip always visible |
| Doctor (OPD) | See the queue, open the patient, consult, order, close the visit | Desktop in the room or iPad at the bedside | 5 to 15 minutes per patient | Next patient, patient summary, documents, notes; no hunting |
| Billing / cashier | Collect, refund, receipt | Desktop | Steady | Amounts, payment modes, refund reason, print |
| Admin / configurator | Masters: registration types, rosters, quotas, token rules, bays | Desktop, wide screen | Rare, careful | Clear current state, safe edits, effects on other screens |
| MRD / documents staff | Upload, classify, find and print documents | Desktop, scanner | Batches | Fast upload, preview, version, download |

Rules: personas never justify dropping a live feature; they decide hierarchy, defaults, density and which actions are visible versus in More.

## 3. Real hospital usage scenarios (walk each one on the preview)

Write 5 to 10 per screen from this list; each scenario names persona, device, starting state, steps, expected result and the owner rules it exercises.

| Scenario | What to check |
|---|---|
| Peak hour (Monday 10 AM, 40 people in the queue) | Search is focused with `/`; a returning patient is found in under 3 keystroke groups; tab counts update without the list jumping; nothing refetches when a drawer opens or closes; shimmer only |
| Walk-in, new patient | `N` opens the form drawer; Tab and Enter move field to field exactly as live; required fields marked; first error focused after a failed save; printing the slip is one click |
| Walk-in, returning patient (possible duplicate) | Live's duplicate / existing-patient logic still runs and is visible; patient results show `Name (M, 45y)` then UHID and mobile |
| Emergency (unknown or unconscious patient) | Temporary / Quick ER registration works with live's minimum fields; later convert to a full registration through the same shared flow |
| iPad at the bedside or consult room (1024x768, 1133x744, 1180x820 landscape) | No hidden columns (horizontal scroll); 40px controls and 44px tap areas; the on-screen keyboard never hides the focused field; drawer focus does not pop the keyboard in view mode; menus never clipped |
| Phone booking with interruptions | Unsaved work asks "Discard changes?" on close; a server Draft (where live has one) is resumable from its tab; nothing is lost on a sidebar click |
| Reschedule / cancel | Live's reason rules (required or optional) kept; Cancel red and last in the kebab; the row updates in place (`justChangedId`) |
| Doctor's queue | Status tabs with counts; next step inline only when the whole tab shares it; Enter opens the row, never the next step |
| Permission-limited user | Gated CTAs disabled with a reason or opened read-only; never hidden |
| Branch with different configuration | Every enable / disable / required / limit / numbering flag honoured; visual config ignored |
| Slow or failing network | In-table error with Retry; live toasts kept; refresh spins only when pressed |
| Edge data | Long names wrap to 2 lines keeping `(M, 45y)`; VIP / masked names from the server; newborn `(F, 12d)`; missing values `-`; identifiers never cut |
| Large screen (1440, 1920) | Patient column wider; content does not stretch into unreadable lines; drawer 94vw |

## 4. Per-screen spec template (copy into the work notes; one per screen)

```
# <Screen name>  (archetype: <...>)   owner of this spec: <agent / person>

## A. Live parity checklist
(copy the template from parity-and-backend.md section 2 and fill every line with file:line evidence)

## B. Personas and scenarios
Primary persona: <...>  Secondary: <...>
Scenarios (5-10): <id | persona | device | start state | steps | expected | owner rules exercised>

## C. Redesign plan
- Archetype and scaffold: <ListPage / FlowDrawer / PaneFill / ...> and why
- Controller split: use<X>Controller.js (live lines a-b), <x>Helpers.js, <X>Parts.jsx
- Banner: title (live name), subtitle (3-4 words), primary CTA "New <object>", secondary, More
- Tabs: <label -> server args, count source>
- Toolbar: search placeholder (live), date range (field, default), Filters panel fields (live, item for item)
- Columns: <header (one line) | kit cell | content>
- Row actions: <View? | next step inline? | kebab items in live order | Cancel>
- Forms / drawers: <flow kind, openers, modes, sections in live order, field mapping uilibrary -> kit>
- Patient context: PatientPickerCard / ID card + strip / in-field patient input
- States: loading, empty (per tab copy), filtered, scoped, error
- Keyboard: / N arrows Enter . Ctrl+S Ctrl+Enter Esc; live shortcuts kept
- Config and permissions honoured: <list>
- Backend: none / additive optional args with schema fallback: <list>
- UX upgrades decided (report, do not ask): <list>
- Recommended items used from recommendations.md: <none, or list with owner approval reference>

## D. Test plan
- Helper unit tests: <files>
- View test over mocked controller: CTAs per mode, Ctrl+S target, view-only, field flow
- Parity tests: request variables, save payload, every row action and condition, menu exactly live, tab counts, persistence, / and N, no save target on lists, error state, fallback path
- Static guards green: noNativeControls, kitRules, sidebarNav
- Manual: every scenario in B on 8282 at 1440, 1366, 1194, 1180x820, 1133x744, 1024x768

## E. Open questions for the owner (do not guess)
```

## 5. Decision rules (if live has X, do Y)

| Live has | Do | Reference |
|---|---|---|
| Page with a title, count strip and table | `ListPage`; counts move to tabs; strip removed | page-anatomy 1 |
| Pill buttons, KPI tiles or a status dropdown that filter the table | Line tabs with icon and count, same keys and handler | page-anatomy 4 |
| Dates inside a filter panel | `DateRangeField` in the toolbar, never a chip | page-anatomy 5 |
| Reset / Clear filters buttons | Removed; `ActiveFilterBar` Clear all | page-anatomy 6 |
| A full-page form opened from a list | `FlowDrawer` over the list with child routes | forms-and-drawers 1 |
| A dialog with more than one input or a table | Drawer | forms-and-drawers 1 |
| A one-input or destructive confirm | `TesseractDialog` / `useConfirm` | forms-and-drawers 1 |
| The same form opened from several modules | One shared flow drawer with typed openers | architecture 3 |
| "Go to screen B to do X" | In-page drawer reusing B's logic and mutation, gated by B's feature | forms-and-drawers 1 |
| A router-state round trip | Child flow stacked over the parent, result via `onDone` | forms-and-drawers 1 |
| View as a word or a separate column | Tonal eye View + vertical kebab, live items in live order | tables 4 |
| Many print buttons | One print up front, the rest in More | forms-and-drawers 3 |
| uilibrary / Tailwind / lucide / hex | Kit + Tesseract + tokens | visual-language 1 |
| Native date, time, checkbox, radio | Kit fields | forms-and-drawers 7 |
| Toast-only load failure | In-table error with Retry (keep the toast too) | tables 6 |
| Behaviour you think is a bug | Keep it, document it, list it as an open question | parity-and-backend 3 |
| A feature you think is missing | Do not add it; put it in recommendations.md or ask | PR-08, PR-11 |

## 6. Archetypes Admission did not cover (derived; report each choice to the owner)

These follow from the owner rules but have no owner-reviewed screen yet. Use them, say so in the report, and expect feedback.

### 6.1 Multi-step form / wizard (Registration, OPD Consultation booking)
- Keep live's steps, step order, gating and validation exactly. Never merge or split steps (lesson: the Bed / Consultation / Referral merge was reverted [269]).
- Start from `kit/compat/wave2/RegistrationWizard.jsx` (logic moved verbatim into `useRegistrationWizardController.js`; read-only stepper band; `data-field-flow` body). Same split for OPD booking.
- Opened from a list -> `FlowDrawer` (94vw). Own route with no list behind it -> `FormPage`.
- Patient block at the top (`PatientPickerCard`) once a patient exists; collapses to the sticky strip on scroll.
- Header: title by mode, status tag, max 2 CTAs (live labels), More last; Ctrl/Cmd+S on the primary save; `Discard changes?` on dirty close.
- Failed save: `focusFirstError` jumps to the step that holds the first error.
- A payment step keeps live's modes, amounts and receipt print; amounts in words via `amountInWordsInr`.

### 6.2 Calendar / schedule board (Scheduling, Roster, OPD Schedule, OT Booking, Bay / Room allocation)
- Board anatomy (Bed Board): banner (subtitle may carry a live fact such as "8 of 12 slots free"), toolbar (search left; date navigator, resource dropdown, Filters, view `SegmentedControl` right), `ActiveFilterBar`, grid.
- Sticky axes: the time header row and the resource column stay fixed while the grid scrolls (the "only content scrolls" rule applied to two axes). Section bands (per department, ward or bay group) are push-up sticky headers.
- Tiles: tone from `statusTones.js`, named "<slot or bay>, <status>" for screen readers, working kebabs with live items, drag only where live allows it, fast edge auto-scroll.
- Booking or editing a slot opens a drawer, never a page. Day / week switching keeps the persisted list state.
- Never hide resources or time columns on narrow screens; scroll.

### 6.3 Document viewer (Patient Documents, consent, prints)
- `FloatingDrawer` 94vw: document list or rail on the left (search, type filter chips, date), viewer on the right, metadata and versions in a collapsible side panel.
- Keep live's fetch exactly: `DocumentViewerModal.jsx` fetches with the auth header and renders an object URL, revoked on unmount and on document change (never a token in the URL). Keep `viewerKindFor` (types it cannot render go straight to download).
- Header: close-square first, document name as title, type / status tag, Download and Print up front (max 2), rest in More.
- Upload stays the compat `DocumentUpload` (types and size behind an info tooltip).
- See recommendations.md R-1 for the proposed shared viewer component.

### 6.4 Config / master with tabs (Registration Configuration)
- Each config tab is a `ListPage`-like list with its own toolbar; create / edit in a `FormDrawer`. Toggles via `ToggleField`; every flag behaves as live; a change that affects other screens says so in the completion banner.

## 7. Agent pipeline per screen (owner process PR-03, PR-04)

Run on this Mac (PR-27); build every screen first, test after (PR-04); pause at 35% usage (PR-28).

| Role | Output |
|---|---|
| Live (V3) analyst | Section A of the spec with file:line evidence; UAT click-through notes (read-only) |
| Design analyst | Archetype, anatomy and UX upgrades (sections B and C), checked against this godbook and the TP HIMS / EMR references for inspiration only |
| Tesseract component fetcher | Kit and Tesseract components to use; gaps to compose inside the kit |
| Planner | Controller split, flow kinds, file layout, order of work |
| Builder | The code, component level |
| Reviewers (review each other) | Parity reviewer (diff against live), UX-flow reviewer (walks the scenarios), cross-check agent (finds and fixes, applies each fix to every similar screen), accessibility reviewer |

## 8. Definition of done (per screen; the module is done when every screen is)

1. Parity: spec section A fully ticked against live; nothing dropped, nothing invented; request variables and save payloads byte-identical; config, lookups and permissions behave as live.
2. Rules: every applicable owner rule in `owner-rules-log.md` visibly met; the `SKILL.md` short checklist ticked.
3. Code: controller / helpers moved verbatim with live line ranges in JSDoc; view under 300 lines, hooks under 400; kit and Tesseract only; tokens only; no em dash or emoji in strings; every static string through `useT()`.
4. Tests: helper, view and parity tests written and green; kit suite and static guards green; no new failures in the full suite (baseline: 2 live-shared failures).
5. Preview: built and deployed to 8282; every scenario in spec section B walked at 1440, 1366, 1194, 1180x820, 1133x744 and 1024x768 on UAT data, read-only, nothing saved.
6. Cross-module: data entered here reflects in dependent screens; forms opened from other modules open the same flow drawer; header, sidebar and customisation still work.
7. Report: what changed, UX decisions taken (no permission asked), derived archetype choices, backend needs flagged, open questions for the owner. No push and no PR unless the owner says GitHub.
