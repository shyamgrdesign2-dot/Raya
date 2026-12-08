---
name: hims-ui-godbook
description: The HIMS UI godbook. Use when redesigning, upgrading, re-skinning or auditing ANY HIMS / RADT screen or module (Ambulatory, Nursing, Surgical Suite, Emergency, Day Care, OT, Registration, Appointments, OPD, and the rest) on the Tesseract design system and the radt tesseract-kit, with full live UAT parity. It is the conversion formula that took the live UAT Admission module (origin/tatvacare-hmis-v3) to the redesigned Admission (branch admission-ui-uat-ready). Covers page archetypes, table, filter, drawer, form and patient-card rules, owner rules, parity and backend rules, tests and the 8282 deploy, plus how to plan a new module (personas, hospital scenarios, per-screen spec, definition of done) and a separate list of not-yet-approved recommendations. Trigger on "redesign <module>", "apply the Admission pattern", "godbook", "Tesseract conversion", "live parity", or any list, drawer, form or board work in HIMS-Frontend.
---

# HIMS UI godbook

Admission (Admission Request, Patient Admission, Active Inpatients, Bed Board, Discharge Console, Patient Policy, Cost Estimation, Transaction Log) was rebuilt first, as the base pattern for every other HIMS module. This skill is that formula: live UAT screen in, redesigned screen out, same behaviour. Apply the rules as they are to the next module (Ambulatory first). Where Admission set no precedent (wizards, calendars, document viewers), follow `references/applying-to-a-new-module.md` section 6 and report the choice. When this file and a reference disagree, the reference with file evidence wins; when two owner rules disagree, the later one wins (see `references/owner-rules-log.md`). Ideas in `references/recommendations.md` are NOT owner-approved: never ship them silently.

Why it exists (owner, team call [261]): the old UI was complex, counts were hidden, tables were unstructured, and users kept searching. The redesign makes state, counts and the next step visible at a glance without removing anything.

## Where things are

- Worktree (Ambulatory): `/Users/shyamsundar/Documents/gen-hims-v3-ambulatory-ui`, branch `ambulatory-ui-uat-ready` (cut from `admission-ui-uat-ready`; the kit, header and sidebar exist only there).
- Frontend: `HIMS-Frontend/radt-frontend/src` (`features/<Module>/*`, `tesseract-kit/*`, `layouts/Dashboard/Sidebar*`). Shell: `HIMS-Frontend/auth-frontend/src` (Navbar, header).
- LIVE UAT code: git ref `origin/tatvacare-hmis-v3`. Read it with `git -C <worktree> show origin/tatvacare-hmis-v3:<path>`; diff with `git -C <worktree> diff origin/tatvacare-hmis-v3 -- <path>`.
- Live UAT app: hmis-v3.tatvacare.in (read-only testing, never save real data).
- Kit contract: `HIMS-Frontend/radt-frontend/src/tesseract-kit/README.md` (+ `overlays/README.md`, `flows/README.md`, `keyboard/README.md`, `pickers/README.md`, `table/README.md`). Architecture contract: `features/Inpatient/README.md`.
- Owner memory: `/Users/shyamsundar/.claude/projects/-Users-shyamsundar-Documents-gen-hims-v3/memory/*.md`. PR handoff example: `/Users/shyamsundar/admission-ui-uat-pr.md`.
- Before building anything, inventory what already exists in the kit: `tesseract-kit/compat/wave2/` already holds Tesseract siblings for Ambulatory and ER pieces (`RegistrationWizard`, `RegistrationStepper`, `RegistrationHeader/Footer`, `AsyncSearchField`, `AddressMasterFields`, `NativeTimeField`, `RowActionsMenu`, `RichTextEditor`, `ErDoctorPicker`), and `compat/shared/` holds the Patient Feedback dialog pieces. Reuse or finish them; never build a second copy.
- References for inspiration only (V3 behaviour always wins): TP HIMS prototype `/Users/shyamsundar/Documents/TP_Hims` (UI architecture), TatvaPractice EMR / Pm-Doctor-Portal (OPD consultation, booking, documents). Admission patterns beat both.
- Paths below are relative to `HIMS-Frontend/radt-frontend/src/` unless absolute. `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`.

## Design judgement (read first)

The owner judges screens by questions: what is the user here to do, does the data get the space, is there one clear next step, does the container fit the task, does the control fit the choice, does back return where I came from with my filters. `references/design-judgement.md` turns their examples into those questions. Apply them to every screen, drawer and form, named or not, and record any choice they lead you to.

## The principles (non-negotiable)

1. **North star: simple and self-explanatory.** Users do this all day. Every record shows what it is, what state it is in and what to do next. Simplify through hierarchy, defaults, grouping, labels and progressive disclosure, never by removing a capability or adding a blocking gate. Common actions are one click or one key away.
2. **Live parity is the floor.** Every live UAT tab, filter, column, row action (item, condition, order, wording), export format, dialog, toast, permission check, lookup, validation message and payload key stays. Relocating is fine; dropping is not. No new data fields or options that live lacks.
3. **UX upgrades are free.** Presentation, layout, keyboard, accessibility, empty/loading/error states and micro-interactions are ours to decide. Decide, implement, and report what you decided; do not ask.
4. **Config is honoured.** Every master, configuration, lookup, enable/disable flag, required flag, limit, numbering, permission and print format that affects what a screen shows or allows works exactly as live. Purely visual config (positions, zones, colours, styles) is ignored, as with the Patient Header Configuration (show/hide only).
5. **Backend intact.** Frontend only by default. Same routes, URLs, services, GraphQL documents, variables and save payloads as live. A backend need is flagged; a small, additive, filter-level change is allowed only when it is optional and the frontend falls back (`src/utils/graphqlSchemaFallback.js`) so either side can deploy first.
6. **Kit and Tesseract only, tokens only.** `@tesseract-kit` + `@dhspl-tatvacare/tesseract-ui`. No uilibrary, Tailwind, MUI, antd, lucide, hex or rgb in redesigned code. CSS Modules + `data-*` attributes.
7. **Component level, every time.** A fix lands in the kit component and reaches every similar screen, never only the screenshotted one.
8. **Copy rules.** No emoji. No em dashes in any user-facing string. `-` for an empty value. 12-hour time with AM/PM. Patient as `Name (M, 45y)`. Labels with values take a colon (`UHID:`).
9. **Deploy means local 8282.** Never push, open a PR or touch GitHub unless the owner says "GitHub".

## The conversion process (per screen)

Run it per screen, in this order. Do not skip steps 0 and 1.

0. **Plan the module once, then each screen.** Inventory the module's routes and screens, map each to an archetype, write personas and real usage scenarios, and fill one screen spec per screen (template and personas in `references/applying-to-a-new-module.md`).
1. **Audit live.** Read the live file(s) top to bottom from `origin/tatvacare-hmis-v3`. Also open the screen on live UAT. Write the parity checklist (template in `references/parity-and-backend.md`): routes, tabs and their server mapping, search fields and placeholder, every filter field, every column, every row action with its condition and order, header CTAs, exports and formats, dialogs, toasts (exact text), permission and feature gates (`hasPrivilege`, `FeatureAccessGate`), lookups used, validations, request variables and save payload keys, page size, sort, row click, router-state round trips.
2. **Freeze behaviour, then split.** Move every piece of state, effect, handler, payload builder and toast VERBATIM (same statement order, hook order, dependency arrays) into `use<X>Controller.js`; pure functions VERBATIM into `<x>Helpers.js` / `<x>Constants.js`; small presentational pieces into `<X>Parts.jsx`. The file keeping the live name becomes the view. JSDoc on each moved file names the live line ranges and says "Do not edit behaviour here". See `references/architecture.md`.
3. **Map to an archetype** (below) and pick the kit scaffold.
4. **Re-skin the view only** with the kit. Apply `references/page-anatomy.md`, `tables.md`, `form-patterns.md` (owner-approved form rules, 23-Nov-2026, read FIRST for any form), `forms-and-drawers.md`, `patient-context.md`, `visual-language.md`, `interaction-accessibility.md`.
5. **Wire flows.** A form opened from a list becomes a flow drawer over the list (registered flow kind, `FlowRoute` child routes `new`, `:id`, `:id/edit`, typed opener). Router-state hand-backs become child flows whose `onDone` returns the result.
6. **Verify.** Re-run the parity checklist against the new view, write the tests (`references/testing-and-release.md`), run `npx vitest run src/tesseract-kit` and the screen tests, build, deploy to 8282, click through at 1440, 1366, 1180x820, 1133x744 and 1024x768 against UAT data (read-only), and confirm every owner rule visibly in the preview before reporting done.

## Page archetypes

| Archetype | Live examples | Scaffold | Anatomy (top to bottom) |
|---|---|---|---|
| **List page** (register, queue, worklist with tabs) | Admission Request list, Active Inpatients, Patient Policy worklist | `ListPage` (`kit/page/ListPage.jsx`) | Hero banner (title = live name, 3-4 word purpose subtitle, one solid "New <Object>" primary with `shortcut: "new"`, Export as secondary, rest in More) > white card over banner > line `Tabs` with icon + count tag > one-line toolbar (search left max 350px, date range control, Filters button with count, tonal refresh far right) > `ActiveFilterBar` > `ListTable` (only rows scroll, sticky header, sticky Actions) > `ListPagination` pinned at card bottom > drawers as children |
| **Form drawer** (create / view / edit) | AR form, PA form, Policy form, Cost Estimate | `FlowDrawer` over `FloatingDrawer` (`kit/flows/FlowDrawer.jsx`) | 94vw flush-right, full-height, square corners > header: bold close-square, divider, title (record type / mode) + status tag + save state, subtitle (labelled parts, copyable number), max 2 CTAs, More last > sticky notices (draft strip, read-only reason) > `PatientPickerCard` / ID card + `StickyPatientStrip` > `SectionCardForm` of `FormSection`s with `FieldGrid` > repeaters with one `RepeaterAddBar` |
| **Board** (spatial grid of tiles + queue) | Bed Board | `PaneFill` + `ListToolbar` + tile grid | Banner (subtitle carries live facts e.g. "12 of 40 free") > queue card (own tabs with counts) beside board card > status tabs with counts + More overflow > toolbar (search, unit dropdown, FilterPopover live-apply, grid/list `SegmentedControl`) > `ActiveFilterBar` > ward `SectionBand`s as push-up sticky headers > tiles with working kebabs; drag to allocate with fast edge auto-scroll |
| **Worklist / console** (two queues or split view) | Discharge Console | `PaneFill` + `PaneFill.Row` of two `ListTable fill` panels | Banner > lg and up: two panels side by side, each with icon, title, count, own search, toolbar, fill table > below lg (iPad 1024): one `ListPage` with two tabs > next-step row action + labelled secondary (Print Slip) > in-page action drawers (Allocate bed) instead of sending the user elsewhere |
| **Workbench** (rail + editor) | Cost Estimation | `PaneFill.Row`: rail + editor | Banner with the primary CTA (moved out of the rail head) > rail: heading + count, search + Filters, `ActiveFilterBar`, skeleton cards, selected card raised, compact pager; NO collapse toggle > editor (same form as the flow drawer) > floating total card never overlapped |
| **Detail / viewer** (one record, read-mostly) | AR View, PA View, Transaction Log, Policy view | `FlowDrawer` in view mode, or `PaneFill` + `PageHeader onBack` | Header with status tag (never repeated as an alert), Edit at the top whenever editing is allowed, at most one print up front and the rest in More > ID card + sticky strip > read-only sections (`ValueGrid`, `fieldset disabled` or a dedicated read-only view; a lone empty repeater row reads "none") > no add bars in View |
| **Config / master screen** | (Ambulatory: Registration Configuration, duty roster, quotas) | `ListPage` for the record list + `FormDrawer` / `FlowDrawer` for create/edit | Same list anatomy; toggles via `ToggleField`; every enable/disable/required/limit flag behaves exactly as live; config changes reflect in dependent screens |
| *Multi-step form / wizard* (derived) | (Patient Registration, OPD Consultation booking) | Existing `compat/wave2/RegistrationWizard` + `FlowDrawer` or `FormPage` | Live's steps, order and gating kept; read-only stepper band; one scrolling `data-field-flow` body; patient card at the top once picked; first-error focus jumps across steps |
| *Calendar / schedule board* (derived) | (Appointment Scheduling, Doctor Roster, OPD Schedule Board, Bay Management) | `PaneFill` + board rules | Board anatomy: banner, date navigator + toolbar, sticky time / resource headers (both axes), tiles with working kebabs, slot drawers instead of dialogs |
| *Document viewer* (derived) | (Patient Documents, prints, consent) | `FloatingDrawer` (94vw) | List or rail of documents left, viewer right; live's fetch and download logic kept verbatim |

Rows in *italics* are derived from the owner rules, not yet reviewed by the owner: details in `references/applying-to-a-new-module.md` section 6. Full anatomy, sticky regions and per-element rules: `references/page-anatomy.md`. Worked before/after per screen: `references/conversion-examples.md`.

## Short checklist (run before saying "done")

- [ ] Parity checklist from live fully ticked: nothing dropped, nothing invented, payload byte-identical.
- [ ] Controller/helpers moved verbatim; view under 300 lines, hooks under 400 (`eslint.config.js` max-lines).
- [ ] Banner: live title, 3-4 word subtitle (no counts), one solid primary "New <Object>", Export secondary, `disabledReason` on gated CTAs.
- [ ] Tabs: line variant, icon, count on every tab including Drafts and 0, shimmer in the badge while loading.
- [ ] Toolbar: search left, date range its own control (never a chip), Filters panel with live fields, tonal refresh with tooltip; no Reset buttons; `ActiveFilterBar` with Clear all.
- [ ] Table: every column at every width (horizontal scroll), one-line headers, no bold, `PatientCell` with `(M, 45y)` and `UHID:`, labelled pairs via `LabeledStack`, pills via `StatusBadge`/`PriorityTag`, blue links without underline, eye View + vertical kebab with exactly live's items, Cancel red last, header "Actions".
- [ ] Pager: 10/20/50 per user (or live's fixed size), hidden page buttons on one page, nothing on zero.
- [ ] Drawer: flush right, square, 94vw, close-square first, one close, "Discard changes?" when dirty, max 2 CTAs + More last, title by mode, status tag beside title, never a second status alert.
- [ ] Forms: kit fields only, no native date/time/checkbox/radio, Enter moves to the next field, first-error focus, `required` + `error` under the input, live field structure (e.g. separate Department / Specialty / Consultant).
- [ ] Patient: ID card + separate sticky strip, short format, Header Configuration show/hide only, no patient parts repeated in the drawer subtitle when the card shows.
- [ ] Copy: no emoji, no em dashes, `useT()` on every static string, 12-hour time, colon labels.
- [ ] Keyboard: `/`, `N`, arrows, Enter, `.`, Ctrl/Cmd+S, Ctrl/Cmd+Enter, Esc top layer only; every icon-only control has an `IconTip`.
- [ ] iPad landscape (1024x768, 1133x744, 1180x820) and 1366/1440 checked; no clipped menus; no glitching overlays.
- [ ] Tests green (`kitRules`, `noNativeControls`, screen parity tests), build passes, deployed to 8282, every owner rule visible in the preview.
- [ ] Screen spec filled and every scenario in it walked on the preview (peak hour, walk-in, emergency, iPad); open questions listed for the owner, not guessed. Full definition of done: `references/applying-to-a-new-module.md` section 8.

## References

- `references/design-judgement.md`: how to think about a screen (job first, space budget, one next step, container follows task, controls by choice shape, navigation and state, real states, reuse). Read before any redesign.
- `references/page-anatomy.md`: hero banner, tabs, toolbar, filters, applied-filter bar, sticky regions, shell header and sidebar.
- `references/tables.md`: columns, headers, cells, dates, tags, row actions, pagination, loading/empty/error.
- `references/form-patterns.md`: the owner-approved form rules from the final Admission pass (section order and shared sections, control choice, repeaters, density, lifecycle CTAs, cancel dialogs, patient card facts). Supersedes forms-and-drawers.md where they differ.
- `references/forms-and-drawers.md`: FlowDrawer/FloatingDrawer geometry, header grammar, CTAs, stacking, dirty close, form body, fields, repeaters, uploads, errors, view mode.
- `references/patient-context.md`: ID card, sticky strip, `PatientPickerCard`, short format, avatar, Header Configuration.
- `references/visual-language.md`: tokens, typography, colour meaning, status tones, icons, copy rules.
- `references/interaction-accessibility.md`: keyboard map, focus, aria, announcements, disabled reasons, iPad landscape, small/large screens, loading/empty/error.
- `references/architecture.md`: folder layout, view/controller/helpers/parts split, flows, lifecycles, kit usage, code quality.
- `references/parity-and-backend.md`: auditing live, parity checklist template, config/lookup/permission parity, graphqlSchemaFallback, payload identity, never-remove list.
- `references/testing-and-release.md`: tests, guard tests, build, 8282 deploy, merging live, readiness, GitHub rule.
- `references/conversion-examples.md`: concrete before -> after from Admission with file refs.
- `references/owner-rules-log.md`: every owner rule with evidence; latest wins; open questions.
- `references/applying-to-a-new-module.md`: module inventory (Ambulatory map), personas, hospital scenarios, per-screen spec template, decision rules, derived archetypes, agent pipeline, definition of done.
- `references/recommendations.md`: Recommended (not yet owner-approved): shared components (document viewer, slot picker, queue board), UX patterns, performance, accessibility.
- `references/module-learnings.md`: what each module after Admission taught (Ambulatory) and the derived clinical form / flowsheet / scored-scale / checklist rules for Nursing. Read before planning a new module.
