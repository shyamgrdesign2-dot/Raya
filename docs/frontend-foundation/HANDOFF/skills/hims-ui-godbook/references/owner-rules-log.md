# Owner rules log (latest wins)

Every rule the owner set during the Admission redesign, with evidence. `[n]` = owner chat message number (oldest first, messages 1 to 299, Nov 2026); `mem:` = owner memory file in `/Users/shyamsundar/.claude/projects/-Users-shyamsundar-Documents-gen-hims-v3/memory/`. When a later message changed an earlier one, only the latest rule is listed as active and the change is recorded in section 14. Apply every rule to every module, at component level.

## 1. Scope and process

| ID | Rule | Evidence |
|---|---|---|
| PR-01 | Rework only the frontend information architecture and move fully to pure Tesseract; no backend product change | [32] |
| PR-02 | TP HIMS prototype is a UI architecture reference only; V3 features and behaviour are the source of truth. Pm-Doctor-Portal (TatvaPractice EMR) is inspiration only (OPD consultation, booking, documents); Admission patterns win | [32]; mem: ambulatory-redesign-plan |
| PR-03 | Multi-agent pipeline per screen: live (V3) analyst, design analyst, planner, Tesseract component fetcher, builder, reviewers that review each other; plus UX-flow review and cross-check agents that find and fix | [32], [95], [103], [112] |
| PR-04 | Build every screen first, test after; save tokens, no needless loops | [40], [57], [61] |
| PR-05 | Every fix applies to all similar pages and components, at component level | [67], [75], [94], [178] |
| PR-06 | Admission is the base for all modules; Ambulatory is next, all areas in scope | [96]; [299]; mem: admission-redesign-north-star, ambulatory-redesign-plan |
| PR-07 | Professional folder structure and shared components; scalable, responsive, iPad-ready, micro-interactions | [96] |
| PR-08 | Improve what exists; do not invent features | [143] |
| PR-09 | Backend: filter-level additive changes are fine; never product or functionality-level; flag needs; fix developer-gap items ourselves where possible | [92], [126], [284] |
| PR-10 | Live parity is the floor; every live feature stays; UI enhancements are Claude's call, decided and reported without asking | [139], [278]; mem: live-parity-plus-enhancements |
| PR-11 | Nothing new in fields and options beyond live | [257], reconciled with [278] |
| PR-12 | Production-ready: no existing flow breaks, all data passes and displays, customization and subpages unaffected (header and sidebar too) | [173] |
| PR-13 | Keep the keyboard shortcuts and the iPad queue button | [157] |
| PR-14 | Every master/config setting that affects what the module shows or allows is honoured; purely visual config ignored | [282]; mem: live-parity-plus-enhancements |
| PR-15 | Deploy = local 8282 preview only; 8181 retired | [135], [188], [260]; mem: deploy-means-local |
| PR-16 | GitHub only when the owner says GitHub, after a readiness check; then push, PR, and a short developer MD | [151], [290], [296]-[299] |
| PR-17 | Branch per module carrying only the redesign (plus header and sidebar); everything else stays live; keep it synced with feedback and with live merges | [148], [155]; mem: ambulatory-redesign-plan |
| PR-18 | Run the full test suite on the branch | [152] |
| PR-19 | After each build show a live preview, logged in, straight to the product page, on the owner's desktop browser | [41], [62], [73], [74], [122], [230] |
| PR-20 | Verify each piece of feedback is visible in the preview before saying done; check for other misunderstandings | [213], [225], [276] |
| PR-21 | List open questions and call feedback for the owner to triage instead of guessing | [258], [267] |
| PR-22 | Track upstream developer work: merge pushed live code, port it into the kit layout, cross-verify after cherry-pick | [269], [288]; mem: admission-request-dev-handoff |
| PR-23 | Pre-UAT readiness: remove test artefacts; admissions from every source appear; all APIs work; every table state and filter correct; data reflects in dependent modules; nothing in live breaks | [279] |
| PR-24 | Web performance / quality pass on new screens, top bar and sidebar (owner named the `modern-web-guidance` skill): minimal optimised code, fast render and animation | [272] |
| PR-25 | Team comms: very short; UI/UX only, no functional or logic change, more accessible and responsive; ask for a module freeze | [116], [119] |
| PR-26 | Working mode: frontend only; better visuals, readability, accessibility; test on live UAT data (read-only) after every change | mem: admission-redesign-north-star |
| PR-27 | Run overnight on this Mac (keep-awake), not cloud: cloud lacks the unpushed kit, NPM_TOKEN, 8282 and UAT access | mem: ambulatory-redesign-plan (supersedes "overnight cloud" in [299]) |
| PR-28 | Watch usage; pause the workflow and tell the owner at 35% | [59] (replaced 80% [43], 84% [53], 50% [57]) |
| PR-29 | Show running workflows in the chat view | [48] |
| PR-30 | Start from the latest live code: fetch `origin/tatvacare-hmis-v3` and merge it before building a screen | [32], [288] |
| PR-31 | Improve the existing; the owner's own earlier asks are checked against live too (his Bed/Consultation/Referral merge was wrong because live was not checked) | [143], [269] |

## 2. North star

| ID | Rule | Evidence |
|---|---|---|
| NS-01 | Simple and self-explanatory: obvious state and next step, common actions one click or one key away, plain labels, progressive disclosure; never restrictive, no blocking gates | mem: admission-redesign-north-star |
| NS-02 | One shared drawer per form opened from every entry point (OP EMR, Quick ER, Emergency, lists) | [96]; mem: admission-redesign-north-star |
| NS-03 | iPad landscape only: 1024x768, 1133x744, 1180x820, 1194, 1366 | [104]; mem: admission-redesign-north-star |

## 3. Shell (header, sidebar)

| ID | Rule | Evidence |
|---|---|---|
| SH-01 | No greeting in the header | [63] |
| SH-02 | Header: search, all other controls at the far right | [63] |
| SH-03 | Keep date and time in the header | [64] |
| SH-04 | Build version at the bottom of the profile dropdown, and a quiet version pinned at the foot of the module sidebar (small, faded neutral, fixed while nav scrolls behind) | [66], [261], [263], [277] |
| SH-05 | Branch control: hospital branch name only, tooltip for details, chevron | [63], [65] |
| SH-06 | Header search input plain white (grey looks disabled); design system colours; placeholder and clock may take a subtle grey | [65] |
| SH-07 | Profile dropdown matches the latest TatvaPractice EMR | [66] |
| SH-08 | Sidebar moves to the new UI with header and content together | [155] |
| SH-09 | Global header icons get black explanatory tooltips | [209] |
| SH-10 | "Powered by TatvaCare" uses the real logo in a light neutral shade; look for the asset (login screen, older versions) and ask the owner if it is missing | [217] |
| SH-11 | Every module/submodule gets a distinct Tesseract icon; never repeat; within one module no two section rows share an icon (exact labels in `SECTION_ICON_BY_LABEL`, `layouts/Dashboard/sidebarIcons.js`); do not change Admission's icons | [255], [256]; owner 19-Nov (code comment) |
| SH-12 | Sign-out icon `arrow/logout` | [236], [237] |

## 4. Banner, tabs, toolbar, filters

| ID | Rule | Evidence |
|---|---|---|
| BN-01 | Banner, list and tabs flush end to end on the section card, no side padding, slightly less top padding | [69] |
| BN-02 | No emoji, no em dash in subtitles | [72] |
| BN-03 | Export: download icon button (tonal square box like the notification icon) with a PDF / Excel dropdown instead of three dots | [167], [168] |
| BN-04 | Clearest names for Add CTAs ("Add policy", "New Patient Policy") across modules | [163] |
| BN-05 | Subtitle is a 3-4 word purpose line, never counts; Export is secondary, never the solid primary | mem: table-and-drawer-principles |
| TB-01 | Every tab ends with a neutral circular count badge, including Drafts | [69], [274] |
| TB-02 | Tabs handle hover, pressed and selected states | [69] |
| TB-03 | Count badges never disappear while loading; shimmer inside the badge | [133] |
| TB-04 | Filter-tile rows become tab rows with counts; if tiles stay, selected tile has a shadow and every tile is clickable; no meaningless dots | [105] |
| TB-05 | Primary view filters become tab rows (Policy: All, Ending Soon, Expiring Soon, Cashless Not Yet) | [111] |
| TB-06 | Time window as a segmented quick selector (7/15/30/60 days), dropdown only when tight | [141] |
| TB-07 | Bed Board status tabs wider, end to end | [184] |
| TB-08 | Drafts tab: same search and filters as other tabs, deliberate default date window, reasoned position | [274] |
| FL-01 | Remove every Reset Filters CTA; clearing lives in the applied-filter bar | [83] |
| FL-02 | Date filter always its own date range picker; all other filters in the Filters popover | [84] |
| FL-03 | Date filter applies across all tabs; supports a range or a single date | [91], [261] |
| FL-04 | Filter popover close: bold close-square on the RIGHT of the header | [71] |
| FL-05 | Toolbar: search far left, filter and refresh far right, below the tabs and above the table, on every screen | [145] |
| FL-06 | Remove nudge chips like "N admissions are waiting for a bed. Show them" | [144] |
| FL-07 | Window label ("Expiring within") inside the control, lighter colour, with a colon | [161] |
| FL-08 | Date ranges never appear as chips; the bar holds only Filters-panel fields; "Filter: N", chips, Clear all; no helper/scope sentences | mem: table-and-drawer-principles |
| FL-09 | Clear all link has more horizontal padding | [211] |
| FL-10 | Active Inpatients admission-date filter: add it (live lacks it) with fallback | [286] |

## 5. Tables and cells

| ID | Rule | Evidence |
|---|---|---|
| TA-01 | Only the table body scrolls; banner, tabs, toolbar, filter bar and pager sticky on every screen | [112]; mem: table-and-drawer-principles |
| TA-02 | Never hide columns; horizontal scroll instead, everywhere; fit what fits through density, never crunched | [94], [156]; mem: table-and-drawer-principles |
| TA-03 | Pagination smaller, less vertical space; no stray divider above an empty pager; hide pagination when there is only one page | [99], [101], [262] |
| TA-04 | Rows per page 10/20/50 + compact chevron pager; sorting only where the backend sorts | mem: table-and-drawer-principles |
| TA-05 | Empty-state CTA in primary blue | [102] |
| TA-06 | Actions column header "Actions"; CTAs share one width filling the column | [125], [127]; mem |
| TA-07 | Row hover lighter than the header colour (component level) | [178] |
| TA-08 | Every table follows the same principles | [94] |
| TA-09 | Table headers always one line; shorten labels | [285] |
| TA-10 | Patient-name column wider than others even on large screens; avoid heavy truncation on small screens | [273] |
| TA-11 | A wrapped long name keeps "(M, 45y)" visible at the end | [271] |
| TA-12 | Sort icon only on sortable columns, slightly larger shared up-down icon | [166] |
| TA-13 | Opening/closing a drawer never refetches the list; loading is shimmer only | mem: table-and-drawer-principles |
| CE-01 | Request cell: two lines; ID labelled "ID:" where unclear; date on line 2 | [94] |
| CE-02 | Do not write "Raised"; the date under the number is self-explanatory | [181] |
| CE-03 | No expected date -> "No expected date" | [94] |
| CE-04 | Status line 1 with the priority as its own tonal pill beside it (Routine grey, Elective violet, Urgent amber, Emergency red, never outline); caption on line 2 | [94]; mem: table-and-drawer-principles; code `kit/table/StatusStack.jsx` |
| CE-05 | No meaningless dots | [94], [105] |
| CE-06 | Status tags are rounded pills everywhere, size md; Cancelled always red | [153]; mem |
| CE-07 | Clickable IDs blue, no underline, hover state | [94]; mem |
| CE-08 | Never bold; regular, light, medium; semibold rarely | [94]; mem |
| CE-09 | Two contents on one line separated by the subtle light vertical divider, everywhere | [129]; mem |
| CE-10 | Admitted status may show a bed icon | [130] |
| CE-11 | Patient cell: below the name, patient type, short age and gender, UHID | [141] |
| CE-12 | Payment / plan type ("Cash") shown as a highlighted tag, but never beside the UHID | [141]; mem |
| CE-13 | One font structure: all primary lines alike, all secondary lines alike | [181] |
| CE-14 | Two-line labelled cells (Ward/Bed, Dept/Spec): regular weight, normal colour, lighter label | [245]; mem |
| CE-15 | Dates in cells with colon labels and 2-digit year, 12-hour ("Expected: 20 Nov'26, 10:00 AM") | mem; code `kit/utils/format.js` (owner 19-Nov form) |
| CE-16 | Date-filtered column header names the date ("Request No & Date") | mem: table-and-drawer-principles |

## 6. Row actions and CTAs

| ID | Rule | Evidence |
|---|---|---|
| AC-01 | Kebab vertical, works in every tab, neutral open state, no blue stroke, 36px; hidden when no actions | [94]; mem |
| AC-02 | View = eye icon, not the word | [94] |
| AC-03 | One kind of inline action per table: tonal eye View + kebab; the next step (Approve, Convert, Complete) leads the kebab, or sits inline when the tab shares it; never two views side by side; Cancel red in the kebab | [133], [135]; mem |
| AC-04 | Convert uses `arrow/login` | [127], [135] |
| AC-05 | Approve/confirm uses `arrow2/check-mark---tick` everywhere, never tick-circle | [128]; mem |
| AC-06 | "Move to IP Care": no icon or `arrow2/double-arrow-right`; icons fine on menu items | [160] |
| AC-07 | "Open" row CTA: tonal background, blue stroke, `arrow-right4`, same as other table CTAs | [183] |
| AC-08 | Policy rows: remove "Like"; "Renew" -> "Open" / "View"; row clickable | [161] |
| AC-09 | Every close control = bold close-square; Cancel items = linear close-circle | [71], [77]; mem: close-icon-bold-square |
| AC-10 | Phone uses `call/call`, never WhatsApp | [149], [169] |
| AC-11 | Row actions match live item for item per tab, live wording, same conditions; never add shortcuts live lacks | mem: table-and-drawer-principles |
| AC-12 | Next-step buttons share one width and span the View slot when a row has no View; next step and View never share an icon | mem |
| AC-13 | Every icon-only control has a hover tooltip | [249] |
| AC-14 | Edit controls tonal blue, no stroke; collapse/expand chevron tonal neutral | [207], [229] |
| AC-15 | Copy icon bulk variant in primary blue | [219] |
| AC-16 | "Clear" form reset: secondary CTA, no stroke, warm orange tone | [242] |
| AC-17 | "New Policy for this patient" in blue tone | [250] |
| AC-18 | Admission view header: only "Print sticker" up front; case sheet in the kebab | [246] |
| AC-19 | Bed Board tile kebabs must open | [208] |
| AC-20 | Drag-to-bed: faster edge auto-scroll; optional highlight of available beds while dragging | [251], [252] |

## 7. Drawers and forms

| ID | Rule | Evidence |
|---|---|---|
| DR-01 | Side drawer pinned right and top, full height; close cross first, then title; CTAs at the top; one close | [89]; mem |
| DR-02 | Dirty close asks "Are you sure you want to close? All the details you entered won't be saved" (kit: "Discard changes?") | [89]; mem |
| DR-03 | No corner radius on drawers | [94] |
| DR-04 | View and New always open in the drawer, never on the same page | [94]; mem |
| DR-05 | One shared drawer per task across modules | [96] |
| DR-06 | Policy form opens as a stacked drawer | [98] |
| DR-07 | Status tag beside the title, vertically centred on the header; no "Req No: -" before a number exists | [107], [110] |
| DR-08 | Drawers take 90 to 95% of the page width (code: 94vw) | [161] |
| DR-09 | Cost Estimate action bar: no patient name; total far left, Update far right, Clear optional | [171] |
| DR-10 | Nothing overlaps the floating estimate card | [172] |
| DR-11 | Unsaved-draft notice: full-width sticky strip under the header, icon `essential/danger` | [195] |
| DR-12 | Any patient block inside a drawer collapses to the sticky strip on scroll | [210] |
| DR-13 | Stacked drawers: background hidden/dimmed, same motion for every drawer | [269] |
| DR-14 | When the drawer shows the patient strip/card, remove patient details from the header subtitle; no "..." loading fragment | [192], [199] |
| DR-15 | Edit at the top of the drawer whenever editing is allowed; fix edit across all sections | [202] |
| DR-16 | Closed/converted status is a header tag, never an alert banner, never repeated | [193] |
| DR-17 | Draft meta: one tag "Draft (saved 2:43 PM)", 12-hour with AM/PM | [244] |
| DR-18 | No "Demographic Details" section; "Search and select patient" + one patient card; read-only in View, changeable in New/Draft | [234] |
| DR-19 | A Patient input among fields shows the selected patient in the box with a cross to clear; no separate change step | [241] |
| DR-20 | Change-patient step: Cancel centred with the search; hint in an info affordance; back arrow beside "Change patient" | [206], [233] |
| DR-21 | Doctor results show department and specialty; patient results "Name (M, 45y)" then UHID | [198] |
| DR-22 | Doctor selection matches live: separate Department, Specialty and Consultant inputs; nothing invented | [257] |
| DR-23 | Direct Admission form: restore live structure for Bed, Consultation and Referral (no merged field) | [269] |
| DR-24 | Forms match live field availability and incorporate developer handoff docs | [269]; mem: admission-request-dev-handoff |
| DR-25 | Confirm Admission dialog wide enough for full name, details and bed | [252] |
| DR-26 | "Open IP EMR chart" in a side drawer structured like the TatvaPractice EMR chart | [208] |
| DR-27 | Create/view/edit from a list opens in the drawer over the list | mem: table-and-drawer-principles |
| DR-28 | Admission drawers always compact density | code `FlowDrawer.jsx:420` (owner 19-Nov) |

## 8. Patient card and strip

| ID | Rule | Evidence |
|---|---|---|
| PT-01 | Patient banner in blue, not violet; outer stroke primary-blue section-card edge, faded at the sides; avatar blue tint or neutral, never blending | [149], [191], [192], [252] |
| PT-02 | No divider below the name; no top-level divider in the card | [149], [191] |
| PT-03 | Short format "Name (F, 22y 10m)": capital gender, lowercase units; months allowed | [212]; mem: patient-short-format |
| PT-04 | No thick left stroke, heavy strokes or patterns; subtle top-left gradient | [159] |
| PT-05 | Card and strip are separate reusable components; config wiring later | [265]; mem: patient-card-strip-separate |
| PT-06 | Header Configuration: honour show/hide only; ignore positions, colours, styles | [281]; mem: patient-card-strip-separate |
| PT-07 | Card stays (customisation exists) but compact; collapses on scroll to a one-line strip; "More" shows the rest. Origin: the owner's accordion idea [176] (collapsed row: name, age, gender, UHID, Adm No, consultant) became card + strip after the team call | [176], [261] |
| PT-08 | Strip end to end, coloured, avatar, status badge | [174] |
| PT-09 | Strip: no bottom stroke, very subtle drop shadow | [201] |
| PT-10 | Strip name semibold, darker; "(F, 18y 1m)" right after the name; no IPD tag after the name | [201] |
| PT-11 | Strip facts: UHID, Bed (number + ward when allocated; most important), Adm No, Consultant, divider-separated | [201], [261], [270] |
| PT-12 | Label "Adm No", never "IP No" | [201] |
| PT-13 | No allergy count tag on the strip (it is in More) | [231] |
| PT-14 | Avatar initials: ignore salutation; one word -> first two letters; more -> first of first and last; never a single letter | [253] |
| PT-15 | Allergy load failure: drop label and tag, show only the retry message | [228] |
| PT-16 | Do not make the patient header sticky when the patient was chosen from a side list | [254] |
| PT-17 | Labels with values get a colon ("UHID:") everywhere | [227] |
| PT-18 | Patient details matter most: dedicated agents on accessibility, usability, prominence | [176] |

## 9. Page anatomy and overlays

| ID | Rule | Evidence |
|---|---|---|
| PA-01 | Section bands on long grouped lists are push-up sticky headers | [196] |
| PA-02 | Every scroll container has a very subtle scroll indicator (none extra for the table) | [224] |
| PA-03 | Overlay open never scales or zooms the background | [226] |
| PA-04 | Dropdowns, menus, popovers never clipped; reposition into the viewport | [238] |
| PA-05 | No collapse toggle on the Cost Estimation rail | [240] |
| PA-06 | Remove instructional filler text the UI makes obvious | [223] |

## 10. Copy

| ID | Rule | Evidence |
|---|---|---|
| CP-01 | Never emoji icons; never em dashes in user-facing text; "-" for empty; server text cleaned with `cleanCopy` | [72]; mem: no-emoji-no-em-dash |
| CP-02 | Drop obvious labels ("Raised"), add short labels where unclear ("ID:") | [94], [181] |
| CP-03 | Context-specific empty states ("No discharges scheduled today") | [203] |
| CP-04 | 12-hour time with AM/PM everywhere | [244] |

## 11. Responsiveness and keyboard

| ID | Rule | Evidence |
|---|---|---|
| RS-01 | iPad landscape only | [104] |
| RS-02 | Sensible keyboard shortcuts and accessibility for routine work; not overpowered | [97] |
| RS-03 | Controls degrade with space (segmented -> dropdown); tables keep every column and scroll | [141], [156] |
| RS-04 | Keyboard flow in every form matches live: Tab and Enter move to the next input | [243] |
| RS-05 | Avoid heavy truncation on smaller screens | [273] |

## 12. Admission Request handoff (developer merge rules)

| ID | Rule | Evidence |
|---|---|---|
| AR-01 | New AR sections: MLC (`mlcFlag/mlcCategory/mlcNo`), Surgery request (`surgeryServiceId`, "Anesthesia Planned" from `ANAESTHESIA_TYPE`, grade, duration, high risk, special requirements), Undertaking pruned to officer (read-only logged-in user) + relative name / relation / phone | mem: admission-request-dev-handoff |
| AR-02 | Never reintroduce `undertakingAccepted/Version/Text`, `consultantAttested`, `attendantPassNo`, `idProofType/No`, `estimatedCostTotal` | mem: admission-request-dev-handoff |
| AR-03 | Cost Estimation stays a separate desk screen | mem: admission-request-dev-handoff |
| AR-04 | Drafts = server Draft status, not local autosave | mem: live-parity-plus-enhancements |
| AR-05 | AR list search is a list filter, not a patient picker (no suggestions) | owner 19-Nov (code comment) |

## 13. Misunderstandings that had to be undone (do not repeat)

- Close icon on the left / wrong variant -> bold close-square on the right, everywhere [71], [77].
- Drawer radius added -> no radius [89] then [94].
- View / New opened on the same page -> always the drawer [94].
- CTA widths did not fill the column -> equal widths filling it [125], [127].
- "Deploy" read as 8181 or GitHub -> local 8282 only [135], [151].
- Requested icon and action changes did not reach the build -> verify on the local build [135], [139], [213].
- Columns hidden at narrow widths -> never hide, scroll [156].
- Sort icon on every column -> only sortable ones [166].
- "Open" CTA made plain -> tonal with blue stroke [175], [183].
- "Raised:" label added -> removed [181].
- Status tag corners squared -> rounded pill [153].
- Sections overlapped the estimate card [172].
- Doctor-picker options invented -> live's separate fields [257].
- Bed / Consultation / Referral merged into one field -> live structure [269].
- Edit button styling not applied after first request [229].
- Status shown as a large alert -> tag [193].
- Generic "No matching results" on a contextual tab -> context-specific empty [203].
- Labelled cells made bold; headers wrapping to two lines [245], [285].
- Keyboard navigation regressed versus live in all forms [243].
- Live features dropped (AIP status filter, CE linking, policy columns, pagination range); "Drafts" misread as local autosave (mem: live-parity-plus-enhancements).

## 14. Overrides (earlier -> latest, latest is active)

| Topic | Earlier | Latest (active) |
|---|---|---|
| Deploy target | 8181 [5] | 8282 only [135], [188] |
| Usage pause threshold | 80% [43], 84% [53], 50% [57] | 35% [59] |
| Version label | sidebar or floating [63], [64] | profile dropdown bottom [66] + quiet sidebar foot [263], [277] |
| Drawer corners | radius [89] | no radius [94] |
| Status tag shape | remove corner / square [94]; mem "square corners" | rounded pill [153] |
| "Raised:" label | "Raised:" [94]; mem example "Raised: 17 Nov 26" | no "Raised" [181] |
| Short date | "17 Nov 26, 8:40 PM" (mem) | "17 Nov'26, 8:40 PM" (owner 19-Nov, `kit/utils/format.js`) |
| Age format | "22 Y, 10 M" [149] | "(F, 22y 10m)" [212]; mem |
| Card identity line | gender/age on a separate line [191] | inline "(F, 22y 10m)" after the name [212], [271] |
| Strip label | "IP No" | "Adm No" [201] |
| Strip allergy tag | shown | removed [231] |
| Open CTA | plain, no stroke [175] | tonal + blue stroke [183] |
| Estimate rail collapse | icon supplied [218] | no collapse toggle [240] |
| Doctor picker | inline dept/specialty chips [197] | live's separate Department, Specialty, Consultant inputs [257] |
| Bed / Consultation / Referral | merged field (owner's ask) | live structure [269] |
| Patient change in a form field | card converts to change [234] | input with clear cross for the Patient field [241] |
| Active Inpatients date filter | stays out | add it if it makes sense [286] |
| Logout icon | login2 [236] | logout [237] |
| Row actions layout | only one primary CTA; View inside the kebab [133], [135] | tonal eye View inline + kebab; next step leads the kebab or inline when shared (mem: table-and-drawer-principles, later) |
| Drawer width | "90 to 95%" [161]; kit README 90vw | 94vw at every depth (code) |
| Columns on narrow screens | fit via density [94] | never hide, scroll horizontally [156] |
| Overnight run | cloud [299] | local Mac (mem: ambulatory-redesign-plan) |
| Priority in the status cell | memory: line 2 text "Overdue since 20-Oct \| Routine" | its own tonal pill BESIDE the status on line 1, caption alone on line 2 (memory, later bullet; code `AdmissionRequest.jsx:621-627` uses `StatusStack tag={<PriorityTag/>}`). `aside` (line-2 text) stays in the kit for screens without a priority lookup |
| Filter tiles (Active Inpatients) | selected tile shadow + bold pointer arrow to the table, no dot [105] | tabs with counts; tile caption as tab tooltip [105] (owner's own alternative), implemented |
| Card identity layout | IPD tag on line 1, UHID / age / blood / phone on line 2, then IP No, bed, consultant [149] | inline `(F, 22y 10m)`, "Adm No", facts zone; IPD tag only when it differs from the host flow [201], [212] |

## 15. Open questions (no owner decision recorded; ask, do not guess)

| Topic | What is open | Evidence |
|---|---|---|
| Nursing risk alerts on the Admission patient card | Team questioned whether nursing risk alerts belong on Admission pages; no decision. Keep whatever Header Configuration shows | [261] |
| Allergy cell | Owner asked whether the allergy cell exists in live at all; keep it while Header Configuration enables it | [228] |
| AIP kebab order | Ours (View Timeline, ABHA, Cancel Admission) differs from live (ABHA, Move to IP Care, Cancel Admission, View Timeline); the parity rule says fix it to live order | gather-diff-lists 17.7 |
| Header wrap residual | `kit/page/page.module.css:245-256` still lets headers wrap under a 1100px table; short labels keep them on one line today | [285] |
| Lost element selections | Messages [68], [70], [81], [82], [90], [100], [106], [108], [109], [113], [114], [136]-[138], [140], [142], [146], [147], [158], [162], [164], [165], [170], [177], [182] carry only an element selection; the owner's words were cut off. If a screen looks unaddressed, ask | gather-owner-1 |



## 23-Nov-2026 (Admission final pass, PR #570)
See `form-patterns.md` for the full set. Headlines: one section order + shared sections across forms
that hand data over; segmented for 2-4 options; flags as outlined checkboxes (box left); Yes/No starts
unanswered; framed tables with auto next row; phone and currency as DS InputBox add-ons; soft clusters
for repeated input groups; lifecycle CTAs (Save draft + Confirm, then Update + Convert); cancel dialogs
md with required reason shown on the record; patient card identity line = UHID only; empty states bulk
icons; query the Tesseract MCP before any custom control.
