# Recommended (not yet owner-approved)

Everything in this file is a proposal from a PM / design / UX research / frontend review of the Admission work. None of it is an owner rule. Rules for using it:

- Presentation-only items marked **[UX call]** fall under "UX upgrades are free" (PR-10): you may build them, but report them as decisions.
- Items marked **[Ask owner]** add behaviour, data or a new shared surface: list them as open questions and build only after a yes.
- Nothing here may contradict `owner-rules-log.md`. If it ever seems to, the owner rule wins and this file is wrong.

## 1. Shared components worth building once (kit level)

| ID | Component | For | What it does | Respects | Tag |
|---|---|---|---|---|---|
| R-1 | `DocumentViewerDrawer` (kit `overlays/` or `compat/shared/`) | Patient Documents, consent, discharge summaries, prints, uploads preview | 94vw `FloatingDrawer`: left rail of documents (search, type chips, date groups as push-up sticky bands, thumbnail or icon, version tag), right viewer: PDF via the browser's own PDF rendering of the object URL (no new library), or `pdfjs-dist` (a new npm dependency, so ask) only if the owner wants page thumbnails and text search; images with fit-width / fit-page, zoom 50 to 400%, rotate, keyboard (Left / Right previous / next document, + / - zoom, 0 reset, Esc close top layer); Download and Print up front, rest in More; metadata and version history in a collapsible side panel. Keeps live's auth-header fetch and object-URL revoke (`DocumentViewerModal.jsx`), `viewerKindFor` fallbacks, loading skeleton and in-viewer error with Retry | DR-01, DR-08, AC-09, PA-02, TA-13 | [UX call] for the shell; [Ask owner] for thumbnails and annotation |
| R-2 | `PatientFinder` (search-or-register) | Registration, Appointments, OPD booking, Walk-in, Quick ER | One patient search used everywhere a desk starts with a patient: `Name (M, 45y)` then UHID and mobile per result, live's search fields and minimum length, Enter picks, "New patient" as the last result row opening the shared registration flow. Shows live's existing duplicate / existing-patient checks inline instead of after save | DR-21, PT-03, NS-02 | [UX call] when it only rearranges live calls; [Ask owner] if any new check is added |
| R-3 | `SlotPicker` | OPD booking, reschedule, OT booking, transfer | Day strip (Today, Tomorrow, next 5 days) + slots grouped Morning / Afternoon / Evening as tonal chips (available, few left, full, blocked by status tone), doctor / resource header with department and specialty; keyboard arrows across slots. Data from live's availability calls only | TB-06, RS-03, DR-22 | [UX call] |
| R-4 | `QueueBoard` | OPD queue, token display, bay / room allocation, nurse station | Board archetype with status tabs + counts, one tile per patient (`Name (M, 45y)`, token, wait time as tone-coded caption, doctor), next step inline when the tab shares it, live updates announced politely and throttled | TB-01, CE-04, AC-03, A11y | [UX call] for layout; [Ask owner] for auto-refresh intervals that live lacks |
| R-5 | `DateNavigator` | Schedules, rosters, appointments, OPD schedule | Previous / Today / Next + date range, one control, same keyboard as `DateRangeField`, remembers the last day per user via `usePersistedListState` | FL-02, FL-03 | [UX call] |
| R-6 | `StepFormShell` | Registration, OPD booking, any wizard | Generalise wave2 `RegistrationWizard` into a kit shell: read-only stepper band, per-step error counts on the stepper, first-error jump across steps, sticky summary rail (patient, visit, amount) on xl, folded into the header subtitle below lg | DR-01, DR-07, focusFirstError | [UX call] |
| R-7 | `ConfigMatrixEditor` | Token rules, quotas, roster, registration types | Rows = entities, columns = flags; toggles via `ToggleField`; a sticky "N unsaved changes" strip with Save / Discard; diff summary in the confirm dialog | PR-14, DR-11 | [UX call] |
| R-8 | `PrintMenu` (generalise `RegistrationPrintMenu`) | Every screen with more than one print | One print up front, the rest in a menu, each item named by live; Ctrl/Cmd+P prints the primary | AC-18, interaction keymap | [UX call] |

## 2. UX patterns

- **Progressive density for desks** [UX call]: drawers stay compact (DR-28); lists keep `rowHeight="md"`. For the registration clerk persona, a per-user remembered "compact rows" choice in More (same pattern as the density toggle) would show more patients at peak hour without hiding columns.
- **Recent patients in the search menu** [Ask owner]: the last 5 patients this user opened (session only, no server call), shown when the search box is focused and empty. Saves most of the re-search on a busy desk. Adds a new surface, so ask.
- **Completion banners that tell the next step** [UX call]: after registration, "Registered. Book consultation | Print slip | Back to list" using only actions live already has.
- **Same-patient continuity** [UX call]: when a desk opens a second flow for the patient already in the drawer (registration -> booking -> payment), carry the patient through `prefill` so the user never searches twice.
- **Inline reason fields** [UX call]: cancel / reschedule dialogs show live's reason list as a `SelectField` with the free-text field only when live has it; keep required / optional exactly as live.
- **Token and wait-time readability** [UX call]: token numbers in a tabular-figure style at a larger size than other cells (not bold: medium), wait time as tone-coded caption ("Waiting 25 min" warning past live's threshold if live has one).
- **Help per screen** [UX call]: the F1 help panel gets a 3-line "what this screen is for" per screen, written in the subtitle voice, plus the keyboard rows.

## 3. Performance

- Budgets per screen on 8282, measured on an iPad-class CPU throttle (4x): first list paint under 1.5 s on warm cache, drawer open under 150 ms to first frame, input response (INP) under 200 ms, no layout shift when counts or shimmer resolve.
- Keep routes lazy (already `lazy()` in `AppRoute.jsx`); split very large live components after the verbatim move (wizard steps lazy-loaded per step).
- Memoise column definitions and cell renderers (`useMemo` on columns keyed by tab and permissions); never create row action arrays inside the render of every row when they depend only on row status.
- Prefetch flows on intent (hover or focus of the row or the New CTA) as `prefetchAdmissionFlow` does; prefetch lookups once per session.
- Documents: thumbnails at a small size, viewer loads one document at a time, object URLs revoked (already live); never preload a whole folder.
- Boards with hundreds of tiles: render only visible ward / time bands (`content-visibility: auto` on band sections first; a virtual list only if that is not enough).
- Debounce server search at 250 to 300 ms with stale-answer drop (already in compat `InputSearch`); cancel in-flight list requests when the dataset key changes.

## 4. Accessibility

- Target WCAG 2.2 AA. Check tonal pills and light captions (warning-700, success-700, faded version label) for 4.5:1 text contrast; the sidebar version label is decorative-small but must still reach 4.5:1 or be `aria-hidden` with the version also in the profile menu (it is).
- Visible focus on every control including tiles and slots (`--tesseract-focus-primary`); never remove outlines.
- Target size: 44px on coarse pointers everywhere a nurse or doctor taps (tiles, slots, row actions), already `--kit-tap`.
- Live queues: announce changes politely and at most once per 10 s ("3 new patients in Waiting"); never assertive for background updates.
- Names in mixed scripts: set `lang` only when the server provides it; never transliterate.
- Zoom: layouts must work at 200% browser zoom on a 1366 screen (the container tiers already make this mostly true); add it to the test plan.
- Add `jest-axe` checks to kit component tests (ListTable, FlowDrawer, FilterPopover, PatientPickerCard, StickyPatientStrip) so regressions are caught without a browser.

## 5. Process and quality

- **Automated parity extraction** [UX call]: a script that reads a live screen with `git show` and lists column headers, menu labels, toast strings and GraphQL operation names, then greps the new view for each; turns step 1 of the conversion process into a diffable checklist.
- **Visual snapshots at the five iPad sizes** [Ask owner]: Playwright screenshots of each converted screen at 1024x768, 1133x744, 1180x820, 1366 and 1440 against UAT data, compared per build. Needs a test login on UAT, so ask.
- **Fix the kit README drift** [UX call]: FloatingDrawer 94vw at every depth, `FieldGrid` 1..4, `rowHeight` default `md`, page sizes 10/20/50, no column fold, `StatusBadge` pill, `flows/README.md` Clear rule; stale "no horizontal scroll" comments in screens.
- **Sidebar icon audit** [UX call]: the Ambulatory module icon and the "OPD Consultation" row are both `stethoscope` (`sidebarIcons.js`); SH-11 allows it only if module rail and section rows are separate scopes. Confirm with the owner or give OPD Consultation a distinct icon.
- **Header wrap guard** [UX call]: a kit test that fails when any `ListTable` header text would need two lines at 1024px (measure in jsdom with a fixed char width), enforcing TA-09 instead of relying on short labels.
