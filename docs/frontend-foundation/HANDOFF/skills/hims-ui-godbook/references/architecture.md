# Architecture and code quality

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`. Build it as a lead senior frontend engineer would: shared components, professional folders, scalable, responsive.

## 1. Monolith -> view / controller / helpers / parts

Live screens are 500-6000 line components with state, effects, calls, columns, JSX and Tailwind together. The split:

| Piece | Holds | Rule |
|---|---|---|
| `use<X>Controller.js` | every state, effect, network call, router use, toast, handler, payload builder | Moved VERBATIM from live: same statement order, same hook order, same dependency arrays, eslint-disable lines included. Header JSDoc: "Logic moved VERBATIM from <File>.jsx (HEAD) ... HEAD lines a-b / c-d ... Same statement order, same dependency arrays ... Do not edit behaviour here." |
| `<x>Helpers.js` / `<x>Constants.js` | pure functions: parsing, validation, payload building, mappers, row factories, tab resolvers | Moved verbatim; one export block; unit-tested |
| `<X>Parts.jsx` | small presentational sub-pieces (`SearchField`, `DocRow`, `ProcRow`, `RequestedBedField`, `FormActionBar`) | No state beyond local UI |
| `<X>.jsx` (keeps the live name) | the view: JSX + view-only derivations (labels, which CTA shows) | Imports the controller; header documents header, body order, actions per mode |

Never edit behaviour while moving. Change presentation in the view only.

Before -> after sizes: AR form 5,502 -> view 1,260 + controller 2,525 + helpers 1,497 + parts 443; PA form 5,987 -> view 1,129 + controller 3,443 + helpers 1,316 + parts; Cost Estimation 3,526 -> screen 106 + controller 158 + `form/` hooks and sections + `screen/EstimateRail.jsx`; AR list 1,263 -> view 1,153 + controller 1,131 + constants 166.

Examples: `IP/AdmissionRequest/components/useAdmissionRequestNewController.js:1-11`, `admissionRequestNewHelpers.js:1-8`, `AdmissionRequestNewParts.jsx:1-15`, `IP/PatientAdmission/components/usePatientAdmissionNewController.js:1-15`, `kit/compat/shared/BedSelectionDialog.jsx:1-18` + `useBedSelectionController.js` + `bedSelectionHelpers.js`.

## 2. Target folder layout (`features/Inpatient/README.md` is the contract)

```
features/<Module>/<Feature>/
  screen/      <Feature>Screen.jsx (list / workbench) + use<Feature>Controller.js
  form/        <Feature>Form.jsx, sections/, parts/, hooks/, model/
  data/        services, graphql documents (unchanged from live)
  print/
  index.js     the only cross-feature import surface
features/<Module>/shared/   flows/, lifecycles/, cross-feature components (never imports a feature)
```

- Naming: the form is `<Feature>Form`, never `<Feature>New` ("New is a mode"); the page is `<Feature>Screen`; pure modules named for what they return.
- Size limits (`eslint.config.js` max-lines warn): view `.jsx` 300 lines, hook/module `.js` 400 lines. Split along the layout, never mid-function.
- Import boundaries: cross-feature only via `index.js`; `shared/` never imports a feature; other modules open forms only through `shared/flows` openers; UI only from the kit and Tesseract.
- Move a file only when already editing it (no churn moves). Admission Request and Patient Admission still sit in `components/` with `New` names (moved-verbatim stage); Cost Estimation shows the target (`form/`, `screen/`). Start new module work directly in the target layout.

## 3. Shared flows

Model: `IP/shared/flows/`.

| File | Role |
|---|---|
| `admissionFlows.js` | Flow registry per kind (`admissionRequest`, `patientAdmission`, `patientPolicy`, `costEstimate`, `transactionLog`): `load`, `routeFor`, `toLegacyState` / `fromLegacyState`, `resolveMode` (privilege downgrade to view with a reason; never hides the opener), `title`. `ADMISSION_FLOW_SOURCES` lists opener kinds (list, route, opEmr, quickEr, emergency, registration, nursingTransfer, bedBoard, documentScan, ...) |
| `flowFlags.js` | `FLOW_FLAGS` per kind; a kind that is off falls back to navigate with router state (rollout switch) |
| `useAdmissionFlows.js` | Typed openers `openAdmissionRequest`, `openPatientAdmission`, `openPatientPolicy`, `openCostEstimate`, `openTransactionLog`, `prefetchAdmissionFlow`; each takes `{ mode, id, record, patient, prefill, source: { kind }, onDone, onClose }` |
| `routeReturnState.js` | Reads live's router-state round trip for legacy callers; applies once (WeakSet) |
| `index.js` | Public surface |

- App-wide registry `flows/radtFlows.js`; `FlowProvider` + `FlowHost` mounted once in `routes/AppRoute.jsx`; Inpatient routes wrapped in `FloatingDrawerScope`. A remote mount (e.g. `PatientPolicyDetails/remote.jsx` in RCM/SCM) mounts its own `FlowProvider`, `TesseractThemeProvider` and stylesheet.
- Screens never call `flows.open` with a raw kind; they use typed openers.
- Deep links: `recordLink(kind, id, extra, resolve)` (`IP/shared/recordLinks.js`) for `new`, `:id`, `:id/edit`.
- For a new module: create `features/<Module>/shared/flows/` with its own registry, flags and openers, registered in `flows/radtFlows.js`.

## 4. Lifecycles and drafts

- `kit/lifecycle/defineLifecycle.js` + `IP/shared/lifecycles/{admissionRequest,patientAdmission,inpatientStay,discharge}.js`: one table per record type for state word + tone, the "why waiting" caption ("Overdue since 12-Nov", "Bed not assigned"), and the next step. One word per state everywhere (Draft, Approved, Converted, Admitted, Cancelled). Add a state to the table, never to a screen.
- Drafts = the server Draft status (a Drafts tab), not local autosave. Local unsaved work is a separate "Not saved yet" strip with Resume / Discard (`IP/shared/admissionDrafts.js`, `useAdmissionRequestDrafts.js`).

## 5. Kit usage rules

- Import only from `@tesseract-kit` (Vite alias for `src/tesseract-kit`, also in vitest) and `@dhspl-tatvacare/tesseract-ui`.
- The kit holds no data: screens pass data in and receive events back.
- Prefer a kit component; if the kit lacks one, compose from Tesseract primitives inside the kit (reusable), never per screen.
- Compat siblings (`kit/compat/inpatient/*`, `kit/compat/shared/*`, `kit/compat/banner/*`) keep the legacy default export, names and props, so a screen switches by changing only its import path. Legacy files stay untouched because other modules still import them.
- Scaffold choice: list/queue/register -> `ListPage`; record page from a list -> `DetailPage`; full-page form on its own route -> `FormPage`; one patient's chart -> `PatientWorkspace`; form over a list -> `FormDrawer` / `FlowDrawer`; destructive confirm -> `TesseractDialog`; handler confirm -> `useConfirm`; multi-panel shell -> `PaneFill`.
- Mechanical map uilibrary -> kit: see `forms-and-drawers.md` section 7; `Table` -> `ListTable` + `fromLegacyColumns`; `Pagination` -> `ListPagination` (1-based, same `onPageChange`); `Dialog` -> `TesseractDialog` (drop-in import aliases); `SkeletonLoader` / `LoadingSpinner` -> `ListTable loading` / `Skeleton`; `DateFormat` -> `formatDate`, `formatDateTime`; `Tab` -> Tesseract `Tabs` or `PageTabs`.
- Gotchas: icon slots take nodes; `InputBox` spreads `name`; `DataTable` story-only props (`dataMode`, `showStatus`, `showActions`) are not real; Menu molecule parts are not exported (use seamless `Dropdown`); DatePicker trigger shows `en-IN` text; memoise values passed to a raw `DatePicker`; `TabsTrigger` takes `leftIcon`, `tag`, `tagTone`.
- Known kit README drift (trust the code): FloatingDrawer is 94vw at every depth (README says 90/84/78); `FieldGrid` allows 1..4 columns (README says 1..3); `ListTable rowHeight` default is `"md"` (README says `"sm"`); page sizes are 10/20/50 (README says 10/20/30/50); columns are never folded (README "Column priority and fold" is stale); `StatusBadge` is a pill (old comment says 4px tag).

## 6. Code quality

- Every change at component level, reaching every similar screen.
- No duplicated drawers: one shared flow per form, opened from every entry point.
- No new gates, no hidden buttons, no dropped options.
- Keep request variables byte-identical; keep lookups from services, never hard-coded ids.
- Minimal, optimised code; fast render and animation; mount heavy panels only while open.
- Comments explain WHY and cite live line ranges or owner rules; stale comments (e.g. "no horizontal scroll") are fixed when touched.
- Shell code (auth-frontend) follows the same rules: translated aria labels, tooltips, Escape and focus return on menus, `useOutsideClick` with `enabled`, i18n keys in every locale.
