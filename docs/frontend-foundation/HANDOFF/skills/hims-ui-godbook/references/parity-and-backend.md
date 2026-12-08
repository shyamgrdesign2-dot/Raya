# Live parity, config and backend

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `IP/` = `features/Inpatient/`. Worktree `W=/Users/shyamsundar/Documents/gen-hims-v3-ambulatory-ui`.

Owner (20-Nov-2026): "Whatever is there in UAT live, I want all the features. Apart from that, any enhancement you want to do, you can do it." Losing live features is the real risk. Presentation choices are delegated.

## 1. How to audit live

1. Find the live screen: route in `git -C $W show origin/tatvacare-hmis-v3:HIMS-Frontend/radt-frontend/src/routes/AppRoute.jsx` (and the module's route files). Confirm which component is ROUTED; unrouted legacy files are not the live screen (e.g. `IP/PatientPolicyDetails/components/PatientPolicyDetails.jsx` is unrouted; live routes `workspace/PatientPolicyWorkspace.jsx`).
2. Read the live file(s) completely: `git -C $W show origin/tatvacare-hmis-v3:<path>`. Note line numbers; they go into the controller JSDoc.
3. Check what changed upstream since our branch: `git -C $W log origin/tatvacare-hmis-v3..HEAD` (ours) and `git -C $W log HEAD..origin/tatvacare-hmis-v3 -- <path>` (incoming live work to merge).
4. Open the screen on live UAT (hmis-v3.tatvacare.in) read-only and click every tab, filter, menu and dialog. Nothing saved.
5. Fill the parity checklist below. Keep it next to the work and tick it again after the rebuild.

## 2. Parity checklist template (per screen)

```
Screen: <name>   Live file(s): <path:lines>   Route(s): <paths>
[ ] Tabs: <label -> server args / status lookup code>, order, default tab
[ ] Search: placeholder "<exact>", fields searched, debounce, side effects (e.g. clears dates)
[ ] Date filter: field, default window, validation
[ ] Filters panel: <every field, option source service, single/multi>
[ ] Columns: <every column and every value shown in it>
[ ] Row actions: <item | condition | order | live wording | confirm? | payload>
[ ] Row click: <what it opens>
[ ] Header CTAs: <label | privilege>
[ ] Export: <formats | columns (e.g. AR EXPORT_COLUMNS 30 columns) | scope (page / all filtered)>
[ ] Dialogs: <title | fields | required | payload>
[ ] Toasts: <exact texts>
[ ] Permissions: hasPrivilege(FEATURE_CODES.X, PRIVILEGE_CODES.Y), FeatureAccessGate, noFeatureGate fallback
[ ] Lookups / masters / config flags: <lookup type -> where used>
[ ] Validations: <FIELD_MESSAGES, rules>
[ ] Page size / paging / sort: <live values>
[ ] Request variables (byte-identical): <query + variables>
[ ] Save payload keys (identical): <mutation + keys>
[ ] Router-state round trips / navigation targets
[ ] Print formats and print actions
[ ] Keyboard behaviour (Tab/Enter flow, existing shortcuts)
```

## 3. What "parity" means, exactly

- Every tab, filter field, column value, row-action item (same condition, same order, live wording), header CTA, export format and export column set, dialog, toast text, permission check, validation message and payload key stays. Relocating is fine (dates from the panel to the toolbar, Export into a drawer header, merged column pairs like Date & Time + Admission No -> "Admission Details").
- No new data fields, options, filter chips or picker options that live lacks ("I don't want anything new" [257]). Visual and UX upgrades are allowed (keyboard, empty states, persisted view, client-side search over loaded rows, in-page drawers that reuse existing mutations).
- Behaviour quirks are kept and documented, not "fixed" silently: e.g. AR Gender filter kept although the list call ignores it (excluded from the chip count); Intimate Discharge runs at once (live had no confirm); Move to IP Care runs at once; Cancel Admission reason REQUIRED as live; AR cancel reason optional as live.
- Row action order must match live; if it differs, fix it (known gap: AIP kebab order View Timeline, ABHA, Cancel Admission vs live ABHA, Move to IP Care, Cancel Admission, View Timeline).
- Drafts = the server Draft status (lookup), not local autosave.

## 4. Config, lookup and permission parity

- Privileges: same `hasPrivilege(FEATURE_CODES.X, PRIVILEGE_CODES.Y)` with the `noFeatureGate = features.length === 0` fallback, copied verbatim (live AR list `:225-240` -> `useAdmissionRequestListController.js:128-143`). A gate disables with `disabledReason` or opens read-only via `resolveMode`; it never removes the CTA.
- Feature gates: a new in-page capability is gated by the feature that owns it (`FEATURE_CODES.BED_BOARD` for Allocate bed), else live's pointer text.
- Lookups, never hard-coded: statuses resolved by code or label from the lookup (`statusIdForCode`); live's "not configured" toast kept ("Cancelled status is not configured"); option lists from the same services; labels shown as the admin entered them.
- Masters / configuration: every setting that affects what the screen shows or allows (lookup options, enable/disable, required, limits, numbering, permissions, print formats) works as live. Purely visual config (positions, zones, colours) is ignored. Patient Header Configuration: show/hide only (`patient-context.md`).
- Restored persisted filters are re-validated against current lookups (`usePersistedOptionGuard`).
- Branch time zone: dates read in the branch zone (`src/config/branchTimeZone.js`).
- Data entered on the redesigned screen must reflect in dependent modules exactly as live (same mutations, same payloads).

## 5. Backend rules

- Default: frontend only. Same services, GraphQL documents, variables and payloads.
- Flag backend needs instead of building them. Allowed without asking: small, additive, filter-level or read-only field additions that make an approved UX upgrade work (e.g. a date filter). Never product or functionality-level backend changes. Fix developer-gap items ourselves where possible, additively.
- Every additive backend arg or field must be OPTIONAL and the frontend must fall back on an older server: `src/utils/graphqlSchemaFallback.js`:
  - `rejectedSchemaNames(err)` reads `Cannot query field "x"` / `Unknown argument "x"` from the message, `graphQLErrors` and Apollo network results.
  - `isUnknownSchemaNameError(err, names)` is true only for the names the caller added; anything else surfaces.
  - Pattern: send the new arg/field; on that exact rejection set a module flag (`ADMISSION_DATE_FILTER_UNSUPPORTED`), retry once without it, and show an inline note ("Admission date filter is not available on this server yet"). Examples: `IP/ActiveInpatients/graphql/listActiveInpatients.js:413-418`, `IP/PatientPolicyDetails/graphql/coverage.js:99-106` (worklist identity fields, then `useWorklistPatientFacts.js` reads facts from the patient record).
  - Result: frontend and backend can deploy in either order.
- Admission's additive backend set (for reference, from `/Users/shyamsundar/admission-ui-uat-pr.md`): `getBranchTimeZone(branchId)`; `listActiveInpatients` optional `admissionDateFrom` / `admissionDateTo`; Policy worklist row prefix, gender, DOB, age; discharge timeline times and OT cases. Each listed in the PR's "Backend changes" section.

## 6. Save payload identity

- Payload builders move verbatim into helpers; tests pin the exact variables (e.g. `AdmissionRequest.test.jsx` "Cancel v3 payload", `ActiveInpatients.test.jsx` "HEAD variables", `DischargeConsole.test.jsx` "v3 variables and test ids").
- Field value modes are preserved: `SelectField returnFullObject={false}` where live stored values; date strings `yyyy-MM-ddTHH:mm:ss`, times `HH:mm:ss` (or compat `Time` `HH:mm`); types sent as server CODES (Transaction Log).
- Defaults that live computed (`defaultNow`) are set on open, for new records only.

## 7. Never remove / never reintroduce

Never remove (the redesign once dropped these and had to restore them): Active Inpatients status filter, Cost Estimate linking, policy columns, pagination range, live row actions, the keyboard shortcuts and iPad queue button, the patient card (customisation depends on it), Print actions (move them into More instead), live export formats and columns, live toasts, Back navigation.

Never reintroduce (Admission Request handoff, memory `admission-request-dev-handoff.md`): `undertakingAccepted`, `undertakingVersion`, `undertakingText`, `consultantAttested`, `attendantPassNo`, `idProofType`, `idProofNo`, `estimatedCostTotal`. Use `surgeryServiceId` (not `surgeryProcedureId`); "Anesthesia Planned" from `ANAESTHESIA_TYPE`. Cost Estimation stays a separate desk screen, not inline on AR.

Never invent: doctor-picker chips, filter options, data fields, approval steps, gates.

## 8. Tracking upstream developers

- When a developer pushes to the live branch (`origin/tatvacare-hmis-v3`), merge it into ours, then port new fields and sections into the kit layout following their handoff (e.g. `ADMISSION_REQUEST_DESIGN_HANDOFF.md`), and cross-verify after their cherry-pick to UAT.
- Merge commits on Admission: `7c44be71a`, `8e2aa7f46`, `25026bf9d` (#532 AR EMR detail).
