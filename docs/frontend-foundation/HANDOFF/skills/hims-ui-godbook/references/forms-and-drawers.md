# Forms and drawers

> 23-Nov-2026: the owner-approved form rules in `form-patterns.md` supersede this file where they differ
> (repeaters auto-add rows, doctor table, flag checkboxes, phone/currency add-ons, lifecycle CTAs).

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`.

## 1. Choosing the container

| Live thing | Becomes |
|---|---|
| Full-page form on its own route (`/new`, `/edit/:id`) opened from a list | `FlowDrawer` over the list, child routes `new`, `:id`, `:id/edit` via `<FlowRoute kind idParam />` (deep links keep working) |
| Full-page form with no list behind it, route must stay | `FormPage` (keep the route; sticky action bar, Save carries `data-shortcut="save"`) |
| uilibrary `Dialog` with more than one input, a table or a form | Drawer (`FormDrawer` / `FloatingDrawer` / compat `CompatDrawerShell`) |
| Destructive confirm or one trivial input | `TesseractDialog` (`DialogTitle`, `DialogContent`, `DialogActions`), error-toned primary for destructive steps |
| "Are you sure?" from a handler | `useConfirm()` -> `[confirm, confirmElement]` |
| Router-state round trip (open form B, serialise form A, navigate back, restore) | Child flow stacked over A; B's result comes back through `onDone` (`attachCreatedPolicy`, `attachCreatedEstimate`). Keep `useRouteReturnState` only as a reader for legacy callers |
| "Go to another screen to do X" (Discharge Console "Allocate one from the Bed Board") | An in-page drawer that reuses the other screen's logic and mutation (`IP/DischargeConsole/components/AllocateBedDrawer.jsx`), gated by the same feature (`FEATURE_CODES.BED_BOARD`), else live's pointer text |
| A dialog opened from many modules (new admission request from OP EMR, Quick ER, Emergency, Nursing) | ONE shared flow drawer, opened through typed openers; never a copy per module |

View, New and Edit always open in the side drawer, never on the same page.

## 2. Drawer geometry and stacking

- `FloatingDrawer` (`kit/overlays/FloatingDrawer.jsx`): flush to the top, right and bottom, full height (`100dvh`), NO corner radius, `shadow-lg`, DS scrim. Width `FLOATING_DRAWER_WIDTH = "94vw"` at >= 1024px (desktop and iPad landscape), 100vw below (`kit/overlays/floatingDrawerContext.js:11`). Narrow drawers 480px (440px below 1280). Trust the code over the kit README's older 90vw / depth table.
- Stacked child (`kit/overlays/drawerStack.js`): SAME width; the parent slides out right and stays mounted (`inert`, `aria-hidden`, state and scroll kept), the child slides in; closing the child slides the parent back and restores focus to the trigger. Background is dimmed/hidden and the motion is identical for every stacked drawer. No "Back to ..." at >= 1024; below 1024 a child shows "Back to <parent title>" (44px hit area). Covered drawers ignore Escape, scrim and cross.
- Stack max depth 3, dedupe on kind + mode + id; a duplicate open focuses the entry; nothing is discarded silently (`kit/flows/FlowProvider.jsx`).
- Layers: `KIT_Z` scrim 600, drawer 602 (+2 per depth), popover 610, confirm 640 (`kit/overlays/layers.js`). A raw Tesseract `Drawer`/`ConfirmDialog` must pass `style={{ zIndex: KIT_Z.modal }}` and `data-kit-layer="modal"`.
- Inpatient routes sit under one `FloatingDrawerScope` (`routes/AppRoute.jsx`); `FlowProvider` + `FlowHost` are mounted once there. Do the same for the new module's routes.
- Admission drawers are always compact density (`data-form-density="compact"`); the density toggle lives in More, never as a visible button.

## 3. Header grammar (left to right)

`[bold close-square] | [title] [status tag(s)] [save state]` / `[subtitle]` / `[record links]` ....... `[max 2 CTAs] [More, always last]`

- Close: ghost neutral, `kitIcon(KIT_ICONS.close, 20)` (bold close-square), `aria-label="Close"`, `aria-keyshortcuts="Escape"`, `ShortcutHint` with the Esc key cap. It is the ONLY close. No Close / Cancel buttons in drawers.
- Title = record type or mode, never the number: "New admission request" / "Admission request" / "Edit admission request"; "New admission" / "Edit admission" / "Admission"; "New Cost Estimate" / "Cost estimate".
- Status: `status`, `statusLabel`, `statusTone` on FlowDrawer -> `StatusBadge` beside the title, vertically centred on the whole header bar. A saved draft folds its time into one tag: "Draft (saved 2:43 PM)" (`kit/feedback/draftSavedLabel.js`), 12-hour with AM/PM. A second tag only when it adds information (cancelled/closed reason with tooltip). A closed / converted status is a tag, never an alert banner, and never repeated in the body.
- Subtitle: `RecordSubtitle` (`kit/feedback/RecordSubtitle.jsx`): `Name (G, age) | UHID: n | <Record label>: n [copy]`, labelled parts, empty parts dropped, no "Req No: -" placeholder before a number exists, copy button announces "Request number copied". When the drawer shows the patient card or strip, the patient parts are dropped from the subtitle (name, demographics, UHID, admission no, bed). Never a loading fragment ("...") in the subtitle.
- CTAs: at most 2 visible (`maxVisibleActions`), outline secondaries then one solid primary; extras fold into More ahead of `moreActions`; More = `[...folded, ...moreActions, density, reset]`. Header CTAs fold into a kebab below 640px. A form's own buttons portal into the header with `<FloatingDrawerActions>`.
- Primary save: `save: true` -> `data-shortcut="save"` + Ctrl/Cmd+S `ShortcutHint`. Destructive confirms never carry it.
- Live labels stay where live had them. Admission Request: new -> "Save"; saved draft -> "Save draft" + "Confirm"; published -> "Update". Patient Admission view: "Print Sticker" + More (Admission case sheet, Consent form) instead of three visible print buttons.
- Edit lives at the top of the drawer whenever editing is allowed (view mode shows Edit beside the record actions), so the user never closes and reopens in edit mode. Edit controls are tonal blue with no stroke.
- Reset: Admission Request "Clear" = `resetForm={{ onReset, label: "Clear", confirm: false }}` (live: before first save, no confirm). When a Clear sits visibly in an action bar it is a secondary CTA with no stroke in a warm (warning) tone. Default reset elsewhere is "Reset form" in More with a "Reset this form?" confirm. Patient Admission's Clear goes back, as live.
- Disabled CTAs say why: `disabledReason` -> tooltip on a focusable wrapper + `aria-describedby` ("Create estimation" before the request is saved).

## 4. Closing and unsaved changes

- Cross, scrim click and Escape go through one close request (`FloatingDrawer.jsx:278-300`). Clean -> close at once. Dirty (`dirty` prop or a child calling `useFloatingDrawerDirty(true)`) -> `useConfirm`: title "Discard changes?", body "Are you sure you want to close? The details you entered won't be saved.", buttons "Discard" (error tone) / "Keep editing". `DISCARD_CONFIRM` holds the default; `discardConfirm` overrides with translated strings.
- Forms that matter beyond the drawer also declare `useUnsavedChanges({ dirty, label: "Patient Admission" })` so sidebar, quick links and module switch ask too.
- `DateField` / `TimeField` call `noteUserEdit()`; any control that changes the form from a callback (drag, raw picker) must call `noteUserEdit()` from `@navigation/useFormGuard`.
- Escape closes only the top layer: an open menu, list or dialog above the drawer takes it first.

## 5. After save

- Depth 0: `flow.done(result, { stay: true })`: the drawer stays on the saved record in view mode with a `CompletionBanner` (what happened, next steps, "Back to <source>" when opened from elsewhere).
- Child: `flow.done(result)` closes it; the parent's `onDone` receives the result and `result.announce` is read out ("Policy attached").
- Where live closed after confirm (Patient Admission Confirm), close back to where it was opened.
- A reload after save is silent (no spinner on Refresh).

## 6. Body grammar (top to bottom)

1. `notice` (array, side by side when room): unsaved-draft notice as a full-width sticky strip glued under the header (icon `essential/danger`, same treatment as the patient strip), read-only reason, closed reason. `draftRestore` is an info Alert with Restore / Discard, never in the header.
2. Patient block: `PatientPickerCard` (see `patient-context.md`). No "Demographic Details" section.
3. `SectionCardForm` > `FormSection title icon columns` (`kit/form/FormSection.jsx`): DS SectionCard in the section shade (soft glow top-left, no header divider, neutral soft stroke, icon chip), Tesseract icon per section (centralise them, e.g. `IP/PatientAdmission/utils/admissionSectionIcons.js`), `collapsible`, `actions`, `footer`.
4. Body root carries `data-field-flow=""` and a `data-<x>-drawer` hook used by first-error focus.

Section structure follows LIVE: same sections, same fields, same order of entry. Do not merge live fields into one (the Bed / Consultation / Referral merge was reverted). Port incoming live fields (e.g. AR #532: Expected Time, Est. LOS, ICU required, Life threatening, Carry forward clinical, MLC, Surgery Request, Undertaking / Relative) into the kit layout.

## 7. Fields (uilibrary -> kit, contracts kept)

| uilibrary | Kit | Contract |
|---|---|---|
| `Label` + `Input` / `TextArea` | `TextField` / `TextAreaField` | `onChange(nativeEvent)`, `name` reaches `e.target.name`; `allow` numeric/alpha/alphanumeric; `unit`; `type` never date/time; read-only provenance fields `readOnly tabIndex={-1}` |
| `Select` | `SelectField` | `onChange({ target: { name, value } })`; `returnFullObject` default true (pass `false` to keep live's value mode); `searchable` auto past 5 options; `loading` with "Loading..." placeholder while lookups load |
| `MultiSelect` | `MultiSelectField` | value = option array; sticky "Clear all" in the menu |
| `DateInput` | `DateField` | `onDateChange("yyyy-MM-ddTHH:mm:ss")`, `disabled={{ before, after }}`; live `defaultNow` -> set the initial value on open (`toLocalIso(new Date())`, new records only) |
| `Time` | `TimeField` (`"HH:mm:ss"`, shown 12h) or compat `Time` (`"HH:mm"`) | |
| `CheckBox` / `RadioButton` | `CheckboxField` / `RadioField`; on/off settings `ToggleField`; Yes/No `SegmentedControl` | |
| `InputSearch` (server search) | compat `InputSearch` inside kit `Field` (AR `SearchField` part): 300ms debounce, min length, stale-answer drop, Enter selects then advances, `fitContent` wide list, `SuggestionLine` rows; `size="lg"` when mixed with kit fields | |
| Dialog picker trigger | `PickerField` (dotted, blue-tinted field-shaped trigger with change / clear) | `RequestedBedField`, PA Bed |
| Repeater rows | framed table, auto next row when the last row gets a value; Remove from two rows (see form-patterns.md 4); only the doctor table keeps an "Add doctor" bar | locked in View |
| Upload | compat `DocumentUpload`: Empty / Attached / Error / Disabled; "Upload file" (row) or "Drop file or browse" (block); allowed types and size behind an info tooltip; preview in `FormDrawer size="xl"`; remove = close-square | rules `uploadRulesLocal.js` pinned by a parity test |
| Duration | compat `DurationInput` (number + unit in one shell) | |
| Money | `AdvancePaymentRow`, `amountInWordsInr`, `formatInrWithSymbol`, branch currency symbol | per-row error under Amount |
| Coloured Tailwind info boxes | `IP/shared/TonalInfoBox.jsx` | |
| Read-only values | `ValueGrid` / `ValueItem` (empty shows "-"), `SectionBand` | |

- No native date, time, checkbox or radio inputs anywhere (`src/test/noNativeControls.test.js`).
- One look for every field: `--kit-control-h` 36px (40px on a coarse pointer), 14px value, 12px side padding; label 14px medium slate-700; screens never set field sizes. In a grid that mixes kit fields with compat `InputSearch` / `DurationInput`, pass `size="lg"` and check the rows line up.
- `FieldGrid columns` 1..4, container-sized (>= 1000: 4, 760-999: 3, 480-759: 2, < 480: 1); a wide drawer form uses 4 (AR), denser record forms 3 (PA). `full` / `span` on children. Rows align to the top so an error never moves neighbours.
- Doctor selection (23-Nov-2026): the consultant table (`AdmissionConsultantDoctorTable`) on both Request and Admission; the list opens on focus; a pick fills department and specialty; no meta line under the picked doctor. Never invent chips or options in a picker.
- Patient results show `Name (M, 45y)` then UHID and other identifiers (`SuggestionLine`).
- Field-level wait reasons: `WaitReasonTip` ("Select department first").

## 8. Validation and errors

- `required` draws only the red asterisk; validation stays in the controller (live `FIELD_MESSAGES`, `IP/shared/utils/fieldValidation.js`), messages unchanged.
- `error` (string) turns the control red and shows under the input; `Field` clones `aria-describedby` and `aria-invalid` onto the child.
- Composite errors (patient picked but missing gender) show under the card (`cardError`); "Select a patient" shows on the search.
- First-error focus after a failed save: `focusFirstError(root)` (`kit/form/focusFirstError.js`) or `useErrorFocus(errors, submitCount, { root })`; it scrolls (smooth only without reduced motion), focuses, and announces "{n} fields need attention. First: {label}". Non-native widgets mark `data-error-anchor`.

## 9. Keyboard in forms

- Tab and Enter move focus to the next input, exactly as live, in EVERY form (`kit/keyboard/fieldFlow.js`; body `data-field-flow`). Read-only fields are skipped; date/time/picker triggers count as fields; `data-enter="submit"` opts a field into submit-on-Enter.
- Ctrl/Cmd+S saves in the topmost layer only.

## 10. View mode and loading

- View: `<fieldset disabled={isViewOnly}>` with the kit disabled look (page surface, readable tertiary value, not-allowed cursor), never `opacity-70`; or a dedicated read-only view where live had one (`AdmissionReadOnlyView.jsx` + `buildAdmissionViewSections.js`). Patient card disabled (read-only) in View, changeable in New / Draft.
- A missing privilege opens the form read-only with a reason (`resolveMode`); the opener is never removed.
- Loading a record: `FormSectionsSkeleton` with the real section titles and icons, never a spinner.

## 11. Specific Admission decisions to reuse

- Cost Estimate action bar: no patient name; estimate total far left, Update far right, Clear optional; nothing may overlap the floating estimate card.
- Cost Estimation editor patient header is NOT sticky when the patient was chosen from the rail (the rail already shows who is selected).
- Confirm dialogs that name a patient and bed are wide enough to show the full name, details and bed number; the avatar never blends with the background.
- "Open IP EMR chart" opens in a side drawer structured like the TatvaPractice EMR chart (section side nav, top bar), structure only.
- Change-patient step: Cancel vertically centred with the search; hint in an info affordance; a back arrow beside the "Change patient" heading does the same as Cancel.
