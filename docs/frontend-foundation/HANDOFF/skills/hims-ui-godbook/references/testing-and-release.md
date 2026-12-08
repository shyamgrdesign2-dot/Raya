# Testing and release

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`.

## 1. Test layers

| Layer | Pattern | Admission examples |
|---|---|---|
| Pure helpers | One unit test per helper module | `IP/AdmissionRequest/components/admissionRequestDateLabel.test.js`, `IP/PatientAdmission/utils/*.test.js`, `IP/CostEstimation/form/estimateLineRules.test.js`, `IP/shared/flows/routeReturnState.test.js`, `admissionFlows.test.js`, `IP/shared/lifecycles/lifecycles.test.js`, `IP/shared/admissionDrafts.test.js`, `IP/shared/recordLinks.test.js` |
| View over mocked controller | `vi.mock("./use<X>Controller", () => ({ default: vi.fn() }))`; wrap in `MemoryRouter` + `TesseractThemeProvider`; stub autosave / insurance / payment / ABHA; assert CTAs per mode, Ctrl+S targets, view-only, Enter-flow region, event shapes | `AdmissionRequestNew.test.jsx`, `PatientAdmissionNew.test.jsx`, `CostEstimateForm.test.jsx`, `PatientPolicyNew.test.jsx` |
| Screen parity | Names say which live behaviour they pin: request variables unchanged, tab variables, every live row action and condition, menu exactly live, tab counts with `limit: 1` and same filters, persistence, `/` and `N`, no save target on lists, error state, schema-fallback path, live toasts | `AdmissionRequest.test.jsx` (`:120` Pending desk today, `:158` Cancelled tab vars, `:234` Cancel payload, `:438` every live row action), `ActiveInpatients.test.jsx` (`:109` HEAD variables, `:416` menu exactly live, `:713` older-server note), `DischargeConsole.test.jsx`, `CoverageWorklist.test.jsx`, `TransactionLog.test.jsx` |
| Flows and hooks | open, onDone hand-back, return trip | `useAdmissionRequestFlowActions.test.jsx`, `IP/shared/flows/useAdmissionFlows.test.jsx`, `PatientPolicyNew.returnTrip.test.jsx`, `useEstimateRail.test.js` |
| Kit | component contracts | `kit/__tests__/listTable.test.jsx` (never hides columns `:55`, Cancel red `:176`, keyboard `:207-274`, sort aria `:318`, shimmer `:361-389`, `/` and `N` `:426`), `flowDrawerHeader`, `flows`, `overlays`, `usePersistedListState`, `pageSizePerUser`, `disabledReason`, `iconTip`, `truncation`, `kit/form/__tests__/formAria.test.jsx`, `kit/compat/banner/__tests__/*` |
| Static guards | must stay green; allowlists only shrink | `src/test/noNativeControls.test.js` (no native date/time/checkbox/radio), `kit/__tests__/kitRules.test.js` (real icon names, defined tokens, no hex/rgb, no uilibrary/Tailwind/MUI/antd, no em dashes, container queries on kit tiers only, `:hover` inside `@media (hover: hover)`, motion tokens), `layouts/Dashboard/sidebarNav.test.jsx` (icon names), `tesseractStyleScope.test.jsx`, `src/utils/graphqlSchemaFallback.test.js`, `compat/inpatient/__tests__/uploadRulesLocal.parity.test.js` |

Write for every converted screen: helper unit tests, a view test over the mocked controller, parity tests for variables / actions / counts / persistence / keyboard / fallback. Add the new module's strings to the em-dash and emoji guard scope.

## 2. Commands

```
cd /Users/shyamsundar/Documents/gen-hims-v3-ambulatory-ui/HIMS-Frontend/radt-frontend
npx vitest run src/tesseract-kit           # kit
npx vitest run src/features/<Module>       # the module
npx vitest run                             # full suite before calling a branch ready
npx eslint src/features/<Module>           # max-lines warnings, import rules
```

Baseline from Admission: 3,173 pass; 2 failures that also fail on live (`noNativeControls` on live's OT/Nursing screens, Nursing `PaperHandoverChecklistTable`). Do not add failures; do not "fix" live-owned failures in this branch.

Grep sweep before shipping (string literals and JSX text only):
```
grep -rn $'\xe2\x80\x94' src/features/<Module> src/tesseract-kit   # em dash (U+2014): must be empty in user-facing strings
grep -rnE "uilibrary/|className=\"[^\"]*(flex|text-\[|bg-)|lucide-react|#[0-9a-fA-F]{3,6}\b" src/features/<Module>
```

## 3. Build and deploy (deploy means LOCAL 8282)

- "Deploy" = build radt and auth (and ui-library when its source changed) for the UAT env and copy into the 8282 preview. 8181 is retired (19-Nov-2026). Never push, open a PR, or touch GitHub on "deploy".
- Script used for Admission: `/private/tmp/claude-501/-Users-shyamsundar-Documents-gen-hims-v3/925ee117-e1cf-499d-8ea1-a27692752979/scratchpad/deploy-branch-previews.sh` (builds with `npx vite build` using the `uat/*.env` files, rsyncs into `uat/radt/` and `uat/auth/` served on 8282). It points `WT` at `/Users/shyamsundar/Documents/gen-hims-v3-admission-ui/HIMS-Frontend`; for Ambulatory use a copy with `WT=/Users/shyamsundar/Documents/gen-hims-v3-ambulatory-ui/HIMS-Frontend`. The scratchpad can be cleared by a reboot; recreate the script from this description if missing.
- After every build, open the live preview in the browser, signed in, directly on the product page (skip the login screen), on the owner's desktop browser.
- CI note: the radt image build needs the `NPM_TOKEN` repo secret for the private `@dhspl-tatvacare/tesseract-ui` package (`.github/workflows/deploy-containers.yml`).

## 4. Verify in the preview (before saying done)

- Click through every tab, filter, row action, dialog and drawer on UAT data, read-only (nothing saved, no live-testing artefacts left behind).
- Sizes: 1440, 1366, 1194, 1180x820, 1133x744, 1024x768 (iPad landscape only).
- Re-tick the parity checklist (`parity-and-backend.md`). Diff options / actions / columns / filters against `origin/tatvacare-hmis-v3`.
- Confirm every piece of owner feedback is actually visible in the preview, not just in code. Then report; list open questions for the owner to triage instead of guessing.
- Run a UX-flow review and a cross-check pass (separate agents) that find and fix issues; apply each fix at component level to all similar screens.
- Walk every scenario in the screen spec (`applying-to-a-new-module.md` sections 3 and 4) and record the result per scenario.
- Long runs: pause and tell the owner at 35% usage (PR-28); show running workflows in the chat view (PR-29).

## 5. Merging live

- Before starting a screen, `git -C <worktree> fetch` and check `git log HEAD..origin/tatvacare-hmis-v3 -- <screen paths>`; merge first so the audit reads current live (PR-30).
- Merge `origin/tatvacare-hmis-v3` into the branch regularly; resolve by porting incoming live fields into the kit layout (never by restoring live UI). Then re-run parity tests.
- When a developer announces UAT pushes for a screen we redesigned, diff live vs ours for that screen and port.

## 6. Readiness (pre-UAT)

- Builds pass; test suite green except live-shared failures; no API errors in the click-through.
- Records created from every source appear in the right lists; all APIs work; every table state and filter returns correct data; data entered reflects in dependent modules; nothing functional in live breaks; header, sidebar and customization still work.
- Remote embeds smoke-tested (e.g. Patient Policy inside SCM/RCM).
- Optional: performance / quality pass on the new screens, top bar and sidebar.

## 7. Branches and GitHub

- Branch per module on top of the previous redesign branch (Ambulatory: `ambulatory-ui-uat-ready` from `admission-ui-uat-ready`). Commit locally only. Never `git push`, never `gh pr` without an explicit "GitHub" instruction from the owner.
- When the owner says GitHub: readiness check first (no conflicts with `origin/tatvacare-hmis-v3`, everything works), push, open the PR against `tatvacare-hmis-v3`, and write a short MD for developers with branch name, PR name, what changed, backend changes, deploy steps, checks run and what is not in the PR (model: `/Users/shyamsundar/admission-ui-uat-pr.md`). Use the account with repo write rights; if access fails, park the PR and tell the owner.
- Team message when announcing a UI-only redesign: very short; "UI/UX only, no functional or logic change, more accessible and responsive"; ask for a short freeze of the module's frontend and backend changes.
