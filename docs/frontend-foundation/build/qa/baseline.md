# G0 baseline: test results on the untouched code (7 Dec 2026)

Code: branch `Shyam_Design` at `c0782c6`, no source changes (only `docs/frontend-foundation/` untracked, plus `puppeteer-core`
25.16.0 added as a devDependency for the harness). Chrome 158.0.8127.108, Node 26.4.0. Harness: see `qa/HARNESS.md`.

How each file was run:

- The 14 suites in `tests/run.mjs`: `PORT=4176 node tests/run.mjs` (build, `vite preview` on 4176, all 14, stop). Log:
  `baseline/runs/npm-test.log` (1 h 55 min wall time; it ran in parallel with the 34 others, see Flakes).
- The other 34 `tests/*.test.mjs`: `run-each.mjs` against `vite preview --port 4179` on the same `dist`. Logs and
  `results.json`: `baseline/runs/each-preview/`.
- 7 suites import `/src/*.js` in the page, which only the Vite dev server serves; on a preview build they stop at the first
  import ("Failed to fetch dynamically imported module"). They were re-run against the user's dev server on 5175 (same untouched
  tree, read only). Logs: `baseline/runs/each-devserver/`. `flows-work` and `flows-data` say "dev server only" in their header,
  so they were also run there for reference.
- `controls` crashed in the full run on a detached frame and was re-run alone on 4179: `baseline/runs/rerun-preview/`.
  `e2e-ai-happy` was re-run alone to separate timing load from real failures.

Treat a FAIL listed here as pre-existing. A check that is not listed here and fails after a migration step is new.

## Suites in `tests/run.mjs` (14)

| Suite | Result | Checks | Failure reason (first lines) |
|---|---|---|---|
| flows | PASS | 61/61 | |
| sweep | PASS | 2/2 | |
| migrate | PASS | 8/8 | |
| tiers | PASS | 21/21 | |
| a11y | FAIL | 18/19 | axe: 207 serious `color-contrast` nodes, e.g. 1440 repeat `/review` `.primary`: white on `#05a64d` is 3.19:1 (needs 4.5:1). The PLAN §4.2 primary `#0A7A45` change is what fixes it |
| controls | PASS (alone) | 7/7 | Full run: crashed on a detached frame (flake, see below). Re-run alone on 4179: 7/7 in 54 min (23 tables, 99 headers, 46 searches, 237 selects, 16 chips, 169 more menus) |
| system | FAIL | 13/19 | text off the type scale (`/automations/a1` React Flow 12/24/400); icon 12px on `/setup`; 5 divider lines on `/artifacts` (max 3); `/review` body not full width (`review-col` L220); `chart.css` raw `border-radius: 4px` / `2px` not tokens; only 2 radius tokens rule broken by `chart.css` |
| flows-records | FAIL | 99/111 | For review edit-then-approve does not store or show the edited value; Approve all N; Deals saved views (Open deals board shows 1 of 7, Closing in 30 days 1 of 3, Renewals in 120 days); filter sheet Cancel; filter chip; remove chip; sort by Amount; group by Stage; footer Sum of Amount ($420,000 vs $9,145,000) |
| flows-work | FAIL | 76/81 (preview), 75/81 (dev server) | 6 topic filter narrows; 6 open Deal review; skills: `no control matches /^Run on:/`; 7 Save opens the new skill (slug `list-every-seat-counseat-count-finder`); 7 edit SKILL.md and save. Dev server only: "2 both toggles persist" (flaky, passed on preview) |
| flows-data | FAIL | 67/72 (preview), 68/72 (dev server) | 6 rename a stage; 6 reorder stages; 6 add an entry rule; 6 rule chip shows. Preview only: "4 import: progress then summary" (flaky, passed on dev server) |
| flows-footer | FAIL | 66/70 | 1 Ben > Settings lands on `#/settings` not a section; 5 hide Getting started then Show getting started missing from the profile menu; 6 arrow keys stop on Light; 6 Settings lands on `#/settings` |
| tabs-jump | PASS | all ok | |
| agents-happy | PASS | 37/37 | |
| focus-rings | PASS | 3/3 | |

`npm test` overall: FAIL (6 of 14 suites fail on real checks: a11y, system, flows-records, flows-work, flows-data, flows-footer; controls only flaked). G0 cannot ask for "full npm test green" as written; it must ask for "no new
failure against this list" (logged in `build/decisions.md`).

## The other 34 `tests/*.test.mjs`

| Suite | Result | Checks | Where | Failure reason (first lines) |
|---|---|---|---|---|
| artifact-pages | PASS | 20/20 | preview | |
| artifacts | PASS | 15/15 | preview | |
| artifacts-dash | FAIL | 21/22 | preview | velocity: the Lead source filter did not re-slice tiles and charts together (all vs event values differ in a way the check rejects) |
| artifacts-model | PASS | 22/22 | dev server | on preview: cannot import `/src/artifacts.js` |
| artifacts-starters | PASS | 8/8 | preview | |
| artifacts-uat | PASS | 30/30 | preview | |
| automations-ux | PASS | 43/43 | preview | |
| build | PASS | 58/58 | dev server | on preview: cannot import `/src/blueprint/questions.js` |
| build-system | PASS | 14/14 | preview | |
| code-hygiene | PASS | 7/7 | preview | |
| component-reuse | PASS | 7/7 | static | |
| conductor-export | PASS | 38/38 | static | |
| data-model | PASS | 30/30 | preview | |
| deal-work | PASS | 18/18 | preview | |
| determinism | PASS | 24/24 | dev server | on preview: cannot import `/src/artifacts.js` |
| e2e-ai-happy | FAIL | 59/67 (twice) | preview | responsiveness: status shows 408 to 452ms after Enter (budget 300ms; the app's simulated delays, PLAN §13 Q7); meeting brief opens in 504ms; 4 trust: approved Close date change not shown on the record; 7 undo: Close date not restored, no activity line for the restore. One 300ms check (Run now, 302ms) flips with load |
| e2e-automations | FAIL | 81/99 | preview | 18 discovery and clarity checks: paused job row not labelled Paused; Home "Full brief" does not reach `#/brief`; Approvals count toast mismatch; Agents > Runs reads "undefined"; follow-up drafts 3 to 4 clicks from Home; "Draft  follow-ups" has no count; and others (see log) |
| flows-tether | PASS | 4/4 | preview | |
| get-started | PASS | 33/33 | preview | |
| ia-home | PASS | 32/32 | preview | |
| icon-ontology | PASS | 4/4 | preview | |
| lines | PASS | 3/3 | preview | |
| model-map | FAIL | 108/125 | dev server | on preview: cannot import `/src`. On dev: Records tab named Deals missing; search does not find lead "Arjun Mehta"; Events list 0 rows and its record, edit, delete checks; trashed attendance and renewal not in Settings > Trash; tags and notes not in the data model (6 checks); draft messages not editable in Approvals or shown on the person page |
| object-names | PASS | 3/3 | preview | |
| p0-fixes | PASS | 16/16 | preview | |
| principles | PASS | 14/14 | preview | |
| rbac-trace | PASS | 49/49 | dev server | on preview: cannot import `/src` |
| reasoning | PASS | 31/31 | dev server | on preview: cannot import `/src` |
| record-profile | PASS | 57/57 | preview | |
| record-sweep | PASS | 7/7 | preview | |
| revops | PASS | 46/46 | dev server | on preview: cannot import `/src` |
| scroll | FAIL | 1/2 | preview | 1440: `/automations/a1` cannot scroll to its last line (916px hidden) |
| tokens | PASS | 5/5 | preview | |
| ui-integrity | FAIL | 2/3 | preview | inline CSS other than `--variables`: React Flow sets `width,height,overflow,position,z-index` on `div.react-flow.light` on `/automations/a1` |

Totals: 48 files. PASS on the right server: 36. FAIL: 12 (a11y, system, flows-records, flows-work, flows-data, flows-footer,
artifacts-dash, e2e-ai-happy, e2e-automations, model-map, scroll, ui-integrity).

## Flakes seen

- `controls` in the full run: "Attempted to use detached Frame" at `/crm/deals/006RAYA00000001YDA?tab=emails` after the
  `go()` retry, while 3 Chrome instances ran at once. The known Chrome frame-swap flake (`tests/lib.mjs` comment, 26 Oct).
- `flows-data` "4 import: progress then summary" and `flows-work` "2 both toggles persist" each failed on one server and passed
  on the other.
- `e2e-ai-happy` "6 Run now shows Running within 300ms" measured 302ms under load.

Run suites one at a time for a gate comparison.

## Other G0 items

- Colour snapshot: `baseline/colours-baseline.json` (98 routes, 32,460 elements, 1440x900, light). Log `runs/colour-snapshot.log`.
- Layout snapshot: `baseline/layout-baseline.json` (98 routes, 1440x900). Log `runs/layout-snapshot.log`.
- Density: `baseline/density-baseline.json`, log `runs/density.log`: 51 routes, words 8347 (Oct 18 before) to 6006 now, avg per
  screen 118, total cut 28%. "Unchanged" for G0 means the same 6006 and the same per-route numbers.
- Screenshots: `baseline/shots/` (12 routes x 1440x900 and 390x844, light) with `manifest.json`, from `qa/capture.mjs`.
- `tsc --noEmit`: not applicable yet. No TypeScript or `tsconfig.json` in the repo; it starts with Phase 0's TS config.
